#!/usr/bin/env python3
"""Stage timing of driven runs (deterministic: the director stepped in frames of 1/60 s through __K4).

    python timing.py <candidate.html> [--orig kit.html] [-n 30] [--patterns cycle,rand] [--when stop|ann] [--out timing.json]

Per seed it records the start time of every stage (DIR.log t0), the time the car passes the gate (tGate) and the
time it stands still behind the Tor. Reported per build and as candidate/original ratio, plus each build's car cruise
speed (cruiseKmh):
  pullAway        crossroad / tiebreak: stop line until the choice locks under the portal (mean per run)
  exit            lock until the next scenery begins
  transition      pullAway + exit: the scene transition after a choice at the stop line
  lastStreet     the scenery after the last crossroad (or tiebreak), until the finale begins
  finaleApproach  start of Unter den Linden until the car passes the gate
  finaleToHalt    start of Unter den Linden until the car stops in its passage
  earlierStages   everything before the last scenery (must be unchanged)
  total           start of the run until the car stops
"""
import argparse
import json
import pathlib
import statistics
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import KIT_OFFLINE, launch, open_game, qa, write_json  # noqa: E402


def measure(r):
    recs = r['recs']
    fin = recs[-1]
    assert fin['kind'] == 'finale', recs
    last = recs[-2]
    out = {'seed': r['seed'], 'stages': [x['kind'] for x in recs], 'finished': r['finished'],
           'finaleApproach': fin['tGate'] - fin['t0'], 'finaleToHalt': r['tEnd'] - fin['t0'], 'total': r['tEnd'],
           'sGate': r['sGate'], 'sGate0': r['sGate0']}
    if last['kind'] == 'street':
        out['lastStreet'] = fin['t0'] - last['t0']
        out['earlierStages'] = last['t0']
    else:
        out['earlierStages'] = fin['t0']
    # scene transitions at the crossroads / tiebreak: stop line -> lock under the portal (pullAway), lock -> next scenery
    # begins (exit), and both together (transition); per run the mean over its crossroads
    pulls, exits = [], []
    for a, b in zip(recs, recs[1:]):
        if a['kind'] in ('fork', 'duel') and a.get('tLock') is not None:
            exits.append(b['t0'] - a['tLock'])
            if a.get('tStop') is not None:
                pulls.append(a['tLock'] - a['tStop'])
    if exits:
        out['exit'] = statistics.mean(exits)
    if pulls:
        out['pullAway'] = statistics.mean(pulls)
        out['transition'] = statistics.mean(p + e for p, e in zip(pulls, exits))
    return out


CRUISE_JS = """() => { const K = window.__K4; const kmh = v => Math.round(v * 200 / 208 * 3.6 * 10) / 10;
  try { return { car: kmh(K.buildTrack({ kind: 'start', set: 'oberbaum', n: 2, uid: 'qa' }, 'car').Vc) }; } catch (e) { return null; } }"""


def collect(br, build, seeds, pats, when):
    ctx, pg = open_game(br, build)
    res = []
    collect.cruise = pg.evaluate(CRUISE_JS)
    for pat in pats:
        for s in seeds:
            m = measure(qa(pg, 'driveRun', s, pat, when, None))
            m['pattern'] = pat
            res.append(m)
    errs = list(pg.qa_errors)
    ctx.close()
    return res, errs


def stats(vals):
    vals = [v for v in vals if v is not None]
    if not vals:
        return None
    return {'n': len(vals), 'mean': round(statistics.mean(vals), 3), 'min': round(min(vals), 3), 'max': round(max(vals), 3)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('candidate')
    ap.add_argument('--orig', default=str(KIT_OFFLINE))
    ap.add_argument('-n', type=int, default=30)
    ap.add_argument('--first-seed', type=int, default=1)
    ap.add_argument('--patterns', default='cycle,rand')
    ap.add_argument('--when', default='stop')
    ap.add_argument('--browser', default='chromium')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()
    seeds = list(range(a.first_seed, a.first_seed + a.n))
    pats = a.patterns.split(',')
    with sync_playwright() as p:
        br = launch(p, a.browser)
        o, oe = collect(br, a.orig, seeds, pats, a.when)
        oc = collect.cruise
        c, ce = collect(br, a.candidate, seeds, pats, a.when)
        cc = collect.cruise
        br.close()
    keys = ['pullAway', 'exit', 'transition', 'lastStreet', 'finaleApproach', 'finaleToHalt', 'earlierStages', 'total', 'sGate']
    rep = {'orig': a.orig, 'candidate': a.candidate, 'when': a.when, 'patterns': pats, 'seeds': [seeds[0], seeds[-1]], 'errors': {'orig': oe, 'candidate': ce},
           'cruiseKmh': {'orig': oc, 'candidate': cc}}
    rep['orig_stats'] = {k: stats([x.get(k) for x in o]) for k in keys}
    rep['cand_stats'] = {k: stats([x.get(k) for x in c]) for k in keys}
    ratios = {}
    for k in keys:
        rs = [y[k] / x[k] for x, y in zip(o, c) if x.get(k) and y.get(k) is not None]
        ratios[k] = stats(rs)
    rep['ratio_cand_over_orig'] = ratios
    rep['stageListsEqual'] = sum(1 for x, y in zip(o, c) if x['stages'] == y['stages'])
    rep['earlierStagesEqual'] = sum(1 for x, y in zip(o, c) if abs(x['earlierStages'] - y['earlierStages']) < 1e-9)
    rep['runs'] = len(o)
    rep['allFinished'] = all(x['finished'] for x in o + c)
    rep['perRun'] = [{'seed': x['seed'], 'pattern': x['pattern'], 'orig': x, 'cand': y} for x, y in zip(o, c)]
    print(json.dumps({k: rep[k] for k in ['runs', 'allFinished', 'stageListsEqual', 'earlierStagesEqual', 'cruiseKmh', 'orig_stats', 'cand_stats', 'ratio_cand_over_orig']}, indent=1))
    if a.out:
        write_json(a.out, rep)


if __name__ == '__main__':
    main()
