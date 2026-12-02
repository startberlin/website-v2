#!/usr/bin/env python3
"""Behaviour parity: identical seeds and answer patterns on the original and a candidate build.

    python parity.py <candidate.html> [--orig kit.html] [-n 500] [--patterns first,last,cycle,alt,rand] [--drive 20] [--out report.json]

Per seed and pattern (logic runs through __K4.startRun/choose) it compares gate, co-driver, how the tie was settled,
tiebreak count, every stage (kind, scenery, vehicle, chosen exit), the destinations offered at every crossroad and
the answers. --drive N also drives N seeds per pattern frame by frame (1/60 s) through the director and compares the
same outcome there. The candidate's skip-to-conclusion is checked separately (it does not exist in the original):
at crossroads 3, 4 and 5 (0-based 2, 3, 4) against an independent re-implementation of the ranking rule
(score, then strong +2 answers, then the seeded order).
"""
import argparse
import json
import pathlib
import sys
from collections import Counter

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import KIT_OFFLINE, launch, open_game, qa, write_json  # noqa: E402

IDS = ['EV', 'GR', 'OD', 'PE', 'PA']
KEYS = ['gate', 'co', 'how', 'duels', 'stages', 'answers', 'scores', 'strong', 'order']


def norm(run):
    """The candidate flags the scenery after the last crossroad as a short excerpt (stage.last, intended);
    compare everything else and check that flag separately."""
    r = dict(run)
    r['stages'] = [{k: v for k, v in s.items() if k != 'last'} for s in run['stages']]
    return r


def last_flag_ok(run):
    """True if exactly the street right before the finale carries last=true (or, original: none does)."""
    st = run['stages']
    flagged = [i for i, s in enumerate(st) if s.get('last')]
    return flagged == ([len(st) - 2] if len(st) >= 2 and st[-2]['kind'] == 'street' else [])


def rank(scores, strong, order):
    return sorted(IDS, key=lambda d: (-scores[d], -(strong.get(d) or 0), order.index(d)))


def runs(br, build, seeds, patterns, drive):
    ctx, pg = open_game(br, build)
    out = {}
    for pat in patterns:
        res = []
        for i in range(0, len(seeds), 100):
            res += qa(pg, 'logicBatch', seeds[i:i + 100], pat)
        out[pat] = res
    dr = {}
    for pat in patterns:
        dr[pat] = [qa(pg, 'driveRun', s, pat, 'stop', None) for s in seeds[:drive]]
    errs = list(pg.qa_errors)
    ctx.close()
    return out, dr, errs


def skip_checks(br, build, seeds, patterns):
    ctx, pg = open_game(br, build)
    if not pg.evaluate('() => typeof __K4.skipToConclusion === "function"'):
        ctx.close()
        return {'available': False}
    res = {'available': True, 'checked': 0, 'failures': [], 'refusedBefore4': 0, 'okAt': Counter(), 'tieAtSkip': 0}
    for pat in patterns:
        for s in seeds:
            for at in (2, 3, 4):
                r = qa(pg, 'skipLogic', s, pat, at)
                res['checked'] += 1
                b = r['before']
                if at < 3:
                    if r['ok'] or b['can']:
                        res['failures'].append({'seed': s, 'pattern': pat, 'at': at, 'why': 'skip allowed before crossroad 4', 'r': r})
                    else:
                        res['refusedBefore4'] += 1
                    continue
                exp = rank(b['scores'], b['strong'], b['order'])
                sc = b['scores']
                if sc[exp[0]] == sc[exp[1]] and (b['strong'].get(exp[0]) or 0) == (b['strong'].get(exp[1]) or 0):
                    res['tieAtSkip'] += 1
                bad = []
                if not (r['ok'] and b['can']):
                    bad.append('skip refused')
                if [r['gate'], r['co']] != exp[:2]:
                    bad.append(f"result {r['gate']}/{r['co']} != ranking {exp[:2]}")
                if r['phase'] != 'finale' or r['lastKind'] != 'finale' or r['cur'] != r['nStages'] - 1:
                    bad.append('not on the finale')
                if 'duel' in r['kinds'] or r['duels']:
                    bad.append('tiebreak served')
                if r['kinds'].count('street'):
                    bad.append('extra street before the finale')
                if r['canAfter']:
                    bad.append('skip still offered on the finale')
                if bad:
                    res['failures'].append({'seed': s, 'pattern': pat, 'at': at, 'why': bad, 'r': r})
                else:
                    res['okAt'][at + 1] += 1
    # driven: skip at crossroad 4 and 5 must still reach and stop at the Tor
    res['driven'] = []
    for s in seeds[:10]:
        for at in (3, 4):
            r = qa(pg, 'driveRun', s, 'rand', 'stop', at)
            fin = r['recs'][-1]
            res['driven'].append({'seed': s, 'at': at + 1, 'finished': r['finished'], 'skipped': bool(r['skipped'] and r['skipped']['ok']),
                                  'gate': r['gate'], 'co': r['co'], 'finaleSecs': round(r['tEnd'] - fin['t0'], 2), 'kinds': [x['kind'] for x in r['stages']]})
    res['okAt'] = dict(res['okAt'])
    res['errors'] = list(pg.qa_errors)
    ctx.close()
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('candidate')
    ap.add_argument('--orig', default=str(KIT_OFFLINE))
    ap.add_argument('-n', type=int, default=500)
    ap.add_argument('--first-seed', type=int, default=1)
    ap.add_argument('--patterns', default='first,last,cycle,alt,rand')
    ap.add_argument('--drive', type=int, default=20)
    ap.add_argument('--browser', default='chromium')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()
    seeds = list(range(a.first_seed, a.first_seed + a.n))
    pats = a.patterns.split(',')
    with sync_playwright() as p:
        br = launch(p, a.browser)
        o_log, o_drv, o_err = runs(br, a.orig, seeds, pats, a.drive)
        c_log, c_drv, c_err = runs(br, a.candidate, seeds, pats, a.drive)
        skip = skip_checks(br, a.candidate, seeds[:100], pats)
        br.close()
    rep = {'orig': a.orig, 'candidate': a.candidate, 'seeds': [seeds[0], seeds[-1]], 'patterns': pats, 'logic': {}, 'drive': {}, 'skip': skip,
           'errors': {'orig': o_err, 'candidate': c_err}}
    total_same = total = 0
    gates, pairs, duel_runs = Counter(), Counter(), 0
    for pat in pats:
        mism = []
        flags = {'origFlagged': 0, 'candLastOk': 0}
        for o, c in zip(o_log[pat], c_log[pat]):
            flags['origFlagged'] += 1 if any(s.get('last') for s in o['stages']) else 0
            flags['candLastOk'] += 1 if last_flag_ok(c) else 0
            o, c = norm(o), norm(c)
            diff = [k for k in KEYS if o.get(k) != c.get(k)]
            total += 1
            if diff:
                mism.append({'seed': o['seed'], 'fields': diff, 'orig': {k: o.get(k) for k in diff}, 'cand': {k: c.get(k) for k in diff}})
            else:
                total_same += 1
            gates[o['gate']] += 1
            pairs[o['gate'] + o['co']] += 1
            duel_runs += 1 if o['duels'] else 0
        rep['logic'][pat] = dict({'runs': len(o_log[pat]), 'identical': len(o_log[pat]) - len(mism), 'mismatches': mism[:20], 'mismatchCount': len(mism)}, **flags)
        dm = []
        for o, c in zip(o_drv[pat], c_drv[pat]):
            o, c = norm(o), norm(c)
            diff = [k for k in ['gate', 'co', 'how', 'duels', 'stages', 'answers'] if o.get(k) != c.get(k)]
            lg = norm(next(x for x in o_log[pat] if x['seed'] == o['seed']))
            if [o['gate'], o['co'], o['stages']] != [lg['gate'], lg['co'], lg['stages']]:
                diff.append('drive!=logic(orig)')
            if not (o['finished'] and c['finished']):
                diff.append('unfinished')
            if diff:
                dm.append({'seed': o['seed'], 'fields': diff})
        rep['drive'][pat] = {'runs': len(o_drv[pat]), 'identical': len(o_drv[pat]) - len(dm), 'mismatches': dm}
    rep['summary'] = {'logicRuns': total, 'logicIdentical': total_same, 'rank1Share': {k: round(v / total, 3) for k, v in sorted(gates.items())},
                      'candLastStreetFlagOk': sum(v['candLastOk'] for v in rep['logic'].values()),
                      'origLastStreetFlagged': sum(v['origFlagged'] for v in rep['logic'].values()),
                      'pairsReached': len(pairs), 'runsWithTiebreak': duel_runs,
                      'driveRuns': sum(v['runs'] for v in rep['drive'].values()), 'driveIdentical': sum(v['identical'] for v in rep['drive'].values()),
                      'skipChecked': skip.get('checked'), 'skipFailures': len(skip.get('failures', [])), 'skipOkAt': skip.get('okAt'),
                      'skipDrivenFinished': sum(1 for d in skip.get('driven', []) if d['finished'] and d['skipped'])}
    print(json.dumps(rep['summary'], indent=1))
    for pat in pats:
        print(pat, 'logic', rep['logic'][pat]['identical'], '/', rep['logic'][pat]['runs'], 'drive', rep['drive'][pat]['identical'], '/', rep['drive'][pat]['runs'])
    if a.out:
        write_json(a.out, rep)


if __name__ == '__main__':
    main()
