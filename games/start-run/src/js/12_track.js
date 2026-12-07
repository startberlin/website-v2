// ==================================================================
// v4 track: one vehicle per scenery, the fork in the vehicle's own world
// Stage layout (segments, vehicle-rear coordinates):
//   0..SEAM      seam piece (bridge, station, jetty, ramp ...) where the vehicle changes
//   sAnn         announcement: braking starts, the in-world advance sign stands ahead
//   sStop        stop line (the vehicle waits here until the player acts)
//   sPortal      portal / signal bridge / signpost with one board per exit; the choice locks under it
//   sJoin        end of the chosen branch, the next stage starts
// ==================================================================
const SEAM = 10, SWAP_S = 1.2;   // the vehicle changes right where the new scenery begins (under the seam gate), never inside a scenery
// v5: a rail bridge crosses the street / river only where one really does (it was in nearly every scenery before)
const RAIL_SETS = new Set(['hackesche', 'holzmarkt', 'warschauer', 'savigny', 'kotti', 'nollendorf', 'gleisdreieck_duel', 'kanal', 'lights_museum', 'wedding', 'moabit', 'schoeneweide', 'sonnenallee']);
const TRAM_SETS = new Set(['alex', 'kastanie', 'hackesche', 'oberholz', 'moabit', 'torstr', 'boxi', 'warschauer']);
const D_APP = 12;                // stop line to portal (segments ~ metres)
// v5.2 (user): every scene lasts 12-18 s with reading time, all scenes about equally long: cruise, braking, a street stage and the finale approach are set in seconds of driving
// exitV: every vehicle takes the exit at this share of its cruise speed (a choice made early no longer races through); accLow: pulling away (segments/s2 below 6 segments/s)
const TIMING = { cruise: 10.6, brake: 3.3, street: 16.8, lastStreet: 6, finale: 5.0, finScale: 0.85, exitV: 0.6, exitT: 2.4, exitRamp: 0.6, branch: 1.7, accLow: 5.5, finSlow: 7.0 };   // v5.3 (user): 95 km/h, every scene 16-25 s; tuning: timing/scenet.py
// website v1.5 (user): cruise 88 km/h (VC, -7 %), scene transitions (stop line -> next scenery) about 14 % quicker: exit speed
// 0.45 -> 0.6 of cruise, back to cruise over the first 60 % of the branch (exitRamp), branch length 2.0 -> 1.7 s of cruise
// (branch, min 36 / max JOIN segments), pulling away 4.6 -> 5.5, lateral limits +20 % and LC_EASE 0.7 (18_director.js); measured: qa/timing.py
// v5.4 finSlow: the car starts slowing for the Brandenburger Tor this many seconds of cruise before it (v5.3: about 3 s)
// website v1.5: the scenery after the last crossroad is a short excerpt (lastStreet s); the Unter den Linden approach and its slowing are
// finScale of their v1.4 length (Pariser Platz and the gate keep their real measurements, the Linden rows are re-spaced, none dropped)
// v5.4 temporary tuning sliders: cruise speed and scene length relative to the values above; a new value applies from the next scene
const TUNE = { speed: 1, length: 1 };
const SCENE_T = 17;   // nominal scene time (s) when the choice is made while driving
function tuneT(base, min) { return Math.max(min, base + (TUNE.length - 1) * SCENE_T); }
// map of v3 roadside keys -> traced reference sprites (phase 10.7)
const TRACED = { litfass: 'litfassHi', gaslamp: 'gaslampAufsatzHi', gaslampH: 'gaslampHaengeHi', ampel: 'ampelOstHi', ampelCar: 'ampelCarHi', bvgbench: 'bvgBenchHi', usign: 'uSignHi', achteck: 'achteckHi', pump: 'pumpLauchhammerHi' };
// v3 anchors replaced by traced landmarks: [ref key, lateral metres from the building line (+ outwards), extra]
const ANCHOR_REF = {
  oTower: ['oberbaumTower'], kmaTower: ['frankfurterTorTower_L', 'frankfurterTorTower_R'], olyTower: ['olympiaTowers'], bodeDome: ['bodeMuseumDome'], ferris: ['spreeparkWheel'],
  wzu: ['weltzeituhr'], kwg: ['gedaechtniskircheRuin'], rainbowDome: ['nollendorfDome'], trudelturm: ['trudelturm_L', 'trudelturm_R'], gasometer: ['gasometerEUREF'], funkNear: ['funkturm'],
  radomes: ['radomesTeufelsberg'], marketHall: ['arminiusMarkthalle'], brewGable: ['kulturbrauereiGable_L', 'kulturbrauereiGable_R'], achteck: ['achteckHi'], pump: ['pumpLauchhammerHi'],
};
// traced skyline silhouettes for the v3 skyline kinds
const SKY_REF = { tv: 'tvTowerSky', reichstag: 'reichstagSky', dom: 'berlinerDomSky', rathaus: 'rotesRathausSky', siege: 'siegessaeuleSky', funkturm: 'funkturmSky', gasoSk: 'gasometerEUREFSky', terminal: 'tempelhofSky', radomeSk: 'radomesTeufelsbergSky', ferrisSk: 'spreeparkWheelSky' };
// v5: hand-drawn skyline kinds -> traced silhouettes (the scene's own choice first)
const SKY_REPL = { treptowers: ['oberbaumTreptowersSky', 'treptowersSky'], torhaus: ['strausbergTowerSky'], belltower: ['glockenturmSky'], court: ['kriminalgerichtSky'], towerT: ['tegelSky'], rathausKsk: ['rathausKoepenickSky'], kienberg: ['kienbergSky'], icc: ['iccSky'], terminal: ['thfTerminalSky', 'tempelhofSky'], radar: ['thfRadarSky'] };
const EXTRA_SKY = { kudamm: [['gedaechtniskircheSky', 120]], mediaspree: [['edgeEastSideSky', 300]], warschauer: [['edgeEastSideSky', 150]], tu_campus: [['brandenburgerTorSky', 200]] };   // v5: linden_finale shows the real gate ahead, no skyline copy

function vcOf(veh) { return VC * TUNE.speed * (VMULT[veh] || 1); }
function laneX(i, n) { return -ROADW + (i + 0.5) * (2 * ROADW / n); }
function portX(n, i, cls) { const sp = cls === 'rope' ? 6 * MU : LWP; return (i - (n - 1) / 2) * sp; }

// ---- the carriageway widens before the fork: roadside scenery moves outward with it, nothing stays on a lane ----
function makeRoom(tr) {
  const C = tr.C, edge = C.hw - 0.6 * MU; const s0 = Math.max(0, Math.floor(tr.sSplit)), s1 = Math.min(tr.L - 1, Math.ceil(tr.kind === 'finale' ? tr.sGate + 60 : (tr.sJoin < 1e8 ? tr.sJoin + 4 : tr.sPortal + 60)));
  const vh = ((VEH_HW[tr.vstyle] != null ? VEH_HW[tr.vstyle] : 0.95) + 0.6) * MU + (tr.driftMax || 3.2 * MU);   // incl. the drift towards the next scenery's lane
  const outer = q => { let m = 0; for (let i = 0; i < tr.n; i++) m = Math.max(m, Math.abs(laneC(tr, i, q)) + Math.max(vh, (q > tr.sPortal ? branchHW(tr, i, q) : 0) + 3.4 * MU)); return m; };   // the travelled branch surface incl. the drift towards the next lane
  const dOf = q => Math.max(0, (q >= tr.sPortal ? Math.max(tr.portHW, outer(q)) : wideHW(tr, q)) - tr.hwAt(q));
  const seen = new Set();
  for (let s = s0; s <= s1; s++) {
    const list = tr.segs[s]; if (!list) continue;
    for (let j = list.length - 1; j >= 0; j--) { const it = list[j];
      if (it.wall) { const w = it.wall; if (seen.has(w) || w.keep) continue; seen.add(w); if ((w.xFn ? w.xFn(s) : w.x) < edge) continue; const base = w.xFn || (() => w.x); w.xFn = q => base(q) + dOf(q); continue; }
      if (it.sign === 'ann' || it.sign === 'count') { const sg = Math.sign(it.x) || 1; it.x = it.x + sg * dOf(s); continue; }
      if (it.sign || it.seam || it.fx || it.wire || it.mover || it.bridge || it.buoyRow != null || it.pylon || it.cabin || it.big || it.keep || /^(goal_|arch_)/.test(it.key || '')) continue;
      if ((it.y0 || 0) > 3.2 * MU) continue;   // overhead
      const fx = it.fn || (typeof it.x === 'function' ? it.x : null); const X = fx ? fx(s) : it.x; if (typeof X !== 'number') continue;
      if (Math.abs(X) >= edge) { const sg = Math.sign(X) || 1, d = dOf(s); if (fx) { it.fn = q => fx(q) + sg * dOf(q); } else it.x = X + sg * d; }
      else list.splice(j, 1);   // something standing on the carriageway: drop it
    }
  }
}
// ---- nothing may stand where the vehicle can drive: every lane / branch it can take, with its width and a margin ----
const VEH_HW = { car: 0.95, sports: 0.95, float: 1.25, truck: 1.25, boat: 1.4, ferry: 1.6, tram: 1.25, ubahn: 1.2, bike: 0.45, cargo: 0.6, scooter: 0.4, board: 0.4, gondola: 0 };
// where the vehicle can be at segment s: one band from the leftmost to the rightmost lane it may use (lane changes cross the space between lanes)
function corridorsAt(tr, s) {
  const hw = ((VEH_HW[tr.vstyle] != null ? VEH_HW[tr.vstyle] : 0.95) + 0.35) * MU; if (hw <= 0.35 * MU + 1) return [];
  const xs = [tr.homeAt(s)]; const b0 = tr.sBr || tr.sPortal; let ex = 0;
  if (tr.kind === 'fork' || tr.kind === 'duel') {
    if (s >= tr.sSplit - 8 && s <= b0) for (let i = 0; i < tr.n; i++) xs.push(laneC(tr, i, s));
    if (s > b0) { for (let i = 0; i < tr.n; i++) xs.push(branchC(tr, i, s)); ex = s > b0 + 10 ? (tr.driftMax || 3.2 * MU) * smooth5((s - b0 - 10) / ((tr.join || JOIN) - 12)) : 0; }
  } else if (tr.kind === 'finale') { if (s >= tr.sSplit - 28) for (let i = 0; i < tr.n; i++) xs.push(laneC(tr, i, Math.max(s, tr.sSplit))); }
  else if (tr.kind === 'street' && s > tr.sJoin - 32) ex = 3.2 * MU;
  if (s < SEAM + 6) xs.push(0);
  if (tr.kind !== 'fork' && tr.kind !== 'duel' || s <= b0) return [[Math.min(...xs) - hw - ex, Math.max(...xs) + hw + ex]];
  return xs.map(c => [c - hw - ex, c + hw + ex]);   // after the portal the branches are separate roads
}
const TREEISH = /linde|chestnut|platane|PlaneWinter|poplar|pine|tree|willow|birch|oak|maple|kiefer/i;
// the part of an item that is an obstacle at ground level (a tree's crown hangs over the road, its trunk does not)
function obstacleSpan(it, tr, s) {
  if (it.over || /laser|beam|Beam/.test(it.key || '')) return null;   // structures spanning the road and light beams are no obstacles at ground level
  if (tr.C.land < -3 && (it.plane || 'L') === 'L') return null;   // on an elevated track (viaduct, roof, rope) the street below is not in the way
  let S; try { S = it.ref ? refSprite(it.ref, tr.sd.tint, it.flip, it.big) : litSprite(it.key, tr.sd.tint); } catch (e) { return null; } if (!S || !it.k) return null;
  const fx = it.fn || (typeof it.x === 'function' ? it.x : null); const X = fx ? fx(s) : it.x; if (typeof X !== 'number') return null;
  const dw = S.w * it.k; const x0 = X + (it.al == null ? -0.5 : it.al) * dw; const c = x0 + dw / 2;
  const f = TREEISH.test(it.key || it.ref || '') || /lamp|mast|laterne/i.test(it.key || it.ref || '') ? 0.22 : 0.76;   /* trees and lamp posts: only the trunk / post stands in the way */
  return [c - dw * f / 2, c + dw * f / 2, X, fx];
}
// items that can stand in the vehicle's way at ground level (the rest: walls, signs, overhead and far things, flat marks)
function groundItem(it) {
  if (it.wall || it.sign || it.seam || it.fx || it.wire || it.mover || it.bridge || it.buoyRow != null || it.pylon || it.cabin || it.big || it.flat || (it.y0 || 0) > 3.2 * MU) return false;
  return !/^(goal_|arch_|rlight)/.test(it.key || '');
}
function clearCorridor(tr) {
  if (tr.cls === 'rope') return;
  for (let s = 0; s < tr.L; s++) { const list = tr.segs[s]; if (!list || !list.length) continue; let cs = null;
    for (let j = list.length - 1; j >= 0; j--) { const it = list[j];
      if (!groundItem(it)) continue;
      if (!cs) cs = corridorsAt(tr, s); if (!cs.length) break;
      const sp = obstacleSpan(it, tr, s); if (!sp) continue; let [a, b, X, fx] = sp; const hit = () => cs.some(([l, r]) => b > l && a < r); if (!hit()) continue;
      const dir = (a + b) / 2 >= 0 ? 1 : -1; let shift = 0;
      for (let k = 0; k < 6 && hit(); k++) { const ov = cs.filter(([l, r]) => b > l && a < r); const d = dir > 0 ? Math.max(...ov.map(([l, r]) => r - a)) + 1 : -Math.max(...ov.map(([l, r]) => b - l)) - 1; a += d; b += d; shift += d; }
      if (hit() || Math.abs(shift) > 7 * MU) { list.splice(j, 1); continue; }
      if (fx) it.fn = q => fx(q) + shift; else it.x = X + shift;
    } }
}
// ---- lane / track centre of exit i at segment sf -----------------------------------
function laneC(tr, i, sf) {
  if (sf <= tr.sSplit) return tr.split0[i];
  const sBr = tr.sBr || tr.sPortal;   // tracks (rail, rope) keep converging onto their switch positions through the signal bridge
  const sW = Math.min(tr.sWide || sBr, sBr);
  if (sf <= sBr) return lerp(tr.split0[i], tr.portX[i], smooth5(Math.min(1, (sf - tr.sSplit) / (sW - tr.sSplit)))) + spreadOf(tr, i, sf);
  return branchC(tr, i, sf);
}
// the outward spread of the branches starts at the portal for every class, so on tracks it overlaps the switch curve (one continuous divergence, no double S)
// the chosen branch drifts towards the next scenery's lane before the join (the lamps on its side follow)
function chosenDrift(tr, sf) { const b0 = tr.sBr || tr.sPortal; if (!tr.next || !(sf > b0 + 10)) return 0; return lerp(0, tr.next.home, smooth5((sf - b0 - 10) / ((tr.join || JOIN) - 12))); }
function spreadOf(tr, i, sf) { const d = sf - tr.sPortal; if (d <= 0 || tr.tor) return 0; return (i - (tr.n - 1) / 2) * SPREAD * ROADW * smooth5(Math.min(1, d / ((tr.join || JOIN) - 8))); }   // fully spread before the join, so the vehicle meets the next scenery heading straight
function branchC(tr, i, sf) {
  const d = sf - (tr.sBr || tr.sPortal); const p = tr.portX[i]; if (d <= 0 || tr.tor) return p + spreadOf(tr, i, sf);
  let c = p + spreadOf(tr, i, sf);
  if (tr.curvedFor != null && i !== tr.curvedFor && d > 18) { const v = (d - 18) / 20; c += Math.sign(i - tr.curvedFor || 1) * ROADW * 7 * v * v; }
  if (tr.curvedFor === i && d > 14) { const v = smooth((d - 14) / ((tr.join || JOIN) - 16)); c = lerp(c, tr.joinX != null ? tr.joinX : c, v); }
  return c;
}
function branchHW(tr, i, sf) {
  const d = Math.max(0, sf - tr.sPortal); const base = tr.laneHW; const wide = tr.cls === 'water' ? tr.C.hw * 0.55 : tr.cls === 'rope' ? tr.C.hw : ROADW * 0.62;
  let hw = lerp(base, wide, smooth(Math.min(1, d / ((tr.join || JOIN) - 8)))); if (tr.curvedFor === i && d > 4) hw = Math.max(hw, lerp(hw, (tr.nextHW || tr.C.hw) + Math.abs(tr.next ? tr.next.home : 0) * 0.2, smooth((d - 4) / (JOIN - 16)))); return hw;
}
// half-width of the carriageway while it widens from the normal road to one lane per exit (before the announcement)
function wideU(tr, sf) { if (!(sf > tr.sSplit)) return 0; const sW = Math.min(tr.sWide || tr.sPortal, tr.sPortal); return smooth(Math.min(1, (sf - tr.sSplit) / Math.max(1, sW - tr.sSplit))); }
function wideHW(tr, sf) { return lerp(tr.hwAt(sf), tr.portHW, wideU(tr, sf)); }
// the travelled surface(s) at segment sf: [{c, hw, lanes}] in world units (relative to the track centre line)
function regionsAt(tr, sf) {
  const C = tr.C;
  if (sf < SEAM && tr.kind !== 'start') return [{ c: 0, hw: tr.seamHW, lanes: 2, seam: true }];
  if ((tr.kind === 'fork' || tr.kind === 'duel' || tr.kind === 'finale') && sf > tr.sSplit) {
    if (sf <= tr.sPortal) { return [{ c: 0, hw: wideHW(tr, sf), lanes: tr.n, split: true }]; }
    const out = []; for (let i = 0; i < tr.n; i++) out.push({ c: laneC(tr, i, sf) + (tr.st && tr.st.chosen === i ? chosenDrift(tr, sf) : 0), hw: branchHW(tr, i, sf), lanes: 1, i }); return out;
  }
  return [{ c: 0, hw: tr.hwAt(sf), lanes: 2 }];
}
function applyExitCurve(tr, lane) {
  if (lane == null || tr.curvedFor === lane || tr.kind === 'start' || tr.kind === 'street') return;
  tr.curvedFor = lane; if (tr.tor) return;   /* straight on along Strasse des 17. Juni */
  const o = lane - (tr.n - 1) / 2; const amt = Math.sign(o) * (Math.abs(o) >= 1 ? 1.4 : 0.8);
  const b0 = tr.sBr || tr.sPortal;
  for (let s = Math.ceil(b0) + 2; s < b0 + (tr.join || JOIN); s++) tr.curve[s] = amt * Math.sin(Math.PI * (s - b0 - 2) / ((tr.join || JOIN) - 2)) * (tr.cls === 'rope' ? 0.4 : 1);
}
function seamTypeOf(prevCls, cls, kind) {
  if (kind === 'start') return 'none';
  const c = cls !== 'road' ? cls : (prevCls || 'road');
  return { road: 'bridge', tram: 'tramstop', via: 'station', water: 'jetty', path: 'bikegate', rope: 'ropeway', roof: 'ramp', runway: 'hangar' }[c] || 'bridge';
}

// ---- build a stage -----------------------------------------------------------------
function buildTrack(st, prevVeh) {
  const kind = st.kind, n = st.n || 2; const sd = SETS[st.set] || SETS.oberbaum; const rs = sd.rs;
  const r = rng(hashStr(st.set + '|' + (st.uid || '')));
  const cls = kind === 'start' ? 'road' : sd.cls, C = CLS[cls], veh = kind === 'start' ? 'car' : (sd.vstyle === 'truck' ? 'float' : sd.veh);
  const vstyle = kind === 'start' ? 'car' : sd.vstyle; const Vc = vcOf(vstyle);
  const prevCls = prevVeh ? (VCLASS[prevVeh] || 'road') : 'road';
  // v5 sign rule R1: everything spanning a lane hangs at least 1.0 m above the eye height of both vehicles at the seam
  const eyeM = Math.max(VCH[prevVeh || 'car'] || 2.7, VCH[(kind === 'start' ? 'car' : (sd.vstyle || sd.veh))] || 2.7) + 1.0;
  const tr = { kind, n, st, sd, set: sd, cls, C, veh, vstyle, Vc, curvedFor: null, tint: sd.tint, seed: hashStr(st.set + (st.uid || '')) };
  tr.seamType = seamTypeOf(prevCls, cls, kind); tr.eyeClear = eyeM; tr.prevVeh = prevVeh || 'car';
  // v5: the chosen branch drifts towards the next scenery's start lane; a U-Bahn station starts on its track 7 m out, so the room kept free grows with it
  tr.driftMax = 3.2 * MU; if (kind === 'fork' || kind === 'duel') (st.dests || []).forEach(d => { const s2 = SETS[d]; if (s2 && s2.cls === 'via') tr.driftMax = Math.max(tr.driftMax, 7.4 * MU); });
  tr.seamHW = tr.seamType === 'jetty' ? 3.2 * MU : tr.seamType === 'station' ? 9.6 * MU : tr.seamType === 'bikegate' ? 3 * MU : tr.seamType === 'ropeway' ? 3 * MU : ROADW;
  // timeline
  if (kind === 'fork' || kind === 'duel') {
    tr.sAnn = SEAM + Math.round(Vc * tuneT(TIMING.cruise, 2));
    tr.Tb = TIMING.brake; tr.Db = Vc * TIMING.brake * BRK.Dn;
    tr.sStop = tr.sAnn + tr.Db; tr.sLine = tr.sStop + 5; tr.sSplit = Math.max(SEAM + 8, tr.sAnn - 100, cls === 'via' ? 84 : 0); tr.sWide = Math.min(tr.sStop - 6, Math.max(tr.sAnn + 8, tr.sSplit + 30)); tr.sArrow = tr.sStop - 10; tr.sPortal = tr.sStop + D_APP; tr.sLock = tr.sPortal - 1.2;
    tr.sBr = C.lanes ? tr.sPortal : tr.sPortal + 12;
    tr.join = Math.round(clamp(Vc * TIMING.branch, 36, JOIN)); tr.sJoin = Math.ceil(tr.sBr + tr.join);   // integer: the next track's segments are indexed from here
  } else if (kind === 'finale') {
    tr.tor = sd.id === 'linden_finale';   // v5: the five passages of the Brandenburger Tor are the gates
    tr.sGate0 = (tr.tor ? 150 : 128) + Math.round(Vc * tuneT(TIMING.finale, 0)); tr.sGate = Math.max(Math.round(tr.sGate0 * TIMING.finScale), Math.min(tr.sGate0, tr.tor ? 150 : 128)); tr.sSplit = tr.sGate - 110; tr.sPortal = tr.tor ? Math.ceil(tr.sGate + TOR.rowW * M2S) + 4 : tr.sGate; tr.sWide = tr.tor ? tr.sGate - 36 : tr.sGate; tr.sArrow = 1e9; tr.sStop = 1e9; tr.sFinStop = tr.tor ? tr.sGate + 12 : tr.sGate + 30; tr.sJoin = 1e9; tr.sAnn = 1e9; tr.Db = 0;
  } else if (kind === 'street') { tr.sJoin = SEAM + Math.round(Vc * tuneT(st.last ? TIMING.lastStreet : TIMING.street, 4)); tr.sAnn = tr.sStop = tr.sSplit = tr.sPortal = 1e9; }
  else { tr.sJoin = 1e9; tr.sAnn = tr.sStop = tr.sSplit = tr.sPortal = 1e9; }
  tr.L = (kind === 'start' ? 260 : kind === 'finale' ? tr.sGate + 80 : Math.min(tr.sJoin, 4000)) + DRAW + 6;
  const total = tr.L; tr.curve = new Float32Array(total);
  tr.home = C.home; tr.portHW = 0; tr.split0 = []; tr.portX = []; tr.laneHW = LWP * 0.46;
  const nn = kind === 'finale' ? 5 : n; tr.n = nn;
  for (let i = 0; i < nn; i++) { tr.portX.push(portX(nn, i, cls)); tr.split0.push(C.lanes || kind === 'fork' || kind === 'duel' ? laneX(i, nn) * (C.hw / ROADW) * 0.92 : C.home); }   // forks: parallel lanes / tracks that only move apart a little (no fan of switches flinging the vehicle sideways)
  if (tr.tor) for (let i = 0; i < 5; i++) tr.portX[i] = TOR.pc[i] * MU;   // lanes run on the real passage centres
  if (kind === 'finale') for (let i = 0; i < 5; i++) tr.split0[i] = tr.portX[i] * 0.25;
  tr.portHW = tr.tor ? (TOR.pc[4] + TOR.cw[4] / 2) * MU : Math.abs(tr.portX[0]) + LWP * 0.5 + (cls === 'water' ? 3 * MU : 0.3 * MU);
  // station widening for the U-Bahn (tracks splay around the island platform inside the seam station)
  const station = cls === 'via' && kind !== 'start';
  tr.hwAt = s => station && s < 80 ? lerp(9.6 * MU, C.hw, smooth5((s - 16) / 62)) : C.hw;
  tr.homeAt = s => { if (station) return s < 80 ? lerp(7 * MU, C.home, smooth5((s - 16) / 62)) : C.home; if (kind !== 'start' && (cls === 'water' || cls === 'path' || tr.seamType === 'jetty' || tr.seamType === 'bikegate' || tr.seamType === 'ropeway')) return lerp(0, C.home, smooth5(Math.max(0, s - SEAM + 4) / 56)); return C.home; };
  tr.surfAt = s => (s < SEAM && kind !== 'start') ? 'seam' : cls;
  if (kind === 'fork' || kind === 'duel') { const baseHome = tr.homeAt; let hi = 0; tr.portX.forEach((x, i) => { if (Math.abs(x - C.home) <= Math.abs(tr.portX[hi] - C.home) + 1) hi = i; }); tr.homeLane = hi;   /* nearest exit lane; on a tie the right one (Rechtsfahrgebot) */
    tr.homeAt = q => q > tr.sSplit ? lerp(baseHome(q), tr.portX[hi], smooth5(Math.min(1, (q - tr.sSplit) / Math.max(1, Math.min(tr.sWide, tr.sPortal) - tr.sSplit)))) : baseHome(q); }
  // curves (gentle; none on the decision zone)
  const curveEnd = tr.tor ? 0 : Math.min(tr.sAnn - 20, tr.sJoin - 10, kind === 'finale' ? tr.sSplit - 10 : 1e9, total - DRAW);   /* Unter den Linden runs straight onto the gate */
  if (kind !== 'start') { let s = 22 + Math.floor(r() * 10); while (s + 30 < curveEnd) { const len = 40 + Math.floor(r() * 50); const b = Math.min(curveEnd, s + len); const amt = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8) * (cls === 'rope' || cls === 'via' ? 0.5 : 1); for (let q = s; q < b; q++) tr.curve[q] = amt * Math.sin(Math.PI * (q - s) / (b - s)); s = b + 20 + Math.floor(r() * 30); } }
  // ---- item lists ----
  const segs = []; for (let i = 0; i < total; i++) segs.push([]); tr.segs = segs; tr.walls = []; tr.dyn = [];
  tr.gapL = new Uint8Array(total); tr.gapR = new Uint8Array(total);
  const add = (s, it) => { s = Math.round(s); if (s >= 0 && s < total) segs[s].push(it); return it; };
  const T = sd.tint;
  const spr = (s, key, x, k, al, ex) => add(s, Object.assign({ key, x, k, al: al == null ? -0.5 : al, plane: 'L' }, ex || {}));
  const ref = (s, key, x, al, ex) => { const R = refRaw(key); if (!R) return null; return add(s, Object.assign({ ref: key, x, k: R.m * MU, al: al == null ? -0.5 : al, plane: 'L' }, ex || {})); };
  // v5: the street continues around the junction and beyond (what the player looks at while waiting); the rows end ragged,
  // and where the next scenery is attached the two cross-fade (drawItems), so nothing pops in or out
  const fk = kind === 'fork' || kind === 'duel';
  const endNear = Math.min(total - 2, fk ? tr.sPortal + 8 + Math.round(r() * 8) : kind === 'finale' ? tr.sGate - 8 : tr.sJoin + 10);
  const endMid = Math.min(total - 2, fk ? tr.sPortal + 34 + Math.round(r() * 12) : kind === 'finale' ? tr.sGate + 70 : tr.sJoin + 50);
  tr.endNear = endNear;
  // ---- walls (street walls with gaps, mid row, far row) ----
  if (tr.tor) buildTorWorld(tr, r, spr, ref, add);
  else {
  { const V = v5Of(tr); if (V) { const fk = v5Keys(V, 'facade').filter(k => !/^(altbau[ABC]|platteWBS70_[12]|kmaFacade)_/.test(k)); tr.v5fac = { L: fk.filter(k => /_L$/.test(k)), R: fk.filter(k => /_R$/.test(k)) }; if (!tr.v5fac.L.length) tr.v5fac.L = tr.v5fac.R.slice(); if (!tr.v5fac.R.length) tr.v5fac.R = tr.v5fac.L.slice(); } }
  const sides = [['L', -1, rs.L], ['R', 1, rs.R]];
  sides.forEach(([sk, sg, type]) => buildSide(tr, sg, type, r, endNear, endMid, kind));
  // ---- class furniture ----
  classFurniture(tr, r, spr, ref, add);
  // ---- beat & fill from the catalogue (traced versions where they exist) ----
  const edgeX = sideFurnX(tr);
  const fEnd = Math.min(endNear - 2, total - 2);
  const place = (key, side, x, k, s, ex) => {
    const sv = v5Sub(tr, key); if (sv === null) return; if (sv) { const sgs0 = side === 'B' ? [-1, 1] : side === 'C' ? [0] : [side === 'L' ? -1 : 1]; sgs0.forEach(sg => ref(s, sv, sg === 0 ? 0 : sg * mapX(tr, x, edgeX), -0.5, Object.assign({ fr: v5Frame(sv, tr.sd, Math.round(s)) }, ex || {}))); return; }
    const sgs = side === 'B' ? [-1, 1] : side === 'C' ? [0] : [side === 'L' ? -1 : 1];
    sgs.forEach(sg => {
      const X = sg === 0 ? 0 : sg * mapX(tr, x, edgeX);
      if (TRACED[key]) ref(s, TRACED[key], X, sg < 0 ? -0.5 : -0.5, Object.assign({ fr: key === 'ampel' ? 'cycle' : null }, ex || {}));
      else { const S = getSprite(key); const wu = S.w * k * 1.25; const al = sg === 0 || wu < 3.2 * MU ? -0.5 : (sg > 0 ? 0 : -1); spr(s, key, sg === 0 ? X : X - (al === -0.5 ? 0 : sg * 0.6 * MU), k * 1.25, al, ex); }
    });
  };
  if (!['rope', 'via', 'roof'].includes(cls)) {
    (rs.b || []).forEach(([key, side, step, x, k], bi) => { if (key === 'via' || key === 'viaR' || key === 'esgrow' || key === 'bridgerail' || key === 'parapet' || key === 'rail') return; for (let s = SEAM + 4 + bi * 3, j = 0; s < fEnd; s += Math.max(step, 6) * 1.3, j++) place(key, side, x, k, s, { fps: 2, ph: j * 0.3 }); });
    (rs.f || []).forEach(([key, side, step, x, k], fi) => { for (let s = SEAM + 14 + fi * 7; s < fEnd; s += Math.max(step, 14) * 1.15) place(key, side, x + (r() - 0.5) * 0.08, k, s + Math.round(r() * 4), { fps: 2, ph: r() * 2 }); });
  }
  // ---- anchors, set pieces and local events (one every 2-3 s, no two equal in a row) ----
  scheduleSetPieces(tr, r, spr, ref, add, place);
  // ---- people: department hoodies + locals ----
  if (!['rope', 'roof'].includes(cls)) {
    const order = shuffle(IDS, r); let mi = 0; const poses = ['wave', 'cheer', 'wave', 'sign', 'wave', 'cheer'];
    const pX = cls === 'via' ? 2.05 * ROADW : cls === 'water' ? C.hw + 2.6 * MU : C.hw + 1.4 * MU; const plane = 'L';
    const memb = (s, x, j) => { const d = order[mi % 5]; mi++; spr(s, `m_${d}_${(mi * 3 + j) % 6}_${poses[(mi + j) % poses.length]}`, x, 26, -0.5, { fps: 3, ph: r() * 2, plane }); };
    const loc = (rs.loc && rs.loc.length) ? rs.loc : null;
    for (let s = SEAM + 8, j = 0; s < Math.min(endNear - 6, total - 4); s += 19, j++) { const sg = alt(j); const cnt = j % 3 === 0 ? 3 : 2; for (let q = 0; q < cnt; q++) memb(s + q * 2, sg * (pX + q * 0.5 * MU), q);
      if (loc) for (let q = 0; q < 2; q++) spr(s + 9, `l_${(j * 3 + q) % 8}_${(j + q) % 6}_${loc[(j + q) % loc.length]}`, -sg * (pX + q * 0.6 * MU), 26, -0.5, { fps: 2.5, ph: r() * 2 }); }
    if (kind === 'fork' || kind === 'duel') { memb(tr.sStop - 2, -(tr.C.hw + 2.2 * MU), 0); memb(tr.sStop - 1, tr.C.hw + 2.4 * MU, 1); }
  }
  }
  // ---- traced landmarks on the axis / at the edge where they fit the scenery ----
  if (sd.id === 'tu_campus') { const S = refRaw('siegessaeule'); add(Math.min(total - 3, (kind === 'fork' ? tr.sPortal : 160) + 150), { ref: 'siegessaeule', x: 0, k: S.m * MU, al: -0.5, plane: 'L', big: true }); }
  if (sd.id === 'alex') { const S = refRaw('tvTowerMed'); add(Math.min(total - 3, (kind === 'fork' ? tr.sStop : 150) + 60), { ref: 'tvTowerMed', x: -70 * MU, k: S.m * MU, al: -0.5, plane: 'L', big: true }); }
  if (!tr.tor) v5Dress(tr, r, spr, ref, add);   // v5: every traced asset of the scene (research groups A-C)
  // ---- the fork in the vehicle's world ----
  if (kind === 'fork' || kind === 'duel') buildFork(tr, r, spr, ref, add);
  if (kind === 'finale') buildFinale(tr, r, spr, ref, add);
  // ---- seam structure ----
  buildSeam(tr, r, spr, ref, add);
  if (kind === 'fork' || kind === 'duel' || kind === 'finale') makeRoom(tr);
  clearCorridor(tr);
  // sort each segment far-lateral first (painter's order within a segment)
  const ax = it => it.wall ? it.wall.x + (it.endFace ? it.wall.depth * 0.5 : 0) : (typeof it.x === 'number' ? Math.abs(it.x) : 0) + (it.big ? -1e5 : 0);
  segs.forEach(list => list.sort((a, b) => (b.z || 0) - (a.z || 0) || ax(b) - ax(a)));
  return tr;
}
// lateral position for catalogue furniture (v3 x was in road widths with houses at 1.45)
function sideFurnX(tr) { const C = tr.C; if (tr.cls === 'water') return [C.hw + 1.2 * MU, C.hw + 7 * MU]; if (tr.cls === 'path') return [C.hw + 0.8 * MU, C.hw + 6 * MU]; if (tr.cls === 'runway') return [C.hw + 2 * MU, C.hw + 12 * MU]; return [C.hw + 0.7 * MU, (tr.sideX || C.side) - 1.0 * MU]; }
function mapX(tr, x, edge) { const [a, b] = edge; if (x <= 1.0) return a; if (x <= 1.6) return lerp(a, b, (x - 1.0) / 0.6); return b + (x - 1.6) * ROADW * 1.4; }

// ---- walls per side ------------------------------------------------------------------
function addWall(tr, w) {
  w.s0 = Math.max(0, w.s0); w.s1 = Math.min(tr.L - 2, w.s1); if (w.s1 <= w.s0) return null;
  tr.walls.push(w);
  for (let s = Math.floor(w.s0); s < Math.ceil(w.s1); s++) tr.segs[s].push({ wall: w });
  if (w.end) tr.segs[Math.floor(w.s0)].push({ wall: w, endFace: true });
  return w;
}
function facadeRow(tr, sg, X, s0, s1, fams, r, opt) {
  opt = opt || {}; if (tr.kind !== 'start' && s0 <= SEAM + 12 && !opt.exact) s0 += Math.round(r() * (opt.mid ? 22 : 12));   // v5: rows begin ragged after the seam
  if (s1 <= s0) return; const T = tr.sd.tint; let s = s0, last = '', blockLeft = opt.block || (60 + r() * 70);
  let first = true; const gapArr = sg < 0 ? tr.gapL : tr.gapR;
  while (s < s1) {
    let fam, v, tex, guard = 0;
    do { fam = fams[Math.floor(r() * fams.length)]; v = Math.floor(r() * 8); guard++; } while (fam + v === last && guard < 8);
    last = fam + v;
    const tf = tr.v5fac && tr.v5fac[sg < 0 ? 'L' : 'R']; let traced = null;
    if (tf && tf.length && !opt.mid && (tr.v5facN = (tr.v5facN || 0) + 1) % 2 === 0) { traced = tf[(tr.v5facN >> 1) % tf.length]; fam = 'ref:' + traced; }
    if (traced) tex = refTex(traced, T, facadeCrop(traced)); else if (FACADE_BASE[fam]) tex = facadeTex(fam, v, T, sg); else tex = procTex(fam, T, v);
    const wm = tex.w * (tex.m || 0.25); const len = wm * MU / SEG; const hs = opt.hScale || (0.94 + r() * 0.12);
    const end = first ? (FACADE_BASE[fam] ? endTex(fam, T, tex.h) : null) : null;
    const depth = (FACADE_BASE[fam] ? FACADE_BASE[fam].depth : 12) * MU;
    addWall(tr, { sg, x: X + (opt.jitter ? r() * opt.jitter : 0), s0: s, s1: Math.min(s + len, s1), u0: 0, tex, h: tex.h * (tex.m || 0.25) * MU * hs, end, depth, shadeF: sg < 0 ? 0.86 : 1, plane: opt.plane || 'L', y0: opt.y0 || 0, mid: !!opt.mid });
    first = false; s += len; blockLeft -= len;
    if (blockLeft <= 0 && !opt.noGaps) {
      const street = r() < 0.6; const g = street ? 13 + r() * 6 : 6 + r() * 5;
      if (!opt.mid) for (let q = Math.floor(s); q < Math.min(gapArr.length, s + g); q++) gapArr[q] = street ? 1 : 2;
      if (!opt.mid && !street && r() < 0.8) tr.segs[Math.min(tr.L - 1, Math.round(s + g * 0.5))].push({ key: r() < 0.5 ? 'lindenG' : 'chestnut', x: sg * (X + 6 * MU), k: 52, al: -0.5, plane: 'L' });
      if (!opt.mid && street && tr.cls === 'road' && r() < 0.7) { tr.segs[Math.round(s + 1)].push({ ref: 'ampelOstHi', x: sg * (X - 2.4 * MU), k: 0.125 * MU, al: -0.5, plane: 'L' }); tr.segs[Math.round(s + 1)].push({ ref: 'ampelCarHi', x: sg * (X - 1.4 * MU), k: 0.125 * MU, al: -0.5, plane: 'L', fr: 'cycle' }); }
      s += g; blockLeft = 60 + r() * 80; first = true;
    }
  }
}
function treeWall(tr, sg, X, s0, s1, kind, r, opt) {
  opt = opt || {}; if (tr.kind !== 'start' && s0 > 0 && s0 <= SEAM + 12 && kind !== 'quay') s0 += Math.round(r() * 14); const T = tr.sd.tint; const tex = procTex(kind, T, opt.v || 0); const len = tex.w * 0.25 * MU / SEG;
  for (let s = s0; s < s1; s += len) addWall(tr, { sg, x: X, s0: s, s1: Math.min(s1, s + len), u0: 0, tex, h: tex.h * 0.25 * MU * (opt.hs || 1), end: null, depth: 0, shadeF: sg < 0 ? 0.9 : 1, plane: opt.plane || 'L', y0: opt.y0 || 0, mid: true, open: true, trees: kind === 'trees' || kind === 'pines' || kind === 'lauben' });
}
function buildSide(tr, sg, type, r, endNear, endMid, kind) {
  const C = tr.C, cls = tr.cls, s0 = kind === 'start' ? 0 : SEAM + 2;
  const urbanFam = t => ({ altbau: ['altA', 'altB', 'altC'], altP: ['altA', 'altB', 'altC'], shops: ['altA', 'altC', 'altB'], city: ['altA', 'altB', 'altC'], pna: ['pl1', 'altA', 'pl2', 'altB'], platte: ['pl1', 'pl2'], kma: ['kma'], oldtown: ['oldtown'], industry: ['brick', 'hallfront'], brewwall: ['ybrick'], glass: ['glass'], campus: ['campus'], hall: ['hallfront', 'altA'], market: ['altA', 'altC'] }[t] || ['altA', 'altB', 'altC']);
  const nearX = cls === 'road' || cls === 'tram' ? C.side : cls === 'path' ? C.side : cls === 'via' ? C.side : cls === 'water' ? C.side + 2 * MU : C.side;
  tr.sideX = nearX;
  const midEnd = endMid, farEnd = Math.min(tr.L - DRAW / 2, kind === 'fork' || kind === 'duel' ? tr.sPortal + 50 : endMid + 100);   /* v5: no far blocks left standing in the junction once the branch bends */
  if (cls === 'rope') {   // gardens far below, Platte towers rising up to the cabin
    if (type === 'platte') facadeRow(tr, sg, 4.6 * ROADW, s0, midEnd, ['pl1', 'pl2'], r, { y0: 0, noGaps: false });
    else { treeWall(tr, sg, 7 * ROADW, s0, midEnd, 'lauben', r); treeWall(tr, sg, 14 * ROADW, s0, farEnd, 'trees', r); }
    return;
  }
  if (cls === 'roof') {   // up on the deck: the Altbau roofs end just below you, a few towers rise further out
    facadeRow(tr, sg, 4.2 * ROADW, s0, farEnd, ['altA', 'altB', 'altC'], r, { mid: true, hScale: 0.86, noGaps: true });
    for (let s = s0 + 30 + Math.floor(r() * 40); s < farEnd; s += 90 + Math.floor(r() * 60)) facadeRow(tr, sg, (9 + r() * 6) * ROADW, s, s + 30, [r() < 0.5 ? 'glass' : 'pl1'], r, { mid: true, hScale: 1.6, noGaps: true });
    return;
  }
  if (cls === 'runway') { treeWall(tr, sg, 18 * ROADW, s0, farEnd, 'trees', r); return; }
  if (cls === 'via') {    // the city below the viaduct: Altbau rows at street level (NKZ / Werksgelände as anchors)
    const fams = type === 'industry' ? ['brick', 'hallfront'] : ['altA', 'altB', 'altC'];
    facadeRow(tr, sg, nearX, s0, endNear + 40, fams, r);
    facadeRow(tr, sg, nearX + 26 * MU, s0 + 20, midEnd + 40, ['pl1', 'altA', 'pl2'], r, { mid: true });
    return;
  }
  if (cls === 'water') {  // quay wall (water level up to the promenade), trees, building row behind
    treeWall(tr, sg, C.hw, 0, endMid + 30, 'quay', r, { plane: 'T', hs: 1.0 });
    if (type === 'lake') { treeWall(tr, sg, C.hw + 30 * MU, s0, farEnd, 'pines', r); return; }
    if (type === 'villas') { facadeRow(tr, sg, nearX + 6 * MU, s0, endNear + 30, ['villa'], r, { block: 30 }); treeWall(tr, sg, nearX + 30 * MU, s0, farEnd, 'pines', r); return; }
    facadeRow(tr, sg, nearX + 3 * MU, s0, endNear + 30, type === 'industry' ? ['brick', 'hallfront'] : ['altA', 'altB', 'altC'], r);
    facadeRow(tr, sg, nearX + 30 * MU, s0, farEnd, ['pl1', 'altA', 'altB'], r, { mid: true });
    return;
  }
  // road / tram / path
  if (URBAN_SIDES.has(type)) {
    facadeRow(tr, sg, nearX, s0, endNear, urbanFam(type), r);
    facadeRow(tr, sg, nearX + 24 * MU, s0 + 8, midEnd, type === 'platte' || type === 'pna' ? ['pl1', 'pl2'] : type === 'kma' ? ['kma'] : ['pl1', 'altA', 'altB', 'pl2'], r, { mid: true, hScale: 1.15 });
    facadeRow(tr, sg, nearX + 60 * MU, endNear - 30, farEnd, ['pl1', 'pl2', 'altA'], r, { mid: true, hScale: 1.3 });
    return;
  }
  if (type === 'viaduct' || type === 'brickvia') {   // U-Bahn / S-Bahn viaduct beside the street: arches you can look through
    const key = type === 'viaduct' ? (tr.sd.id === 'oberbaum' ? (sg > 0 ? 'oberbaumArcade_R' : 'oberbaumArcade_L') : 'kottiSpanSide') : null;
    const tex = key ? refTex(key, tr.sd.tint) : procTex('brick', tr.sd.tint, 1); const len = tex.w * 0.25 * MU / SEG;
    for (let s = s0; s < endNear - 4; s += len) addWall(tr, { sg, x: nearX - 2 * MU, s0: s, s1: s + len, u0: 0, tex, h: tex.h * 0.25 * MU, end: null, depth: 9 * MU, shadeF: 1, plane: 'L', y0: 0, open: true });
    if (key === 'kottiSpanSide') { tr.segs[Math.round(s0)].push({ ref: 'kottiSpanEnd', x: sg * (nearX - 2 * MU + 4.75 * MU), k: 0.25 * MU, al: -0.5, plane: 'L' }); }   // v5: the traced span end where the viaduct row begins
    facadeRow(tr, sg, nearX + 16 * MU, s0 + 4, midEnd, ['altA', 'altB', 'altC'], r, { mid: true });
    // U-Bahn trains running on the viaduct (moving wall with the traced side elevation)
    tr.dyn.push({ type: 'trainWall', sg, x: nearX - 1.6 * MU, y0: 6.6 * MU, ref: 'ubahnSideK', speed: (r() < 0.5 ? 1 : -1) * 14, phase: r() * 200, len: 39 });
    return;
  }
  if (type === 'water' || type === 'moat' || type === 'lake') {   // river bank beside the road: far bank building row
    if (type !== 'lake') facadeRow(tr, sg, nearX + 70 * MU, s0, farEnd, ['brick', 'altA', 'pl1', 'glass'], r, { mid: true, hScale: 1.1 });
    else treeWall(tr, sg, nearX + 60 * MU, s0, farEnd, 'pines', r);
    return;
  }
  if (type === 'forest') { treeWall(tr, sg, nearX + 2 * MU, s0, endMid, 'pines', r); treeWall(tr, sg, nearX + 24 * MU, s0, farEnd, 'pines', r, { v: 1, hs: 1.2 }); return; }
  if (type === 'gardens') { treeWall(tr, sg, nearX - 1 * MU, s0, endNear, 'hedge', r); treeWall(tr, sg, nearX + 6 * MU, s0, endNear, 'lauben', r); treeWall(tr, sg, nearX + 40 * MU, s0, farEnd, 'trees', r); return; }
  if (type === 'villas') { facadeRow(tr, sg, nearX + 8 * MU, s0, endNear, ['villa'], r, { block: 24 }); treeWall(tr, sg, nearX + 30 * MU, s0, farEnd, 'pines', r); return; }
  if (type === 'railfield') { facadeRow(tr, sg, nearX + 50 * MU, s0, farEnd, ['brick', 'pl1', 'glass'], r, { mid: true }); return; }
  if (type === 'plaza') { facadeRow(tr, sg, nearX + 30 * MU, s0, midEnd, ['altA', 'altB', 'altC', 'pl1'], r, { mid: true }); return; }
  if (type === 'park' || type === 'hill' || type === 'linden') { treeWall(tr, sg, nearX + 22 * MU, s0, farEnd, 'trees', r, { hs: type === 'hill' ? 1.3 : 1 }); if (type === 'linden') facadeRow(tr, sg, nearX + 14 * MU, s0, farEnd, ['altA', 'altB'], r, { mid: true, noGaps: true }); return; }
  if (type === 'field') { treeWall(tr, sg, 22 * ROADW, s0, farEnd, 'trees', r); return; }
  if (type === 'below') { facadeRow(tr, sg, 6 * ROADW, s0, farEnd, ['pl1', 'glass'], r, { mid: true, hScale: 1.3 }); return; }
}

// ---- class furniture (lamps, rails, catenary, railings, buoys, deck furniture) ----------------
function classFurniture(tr, r, spr, ref, add) {
  const C = tr.C, cls = tr.cls, kind = tr.kind, sd = tr.sd, rs = sd.rs; const end = Math.min(tr.endNear, tr.L - 4);
  const start = kind === 'start' ? 4 : SEAM + 2;
  const lamps = v5Lamps(tr), trees = v5Trees(tr); const lampAt = (j, sg) => { const L = lamps.filter(k => !/_[LR]$/.test(k) || (sg < 0) === /_L$/.test(k)); return lampSide(L.length ? L[j % L.length] : lamps[j % lamps.length], sg); };
  if (lamps.length && !['via', 'roof', 'rope', 'runway'].includes(cls)) {   // v5: the scene's own traced lamps instead of the generic ones
    const lx = cls === 'water' ? C.hw + 1.0 * MU : cls === 'path' ? C.hw + 0.6 * MU : C.hw + 0.9 * MU;
    for (let s = start + 2, j = 0; s < end; s += cls === 'water' ? 16 : 22, j++) { ref(s, lampAt(j, -1), -lx, -0.5, { fr: v5Frame(lampAt(j, -1), sd, j), light: true }); ref(s + 11, lampAt(j + 1, 1), lx, -0.5, { fr: v5Frame(lampAt(j + 1, 1), sd, j), light: true }); }
  }
  if (trees.length && !['via', 'roof', 'rope'].includes(cls)) for (let s = start + 6, j = 0; s < end; s += 9, j++) { const k = trees[j % trees.length]; ref(s, k, alt(j) * (C.hw + (cls === 'water' ? 4.5 : 2.8) * MU), -0.5, { fr: v5Frame(k, sd, j) }); }
  if (cls === 'road' || cls === 'tram') {
    const gas = rs.lamp === 'gas';
    if (rs.lamp !== null && !lamps.length) for (let s = start + 2, j = 0; s < end; s += 22, j++) { if (gas) { ref(s, 'gaslampAufsatzHi', -(C.hw + 0.9 * MU), -0.5, { fr: 1, light: true }); ref(s + 11, j % 2 ? 'gaslampHaengeHi' : 'gaslampAufsatzHi', C.hw + 0.9 * MU, -0.5, { fr: 1, light: true }); } else { spr(s, 'lampL', -(C.hw + 0.7 * MU), 30, -1); spr(s + 11, 'lampR', C.hw + 0.7 * MU, 30, 0); } }
    if (cls === 'tram') { for (let s = start, j = 0; s < tr.L - 4; s += 30, j++) { spr(s, 'catmast', -(C.hw + 0.4 * MU), 30, -0.5); spr(s, 'catmast', C.hw + 0.4 * MU, 30, -0.5); if (s < tr.sPortal) add(s, { wire: true, x: 0, plane: 'T' }); } }
    for (let s = start + 30; s < end; s += 70) ref(s, r() < 0.5 ? 'litfassHi' : 'uSignHi', (r() < 0.5 ? -1 : 1) * (C.hw + 2.2 * MU), -0.5);
  }
  if (cls === 'via') {
    // railings with the traced post rhythm, lamp masts, the city below
    const fence = procTex('fence', sd.tint);
    [-1, 1].forEach(sg => { for (let s = 0; s < Math.min(tr.sPortal - 1, tr.L - 4); s += 6) addWall(tr, { sg, x: tr.hwAt(s) - 0.2 * MU, xFn: q => tr.hwAt(q) - 0.2 * MU, s0: s, s1: s + 6, u0: 0, tex: fence, h: 1.5 * MU, end: null, depth: 0, shadeF: 1, plane: 'T', y0: 0, open: true }); });
    for (let s = start + 3, j = 0; s < Math.min(tr.sPortal - 2, tr.L - 4); s += 6, j++) if (j % 3) ref(s, 'kottiRailPost', alt(j) * (C.hw + 0.2 * MU), -0.5, { plane: 'T', fn: q => alt(j) * (tr.hwAt(q) + 0.2 * MU) });   // v5: traced railing posts on the fence
    for (let s = start + 6, j = 0; s < Math.min(tr.sStop - 4, tr.L - 4); s += 18, j++) ref(s, j % 2 ? 'kottiLamp_R' : 'kottiLamp_L', (j % 2 ? 1 : -1) * (C.hw + 0.1 * MU), -0.5, { plane: 'T', fn: q => (j % 2 ? 1 : -1) * (tr.hwAt(q) + 0.1 * MU) });   /* v5: masts outside the railing, clear of the outermost track */
    for (let s = start + 10; s < end; s += 13) spr(s, 'platane', (s % 26 < 13 ? -1 : 1) * 2.35 * ROADW, 44, -0.5);
  }
  if (cls === 'water') {
    for (let s = start + 6; s < Math.min(tr.sPortal, tr.L - 4); s += 12) { const bx = q => wideHW(tr, q) - 1.5 * MU; spr(s, 'buoy', 0, 34, -0.5, { plane: 'T', fps: 1.2, fn: q => -bx(q), keep: true }); spr(s + 6, 'buoy', 0, 34, -0.5, { plane: 'T', fps: 1.2, ph: 1, fn: q => bx(q), keep: true }); }
    if (!lamps.length) for (let s = start + 4, j = 0; s < end; s += 16, j++) ref(s, 'gaslampAufsatzHi', alt(j) * (C.hw + 1.0 * MU), -0.5, { fr: 1, light: true });
    for (let s = start + 12, j = 0; s < end; s += 13, j++) spr(s, sd.rs.b && sd.rs.b[0] && sd.rs.b[0][0] === 'willow' ? 'willow' : 'platane', alt(j + 1) * (C.hw + 4.5 * MU), 52, -0.5);
    for (let s = start + 24; s < end; s += 46) spr(s, r() < 0.5 ? 'houseboat' : 'boat', (r() < 0.5 ? -1 : 1) * (C.hw - 2.8 * MU), 40, -0.5, { plane: 'T', fps: 1 });
  }
  if (cls === 'path') {
    if (!lamps.length) for (let s = start + 4, j = 0; s < end; s += 12, j++) spr(s, 'wegleuchte', alt(j) * (C.hw + 0.6 * MU), 26, -0.5);
    for (let s = start + 8, j = 0; s < end; s += 9, j++) spr(s, ['platane', 'lindenG', 'chestnut'][j % 3], alt(j + 1) * (C.hw + (3 + (j % 3)) * MU), 52, -0.5);
    for (let s = start + 30; s < end; s += 50) ref(s, 'bvgBenchHi', (r() < 0.5 ? -1 : 1) * (C.hw + 1.4 * MU), -0.5);
  }
  if (cls === 'roof') {
    const par = refTex('roofParapet', sd.tint);
    [-1, 1].forEach(sg => { for (let s = 0; s < Math.min(tr.sPortal - 1, tr.L - 4); s += 6) addWall(tr, { sg, x: C.hw, s0: s, s1: s + 6.25, u0: 0, tex: par, h: 2.5 * MU, end: null, depth: 0, shadeF: 1, plane: 'T', y0: 0, open: true }); });
    const furn = ['roofVent', 'roofSkylight', 'roofGardenBox', 'roofWaterTank', 'roofAntenna', 'roofStairHouse_L'];
    for (let s = start + 8, j = 0; s < end; s += 14, j++) { const sg = alt(j); const key = furn[j % furn.length] === 'roofStairHouse_L' && (j / furn.length | 0) % 2 ? 'roofStairHouse_R' : furn[j % furn.length]; ref(s, key, sg * (C.hw - 1.6 * MU), -0.5, { plane: 'T' }); }
    for (let s = start + 4, j = 0; s < end; s += 20, j++) ref(s, 'roofLightMast', alt(j) * (C.hw - 0.5 * MU), -0.5, { plane: 'T', fr: 1 });
  }
  if (cls === 'runway') {
    for (let s = start; s < tr.L - 4; s += 6) { spr(s, 'rlight', -(C.hw + 0.4 * MU), 24, -0.5, { fps: 2 }); spr(s + 3, 'rlight', C.hw + 0.4 * MU, 24, -0.5, { fps: 2, ph: 1 }); }
  }
  if (cls === 'rope') {
    for (let s = start + 30; s < tr.L - 4; s += 70) add(s, { pylon: true, x: 0, plane: 'L' });
    for (let s = start + 5, j = 0; s < end; s += 9, j++) spr(s, j % 2 ? 'laubeSmall' : 'cherry', alt(j) * (1.6 + (j % 3)) * ROADW, 60, -0.5, { fps: 1 });
  }
}

// ---- set pieces: anchor + set pieces + local events, one every ~2.5 s, no two equal in a row ----
function scheduleSetPieces(tr, r, spr, ref, add, place) {
  const sd = tr.sd, rs = sd.rs, cls = tr.cls, C = tr.C, kind = tr.kind; if (kind === 'start' && false) return;
  const Vc = tr.Vc; const lastS = Math.min(tr.sStop - 2, tr.sJoin - 6, kind === 'finale' ? tr.sGate - 30 : 1e9, tr.L - 10);
  const edge = sideFurnX(tr);
  const pieces = [];   /* anchors, set pieces and events of the v3 catalogue */
  // anchor (traced landmark where it exists) — placed early so it is visible from the start
  const V5 = v5Of(tr); const sub = p => { const v = v5Sub(tr, p.key); if (v === null) return null; if (v && V5 && V5.p[v] === 'anchor') return null; if (v) p.refKey = v; return p; };   // v5: traced replacements of v3 elements (scene anchors are staged by v5Dress)
  (rs.a || []).forEach(([key, side, x, k], i) => { const p = sub({ kind: 'anchor', key, side, x, k }); if (p) pieces.push(p); });
  (rs.sp || []).forEach(([key, side, x, k]) => { const p = sub({ kind: 'sp', key, side, x, k }); if (p) pieces.push(p); });
  // local events by class / scenery
  const ev = [];
  if (cls === 'water') ev.push('boatCross', 'birds'); if (cls === 'water' && RAIL_SETS.has(sd.id)) ev.push('bridgeTrain');
  else if (cls === 'via') ev.push('busBelow', 'birds', 'platformWave');
  else if (cls === 'path') ev.push('cyclists', 'birds', 'leaves');
  else if (cls === 'rope') ev.push('cabinOpp', 'birds', 'kite');
  else if (cls === 'roof') ev.push('birds', 'plane', 'drone');
  else if (cls === 'runway') ev.push('kite', 'birds', 'windskater');
  else { if (URBAN_SIDES.has(rs.L) || URBAN_SIDES.has(rs.R)) ev.push('busCross'); if (RAIL_SETS.has(sd.id)) ev.push('trainBridge'); if (TRAM_SETS.has(sd.id)) ev.splice(1, 0, 'tramCross'); ev.push('birds'); if (WATER_SIDES.has(rs.L) || WATER_SIDES.has(rs.R)) ev.push('boatSide'); }
  if (cls === 'tram') ev.unshift('tramCross');
  if (sd.fam === 'F8') ev.unshift('confetti');
  // order (phase 10.3): one anchor, two set pieces, two (or three) local events, alternating, all different
  const anchors = pieces.filter(p => p.kind === 'anchor');
  const anchor = anchors[0] || null; const used = new Set(anchor ? [anchor.key] : []);
  const sps = []; const addSp = p => { if (sps.length < 2 && !used.has(p.key) && getSprite(p.key).w > 4) { used.add(p.key); sps.push(p); } };
  pieces.filter(p => p.kind === 'sp').forEach(addSp); anchors.slice(1).forEach(p => addSp(Object.assign({}, p, { kind: 'sp' })));
  (rs.f || []).forEach(([key, side, step, x, k]) => { const p = sub({ kind: 'sp', key, side, x, k }); if (p) addSp(p); });
  (rs.b || []).forEach(([key, side, step, x, k]) => { if (!['via', 'viaR', 'esgrow', 'bridgerail', 'parapet', 'rail', 'guardrail', 'leitpfosten', 'hedge'].includes(key)) { const p = sub({ kind: 'sp', key, side: side === 'B' ? 'R' : side, x, k }); if (p) addSp(p); } });
  const evl = [...new Set(ev)]; ['plane', 'leaves', 'drone'].forEach(k => { if (evl.length < 3 + Math.max(0, 2 - sps.length) && !evl.includes(k)) evl.push(k); });
  const evs = evl.slice(0, 3 + Math.max(0, 2 - sps.length)).map(key => ({ kind: 'ev', key }));
  const seq = []; if (anchor) seq.push(anchor);
  for (let i = 0; i < 5; i++) { if (sps[i]) seq.push(sps[i]); if (evs[i]) seq.push(evs[i]); }
  const out = seq;
  // times: every ~2.4 s of driving, the anchor appears ahead from the start
  // where the vehicle is after t seconds (cruise, then the braking profile): a piece appears every ~2.35 s of driving
  const posAt = tt => { const tA = (tr.sAnn - SEAM) / Vc; if (tt <= tA || !isFinite(tr.sAnn)) return SEAM + Vc * tt; const u = Math.min(1, (tt - tA) / tr.Tb); const i = Math.round(u * (BRK.S.length - 1)); return tr.sAnn + Vc * tr.Tb * BRK.S[i]; };
  let t = kind === 'start' ? 0.4 : 0.6; tr.pieces = [];
  out.forEach((p, i) => {
    const sv = posAt(t); let s = Math.round(sv + (p.kind === 'anchor' && i === 0 ? 70 : Math.max(6, Math.min(32, (tr.sStop - sv) * 0.6))));
    if (s > lastS) { if (t > 12 || i > 5) return; s = Math.floor(lastS) - (i % 2); }
    tr.pieces.push([p.kind, p.key, s]);
    placePiece(tr, p, s, r, spr, ref, add, edge);
    t += 2.1;
  });
}
function placePiece(tr, p, s, r, spr, ref, add, edge) {
  const C = tr.C, cls = tr.cls;
  if (p.kind === 'ev') return placeEvent(tr, p.key, s, r, spr, ref, add);
  const map = p.refKey ? [p.refKey] : ANCHOR_REF[p.key] || (TRACED[p.key] ? [TRACED[p.key]] : null);
  const sides = p.side === 'B' ? [-1, 1] : p.side === 'C' ? [0] : [p.side === 'L' ? -1 : 1];
  sides.forEach((sg, si) => {
    if (sg === 0) { spr(s, p.key, 0, 11 * 1.15 * (cls === 'water' ? C.hw / ROADW : 1), -0.5, { big: true, over: true, fps: 2, plane: cls === 'water' ? 'T' : 'L' }); return; }   // spans the road / canal (bridge, viaduct, gate)
    if (map) {
      const key = map.length > 1 ? map[sg < 0 ? 0 : 1] : map[0]; const R = refRaw(key);
      let X; const wm = R.w * R.m * MU;
      if (key === 'olympiaTowers') { add(s, { ref: key, x: 0, k: R.m * MU * 1.45, al: -0.5, plane: 'L', big: true, over: true }); return; }
      if (R.m >= 0.5) X = sg * (tr.sideX + 4 * MU + wm * 0.32 + (p.x > 2.2 ? (p.x - 2.2) * ROADW * 0.6 : 0));      // big landmarks stand just behind the building line (a plaza opens in front)
      else if (/Hi$/.test(key)) X = sg * (C.hw + 2.2 * MU);
      else X = sg * Math.max(tr.sideX - wm * 0.5 + 6 * MU, mapX(tr, p.x, edge) + wm * 0.5);
      add(s + si * 4, { ref: key, x: X, k: R.m * MU, al: -0.5, plane: 'L', big: R.m >= 0.5, fr: key === 'spreeparkWheel' || key === 'gasometerEUREF' ? 'anim' : null });
      if (Math.abs(X) - wm * 0.5 > tr.sideX - 3 * MU) clearWalls(tr, sg, s + si * 4 - 70, s + si * 4 + 4, Math.abs(X) + wm * 0.5);
      if (key === 'gedaechtniskircheRuin') { const O = refRaw('gedaechtniskircheOctagon'); add(s + 14, { ref: 'gedaechtniskircheOctagon', x: X + sg * 30 * MU, k: O.m * MU, al: -0.5, plane: 'L', fr: ['night', 'blue', 'dusk'].includes(tr.sd.time) ? 0 : 1 }); }
      if (key === 'oberbaumTower') add(s + 6, { ref: key, x: -X * 0.9, k: R.m * MU, al: -0.5, plane: 'L' });
      return;
    }
    const big = (p.k || 30) >= 30;
    if (big && cls !== 'water' && cls !== 'rope') {   // building-sized v3 anchors stand at the building line, extending outwards
      spr(s + si * 3, p.key, sg * (tr.sideX - 0.5 * MU), (p.k || 30) * 1.35, sg > 0 ? 0 : -1, { fps: 2, big: true }); clearWalls(tr, sg, s + si * 3 - 12, s + si * 3 + 3, 1e9);
      return;
    }
    const X = sg * Math.min(mapX(tr, p.x, edge) + 2 * MU, tr.sideX + 10 * MU); const S = getSprite(p.key); const wu = S.w * (p.k || 30) * 1.35;
    const al = wu < 3.2 * MU ? -0.5 : (sg > 0 ? 0 : -1); const X2 = al === -0.5 ? X : sg * Math.max(tr.C.hw + 0.8 * MU, Math.abs(X) - wu * 0.5);
    spr(s + si * 3, p.key, X2, (p.k || 30) * 1.35, al, { fps: p.key === 'pulse' ? 4 : 2, big });
  });
}
// open the street wall in front of a landmark (and the near end faces) so it is seen through a plaza
function clearWalls(tr, sg, s0, s1, maxX) {
  tr.walls.forEach(w => { if (w.sg !== sg || w.plane !== 'L' || (w.open && !w.trees) || w.v5) return;   /* traced v5 elevations stay */ if (w.x > maxX) return; if (w.s1 > s0 && w.s0 < s1) w.hidden = true; });
  const gaps = sg < 0 ? tr.gapL : tr.gapR; for (let q = Math.max(0, Math.floor(s0)); q < Math.min(gaps.length, s1); q++) gaps[q] = 2;
}
function placeEvent(tr, key, s, r, spr, ref, add) {
  const C = tr.C;
  if (key === 'trainBridge' || key === 'bridgeTrain') {   // a viaduct span crosses the road; a train crosses on it (traced side elevations)
    add(s, { bridge: true, x: 0, plane: 'L', y0: (tr.cls === 'water' ? 7.5 : 5.6) * MU, train: r() < 0.5 ? 'ubahnSideK' : 'sbahnSide', dir: r() < 0.5 ? 1 : -1, big: true, z: 1 });
    tr.gapL[Math.round(s)] = tr.gapL[Math.round(s)] || 0;
  } else if (key === 'tramCross') add(s, { mover: 'tramSide', x: 0, plane: 'L', dir: r() < 0.5 ? 1 : -1, span: 7 * ROADW, y0: 0, z: 1 });
  else if (key === 'busCross' || key === 'busBelow') add(s, { mover: 'busDDSide', x: 0, plane: 'L', dir: r() < 0.5 ? 1 : -1, span: 6 * ROADW, y0: 0, z: 1 });
  else if (key === 'boatCross') add(s, { mover: 'steamerSide', x: 0, plane: 'T', dir: r() < 0.5 ? 1 : -1, span: C.hw * 2.6, y0: 0, z: 1 });
  else if (key === 'boatSide') add(s, { mover: 'steamerSide', x: 0, plane: 'L', dir: 1, span: 8 * ROADW, y0: 0, offX: (WATER_SIDES.has(tr.sd.rs.L) ? -1 : 1) * 4 * ROADW, z: 1 });
  else if (key === 'cyclists') { spr(s, 'cyc0', 0.35 * C.hw, 30, -0.5, { fps: 3, plane: 'T' }); spr(s + 6, 'cyc3', -0.4 * C.hw, 30, -0.5, { fps: 3, plane: 'T' }); }
  else if (key === 'windskater') spr(s, 'windskater', -(C.hw + 6 * MU), 34, -0.5, { fps: 3 });
  else if (key === 'kite') spr(s, 'kiteBunch', (r() < 0.5 ? -1 : 1) * (C.hw + 10 * MU), 40, -0.5, { fps: 2, y0: 6 * MU });
  else if (key === 'platformWave') { for (let q = 0; q < 4; q++) spr(s + q * 2, `m_${IDS[q % 5]}_${q}_wave`, (q % 2 ? 1 : -1) * (tr.C.hw - 0.8 * MU), 26, -0.5, { fps: 3, plane: 'T' }); }
  else if (key === 'cabinOpp') add(s, { cabin: true, x: -6 * MU, plane: 'T', z: 1 });
  else add(s, { fx: key, x: 0, plane: 'T', z: 1 });   // birds, leaves, confetti, plane, drone: screen-space flourish triggered at this point
}

// ---- the fork: announcement sign, countdown, stop line, portal with one board per exit ----
function buildFork(tr, r, spr, ref, add) {
  const C = tr.C, cls = tr.cls, n = tr.n;
  // advance sign (Vorwegweiser) on the right, legible while braking
  const annS = tr.sAnn + Math.round(tr.Db * 0.5);
  const annX = cls === 'via' ? C.hw - 0.6 * MU : cls === 'water' ? C.hw - 2.2 * MU : C.hw + 0.6 * MU;   // close to the edge line, so it stays in view next to the widened carriageway
  add(annS, { sign: 'ann', x: annX, plane: cls === 'water' ? 'T' : (cls === 'via' || cls === 'roof') ? 'T' : 'L', z: 0 });
  tr.annS = annS;
  // countdown posts 3/2/1 before the stop line
  [0.75, 0.5, 0.25].forEach((f, i) => { const s = tr.sLine - tr.Db * f; if (cls === 'road') ref(s, 'bakeExitHi', C.hw + 1.3 * MU, -0.5, { fr: i }); else add(s, { sign: 'count', num: 3 - i, x: (cls === 'water' ? C.hw - 1.5 * MU : C.hw + (cls === 'via' || cls === 'roof' ? -0.5 : 1.2) * MU), plane: (cls === 'via' || cls === 'roof' || cls === 'water') ? 'T' : 'L' }); });
  // portal with boards (style per vehicle class), stop line and lane markings are drawn by the renderer
  add(tr.sPortal, { sign: 'portal', x: 0, plane: 'T', z: -1 });
  if (cls === 'water') for (let s = Math.ceil(tr.sPortal) + 2; s < tr.sPortal + 26; s += 3) for (let i = 1; i < n; i++) add(s, { buoyRow: i, x: 0, plane: 'T' });
  // lamps along the branches
  if (cls === 'road' || cls === 'tram' || cls === 'runway' || cls === 'path') for (let s = Math.round(tr.sPortal + 6); s < tr.sPortal + 160 && s < tr.L - 2; s += 8) for (const i of [n - 1]) add(s, { key: 'lampR', x: ((ii) => (ss) => branchC(tr, ii, ss) + branchHW(tr, ii, ss) + 0.14 * ROADW + (tr.st && tr.st.chosen === ii ? Math.max(0, chosenDrift(tr, ss)) : 0))(i), k: 30, al: 0, plane: 'T', keep: true });
}
function buildFinale(tr, r, spr, ref, add) {
  const sd = tr.sd; const g = tr.sGate;
  if (tr.tor) return;   // v5: the gate itself is built by buildTorWorld (b2e_tor.js)
  IDS.forEach((id, i) => add(g, { key: 'arch_' + id, x: tr.portX[i], k: LWP * 0.94 / 36, al: -0.5, plane: 'T', fps: 2.2, ph: i * 0.5, big: true }));
  if (sd.id === 'linden_finale') {
    const B = refRaw('brandenburgerTor'); add(g + 36, { ref: 'brandenburgerTor', x: 0, k: B.m * MU, al: -0.5, plane: 'L', big: true, z: 2 });
    for (let s = 14; s < g - 4; s += 9) { spr(s, 'lindenG', -(tr.C.hw + 2.4 * MU), 60, -0.5); spr(s + 4, 'lindenG', tr.C.hw + 2.4 * MU, 60, -0.5); }
    for (let s = 18; s < g - 10; s += 18) { ref(s, 'gaslampHaengeHi', -(tr.C.hw + 0.8 * MU), -0.5, { fr: 1 }); ref(s + 9, 'gaslampHaengeHi', tr.C.hw + 0.8 * MU, -0.5, { fr: 1 }); }
  } else {
    for (let s = 10; s < g + 60; s += 8) { spr(s, 'kiteBunch', -(tr.C.hw + 12 * MU + (s % 3) * MU * 4), 40, -0.5, { fps: 2, y0: 4 * MU }); }
  }
  const ch = () => tr.st.chosen;
  add(g + 30, { key: 'goal_' + IDS[tr.st.chosen], x: ss => branchC(tr, ch(), ss), k: 26, al: -0.5, plane: 'T', fps: 2 });
  for (let s = g - 50, j = 0; s < g - 4; s += 5, j++) { spr(s, `m_${IDS[j % 5]}_${j % 6}_${j % 2 ? 'cheer' : 'wave'}`, -(tr.portHW + 1.4 * MU), 26, -0.5, { fps: 3 }); spr(s + 2, `m_${IDS[(j + 2) % 5]}_${(j + 3) % 6}_${j % 2 ? 'wave' : 'cheer'}`, tr.portHW + 1.4 * MU, 26, -0.5, { fps: 3 }); }
}
// ---- seam structure where the vehicle changes (staging moment) ----
function buildSeam(tr, r, spr, ref, add) {
  if (tr.kind === 'start') return;
  const t = tr.seamType, C = tr.C;
  if (t === 'station') { const P = refRaw('kottiHallPortal'), F = refRaw('kottiHallFrame'); add(4, { ref: 'kottiHallPortal', x: 0, k: P.m * MU, al: -0.5, plane: 'T', big: true, over: true }); for (let s = 8; s < 24; s += 5.5) add(s, { ref: 'kottiHallFrame', x: 0, k: F.m * MU, al: -0.5, plane: 'T', big: true, fr: 1, over: true }); for (let s = 6; s < 22; s += 3) add(s, { ref: 'kottiPlatform', x: 0, k: 0.25 * MU, al: -0.5, plane: 'T' });
    const SS = refTex('kottiStationSide', tr.sd.tint); [-1, 1].forEach(sg => addWall(tr, { sg, x: tr.seamHW + 0.3 * MU, s0: 4, s1: 4 + SS.w * SS.m * MU / SEG, u0: 0, tex: SS, h: SS.h * SS.m * MU, end: null, depth: 0, shadeF: sg < 0 ? 0.88 : 1, plane: 'T', y0: 0, keep: true }));   // v5: station hall sides and island pillars (traced)
    for (let s = 7; s < 22; s += 6) add(s, { ref: 'kottiStationPillar', x: 0, k: 0.25 * MU, al: -0.5, plane: 'T', over: true }); }
  else add(SWAP_S - 0.5, { seam: t, x: 0, plane: 'T', big: true });
  if (t === 'bridge' || t === 'jetty' || t === 'tramstop' || t === 'bikegate') for (let s = 0; s < SEAM; s += 2) { add(s, { key: 'rail', x: -(tr.seamHW + 0.1 * MU), k: 26, al: -1, plane: 'T' }); add(s, { key: 'rail', x: tr.seamHW + 0.1 * MU, k: 26, al: 0, plane: 'T' }); }
  if (t === 'tramstop') { spr(3, 'tramstop', -(tr.seamHW + 1.2 * MU), 34, -0.5, { plane: 'T' }); spr(5, 'tramstop', tr.seamHW + 1.2 * MU, 34, -0.5, { plane: 'T' }); }
  if (t === 'bikegate') spr(3, 'bikerack', tr.seamHW + 1.6 * MU, 30, -0.5);
}
// ---- sky, skyline silhouettes (from v3; landmark kinds with a traced reference use the traced silhouette) ----
// sky ------------------------------------------------------------------
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function gradAt(stops, t, x, y) { const p = clamp(t, 0, 1) * (stops.length - 1); const i = Math.floor(p), f = p - i; if (i >= stops.length - 1) return stops[stops.length - 1]; return f * 16 > BAYER[y & 3][x & 3] ? stops[i + 1] : stops[i]; }
const SKYC = {}, SKYLINES = {}; let TORBIG = null, MAPBG = null;
function cloud(g, x, y, w, c) { for (let i = 0; i < w; i += 4) g.circ(x + i, y + Math.round(Math.sin(i * 1.7) * 1.5), 3 + (i % 3), c, true); g.R(x - 2, y + 2, w + 4, 3, c); }
function skyCanvas(id) {
  if (SKYC[id]) return SKYC[id]; const s = SETS[id] || SETS.oberbaum; const c = mkCanvas(W, 68); const g = makeG(c.getContext('2d'));
  const a = s.pal.sky1, b = s.pal.sky2, tm = s.time; const stops = []; for (let i = 0; i < 12; i++) { const t = i / 11; stops.push(mix(a, b, Math.pow(t, tm === 'golden' || tm === 'dusk' ? 1.6 : 1.1))); }
  for (let y = 0; y < 68; y++) for (let x = 0; x < W; x++) g.P(x, y, gradAt(stops, y / 67, x, y));
  const stars = n => { for (let i = 0; i < n; i++) g.P((i * 97 + 13) % W, (i * 53 + 7) % 40, i % 5 ? 'rgba(255,255,255,.7)' : '#fff'); };
  const moon = (x, y) => { g.circ(x, y, 5, '#f4f0dc', true); g.circ(x + 3, y - 2, 5, mix(a, b, 0.1), true); };
  if (tm === 'night') { stars(46); moon(196, 12); }
  if (tm === 'blue') { stars(18); moon(52, 14); }
  if (tm === 'golden') { const R = 27, sun = ['#fffbd0', '#fff59a', mix('#ffe060', b, 0.2), mix('#f2ac20', b, 0.3), mix('#e07010', b, 0.4), mix('#d85a20', b, 0.5)]; for (let rr = R + 10; rr > R - 1; rr--) g.circ(120, 66, rr, 'rgba(255,200,80,.05)', true); const gaps = new Set([57, 61, 62, 65, 66, 67]); for (let y = 66 - R; y < 68; y++) { if (gaps.has(y)) continue; const dy = 66 - y; const half = Math.sqrt(Math.max(0, R * R - dy * dy)); for (let x = Math.round(120 - half); x <= Math.round(120 + half); x++) g.P(x, y, gradAt(sun, (y - (66 - R)) / (R + 1), x, y)); } stars(8); }
  if (tm === 'dusk') { stars(14); for (let rr = 26; rr > 16; rr--) g.circ(150, 72, rr, 'rgba(255,120,80,.06)', true); g.circ(150, 72, 15, '#ff7a4a', true); g.circ(150, 72, 11, '#ff9a5a', true); }
  if (tm === 'dawn') { for (let rr = 20; rr > 9; rr--) g.circ(70, 60, rr, 'rgba(255,220,200,.06)', true); g.circ(70, 60, 9, '#fff0e0', true); cloud(g, 120, 30, 40, 'rgba(255,200,210,.7)'); cloud(g, 20, 20, 30, 'rgba(255,220,230,.55)'); }
  if (tm === 'day' || tm === 'noon') { const sx = tm === 'noon' ? 120 : 196, sy = tm === 'noon' ? 9 : 14; for (let rr = 14; rr > 7; rr--) g.circ(sx, sy, rr, 'rgba(255,255,230,.08)', true); g.circ(sx, sy, 6, '#fffef0', true); cloud(g, 30, 22, 36, 'rgba(255,255,255,.85)'); cloud(g, 140, 34, 28, 'rgba(255,255,255,.75)'); cloud(g, 214, 26, 20, 'rgba(255,255,255,.7)'); }
  return (SKYC[id] = c);
}
// Berlin landmark silhouettes (public architecture, simplified). b = baseline.
const LM = {
  tv(g, x, b, c, sc) { sc = sc || 1; const top = b - Math.round(58 * sc), sy = top + Math.round(17 * sc), sr = Math.max(3, Math.round(5 * sc)), sw = Math.max(2, Math.round(3 * sc));
    g.R(x - Math.floor(sw / 2), sy, sw, b - sy, c); g.R(x - Math.round(4 * sc), b - Math.round(8 * sc), Math.round(9 * sc), Math.round(8 * sc), c); g.circ(x, sy, sr, c, true);
    g.R(x - sr + 1, sy, sr * 2 - 1, 1, '#0a8fa6'); g.R(x - 2, sy + sr + 2, 5, 1, c); g.R(x, top + 2, 1, sy - sr - top - 1, c); g.R(x, top, 1, 2, '#8a8ab4'); return [x, top]; },
  tor(g, x, b, c) { g.R(x - 1, b - 23, 36, 4, c); g.R(x + 10, b - 26, 14, 3, c); g.R(x + 15, b - 30, 4, 4, c); g.R(x + 13, b - 28, 8, 2, c); for (let i = 0; i < 6; i++) g.R(x + i * 6 + 1, b - 19, 2, 19, c); },
  reichstag(g, x, b, c) { g.R(x, b - 14, 40, 14, c); g.R(x, b - 19, 7, 19, c); g.R(x + 33, b - 19, 7, 19, c); g.R(x + 12, b - 18, 16, 4, c); for (let dy = 0; dy < 8; dy++) { const hw = Math.round(Math.sqrt(64 - dy * dy)); g.R(x + 20 - hw, b - 19 - dy, hw * 2, 1, 'rgba(154,223,255,.35)'); g.P(x + 20 - hw, b - 19 - dy, c); g.P(x + 19 + hw, b - 19 - dy, c); } },
  dom(g, x, b, c) { g.R(x, b - 14, 32, 14, c); for (let dy = 0; dy < 10; dy++) { const hw = Math.round(Math.sqrt(100 - dy * dy)); g.R(x + 16 - hw, b - 14 - dy, hw * 2, 1, c); } g.R(x + 14, b - 30, 4, 6, c); g.R(x + 15, b - 34, 2, 4, c); for (const tx of [x + 1, x + 25]) { g.R(tx, b - 21, 6, 7, c); g.circ(tx + 3, b - 21, 3, c, true); } },
  domes(g, x, b, c) { for (let i = 0; i < 3; i++) { g.R(x + i * 16, b - 10, 14, 10, c); g.circ(x + 7 + i * 16, b - 11, 5, c, true); } },
  rathaus(g, x, b, c) { const r = mix(c, '#5a1020', 0.35); g.R(x, b - 12, 36, 12, r); g.R(x + 14, b - 34, 8, 22, r); g.R(x + 13, b - 36, 10, 2, r); g.R(x + 15, b - 40, 6, 4, r); g.R(x + 17, b - 44, 2, 4, r); },
  rathausKsk(g, x, b, c) { g.R(x, b - 12, 40, 12, c); g.R(x + 16, b - 36, 8, 24, c); g.tri(x + 20, b - 46, 10, c); },
  siege(g, x, b, c) { g.R(x - 6, b - 6, 13, 6, c); g.R(x - 4, b - 11, 9, 5, c); g.R(x - 1, b - 36, 3, 25, c); g.R(x - 2, b - 28, 5, 1, c); g.R(x - 2, b - 21, 5, 1, c); g.R(x - 1, b - 41, 3, 5, '#c9a030'); g.P(x - 2, b - 40, '#c9a030'); g.P(x + 2, b - 40, '#c9a030'); },
  oberbaum(g, x, b, c) { g.R(x - 8, b - 13, 52, 3, c); g.R(x, b - 26, 7, 26, c); g.R(x + 30, b - 26, 7, 26, c); g.tri(x + 3, b - 32, 6, c); g.tri(x + 33, b - 32, 6, c); },
  terminal(g, x, b, c) { for (let i = 0; i < 180; i++) { const h = 8 + Math.round(Math.sin(i / 180 * Math.PI) * 6); g.R(x + i, b - h, 1, h, c); if (i % 6 === 0) g.P(x + i, b - h + 3, '#c9a640'); } g.R(x + 80, b - 20, 20, 6, c); },
  radar(g, x, b, c) { g.R(x - 1, b - 22, 3, 22, c); g.circ(x, b - 26, 5, mix(c, '#ffffff', 0.35), true); },
  funkturm(g, x, b, c) { for (let y = b - 46; y < b; y++) { const w = Math.round(1 + (y - (b - 46)) / 9); g.P(x - w, y, c); g.P(x + w, y, c); if (y % 4 === 0) g.R(x - w, y, w * 2 + 1, 1, c); } g.R(x - 4, b - 30, 9, 2, c); g.R(x - 2, b - 44, 5, 2, c); g.R(x, b - 54, 1, 8, c); },
  icc(g, x, b, c) { g.R(x, b - 14, 60, 14, c); g.R(x + 4, b - 18, 52, 4, c); for (let i = 0; i < 60; i += 6) g.R(x + i, b - 20, 2, 6, c); },
  church(g, x, b, c) { g.R(x, b - 14, 16, 14, c); g.R(x + 5, b - 24, 6, 10, c); g.tri(x + 8, b - 36, 12, c); },
  nikolai(g, x, b, c) { g.R(x, b - 16, 24, 16, c); g.R(x + 8, b - 34, 8, 18, c); g.tri(x + 12, b - 42, 8, c); },
  belltower(g, x, b, c) { g.R(x, b - 50, 8, 50, c); g.R(x - 1, b - 52, 10, 3, c); },
  watertower(g, x, b, c) { g.R(x, b - 30, 18, 30, c); g.R(x - 2, b - 34, 22, 6, c); g.tri(x + 9, b - 42, 8, c); },
  platten(g, x, b, c) { g.R(x, b - 30, 20, 30, c); for (let yy = b - 28; yy < b - 2; yy += 3) for (let xx = x + 2; xx < x + 19; xx += 3) if (hsh(x, yy, xx) % 4 === 0) g.P(xx, yy, '#c9a640'); },
  glass(g, x, b, c) { g.R(x, b - 36, 13, 36, c); for (let yy = b - 34; yy < b; yy += 4) g.R(x + 2, yy, 9, 1, 'rgba(154,223,255,.35)'); },
  highrise(g, x, b, c, w, h) { w = w || 14; h = h || 40; g.R(x, b - h, w, h, c); for (let yy = b - h + 3; yy < b; yy += 4) g.R(x + 2, yy, w - 4, 1, 'rgba(201,166,64,.35)'); },
  crane(g, x, b, c) { g.R(x, b - 50, 2, 50, c); g.R(x - 18, b - 50, 30, 2, c); g.R(x + 8, b - 48, 4, 3, c); g.R(x - 16, b - 48, 1, 12, c); g.P(x, b - 52, '#ff3344'); },
  treptowers(g, x, b, c) { g.R(x, b - 52, 14, 52, c); g.R(x + 14, b - 30, 16, 30, c); for (let yy = b - 50; yy < b; yy += 4) g.R(x + 2, yy, 10, 1, 'rgba(201,166,64,.3)'); },
  torhaus(g, x, b, c) { g.R(x, b - 36, 14, 36, c); for (let dy = 0; dy < 7; dy++) { const hw = Math.round(Math.sqrt(49 - dy * dy)); g.R(x + 7 - hw, b - 36 - dy, hw * 2, 1, c); } g.R(x + 6, b - 47, 2, 4, c); g.R(x + 14, b - 20, 40, 20, c); },
  floodmast(g, x, b, c) { g.R(x, b - 46, 2, 46, c); g.R(x - 6, b - 50, 14, 6, c); for (let i = 0; i < 4; i++) g.P(x - 5 + i * 3, b - 48, '#fffbe0'); },
  ferrisSk(g, x, b, c) { for (let a2 = 0; a2 < 40; a2++) { const t = a2 / 40 * 6.283; g.P(x + Math.cos(t) * 18, b - 24 + Math.sin(t) * 18, c); } g.line(x, b - 24, x - 10, b, c); g.line(x, b - 24, x + 10, b, c); },
  nkz(g, x, b, c) { for (let i = 0; i < 90; i++) { const h = 16 + Math.round(Math.pow((i - 45) / 45, 2) * 6); g.R(x + i, b - h, 1, h, c); } },
  tube(g, x, b, c) { g.R(x, b - 16, 70, 10, c); g.circ(x, b - 11, 5, c, true); g.R(x + 60, b - 20, 14, 20, c); },
  ring(g, x, b, c) { for (let i = 0; i < 70; i++) { const h = 8 + Math.round(Math.sin(i / 70 * Math.PI) * 4); g.R(x + i, b - h, 1, h, c); } g.R(x + 30, b - 20, 10, 8, c); },
  gasoSk(g, x, b, c) { for (let i = 0; i < 6; i++) g.R(x + i * 6, b - 44, 1, 44, c); for (let y = b - 44; y < b; y += 8) g.R(x, y, 31, 1, c); },
  brickhall(g, x, b, c) { g.R(x, b - 18, 60, 18, c); g.R(x + 20, b - 30, 4, 12, c); },
  towerT(g, x, b, c) { g.R(x, b - 40, 6, 40, c); g.R(x - 4, b - 46, 14, 6, c); g.R(x - 3, b - 45, 12, 3, 'rgba(154,223,255,.5)'); },
  brain(g, x, b, c) { g.R(x, b - 10, 50, 10, c); for (let dy = 0; dy < 12; dy++) { const hw = Math.round(Math.sqrt(144 - dy * dy) * 1.6); g.R(x + 25 - hw, b - 10 - dy, hw * 2, 1, c); } },
  villaSk(g, x, b, c) { for (let i = 0; i < 4; i++) { g.R(x + i * 34, b - 14, 22, 14, c); g.tri(x + 11 + i * 34, b - 22, 8, c); } },
  aeg(g, x, b, c) { for (let i = 0; i < 4; i++) { g.R(x + i * 24, b - 20, 22, 20, c); g.tri(x + 11 + i * 24, b - 27, 7, c); } g.R(x + 40, b - 42, 8, 22, c); },
  bridgeSk(g, x, b, c) { g.R(x, b - 10, 80, 2, c); for (let i = 0; i < 80; i += 2) g.P(x + i, b - 10 - Math.round(Math.sin(i / 80 * Math.PI) * 8), c); },
  radomeSk(g, x, b, c) { for (let i = 0; i < 90; i++) { const h = Math.round(Math.sin(i / 90 * Math.PI) * 18); g.R(x + i, b - h, 1, h, c); } [[40, 26, 6], [26, 22, 4], [56, 22, 4]].forEach(([dx, h, r]) => g.circ(x + dx, b - h, r, mix(c, '#ffffff', 0.5), true)); },
  cityfar(g, x, b, c) { for (let i = 0; i < 480; i += 7) g.R(i, b - 4 - (hsh('cf', i) % 6), 6, 10, c); },
  kienberg(g, x, b, c) { for (let i = 0; i < 100; i++) { const h = Math.round(Math.sin(i / 100 * Math.PI) * 16); g.R(x + i, b - h, 1, h, c); } },
  hill(g, x, b, c) { for (let i = 0; i < 80; i++) { const h = Math.round(Math.sin(i / 80 * Math.PI) * 12); g.R(x + i, b - h, 1, h, c); } },
  treeline(g, x, b, c) { for (let i = 0; i < 480; i += 5) g.circ(i, b - 8 - (hsh('tl', i) % 6), 5 + (i % 3), c, true); },
  altroofs(g, x, b, c) { for (let i = 0; i < 480; i += 22) { g.R(i, b - 14, 20, 14, c); g.tri(i + 10, b - 20, 6, c); if (i % 3 === 0) g.R(i + 4, b - 22, 2, 6, c); } },
  brickvia(g, x, b, c) { g.R(x, b - 12, 200, 4, c); for (let i = 0; i < 200; i += 16) g.R(x + i, b - 8, 4, 8, c); },
  ringSk(g, x, b, c) { g.R(0, b - 18, 480, 3, c); for (let i = 0; i < 480; i += 40) g.R(i, b - 15, 5, 15, c); for (let i = 60; i < 260; i += 40) { g.R(i, b - 26, 36, 8, mix(c, '#a8323a', 0.5)); } },
  slim(g, x, b, c) { g.R(x, b - 52, 9, 52, c); g.R(x + 2, b - 56, 5, 4, c); for (let yy = b - 50; yy < b; yy += 3) g.P(x + 4, yy, 'rgba(154,223,255,.5)'); },
  buerger(g, x, b, c) { for (let i = 0; i < 480; i += 26) { g.R(i, b - 18 - (i % 3) * 2, 24, 22, c); for (let k = 0; k < 3; k++) g.P(i + 4 + k * 7, b - 12, '#c9a640'); } },
  schloss(g, x, b, c) { g.R(x, b - 14, 46, 14, c); g.R(x + 18, b - 24, 10, 10, c); g.circ(x + 23, b - 25, 4, c, true); },
  court(g, x, b, c) { g.R(x, b - 18, 50, 18, c); g.R(x + 20, b - 34, 10, 16, c); g.tri(x + 25, b - 40, 6, c); },
  eckSk(g, x, b, c) { g.R(x, b - 22, 40, 22, c); g.R(x + 16, b - 30, 8, 8, c); g.circ(x + 20, b - 31, 4, c, true); },
};

// ---- attract screen, fireworks (from v3) ----
function attractOverlay(g, t, frozen) {
  const title = 'START RUN';
  // website v1.6: the title alone on its band (ink y 14..36), no subtitle; the sign above the picture carries the tagline
  g.R(0, 10, W, 30, 'rgba(0,0,44,.55)');
  const x0 = titleGroupX0(title);   // badge + title centred as one group (14b_title_badge.js)
  g.txt2(x0 + 3, 17, title, '#d55e00', 4); g.txt2(x0 + 2, 16, title, '#6a1a72', 4); g.txt2(x0, 14, title, C.cyan, 4);
  drawTitleBadge(g, x0);
  // embedded: the picture itself is the start button (no button beside it), so the prompt names the key as well
  if (frozen || Math.floor(t * 2) % 2 === 0) { const s = typeof PLAYER !== 'undefined' && PLAYER ? (window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'TAP TO START' : EMBED ? 'CLICK OR PRESS ENTER' : 'CLICK TO START') : 'PRESS 1 TO START'; g.R(120 - tw(s) / 2 - 3, 86, tw(s) + 6, 9, C.navy); g.txt(120 - tw(s) / 2, 88, s, C.yellow); }
}
function fireworks(g, t, cols) {
  for (let b = 0; b < 5; b++) {
    const ph = (t * 0.55 + b * 0.37) % 1; const cx = 24 + b * 48 + Math.round(Math.sin(b * 3.1) * 8), cy = 10 + (b * 11) % 22; const rr = 2 + ph * 15; const col = cols[b % cols.length];
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + b; const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr + ph * ph * 6; g.P(px, py, ph < 0.75 ? col : rgba(col, (1 - ph) * 3)); if (ph < 0.5) g.P(cx + Math.cos(a) * rr * 0.6, cy + Math.sin(a) * rr * 0.6, 'rgba(255,255,255,.6)'); }
  }
}

// ---- pixel world map (map view / reduced motion; from v3) ----
