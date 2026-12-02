#!/usr/bin/env python3
"""Behaviour checks of a candidate build: scoring against an independent model, and parity with the original kit where
the December 2026 scenarios leave behaviour unchanged.

    python parity.py <candidate.html> [--orig kit.html|none] [-n 500] [--patterns first,last,cycle,alt,rand] [--drive 20] [--out report.json]

Since the new crossroad scenarios (scenario document of 1 Dec 2026) the answers, weights and therefore scores, results and
destinations intentionally differ from the v1.4 kit. So:

- Scoring: every logic run (through __K4.startRun/choose) is replayed against SCENARIOS below, an independent copy of the
  weights from the scenario document. It checks the crossroad order, the labels offered, scores, strong (+2) answers,
  that a tiebreak comes exactly when rank 1/2 or 2/3 are tied (at most two), that it offers the two tied departments,
  and the gate and co-driver against an independent ranking (score, then strong answers, then the seeded order).
- Kit parity (unless --orig none): only what the scenarios do not change: the seeded department order and the number of
  exits at every crossroad (the fork array keeps the v1.4 lane counts, so the seeded shuffles line up).
- Driving: --drive N drives N seeds per pattern frame by frame (1/60 s) and requires the same outcome as the logic run.
- Skip to conclusion: at crossroads 3, 4 and 5 (0-based 2, 3, 4) against the independent ranking.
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

# Independent copy of the scenario document (sign name -> label -> weights), not read from the game source.
SCENARIOS = {
    'CAMPUS WEEK': {'POSTERS': {'GR': 2, 'PE': -1}, 'STAY': {'PE': 2, 'GR': -1}, 'QR CODES': {'OD': 2, 'GR': 1, 'EV': -1},
                    'CAREER': {'PA': 2, 'PE': 1, 'GR': -1}},
    'AFTER HOURS': {'INVESTOR': {'PA': 2, 'PE': -1}, 'ENCORE': {'EV': 2, 'PA': 1, 'OD': -1}, 'NEWCOMER': {'PE': 2, 'PA': -1},
                    'TOOLS': {'OD': 2, 'EV': -1}},
    'TERM SHEETS': {'DEAL': {'PA': 2, 'GR': 1, 'OD': -1}, 'FORMAT': {'EV': 2, 'PE': 1, 'OD': -1}, 'GOALS': {'PE': 2, 'OD': -1, 'EV': -1},
                    'PODCAST': {'GR': 2, 'OD': 1}},
    'FEEDBACK': {'CHECK-IN': {'OD': 2, 'EV': 1, 'GR': -1}, 'REACH': {'GR': 2, 'OD': 1, 'PA': -1}, 'SPONSORS': {'PA': 2, 'EV': -1},
                 'PACING': {'EV': 2, 'PA': -1}},
    'ONE YEAR ON': {'SERIES': {'EV': 2, 'PA': 1, 'PE': -1}, 'BRAND': {'GR': 2, 'PE': -1}, 'TOOL': {'OD': 2, 'PA': -1},
                    'BATCH': {'PE': 2, 'EV': 1, 'GR': -1}},
    'APPLICATIONS': {'FUNNEL': {'OD': 2, 'GR': 1, 'EV': -1}, 'VOICES': {'GR': 2, 'PE': 1, 'OD': -1}, 'COFFEE': {'PE': 2, 'PA': -1},
                     'NETWORK': {'PA': 2, 'GR': -1}},
    'CONTACTS': {'CRM': {'OD': 2, 'PA': 1, 'PE': -1}, 'REVIVE': {'PA': 2, 'EV': 1, 'GR': -1}, 'REUNION': {'EV': 2, 'OD': -1}},
    'HANDOVER': {'PLAYBOOK': {'EV': 2, 'OD': 1, 'PE': -1}, 'VOICE': {'GR': 2, 'EV': -1}, 'PAIRS': {'PE': 2, 'PA': -1}},
}
RUN_ORDER = {'compact': ['CAMPUS WEEK', 'AFTER HOURS', 'TERM SHEETS', 'FEEDBACK', 'ONE YEAR ON'],
             'full': ['CAMPUS WEEK', 'AFTER HOURS', 'APPLICATIONS', 'TERM SHEETS', 'CONTACTS', 'FEEDBACK', 'HANDOVER', 'ONE YEAR ON']}
TIEBREAK = {'SCOUT': 'EV', 'TEST': 'GR', 'AUTOMATE': 'OD', 'CHECK-IN': 'PE', 'INTRO': 'PA'}

# the driver's summary leaves out the sign; this one adds it to every answer (and the labels offered at every stage)
SIGNS_JS = """() => __K4.G.log.map(l => l.sign)"""
OFFERED_JS = """() => __K4.G.stages.filter(s => s.kind === 'fork' || s.kind === 'duel').map(s => s.kind === 'fork' ? s.lanes.map(i => __K4.FORK[s.fid].answers[i].lab) : s.pair.map(d => __K4.DUEL[d].lab))"""


def rank(scores, strong, order):
    return sorted(IDS, key=lambda d: (-scores[d], -(strong.get(d) or 0), order.index(d)))


def tie_of(scores, strong, order):
    rk = rank(scores, strong, order)
    eq = lambda a, b: scores[a] == scores[b] and (strong.get(a) or 0) == (strong.get(b) or 0)  # noqa: E731
    if eq(rk[0], rk[1]):
        return {rk[0], rk[1]}
    if eq(rk[1], rk[2]):
        return {rk[1], rk[2]}
    return None


def model_check(run, mode):
    """Replay a candidate run against the independent model. Returns a list of problems (empty = ok)."""
    bad = []
    order = run['order']
    forks = RUN_ORDER[mode]
    answers = run['answers']
    signs = run['signs']
    offered = run['offered']
    scores = {d: 0 for d in IDS}
    strong = {d: 0 for d in IDS}
    if len(answers) < len(forks):
        return [f'only {len(answers)} answers']
    for k, sign in enumerate(forks):
        a = answers[k]
        if signs[k] != sign:
            bad.append(f'crossroad {k + 1} is {signs[k]}, expected {sign}')
            continue
        if sorted(offered[k]) != sorted(SCENARIOS[sign]):
            bad.append(f'{sign}: offered {offered[k]}')
        w = SCENARIOS[sign].get(a['lab'])
        if w is None:
            bad.append(f'{sign}: unknown answer {a["lab"]}')
            continue
        for d, v in w.items():
            scores[d] += v
            if v >= 2:
                strong[d] += 1
    duels = answers[len(forks):]
    for i in range(3):
        tie = tie_of(scores, strong, order)
        if not tie or i == 2:
            if i < len(duels):
                bad.append(f'{len(duels)} tiebreaks served, expected {i}')
            break
        if i >= len(duels):
            bad.append(f'tie {sorted(tie)} without a tiebreak')
            break
        a = duels[i]
        off = offered[len(forks) + i]
        if a['fid'] != 'duel' or {TIEBREAK.get(x) for x in off} != tie:
            bad.append(f'tiebreak {i + 1} offers {off}, tie is {sorted(tie)}')
        d = TIEBREAK.get(a['lab'])
        if d is None:
            bad.append(f'unknown tiebreak answer {a["lab"]}')
            break
        scores[d] += 2
        strong[d] += 1
    if scores != run['scores']:
        bad.append(f'scores {run["scores"]} != model {scores}')
    if {d: strong[d] for d in IDS if strong[d]} != {d: v for d, v in run['strong'].items() if v}:
        bad.append(f'strong {run["strong"]} != model {strong}')
    rk = rank(scores, strong, order)
    if [run['gate'], run['co']] != rk[:2]:
        bad.append(f'result {run["gate"]}/{run["co"]} != model {rk[:2]}')
    return bad


def runs(br, build, seeds, patterns, drive, mode, extra=False):
    ctx, pg = open_game(br, build)
    if mode == 'full':
        pg.evaluate('() => { __K4.settings.mode = "full"; }')
    out = {}
    for pat in patterns:
        res = []
        for s in seeds:
            r = qa(pg, 'logicRun', s, pat)
            if extra:
                r['signs'] = pg.evaluate(SIGNS_JS)
                r['offered'] = pg.evaluate(OFFERED_JS)
            res.append(r)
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


def lane_counts(run):
    return [len(s['dests']) for s in run['stages'] if s['kind'] == 'fork']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('candidate')
    ap.add_argument('--orig', default=str(KIT_OFFLINE), help='the v1.4 kit build, or "none" to skip the kit parity')
    ap.add_argument('-n', type=int, default=500)
    ap.add_argument('--first-seed', type=int, default=1)
    ap.add_argument('--patterns', default='first,last,cycle,alt,rand')
    ap.add_argument('--drive', type=int, default=20)
    ap.add_argument('--modes', default='compact,full', help='run lengths to replay against the model')
    ap.add_argument('--browser', default='chromium')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()
    seeds = list(range(a.first_seed, a.first_seed + a.n))
    pats = a.patterns.split(',')
    modes = a.modes.split(',')
    use_kit = a.orig != 'none' and pathlib.Path(a.orig).exists()
    with sync_playwright() as p:
        br = launch(p, a.browser)
        cand = {m: runs(br, a.candidate, seeds, pats, a.drive if m == 'compact' else 0, m, extra=True) for m in modes}
        o_log = runs(br, a.orig, seeds, pats, 0, 'compact')[0] if use_kit else None
        skip = skip_checks(br, a.candidate, seeds[:100], pats)
        br.close()
    rep = {'orig': a.orig if use_kit else None, 'candidate': a.candidate, 'seeds': [seeds[0], seeds[-1]], 'patterns': pats, 'model': {}, 'kit': {},
           'drive': {}, 'skip': skip, 'errors': {m: cand[m][2] for m in modes}}
    summary = {'modes': {}}
    for m in modes:
        c_log, c_drv, _ = cand[m]
        gates, pairs, duel_runs, total, ok = Counter(), Counter(), 0, 0, 0
        rep['model'][m] = {}
        for pat in pats:
            fails = []
            for r in c_log[pat]:
                bad = model_check(r, m)
                total += 1
                if bad:
                    fails.append({'seed': r['seed'], 'why': bad})
                else:
                    ok += 1
                gates[r['gate']] += 1
                pairs[r['gate'] + r['co']] += 1
                duel_runs += 1 if r['duels'] else 0
            rep['model'][m][pat] = {'runs': len(c_log[pat]), 'ok': len(c_log[pat]) - len(fails), 'failures': fails[:20]}
        summary['modes'][m] = {'runs': total, 'modelOk': ok, 'rank1Share': {k: round(v / total, 3) for k, v in sorted(gates.items())},
                               'pairsReached': len(pairs), 'runsWithTiebreak': round(duel_runs / total, 3)}
        if m == 'compact':
            for pat in pats:
                dm = []
                for c in c_drv[pat]:
                    lg = next(x for x in c_log[pat] if x['seed'] == c['seed'])
                    diff = [k for k in ['gate', 'co', 'how', 'duels', 'stages', 'answers', 'scores'] if c.get(k) != lg.get(k)]
                    if not c['finished']:
                        diff.append('unfinished')
                    if diff:
                        dm.append({'seed': c['seed'], 'fields': diff})
                rep['drive'][pat] = {'runs': len(c_drv[pat]), 'identical': len(c_drv[pat]) - len(dm), 'mismatches': dm}
    if use_kit:
        c_log = cand['compact'][0] if 'compact' in cand else None
        same = total = 0
        for pat in pats:
            mism = []
            for o, c in zip(o_log[pat], c_log[pat]):
                total += 1
                diff = []
                if o['order'] != c['order']:
                    diff.append('order')
                if lane_counts(o)[:5] != lane_counts(c)[:5]:
                    diff.append('lane counts')
                if diff:
                    mism.append({'seed': o['seed'], 'fields': diff})
                else:
                    same += 1
            rep['kit'][pat] = {'runs': len(o_log[pat]), 'identical': len(o_log[pat]) - len(mism), 'mismatches': mism[:20]}
        summary['kit'] = {'runs': total, 'orderAndLanesIdentical': same}
    summary.update({'driveRuns': sum(v['runs'] for v in rep['drive'].values()), 'driveSameAsLogic': sum(v['identical'] for v in rep['drive'].values()),
                    'skipChecked': skip.get('checked'), 'skipFailures': len(skip.get('failures', [])), 'skipOkAt': skip.get('okAt'),
                    'skipDrivenFinished': sum(1 for d in skip.get('driven', []) if d['finished'] and d['skipped']),
                    'consoleErrors': sum(len(v) for v in rep['errors'].values()) + len(skip.get('errors', []))})
    rep['summary'] = summary
    print(json.dumps(summary, indent=1))
    if a.out:
        write_json(a.out, rep)


if __name__ == '__main__':
    main()
