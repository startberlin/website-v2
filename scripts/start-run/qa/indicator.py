#!/usr/bin/env python3
"""Indicator check: the turn signal always points where the vehicle actually moves.

    python indicator.py <build.html> [-n 40] [--patterns first,last,cycle,alt,rand] [--skips 3,4] [--out indicator.json]

Drives runs frame by frame (TEST.manual, 1/60 s) through every crossroad, tiebreak and the Brandenburger Tor
approach, with the exit picked at the stop line, at the exit announcement and early (right after the scenery begins),
plus runs that skip to the conclusion. Every frame with the indicator (or hand signal) on is checked against the
lateral target and motion of the vehicle:
  wrongSide   the indicator points away from the lane the vehicle is heading for (more than 0.25 m off) and the
              vehicle is not moving the indicated way either
  overshoot   (info only) past the lane centre while still moving the indicated way
  wrongMove   the vehicle moves sideways against the indicator (more than 0.3 m/s, after the lane change began)
  idleBlink   the indicator is on although the vehicle is already in its lane and not moving sideways, outside the
              signalling phase (a blink left over after the move)
Counts are per stage kind (fork, duel, finale) and per gate passage in the finale.
The same runs check the antenna flag: on every frame with the flag raised the car must show the icon of the final gate
(G.result.r1, after any tiebreak or skip to the conclusion), and every 20th such frame is painted to confirm the drawn
icon (__K4.PLAYER_AT.flag). A run fails if the flag never rose or ever showed another department.
"""
import argparse
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import launch, open_game, write_json  # noqa: E402

CHECK_JS = r"""
(args) => {
  const [seed, pattern, when, skipAt] = args;
  const K = window.__K4, Q = window.__QA, D = K.DIR, SEG = 200, MU = 208;
  Q.reset(seed); Q.start(); const pick = Q.lanePicker(pattern, seed);
  const out = { seed, pattern, when, skipAt, frames: 0, signalFrames: {}, wrongSide: {}, wrongMove: {}, idleBlink: {}, overshoot: {}, examples: [], gate: null, finished: false, flagFrames: 0, flagPainted: 0 };
  const flagSeen = {}, paintSeen = {};
  const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
  let f = 0; const MAXF = 60 * 900;
  while (f < MAXF) {
    const G = K.G; const st = G.stages[G.cur];
    if (st && D.di === G.cur && (st.kind === 'fork' || st.kind === 'duel') && st.chosen == null && K.UI.pick == null) {
      const tr = D.tr, sf = D.vz / SEG;
      const ready = when === 'ann' ? (tr.sAnn < 1e8 && sf >= tr.sAnn) : when === 'early' ? sf >= 14 : D.waiting;
      if (ready) {
        if (skipAt != null && st.kind === 'fork' && st.k === skipAt) K.skipToConclusion();
        else K.pickLane(pick(st.n));
      }
    }
    if (D.st && D.st.kind === 'finale' && D.passed && D.v === 0) { out.finished = true; break; }
    K.dirUpdate(1 / 60); f++;
    // antenna flag: what the car shows while the flag is up (every frame) and what is really painted (every 20th frame)
    const cs = K.crewState(K.driveView());
    if (cs.ant > 0) { out.flagFrames++; flagSeen[cs.flag] = (flagSeen[cs.flag] || 0) + 1;
      if (f % 20 === 0) { K.paint(); const P = K.PLAYER_AT;   // only the two cars carry the antenna (trucks, boats ... have none)
        if (P.vstyle === 'car' || P.vstyle === 'sports') { out.flagPainted++; paintSeen[P.flag] = (paintSeen[P.flag] || 0) + 1; } } }
    const s = D.st; if (!s || s.kind === 'start' || s.kind === 'street') continue;
    const side = D.blink || D.signal; if (!side) continue;
    const key = s.kind === 'finale' ? 'finale' : s.kind; inc(out.signalFrames, key);
    const sf = D.vz / SEG; const T = K.latTarget(sf); const e = (T.x - D.vehX) / MU; const vx = D.vx / MU;
    const lc = D.lc; const phase = lc ? lc.phase : null;
    let bad = null;
    if (Math.abs(e) > 0.25 && Math.sign(e) !== side && side * vx <= 0.3) bad = 'wrongSide';
    else if (phase === 'move' && side * vx < -0.3 && Math.abs(e) > 0.25) bad = 'wrongMove';
    else if (phase !== 'sig' && Math.abs(e) <= 0.25 && Math.abs(vx) < 0.3) bad = 'idleBlink';
    else if (Math.abs(e) > 0.25 && Math.sign(e) !== side) inc(out.overshoot, key);   // still moving the indicated way, just past the lane centre (info only)
    if (bad) { inc(out[bad], key); const tag = bad + s.kind; if (!out.examples.some(x => x.tag === tag)) out.examples.push({ tag, bad, kind: s.kind, set: s.set, veh: D.vstyle, sf: +sf.toFixed(1), side, e: +e.toFixed(2), vx: +vx.toFixed(2), phase, key: T.key, chosen: s.chosen }); }
  }
  out.frames = f; out.gate = K.G.result && K.G.result.r1; out.co = K.G.result && K.G.result.r2; out.duels = K.G.duels;
  // every frame with the flag up must show the final gate's icon, and the flag must have been up and painted
  out.flagWrong = Object.entries(flagSeen).filter(([d]) => d !== out.gate).reduce((a, [, n]) => a + n, 0)
    + Object.entries(paintSeen).filter(([d]) => d !== out.gate).reduce((a, [, n]) => a + n, 0);
  out.flagSeen = flagSeen; out.paintSeen = paintSeen; out.flagOk = out.flagFrames > 0 && out.flagPainted > 0 && out.flagWrong === 0;
  return out;
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('build')
    ap.add_argument('-n', type=int, default=40)
    ap.add_argument('--patterns', default='first,last,cycle,alt,rand')
    ap.add_argument('--whens', default='stop,ann,early')
    ap.add_argument('--skips', default='3,4')
    ap.add_argument('--browser', default='chromium')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()
    runs = []
    with sync_playwright() as p:
        br = launch(p, a.browser)
        ctx, pg = open_game(br, a.build)
        cases = [(s, pat, w, None) for w in a.whens.split(',') for pat in a.patterns.split(',') for s in range(1, a.n + 1)]
        cases += [(s, 'rand', 'stop', int(k)) for k in a.skips.split(',') if k for s in range(1, a.n + 1)]
        for c in cases:
            runs.append(pg.evaluate(CHECK_JS, list(c)))
        errs = list(pg.qa_errors)
        ctx.close()
        br.close()
    tot = {k: {} for k in ['signalFrames', 'wrongSide', 'wrongMove', 'idleBlink', 'overshoot']}
    for r in runs:
        for k in tot:
            for kk, v in r[k].items():
                tot[k][kk] = tot[k].get(kk, 0) + v
    badRuns = [r for r in runs if r['wrongSide'] or r['wrongMove'] or r['idleBlink']]
    pairs = sorted({(r['gate'], r['co']) for r in runs})
    rep = {'runs': len(runs), 'finished': sum(r['finished'] for r in runs), 'withTiebreak': sum(1 for r in runs if r['duels']), 'gateCoPairs': len(pairs),
           'gates': sorted({r['gate'] for r in runs if r['gate']}), 'totals': tot, 'runsWithIssues': len(badRuns),
           'runsWithIssuesByKind': {k: sum(1 for r in runs if r['wrongSide'].get(k) or r['wrongMove'].get(k) or r['idleBlink'].get(k)) for k in ['fork', 'duel', 'finale']},
           'examples': list({x['tag']: x for r in badRuns for x in r['examples']}.values()), 'errors': errs[:5]}
    flagBad = [r for r in runs if not r['flagOk']]
    rep['flag'] = {'runsOk': len(runs) - len(flagBad), 'framesUp': sum(r['flagFrames'] for r in runs), 'framesPainted': sum(r['flagPainted'] for r in runs),
                   'wrongFrames': sum(r['flagWrong'] for r in runs), 'withTiebreakOk': sum(1 for r in runs if r['duels'] and r['flagOk']),
                   'skipsOk': sum(1 for r in runs if r['skipAt'] is not None and r['flagOk']), 'gates': sorted({r['gate'] for r in runs if r['flagOk']}),
                   'bad': [{k: r[k] for k in ('seed', 'pattern', 'when', 'skipAt', 'gate', 'flagSeen', 'paintSeen', 'flagFrames', 'flagPainted')} for r in flagBad[:5]]}
    print(json.dumps(rep, indent=1))
    if a.out:
        write_json(a.out, {'summary': rep, 'runs': runs})
    sys.exit(1 if badRuns or flagBad or errs or rep['finished'] < len(runs) else 0)


if __name__ == '__main__':
    main()
