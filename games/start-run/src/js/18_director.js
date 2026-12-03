// ------------------------------------------------------------------
// Director v4: one vehicle per scenery, braking to a stop line, no preselection,
// rule-abiding lane changes that can be retargeted until the portal, choice locks under the portal.
// ------------------------------------------------------------------
const V_APP = 4.6;                         // approach speed after a choice (segments/s, ~4.4 m/s, a slow roll to the portal)
const ALAT = 7.2 * MU, VLAT = 8.4 * MU, JLAT = 28 * MU;   // lateral acceleration / speed / jerk limits (units); website v1.5: +20 % for a quicker move into the exit lane (v5: 6.0 / 7.0 / 24)
const SIG_T = { blink: 1.0, hand: 1.0, look: 0.7, rail: 0.45 };   // indicator: two full blinks at 1.5 Hz (on 0-0.33 s and 0.67-1.0 s) before moving
const START_STAGE = { kind: 'start', set: 'oberbaum', n: 2, chosen: null, uid: 'start' };
const DIR = { di: -2, st: START_STAGE, tr: null, vz: 0, v: 0, t: 0, title: 0, vehX: 0, vx: 0, ax: 0, camX: 0, camV: 0, camd: CAMD_CRUISE, ch: chU('car'), vstyle: 'car', prevStyle: null, swap: null, swapped: true,
  lc: null, tgtKey: null, off: 0, offV: 0, acc: 0, pTx: null, pVt: 0, blink: 0, look: 0, signal: 0, lean: 0, brake: false, waiting: false, locked: false, follow: true, skyX: 0, sway: 0, passed: false, annDone: false, stopDone: false, log: [], rec: null };
function stageVeh(di) { if (di < 0) return 'car'; const st = G.stages[di]; return st ? (SETS[st.set].vstyle || 'car') : 'car'; }
// Braking profile (phase 10.5): deceleration ramps in smoothly, peaks early ("firm first"), then falls linearly to zero,
// so the vehicle rolls out ever more gently and reaches v = 0 exactly at the stop line (no jerk, no overshoot).
// Normalised table: remaining distance x = d / (Vc * Tb) -> v / Vc.
const BRK = (() => { const N = 4000; const g = []; let I = 0; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; const v = smooth(t / 0.2) * (1 - t) / 0.8; g.push(v); I += v / N; }
  let v = 1, s = 0; const S = [0], V = [1]; for (let i = 0; i < N; i++) { const a = g[i] / I; const v1 = Math.max(0, v - a / N); s += (v + v1) / 2 / N; v = v1; S.push(s); V.push(v); }
  return { S, V, Dn: s, peak: Math.max(...g) / I }; })();
function brakeV(d, v0, Tb) { const x = d / (v0 * Tb); if (x >= BRK.Dn) return v0; if (x <= 0) return 0; const trav = BRK.Dn - x; let lo = 0, hi = BRK.S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BRK.S[m] <= trav) lo = m; else hi = m; } const f = (trav - BRK.S[lo]) / Math.max(1e-9, BRK.S[hi] - BRK.S[lo]); return v0 * lerp(BRK.V[lo], BRK.V[hi], f); }
const JERK = 30;     // longitudinal jerk limit for speeding up / slowing down outside the stop profile (segments/s^3)
function dirLoad(di, mode) {
  const st = di < 0 ? START_STAGE : G.stages[di];
  const prev = di <= 0 ? 'car' : stageVeh(di - 1);
  const tr = buildTrack(st, prev);
  Object.assign(DIR, { di, st, tr, lc: null, tgtKey: null, blink: 0, look: 0, signal: 0, lean: 0, brake: false, waiting: false, locked: st.chosen != null, passed: false, annDone: false, stopDone: false, vx: 0, ax: 0, off: 0, offV: 0, acc: 0, camV: 0, pTx: null, pVt: 0, pVg: null, lockOk: false, xOff: 0, swap: null, swapped: true, prevStyle: null, follow: true });
  if (st.chosen != null) applyExitCurve(tr, st.chosen);
  DIR.vstyle = tr.vstyle; DIR.ch = chU(DIR.vstyle);
  if (st.kind === 'start') { DIR.vz = 8 * SEG; DIR.v = 0; DIR.title = 0; DIR.vehX = tr.homeAt(8); DIR.camd = CAMD_CRUISE; }
  else if (mode === 'hold') {
    if (st.kind === 'finale') { DIR.vz = (isAnimated() ? tr.sFinStop : tr.sGate - 40) * SEG; DIR.vehX = laneC(tr, st.chosen, DIR.vz / SEG); DIR.passed = isAnimated(); DIR.camd = CAMD_CRUISE + 0.25; }
    else if (st.kind === 'street') { DIR.vz = 30 * SEG; DIR.vehX = tr.homeAt(30); DIR.camd = CAMD_CRUISE; }
    else { DIR.vz = tr.sStop * SEG; DIR.vehX = tr.homeAt(tr.sStop); DIR.camd = CAMD_STOP; DIR.waiting = true; DIR.annDone = DIR.stopDone = true; }
    DIR.v = 0; DIR.title = 0;
  } else { DIR.vz = 2 * SEG; DIR.v = tr.Vc * 0.85; DIR.title = 2.2; DIR.vehX = tr.homeAt(2); DIR.camd = CAMD_CRUISE; }
  DIR.camX = camTarget(); DIR.rec = { set: st.set, kind: st.kind, cls: tr.cls, t0: DIR.t, veh: tr.vstyle };
  updatePlate(); UI.dirty = true;
}
function dirSync(mode) { if (!G || G.phase === 'start') { dirLoad(-1); return; } dirLoad(G.cur, isAnimated() ? (mode || 'hold') : 'hold'); }
function curPick() { const st = DIR.st; if (!st || st.chosen != null) return st ? st.chosen : null; return DIR.di === G.cur ? UI.pick : null; }
// lateral target: right lane (no choice yet), the chosen exit lane, the branch centre, the gate lane in the finale
function latTarget(sf) {
  const tr = DIR.tr, st = DIR.st;
  if (st.kind === 'fork' || st.kind === 'duel') {
    if (st.chosen != null) { let c = laneC(tr, st.chosen, sf); c += chosenDrift(tr, sf); return { key: 'ch' + st.chosen, x: c }; }
    const p = curPick(); if (p != null && sf >= tr.sSplit - 4) return { key: 'p' + p, x: laneC(tr, p, sf) };
    if (p != null) { const ex = earlyX(tr, p); if (ex) return { key: 'e' + ex.side, x: ex.x }; }   // picked before the road splits: over to that side now
    return { key: 'home', x: tr.homeAt(sf) };
  }
  if (st.kind === 'finale' && sf >= tr.sSplit - 25) return { key: 'gate', x: laneC(tr, st.chosen, Math.max(sf, tr.sSplit)) };
  if (st.kind === 'street' && tr.next && sf > tr.sJoin - 30) return { key: 'home', x: lerp(tr.homeAt(sf), tr.next.home, smooth5((sf - tr.sJoin + 30) / 28)) };
  return { key: 'home', x: tr.homeAt(sf) };
}
// website v1.5 (user): an exit picked before the road splits moves the vehicle at once to that side of the current road:
// the exits left of the middle to the centre of the left half, those right of it to the centre of the right half, a middle
// exit (3 exits) stays. Data-driven exceptions: vehicles on rails or a rope (they cannot leave their track) and sceneries
// with oncoming traffic on the other track stay in lane; otherwise the move goes only as far as the road is free of
// ground-level obstacles (obstacleSpan of every item, the carriageway edges) from the start of the scenery to the split,
// and not at all when that leaves less than EARLY_MIN. Cached per track and side: { side, x } or null.
const EARLY_MIN = 1.0 * MU;
function earlyX(tr, p) {
  const n = tr.n, mid = (n - 1) / 2; const side = p < mid - 0.01 ? -1 : p > mid + 0.01 ? 1 : 0; if (!side) return null;
  tr.early = tr.early || {}; if (tr.early[side] !== undefined) return tr.early[side];
  return (tr.early[side] = earlyCalc(tr, side));
}
function earlyCalc(tr, side) {
  if (VSIG[tr.vstyle] === 'rail' || tr.cls === 'rope' || tr.cls === 'via' || (tr.onc && tr.onc.length)) return null;
  const vh = ((VEH_HW[tr.vstyle] != null ? VEH_HW[tr.vstyle] : 0.95) + 0.35) * MU;
  const s0 = SEAM + 2, s1 = Math.floor(tr.sSplit - 4); if (s1 <= s0) return null;
  let want = null, lim = side < 0 ? -1e9 : 1e9;
  for (let s = s0; s <= s1; s++) {
    const home = tr.homeAt(s); const rg = mergeRegions(regionsAt(tr, s)).find(q => home >= q[0] && home <= q[1]); if (!rg) return null;
    const hw = (rg[1] - rg[0]) / 2, c = (rg[0] + rg[1]) / 2; const w = c + side * hw / 2;   // centre of that half of the road
    want = want == null ? w : side < 0 ? Math.max(want, w) : Math.min(want, w);
    lim = side < 0 ? Math.max(lim, rg[0] + vh) : Math.min(lim, rg[1] - vh);
    for (let q = s - 1; q <= s + 1; q++) { const list = tr.segs[q]; if (!list) continue;   // the vehicle is about 4 m long: neighbours count
      for (const it of list) { if (!groundItem(it)) continue; const sp = obstacleSpan(it, tr, q); if (!sp) continue; const [a, b] = sp;
        if (side < 0 && b <= home && b + vh > lim) lim = b + vh; else if (side > 0 && a >= home && a - vh < lim) lim = a - vh; } }   // (around the home lane clearCorridor keeps the road free)
  }
  const home = tr.homeAt(s1); const x = side < 0 ? Math.max(want, lim) : Math.min(want, lim);
  if ((x - home) * side < EARLY_MIN) return null;
  return { side, x };
}
function camTarget() {
  const tr = DIR.tr, st = DIR.st; if (!tr) return 0; const sf = DIR.vz / SEG;
  if ((st.kind === 'fork' || st.kind === 'duel') && sf > tr.sAnn) { const w = smooth((sf - tr.sAnn) / (tr.sStop - tr.sAnn)) * (1 - smooth((sf - tr.sPortal + 1) / 7)); const lim = DIR.vehX - Math.sign(DIR.vehX) * Math.min(Math.abs(DIR.vehX) * 0.88, 0.42 * ROADW); return lerp(DIR.vehX, lim, w); }
  return DIR.vehX;
}
function dirUpdate(dt) { const n = Math.max(1, Math.ceil(dt / (1 / 90) - 1e-6)); for (let i = 0; i < n; i++) dirStep(dt / n); }   // long frames are split, so nothing is skipped (portal, stop line)
function dirStep(dt) {
  DIR.t += dt; if (DIR.title > 0) DIR.title -= dt;
  if (G && G.phase === 'finale') { if (DIR.tFlag == null) DIR.tFlag = DIR.t - dt; } else DIR.tFlag = null;   // the last question is answered: the antenna flag goes up
  const st = DIR.st, tr = DIR.tr; if (!st || st.kind === 'start') { DIR.vehX = tr ? tr.homeAt(8) : 0; DIR.camX = DIR.vehX; return; }
  let sf = DIR.vz / SEG; const Vc = tr.Vc; const pick = curPick();
  // vehicle change at the seam (short staging: the old vehicle sinks and fades, the new one rises)
  if (!DIR.swapped && sf >= SWAP_S) { DIR.swapped = true; DIR.prevStyle = DIR.vstyle; DIR.vstyle = tr.vstyle; DIR.swap = 0; DIR.lc = null; DIR.tgtKey = null; }
  if (DIR.swap != null) { DIR.swap += dt / 0.25; if (DIR.swap >= 1) { DIR.swap = null; DIR.prevStyle = null; } }
  DIR.ch += (chU(DIR.vstyle) - DIR.ch) * Math.min(1, dt * 2.2);
  DIR.sway = (DIR.vstyle === 'boat' || DIR.vstyle === 'ferry') ? Math.sin(DIR.t * 1.6) * (DIR.vstyle === 'ferry' ? 1.2 : 0.9) : 0;
  // ---- longitudinal ----
  let vT = Vc, aUp = DIR.v < 6 ? TIMING.accLow : 9, aDn = 14, prof = null; DIR.waiting = false;
  const behind = DIR.di >= 0 && G.stages.slice(DIR.di + 1, G.cur).some(q => q.kind === 'fork' || q.kind === 'duel');   /* only real catch-up (back / jump), not a street stage between two forks */
  if (behind) vT = Vc * 2.5;
  if ((st.kind === 'fork' || st.kind === 'duel') && st.chosen == null) {
    const d = tr.sStop - sf; const vProf = brakeV(d, Vc, tr.Tb);
    if (!DIR.annDone && sf >= tr.sAnn) { DIR.annDone = true; DIR.rec.tAnn = DIR.t; if (DIR.di === G.cur) announce(exitAheadText(st)); }
    if (pick == null) { if (vProf < DIR.v + 1e-9 || d < tr.Db) prof = Math.min(vProf, Math.max(DIR.v, 0)); }
    else {
      // a choice is made: no stop at the line. Keep rolling at cruise speed; ease off only as much as the lane change needs.
      vT = Vc; aUp = DIR.v < 6 ? TIMING.accLow : 6;
      { const dP = tr.sPortal - sf, w = Vc * TIMING.exitT; vT = Math.min(vT, Vc * lerp(1, TIMING.exitV, smooth((w - dP) / w))); }   // v5.2: ease off to exit speed on the way to the portal
      // the choice may lock once the vehicle is inside its exit lane (the rest of the move finishes on the branch, still on that lane)
      const allow = Math.max(0, tr.laneHW - ((VEH_HW[DIR.vstyle] != null ? VEH_HW[DIR.vstyle] : 0.95) + 0.3) * MU);
      const inLane = DIR.lc ? (DIR.lc.phase === 'move' && Math.abs(latTarget(sf).x - DIR.vehX) < allow) : DIR.follow;
      const ready = (laneReady() || inLane) && latTarget(sf).key === DIR.tgtKey; const hp = tr.sLock - 0.4; DIR.lockOk = ready;   // a choice that just changed is never 'ready'
      if (!ready) { const dh = hp - sf;
        let tRem = 0.25; const sgT = SIG_T[VSIG[DIR.vstyle] || 'blink'] || 1.0; if (DIR.lc && DIR.lc.phase === 'sig') tRem += Math.max(0, sgT - DIR.lc.t);
        const eL = Math.max(0, Math.abs(latTarget(Math.max(sf, hp)).x - DIR.vehX) - allow) / MU; tRem += lcTime(eL);
        if (dh > 0) vT = Math.min(vT, Math.max(3, dh / tRem));
        const vg = dh <= 0 ? 0 : Math.sqrt(2 * 9 * Math.max(0, dh - 0.2)); vT = Math.min(vT, vg); if (DIR.v > vg + 0.05) prof = Math.min(DIR.v, Math.max(vg, DIR.v - 16 * dt)); }   // safety net only: never pass the portal mid-manoeuvre
      if (ready) { const cc = curveCap(sf, 2.4); if (cc < vT) { vT = cc; if (prof != null) prof = Math.min(prof, Math.max(cc, DIR.v - 6 / 60)); } }
      if (ready && sf >= hp) { lockChoice(pick); }   // locks before the portal as soon as the vehicle is in its exit lane
    }
  } else if ((st.kind === 'fork' || st.kind === 'duel') && st.chosen != null && !behind) {
    // after the portal the branch bends away: keep the speed low enough that the bend stays a calm curve (lateral accel <= ~7 m/s2)
    vT = Math.min(vT, curveCap(sf, V_APP));
    if (sf < tr.sJoin && (DIR.lockV || 0) > TIMING.exitV * 0.8) vT = Math.min(vT, Vc * lerp(TIMING.exitV, 1, smooth((sf - tr.sPortal) / Math.max(8, (tr.sJoin - tr.sPortal) * TIMING.exitRamp))));   // v5.2: exit speed under the portal, back to cruise over the branch (website v1.5: over its first exitRamp share)
  } else if (st.kind === 'finale') {
    const dS = Math.min(Vc * TIMING.finSlow * TIMING.finScale, tr.sGate - 30), vg = tr.tor ? 0.3 : 0.42;   // v5 Tor: through the passage at a calm speed, the car stops just beyond it; v5.4: slowing starts on Unter den Linden
    const d = tr.sGate - sf; if (d > dS) vT = Vc; else if (d > 0) vT = lerp(vg * Vc, Vc, smooth(d / dS));
    else { const d2 = tr.sFinStop - sf; const v0 = vg * Vc; prof = Math.min(DIR.v, brakeV(d2, v0, (tr.sFinStop - tr.sGate) / (v0 * BRK.Dn))); if (!DIR.passed) { DIR.passed = true; DIR.rec.tGate = DIR.t; if (DIR.di === G.cur) reveal(); } }
  }
  // v5.2: arrive in the next scenery at its own cruise speed (a fast vehicle no longer shortens the next, slower scene)
  if (tr.next && prof == null && tr.next.tr.Vc < Vc) { const dJ = tr.next.J - sf, w = Vc * 1.6; if (dJ < w) vT = Math.min(vT, lerp(tr.next.tr.Vc, Vc, smooth(dJ / w))); }
  if (prof != null) {            // exact, position-based stop profile
    const v1 = prof; DIR.acc = dt > 0 ? (v1 - DIR.v) / dt : 0; DIR.v = v1;
  } else {                       // jerk-limited speed changes
    const aDes = clamp((vT - DIR.v) * 2.2, -aDn, aUp); DIR.acc = (DIR.acc || 0) + clamp(aDes - (DIR.acc || 0), -JERK * dt, JERK * dt); DIR.v = Math.max(0, DIR.v + DIR.acc * dt);
    if (DIR.v === 0 && DIR.acc < 0) DIR.acc = 0;
  }
  DIR.brake = DIR.acc < -0.6 || (DIR.v < 0.05 && st.kind !== 'start');
  DIR.vz += DIR.v * SEG * dt;
  if ((st.kind === 'fork' || st.kind === 'duel') && st.chosen == null && pick != null && !DIR.lockOk && DIR.vz > (tr.sLock - 0.4) * SEG) { DIR.vz = Math.max((tr.sLock - 0.4) * SEG, DIR.vz - DIR.v * SEG * dt); DIR.v = 0; DIR.acc = 0; }   // never past the portal mid-manoeuvre: wait where we are until the lane change is done   // last resort: wait at the hold point until the lane change is done
  if ((st.kind === 'fork' || st.kind === 'duel') && st.chosen == null && pick == null && DIR.vz >= tr.sStop * SEG - 1e-6) { DIR.vz = tr.sStop * SEG; DIR.v = 0; DIR.acc = 0; DIR.waiting = true; if (!DIR.stopDone) { DIR.stopDone = true; DIR.rec.tStop = DIR.t; if (DIR.di === G.cur) announce(`Stopped at the line. Pick an exit, 1 to ${st.n}.`); } }
  if (st.kind === 'finale' && DIR.vz > tr.sFinStop * SEG) { DIR.vz = tr.sFinStop * SEG; DIR.v = 0; DIR.acc = 0; }
  if (st.kind === 'finale' && DIR.passed && DIR.v === 0 && DIR.rec.tHalt == null) DIR.rec.tHalt = DIR.t;   // the antenna flag goes down from here
  sf = DIR.vz / SEG;
  // ---- lateral: indicator, shoulder check, eased move with limited acceleration; retarget without snapping ----
  const ds = Math.max(0.02, DIR.v * 0.016); const T = latTarget(sf), T2 = latTarget(sf + ds);
  const vTl = DIR.v > 0.001 ? (T2.key === T.key ? (T2.x - T.x) / ds * DIR.v : (DIR.pVt || 0)) : 0;   // at a target switch keep the last lane velocity   // lateral velocity of the lane centre (units/s)
  const sig = VSIG[DIR.vstyle] || 'blink';
  if (T.key !== DIR.tgtKey) {
    const dx = T.x - DIR.vehX; const side = Math.sign(dx) || 1;
    if (Math.abs(dx) > 0.2 * MU) {
      if (DIR.lc && DIR.lc.phase === 'move') { if (DIR.lc.side !== side && Math.abs(dx) > LC_FLIP) { DIR.lc.side = side; DIR.lc.t = 0; DIR.lc.re = 0.45; } }   // change of mind mid-manoeuvre: indicator flips, a quick look, the move is retargeted smoothly
      // (a target that is only a settling correction away, e.g. the pick turning into the locked choice under the portal, keeps the move as it is)
      else if (DIR.lc && DIR.lc.phase === 'sig') DIR.lc.side = side;
      else if (DIR.tgtKey && DIR.tgtKey[0] === 'e' && +DIR.tgtKey.slice(1) === side) DIR.lc = { phase: 'move', t: 0, tm: 0, side, from: DIR.tgtKey };   // on from the early side position into the exit lane: already signalled that way
      else DIR.lc = { phase: 'sig', t: 0, side, from: DIR.tgtKey };
      if (DIR.follow) { DIR.follow = false; DIR.vx = (DIR.pVt || 0) + DIR.offV; DIR.ax = 0; DIR.off = 0; DIR.offV = 0; DIR.pVg = null; }   // leave the old lane with the old lane's motion, not the new one's
    } else if (DIR.follow && DIR.pTx != null) { DIR.off += (DIR.pTx + vTl * dt) - T.x; DIR.offV += (DIR.pVt || 0) - vTl; }   // small target change: keep position and lateral velocity continuous   // a small target shift: ease into it instead of snapping
    DIR.tgtKey = T.key;
  }
  let xGoal = T.x, vGoal = vTl;
  if (DIR.lc) {
    const L = DIR.lc; L.t += dt; const need = SIG_T[sig] || 1.4;
    if (L.phase === 'sig') {   // while indicating, keep following the lane we are still in (a station track or widening lane keeps moving)
      const fx = keyX(L.from, sf); if (fx != null) { const fx2 = keyX(L.from, sf + ds); xGoal = fx; vGoal = DIR.v > 0.001 && fx2 != null ? (fx2 - fx) / ds * DIR.v : 0; }
      else { xGoal = DIR.vehX + Math.sign(DIR.vx) * DIR.vx * DIR.vx / (2 * ALAT * 0.8); vGoal = 0; }
      if (L.t >= need) { L.phase = 'move'; L.tm = 0; } }
    else { L.tm = (L.tm || 0) + dt; if (L.re > 0) L.re -= dt; }
    { const rg = regionsAt(DIR.tr, sf); let lo = 1e9, hi = -1e9; rg.forEach(q => { lo = Math.min(lo, q.c - q.hw); hi = Math.max(hi, q.c + q.hw); }); xGoal = clamp(xGoal, lo + 0.9 * MU, hi - 0.9 * MU); }
    // the indicator shows only where the vehicle is really going: while signalling, then during the move as long as the
    // lane lies on the indicated side and the vehicle is not sliding the other way; off once it is in the lane
    const eI = xGoal - DIR.vehX, on = L.phase === 'sig' || (Math.sign(eI) === L.side && Math.abs(eI) > LC_INLANE && L.side * (DIR.vx - vGoal) > -0.3 * MU);
    DIR.blink = (sig === 'blink') && on && Math.floor(L.t * 3) % 2 === 0 ? L.side : 0;
    DIR.signal = sig === 'hand' && L.phase === 'sig' ? L.side : 0;
    DIR.look = (sig !== 'rail' && ((L.phase === 'sig' && L.t >= need - 0.62 && L.t < need - 0.18) || (L.re > 0 && L.re < 0.42))) ? L.side : 0;
  } else { DIR.blink = 0; DIR.signal = 0; DIR.look = 0; }
  if (DIR.follow) {   // exactly on the lane / branch centre; a small offset left by a finished lane change decays smoothly (C1)
    const w = 4.5; DIR.offV += (-w * w * DIR.off - 2 * w * DIR.offV) * dt; DIR.off += DIR.offV * dt; if (Math.abs(DIR.off) < 0.02 && Math.abs(DIR.offV) < 0.3) { DIR.off = 0; DIR.offV = 0; }
    DIR.vehX = T.x + DIR.off; DIR.vx = vTl + DIR.offV; DIR.ax = 0;
  } else {
    // the ease-in looks ahead by the controller's lag (LC_LEAD s of the current closing speed), so the vehicle settles into the lane without overshooting it
    const e = xGoal - DIR.vehX; const eLead = Math.max(0, Math.abs(e) - Math.max(0, Math.sign(e) * (DIR.vx - vGoal)) * LC_LEAD);
    const vDes = clamp(vGoal + Math.sign(e) * Math.min(VLAT, Math.sqrt(2 * ALAT * LC_EASE * eLead)), -VLAT, VLAT);
    const aDes = clamp((vDes - DIR.vx) / 0.25, -ALAT, ALAT); DIR.ax += clamp(aDes - DIR.ax, -JLAT * dt, JLAT * dt); DIR.ax = clamp(DIR.ax, -ALAT, ALAT);
    const aT = (DIR.pVg != null && dt > 0) ? clamp((vGoal - DIR.pVg) / dt, -14 * MU, 14 * MU) : 0; DIR.pVg = vGoal;   // the lane itself bends (branch, widening): follow it, the limits apply to the manoeuvre on top
    DIR.vx += (DIR.ax + aT) * dt;
    { // v5: near the edge of the carriageway the outward lateral speed is capped so the vehicle can always stop within ALAT (no hard stop at the guard below)
      const vhE = ((VEH_HW[DIR.vstyle] != null ? VEH_HW[DIR.vstyle] : 0.95) + 0.3) * MU; const mr = mergeRegions(regionsAt(DIR.tr, sf)); const q = mr.find(r => DIR.vehX >= r[0] && DIR.vehX <= r[1]);
      if (q && DIR.tr.cls !== 'rope' && st.kind !== 'start') { const room = DIR.vx < 0 ? DIR.vehX - (q[0] + vhE) : (q[1] - vhE) - DIR.vehX; const vmax = Math.sqrt(2 * ALAT * 0.9 * Math.max(0, room)); if (Math.abs(DIR.vx) > vmax) { DIR.vx = Math.sign(DIR.vx) * vmax; DIR.ax = 0; } } }
    DIR.vehX += DIR.vx * dt;
    if (DIR.lc && DIR.lc.phase === 'move' && Math.abs(T.x - DIR.vehX) < 0.15 * MU && Math.abs(DIR.vx - vTl) < 0.45 * MU) { DIR.lc = null; DIR.follow = true; DIR.off = DIR.vehX - T.x; DIR.offV = DIR.vx - vTl; DIR.ax = 0; }
  }
  { // last-resort guard: the vehicle never leaves the carriageway, whatever the input (it stops sliding at the edge)
    const rg = regionsAt(DIR.tr, sf); const vh = ((VEH_HW[DIR.vstyle] != null ? VEH_HW[DIR.vstyle] : 0.95) + 0.3) * MU; let best = null;
    for (const q of mergeRegions(rg)) { const lo = q[0] + vh, hi = q[1] - vh; const x = lo > hi ? (q[0] + q[1]) / 2 : clamp(DIR.vehX, lo, hi); if (best === null || Math.abs(x - DIR.vehX) < Math.abs(best - DIR.vehX)) best = x; }
    if (best != null && Math.abs(best - DIR.vehX) > 1e-6 && DIR.tr.cls !== 'rope' && st.kind !== 'start') { if (DIR.follow) DIR.off += best - DIR.vehX; else { DIR.vx = Math.sign(best - DIR.vehX) === Math.sign(DIR.vx) ? DIR.vx : 0; DIR.ax = 0; } DIR.vehX = best; } }
  DIR.lean = clamp((DIR.vx - vTl) / (2.2 * MU), -1, 1); DIR.pTx = T.x; DIR.pVt = vTl;
  // ---- camera: damped follow (critically damped spring), focal length eases between cruise and the stop line ----
  const camT = camTarget(); const w0 = 3.2; DIR.camV += (w0 * w0 * (camT - DIR.camX) - 2 * w0 * DIR.camV) * dt; DIR.camX += DIR.camV * dt;
  let cdT = CAMD_CRUISE; if ((st.kind === 'fork' || st.kind === 'duel') && sf > tr.sAnn) cdT = lerp(CAMD_CRUISE, CAMD_STOP, smooth((sf - tr.sAnn) / (tr.sStop - tr.sAnn)) * (1 - smooth((sf - tr.sPortal) / 16)));
  if (st.kind === 'finale') cdT = lerp(CAMD_CRUISE, CAMD_CRUISE + 0.25, smooth((sf - tr.sGate + 60) / 50));
  DIR.camd += (cdT - DIR.camd) * Math.min(1, dt * 1.6);
  DIR.skyX += (tr.curve[Math.floor(sf)] || 0) * DIR.v * dt * 1.1 + DIR.camV * dt * 0.012;
  if (tr.tor) { const tgt = 30 + 480 * Math.round((DIR.skyX - 30) / 480); DIR.skyX += (tgt - DIR.skyX) * Math.min(1, dt * 0.9); }   /* finale: the Siegessaeule stands on the axis behind the gate */
  // ---- the next stage joins at the end of the chosen branch ----
  if (!tr.next && st.chosen != null && st.kind !== 'finale' && G.stages[DIR.di + 1]) {
    const ntr = buildTrack(G.stages[DIR.di + 1], tr.vstyle); const J = tr.sJoin;
    tr.next = { tr: ntr, J, X: st.kind === 'street' ? 0 : branchC(tr, st.chosen, J), home: ntr.homeAt(0), t0: DIR.t }; tr.nextHW = ntr.seamHW;
  }
  if (!tr.next && st.kind === 'street' && G.stages[DIR.di + 1]) { const ntr = buildTrack(G.stages[DIR.di + 1], tr.vstyle); tr.next = { tr: ntr, J: tr.sJoin, X: 0, home: ntr.homeAt(0), t0: DIR.t }; }
  if (tr.next && DIR.vz >= tr.next.J * SEG) dirSwitch();
}
// speed at which the lane / branch ahead stays a calm curve (lateral accel <= ~7 m/s2), with room to slow down for it
function curveCap(sf, vMin, aLat) {
  // only along the current target path (a switch to another lane is a lane change, not a curve)
  const key = latTarget(sf).key; let vCap = 1e9;
  for (let q = 0; q <= 44; q += 2) { const s0 = sf + q, h = 1.5; const A = latTarget(s0 - h), B = latTarget(s0), C2 = latTarget(s0 + h); if (A.key !== key || B.key !== key || C2.key !== key) break;
    const k = Math.abs(C2.x - 2 * B.x + A.x) / (h * h); if (k > 1e-6) vCap = Math.min(vCap, Math.sqrt(Math.max(vMin, Math.sqrt((aLat || 14) * MU / k)) ** 2 + 2 * 5 * q)); }
  return vCap;
}
// time for a lateral move of e metres with the lateral controller (accelerate at ALAT, ease in at LC_EASE * ALAT)
const LC_EASE = 0.7;   // website v1.5: 0.5 -> 0.7, a quicker settle into the exit lane
const LC_LEAD = 0.15, LC_FLIP = 0.6 * MU, LC_INLANE = 0.3 * MU;   // look-ahead of the lateral controller (s); smallest retarget that flips the indicator; "in the lane" for the indicator
function lcTime(e) { if (e < 0.05) return 0; const a1 = ALAT / MU, a2 = LC_EASE * ALAT / MU, vl = VLAT / MU; let v = Math.sqrt(2 * e / (1 / a1 + 1 / a2)); if (v <= vl) return v / a1 + v / a2 + 0.25; return vl / a1 + vl / a2 + (e - vl * vl / 2 * (1 / a1 + 1 / a2)) / vl + 0.25; }
// lateral position of a target key at segment sf (the lane the vehicle is leaving), null if unknown
function keyX(key, sf) { const tr = DIR.tr, st = DIR.st; if (!key || !tr) return null; if (key === 'home') return tr.homeAt(sf); const m = /^p(\d+)$/.exec(key); if (m && st && (st.kind === 'fork' || st.kind === 'duel')) return laneC(tr, +m[1], sf); const e = /^e(-?1)$/.exec(key); if (e && tr.early && tr.early[+e[1]]) return tr.early[+e[1]].x; return null; }
// drivable intervals: branches that are still only a painted line apart (gap < 0.8 m, right after the portal) count as one surface
function mergeRegions(rg) { const iv = rg.map(q => [q.c - q.hw, q.c + q.hw]).sort((a, b) => a[0] - b[0]); const out = []; for (const v of iv) { const l = out[out.length - 1]; if (l && v[0] - l[1] < 0.8 * MU) l[1] = Math.max(l[1], v[1]); else out.push(v.slice()); } return out; }
function laneReady() { return !DIR.lc && DIR.follow; }
function lockChoice(lane) {
  DIR.locked = true; DIR.rec.tLock = DIR.t; DIR.rec.lane = lane; DIR.lockV = DIR.v / Math.max(1e-6, DIR.tr.Vc);
  choose(lane);
}
function dirSwitch() {
  const nx = DIR.tr.next; DIR.log.push(DIR.rec); nx.tr.prevSd = DIR.tr.sd;   // the old scene keeps fading out over the first metres of the new one
  DIR.vz -= nx.J * SEG; DIR.vehX -= nx.X; DIR.camX -= nx.X; DIR.xOff = (DIR.xOff || 0) + nx.X; if (DIR.pTx != null) DIR.pTx -= nx.X; DIR.di += 1; DIR.st = G.stages[DIR.di] || nx.tr.st; DIR.tr = nx.tr; nx.tr.st = DIR.st;
  DIR.passed = false; DIR.title = 1.8; DIR.annDone = false; DIR.stopDone = false; DIR.locked = DIR.st.chosen != null; DIR.swapped = false; DIR.tgtKey = null; DIR.lc = null; DIR.follow = true; DIR.off = 0; DIR.offV = 0; DIR.pVg = null;
  DIR.rec = { set: DIR.st.set, kind: DIR.st.kind, cls: DIR.tr.cls, t0: DIR.t, veh: DIR.tr.vstyle, prev: DIR.vstyle };
  if (DIR.st.chosen != null) applyExitCurve(DIR.tr, DIR.st.chosen); updatePlate();
}
function exitAheadText(st) { const sg = stageSign(st); return `Exit ahead: ${sg.title}. ${st.n} exits: ${st.dests.map((d, i) => `${i + 1} to ${SETS[d].name}${SETS[d].veh !== 'car' ? ' by ' + VEH[destVeh(d)].n.toLowerCase() : ''}`).join(', ')}.`; }
function torFin() { return settings.finale === 'linden_finale'; }
function stageTitle(st) { if (st.kind === 'fork') return `CROSSROAD ${st.k + 1}/${forkList().length}`; if (st.kind === 'duel') return 'TIEBREAK'; if (st.kind === 'finale') return 'YOUR PATH INTO START'; if (st.kind === 'street') return SETS[st.set].name; return ''; }
function driveView() {
  const st = DIR.st; const fin = st.kind === 'finale';
  return { st, tr: DIR.tr, camZ: DIR.vz - playerZ(DIR.camd, DIR.ch), camX: DIR.camX, camd: DIR.camd, ch: DIR.ch, vehX: DIR.vehX, t: DIR.t, v: DIR.v, pick: curPick(), chosen: st.chosen,
    codriver: fin && DIR.passed ? st.co : null, title: DIR.title, titleText: stageTitle(st), sub: SETS[st.set].name.toUpperCase().slice(0, 22), paused: UI.paused && settings.motion,
    attract: st.kind === 'start', frozen: !settings.motion, fire: fin && (DIR.passed || !isAnimated()), fireCols: fin ? [D[IDS[st.chosen]].color, D[st.co].color, C.cyan] : null, skyX: DIR.skyX, brake: DIR.brake,
    nxA: DIR.tr && DIR.tr.next && DIR.tr.next.t0 != null ? clamp((DIR.t - DIR.tr.next.t0) / 0.6, 0, 1) : 1,   /* v5: the next scenery fades in where it is attached, nothing pops */
    sway: DIR.sway, vstyle: DIR.vstyle, prevStyle: DIR.prevStyle, swap: DIR.swap, blink: DIR.blink, look: DIR.look, signal: DIR.signal, lean: DIR.lean, waiting: DIR.waiting && DIR.di === G.cur && curPick() == null,
    ant: antennaShare(fin) };
}
// antenna flag: up (0.3 s) the moment the last question of the run is answered (crossroad 5, the tiebreak or a skip to the
// conclusion: G.phase turns 'finale'), up all the way to the gate, down (0.5 s) once the car stands there.
// Reduced motion: shown without animation while the run heads for the gate.
const ANT_UP = 0.3, ANT_DOWN = 0.5;
function antennaShare(fin) {
  if (!G || G.phase !== 'finale' || !DIR.rec) return 0;
  const halt = fin ? DIR.rec.tHalt : null;
  if (!isAnimated()) return halt != null ? 0 : 1;
  if (DIR.tFlag == null) return 0;
  if (halt != null && halt <= DIR.tFlag) return 0;   // loaded standing at the gate (undo, sync): no flag at all
  const up = smooth(clamp((DIR.t - DIR.tFlag) / ANT_UP, 0, 1)), down = halt != null ? smooth(clamp((DIR.t - halt) / ANT_DOWN, 0, 1)) : 0;
  return up * (1 - down);
}

function mapModel() {
  const F = forkList().length; const st = G.stages[G.cur]; let sub = G.phase === 'start' ? 'PRESS 1 TO START' : '';
  if (st && st.kind === 'fork') sub = `FORK ${st.k + 1}/${F} ${FORK[st.fid].sign}`;
  if (st && st.kind === 'duel') sub = 'BONUS FORK';
  let sub2 = '';
  const short = id => D[id].name.toUpperCase().replace('OPERATIONS & DIGITAL', 'OPS & DIGITAL');
  if (st && st.kind === 'finale') { sub = 'GATE: ' + short(G.result.r1); sub2 = 'CO-DRIVER: ' + short(G.result.r2); }
  return { t: UI.mapT, stages: G.stages, cur: G.cur, F, hl: UI.pick, result: G.phase === 'finale' ? G.result : null, frozen: !settings.motion, paused: UI.paused && settings.motion, head: 'BERLIN BY NIGHT', sub, sub2 };
}

