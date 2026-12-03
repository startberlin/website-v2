// ==================================================================
// v5 scene dressing: the traced assets of every scene (V5SCN from the research groups A-C) are placed by type:
//   lamp / tree  rows along the road (replace the generic lamps / trees of the class)
//   near         details beside the road, one every ~16 segments, sides alternating, never the same twice in a row
//   anchor       landmarks: staggered (one early, one around the braking zone, one seen while waiting), in a gap of the street wall
//   over         structures spanning the road or canal (viaduct, bridge, pipe arch), always above eye height + 1 m
//   wall / wallE / wallW   tileable elevations: building line / road edge (railings) / water edge (quays)
//   facade       traced building fronts mixed into the street walls
//   far          far landmarks (1-2 px/m) beyond the street walls; sky: skyline silhouettes
// Nothing is deleted: a scene marked 'remove' keeps its data and is only no longer driven.
// ==================================================================
// test hook: which traced sprites does the game use (every scenery as fork, street and start, both finales, vehicles, skylines)?
function usageScan() {
  const used = {}; const mark = (k, where) => { if (!k || typeof k !== 'string') return; (used[k] = used[k] || new Set()).add(where); };
  const scan = (tr, where) => { tr.segs.forEach(l => l.forEach(it => { if (it.ref) mark(it.ref, where); if (it.train) mark(it.train, where); if (it.mover) mark(it.mover, where); if (it.bridge) mark('kottiSpanSide', where); if (it.torCeil) { mark('lindenTorHi_soffitC', where); mark('lindenTorHi_soffitS', where); } }));
    tr.walls.forEach(w => { if (w.tex && w.tex.key) mark(w.tex.key, where); if (w.end && w.end.key) mark(w.end.key, where); }); tr.dyn.forEach(d => mark(d.ref, where)); (tr.onc || []).forEach(d => mark(d.key, where)); };
  SCN.forEach(s => {
    const kinds = s.role === 'finale' || s.role === 'finale_alt' ? [{ kind: 'finale', n: 5, set: s.id, chosen: 2, co: 'PE', uid: 'u' + s.id }] : [{ kind: 'fork', k: 0, fid: COMPACT[0], lanes: [0, 1, 2, 3], n: 4, set: s.id, dests: SAMPLE_DESTS, chosen: null, uid: 'u' + s.id }, { kind: 'duel', pair: ['EV', 'PE'], n: 2, set: s.id, dests: SAMPLE_DESTS.slice(0, 2), chosen: null, uid: 'd' + s.id }, { kind: 'street', set: s.id, uid: 's' + s.id }];
    kinds.forEach(st => { try { scan(buildTrack(st, 'car'), s.id); } catch (e) { mark('ERROR:' + e.message, s.id); } });
    const c = skylineCanvas(s.id); (c.used || []).forEach(k => mark(k, s.id + ':sky')); const fb = farBand(s.id); (fb.used || []).forEach(k => mark(k, s.id + ':band'));
  });
  try { scan(buildTrack({ kind: 'start', set: 'oberbaum', uid: 'ustart' }, 'car'), 'start'); } catch (e) {}
  Object.values(VSPR).forEach(k => mark(k, 'player')); mark('kottiDeckTop', 'via deck colours (viaRow)');
  const out = {}; Object.keys(REFD).forEach(k => { const base = k.replace(/_v5$/, ''); const u = used[k] || (k !== base && used[base]); out[k] = u ? [...u].slice(0, 6) : null; });
  return out;
}
// v3 element -> traced replacement for this scenery: undefined = keep, null = drop (the replacement is placed by its own type), key = use that sprite
function v5Sub(tr, key) {
  if (typeof V5SUB === 'undefined') return undefined; const V = V5SCN[tr.sd.id]; if (!V) return undefined; const loc = V5SUB[tr.sd.id] || {};
  const own = key in loc; const v = own ? loc[key] : V5SUB['*'][key]; if (v === undefined) return undefined; if (v && !REFD[v]) return undefined;
  if (!own && v && !V.p[v]) return undefined; if (!own && v === null && !Object.keys(V.p).length) return undefined; return v;
}
// scene-specific skyline substitutions: one or all hand-drawn generic kinds become the traced silhouette
const V5SKYSUB = { gleisdreieck_duel: [['highrise', 'potsdamerSky', 99]], tu_campus: [['highrise', 'telefunkenSky', 1]], rooftop: [['church', 'rathausNeukoellnSky', 1]] };
function v5Of(tr) { const V = typeof V5SCN !== 'undefined' ? V5SCN[tr.sd.id] : null; return V && V.dec !== 'remove' ? V : null; }
function v5Keys(V, type) { return V ? Object.keys(V.p).filter(k => V.p[k] === type && refRaw(k)) : []; }
const NIGHTISH = new Set(['night', 'blue', 'dusk']);
// level-of-detail and day/night twins: use one object per scene (the close-up when it exists, the night copy at night)
function v5Pick(keys, sd) {
  const set = new Set(keys); const out = [];
  keys.forEach(k => {
    if (set.has(k + 'Hi') || (/_[LR]$/.test(k) && set.has(k.replace(/_([LR])$/, 'Hi_$1')))) return;            // the Hi close-up of the same object is used instead
    if (/N$/.test(k) && set.has(k.slice(0, -1))) { if (!NIGHTISH.has(sd.time)) return; }  // night copy only at night
    if (/Far$/.test(k) && set.has(k.replace(/Far$/, 'Med'))) return;                         // mid-distance version preferred over the far one
    if (set.has(k + 'N') && NIGHTISH.has(sd.time)) return;
    out.push(k);
  });
  return out;
}
// what the frames of a multi-frame sprite mean (from the tracing notes): animation, lit at night, season, or a variant per instance
const V5FR = { weltzeituhrHi: 'anim', pariserBrunnenHi: 'anim', kultXmasHut: 'anim', raveFloatBox: 'anim', raveFloatBus: 'anim', raveFloatPickup: 'anim', raveCrowd: 'anim', spreeparkWheel: 'anim', gasometerEUREF: 'anim',
  fleaStallHi: 'var', muehlenWall: 'var', gleisTrussU1: 'var', savignyArches_R: 0, lindenTorHi_cols: 0, lindenTorHi_wall: 0,
  kudammPlaneWinter: 'lit', glassTowerSonnenalleeMed: 'lit', tegelTower: 'lit', tegelMainBuilding: 'lit', tegelApronMast: 'lit', dahlemDorfStation: 'lit', dahlemDorfStationHi: 'lit', dahlemLamp: 'lit', marzahnCabin: 'lit', marzahnCabinHi: 'lit', admiralBridge: 'eve',
  lindeUdL: 'udl', kastanieTree: 'blossom' };
function v5Frame(key, sd, j) {
  const R = refRaw(key); const n = R ? R.frames.length : 1; if (n < 2) return 0; const rule = V5FR[key];
  if (typeof rule === 'number') return Math.min(n - 1, rule);
  if (rule === 'lit') return NIGHTISH.has(sd.time) || sd.time === 'dawn' ? 1 : 0;
  if (rule === 'eve') return ['golden', 'dusk', 'blue', 'night'].includes(sd.time) ? 1 : 0;
  if (rule === 'udl') return sd.season === 'summer' ? 1 : 0;
  if (rule === 'blossom') return sd.season === 'spring' ? 1 : 0;
  if (rule === 'var') return (j || 0) % n;
  return 'anim';
}
// how often a detail may appear in one scenery (one U-Bahn entrance, two traffic lights ...)
const NEAR_MAX = { uSignHi: 1, uSign: 1, ampelOstHi: 2, ampelCarHi: 2, litfassHi: 2, brunnenVoelkerHi: 1, trinkbrunnenHi: 2, bakeExitHi: 1, stopSignHi: 2, holzmarktKioskHi: 1, kudammKioskHi: 1, achteckHi: 1, pumpLauchhammerHi: 1, boxiPenguinsHi: 1, berlinClockHi: 1, tegelApronMast: 4, strandkorbYellow: 4, bvgBenchHi: 3, udlBenchHi: 3, kultXmasHut: 4, fleaStallHi: 4, thfRaisedBed_A: 3, thfRaisedBed_B: 3, thfGardenPergola: 2, thfTaxiSignHi: 2, thfEdgeLightHi: 6, spreeNavSignHi: 2, kottiPlatform: 2 };
// sides from the research notes / SCAMPER hints (-1 left, +1 right)
const V5SIDE = { rathausKoepenick: 1, juliusturm: -1, zitadelleWall: -1, behrensbauSpree: 1, spreeQuaySheetPile: 1, wernerwerkHochhaus: 1, tegelTower: -1, tegelMainBuilding: 1, siemensbahnViaduct: -1, hausDesLehrers_L: -1,
  weltzeituhrHi: 1, brunnenVoelkerHi: 1, gasometerEUREF: 1, eurefWasserturm: -1, strandbadHall: 1, uferhallenWorkshop: 1, pankeChannelWall: -1, museumColonnade_R: 1, bodeMuseumDome: -1, bodeMuseumDomeN: -1, oberbaumBridgeElev: -1, eastSideTowerMed: 1, holzmarktVillage_R: 1 };
function sideOfKey(k, j) { if (V5SIDE[k]) return V5SIDE[k]; return /_L$/.test(k) ? -1 : /_R$/.test(k) ? 1 : (j % 2 ? 1 : -1); }
// twins by street character: Kreuzberg / Altbau scenes get the cast-iron pump and the octagonal pissoir, gas-lit scenes the gas lamps
function rs5Twins(sd) { const out = []; if (sd.rs.lamp === 'gas') out.push('gaslampAufsatz', 'gaslampHaenge'); if (['boxi', 'bergmann', 'kanal', 'kotti', 'spaeti', 'sonnenallee', 'fete_weser', 'markthalle'].includes(sd.id)) out.push('pumpLauchhammer', 'achteck'); if (TRAM_SETS.has(sd.id)) out.push('uSign'); return out; }
// traced building fronts drawn with their side face (view 'front+side'): the side strip is cut off when the front is used as a street wall
function facadeCrop(key) { const e = REFD[key]; if (!e || e.view !== 'front+side') return null; const R = refRaw(key); const cut = Math.round(R.w * 0.11); return /_L$/.test(key) ? [0, R.w - cut] : [cut, R.w]; }
function isBand(k) { const R = refRaw(k); return !!R && R.w * R.m > 250; }
function v5Lamps(tr) { return v5Keys(v5Of(tr), 'lamp'); }
function lampSide(k, sg) { if (sg < 0 && /_R$/.test(k) && REFD[k.replace(/_R$/, '_L')]) return k.replace(/_R$/, '_L'); if (sg > 0 && /_L$/.test(k) && REFD[k.replace(/_L$/, '_R')]) return k.replace(/_L$/, '_R'); return k; }
function v5Trees(tr) { return v5Keys(v5Of(tr), 'tree'); }
function v5Present(tr) { const s = new Set(); tr.segs.forEach(l => l.forEach(it => { if (it.ref) s.add(it.ref); if (it.key) s.add(it.key); })); return s; }
function v5Dress(tr, r, spr, ref, add) {
  const V = v5Of(tr); if (!V || tr.tor) return;
  const C = tr.C, cls = tr.cls, kind = tr.kind, sd = tr.sd; const fork = kind === 'fork' || kind === 'duel';
  const s0 = kind === 'start' ? 8 : SEAM + 6; const sEnd = Math.min(fork ? tr.sStop - 3 : (tr.sJoin < 1e8 ? tr.sJoin - 8 : tr.L - DRAW / 2), tr.L - 8);
  const busy = s => fork && (Math.abs(s - tr.sStop) < 5 || Math.abs(s - tr.sAnn) < 4 || Math.abs(s - tr.sPortal) < 6);
  const present = v5Present(tr); const placed = tr.v5placed = [];
  let nput = 0; const put = (s, key, x, ex) => { ex = Object.assign({ fr: v5Frame(key, sd, nput++) }, ex || {}); const it = ref(s, key, x, -0.5, ex); if (it) { placed.push(key); present.add(key); } return it; };
  const elevated = C.land < 0, water = cls === 'water';
  const nearX = (sg, wm) => sg * ((water ? C.hw + 2.6 * MU : cls === 'path' ? C.hw + 1.2 * MU : cls === 'runway' ? C.hw + 3 * MU : elevated ? 2.3 * ROADW : C.hw + 1.6 * MU) + wm * 0.5);
  // -- anchors: one early, one in the braking zone (visible from the start), one beyond the portal (seen while waiting)
  const anchors = v5Pick(v5Keys(V, 'anchor'), sd).filter(k => !present.has(k));
  // the first anchor stands beyond the portal, beside the outermost branch: it is what the player looks at while choosing
  const vh = ((VEH_HW[tr.vstyle] != null ? VEH_HW[tr.vstyle] : 0.95) + 0.6) * MU + (tr.driftMax || 3.2 * MU);
  const outerAt = q => { let m = tr.hwAt(q); for (let i = 0; i < tr.n; i++) m = Math.max(m, Math.abs(laneC(tr, i, q)) + Math.max(vh, branchHW(tr, i, q) + 3.4 * MU)); return m; };
  const slots = fork ? [Math.round(tr.sJoin + 14), Math.round(tr.sAnn + (tr.sStop - tr.sAnn) * 0.45), Math.round(SEAM + (tr.sAnn - SEAM) * 0.22), Math.round(SEAM + (tr.sAnn - SEAM) * 0.6)] : [Math.round(SEAM + (sEnd - SEAM) * 0.55), Math.round(SEAM + (sEnd - SEAM) * 0.2), Math.round(SEAM + (sEnd - SEAM) * 0.85), Math.round(SEAM + (sEnd - SEAM) * 0.38)];   /* v5.2: spread over the longer scenes */
  anchors.slice(0, 4).forEach((k, j) => {
    const R = refRaw(k); const wm = R.w * R.m * MU; const sg = sideOfKey(k, j + (tr.seed & 1)); const s = Math.min(tr.L - 12, slots[j]); const vista = fork && j === 0;
    if (R.w * R.m < 8) { put(vista ? s - 18 : s, k, vista ? sg * (outerAt(s - 18) + 1.5 * MU + wm * 0.5) : nearX(sg, wm) + sg * 1.5 * MU, { big: true }); return; }
    const X = vista ? sg * (Math.max(outerAt(s), tr.sideX || C.side) + 3 * MU + wm * 0.5) : sg * (Math.max(tr.sideX || C.side, C.hw + 3 * MU) + 4 * MU + wm * 0.32);
    put(s, k, X, { big: true });
    if (!elevated) clearWalls(tr, sg, s - 60, s + 4, Math.abs(X) + wm * 0.5);
  });
  // -- structures spanning the road / canal: once, early enough to be seen from far, never inside a seam or the portal
  v5Keys(V, 'over').filter(k => !present.has(k)).forEach((k, j) => { const R = refRaw(k); let s = Math.round(SEAM + 30 + j * 40); while (busy(s)) s += 3; if (s < sEnd) put(s, k, 0, { big: true, plane: water ? 'T' : 'L', over: true }); });
  // -- tileable elevations: building line, road edge, water edge
  const cur = { '-1': SEAM + 14, '1': SEAM + 14 };   // several traced elevations on one side follow each other, they never cover one another
  v5Keys(V, 'wall').forEach((k, j) => { const sides = /_[LR]$/.test(k) || V5SIDE[k] ? [sideOfKey(k, 0)] : [j % 2 ? 1 : -1]; sides.forEach(sg => {
    const nf = refRaw(k).frames.length; const tex = refTex(k, sd.tint); const len = tex.w * tex.m * MU / SEG; const a = Math.round(cur[sg] + (j ? 6 : 0)); if (a > sEnd - 30) return; const b = Math.min(sEnd + 30, a + Math.max(len * 1.5, 60)); cur[sg] = b + 4;
    const X = Math.max(tr.sideX || C.side, C.hw + 2 * MU); clearWalls(tr, sg, a, b, X + 2 * MU);
    for (let s = a, q = 0; s < b; s += len, q++) { const fr = v5Frame(k, sd, q); const tx = typeof fr === 'number' && fr > 0 ? refTex(k, sd.tint, null, fr) : tex; addWall(tr, { sg, x: X, s0: s, s1: Math.min(b, s + len), u0: 0, tex: tx, h: tex.h * tex.m * MU, end: null, depth: 8 * MU, shadeF: sg < 0 ? 0.86 : 1, plane: 'L', y0: 0, v5: true }); }
    placed.push(k); }); });
  v5Keys(V, 'wallE').forEach((k, j) => { const sides = /_[LR]$/.test(k) ? [sideOfKey(k, 0)] : [-1, 1]; const tex = refTex(k, sd.tint); const len = tex.w * tex.m * MU / SEG;
    // on an elevated track (viaduct, roof, cable car) the railing / fence belongs to the street below (e.g. the lawn fence of the Kotti square under the viaduct)
    sides.forEach(sg => { for (let s = s0; s < sEnd; s += len) addWall(tr, { sg, x: elevated ? 0.9 * ROADW + 0.2 * MU : C.hw + (water ? 0.6 : 0.35) * MU, s0: s, s1: Math.min(sEnd, s + len), u0: 0, tex, h: tex.h * tex.m * MU, end: null, depth: 0, shadeF: 1, plane: water || elevated ? 'L' : 'T', y0: 0, open: true, below: elevated }); });
    placed.push(k); });
  v5Keys(V, 'wallW').forEach((k, j) => { const tex = refTex(k, sd.tint); const len = tex.w * tex.m * MU / SEG; const sides = /_[LR]$/.test(k) || V5SIDE[k] ? [sideOfKey(k, 0)] : [-1, 1];
    sides.forEach(sg => { const X = water ? C.hw : Math.max(tr.sideX || C.side, C.hw + 2 * MU) + 2 * MU; for (let s = s0 + (water ? 0 : 20); s < sEnd; s += len) addWall(tr, { sg, x: X, s0: s, s1: Math.min(sEnd, s + len), u0: 0, tex, h: tex.h * tex.m * MU, end: null, depth: 0, shadeF: sg < 0 ? 0.9 : 1, plane: water ? 'T' : 'L', y0: 0, open: true }); });
    placed.push(k); });
  // -- landmarks that close the view along the street: straight ahead beyond the junction (seen while waiting; they fade out with the old scenery)
  if (fork) v5Keys(V, 'axis').filter(k => !present.has(k)).forEach((k, j) => put(Math.min(tr.L - 12, Math.round(Math.max(tr.sJoin + 24, tr.sStop + 110)) + j * 30), k, 0, { big: true, axis: true }));
  else v5Keys(V, 'axis').filter(k => !present.has(k)).forEach((k, j) => { const R = refRaw(k); put(Math.min(tr.L - 12, sEnd - 10), k, (j % 2 ? 1 : -1) * (Math.max(tr.sideX || C.side, C.hw) + 30 * MU + R.w * R.m * MU * 0.5), { big: true }); });
  // -- far landmarks: beyond the street walls, ahead of the stop (visible while braking and waiting); very wide ones (a 1.2 km terminal) live in the far band
  v5Pick(v5Keys(V, 'far'), sd).filter(k => !present.has(k) && !isBand(k)).forEach((k, j) => { const R = refRaw(k); const wm = R.w * R.m * MU; const sg = sideOfKey(k, j + 1);
    const s = Math.min(tr.L - 10, (fork ? tr.sStop + 70 : sEnd) + j * 23); put(s, k, sg * (Math.max(tr.sideX || C.side, C.hw) + (R.m >= 1 ? 70 : 40) * MU + wm * 0.3), { big: true }); });
  // -- mid layer: the 4 px/m twins of the close-up furniture stand down the side streets (where the street wall opens)
  if (URBAN_SIDES.has(sd.rs.L) || URBAN_SIDES.has(sd.rs.R) || sd.rs.L === 'linden' || sd.rs.L === 'plaza') {
    const twins = [...new Set(v5Keys(V, 'near').concat(v5Lamps(tr)).map(k => k.replace(/Hi(_[LR])?$/, '$1')).filter(k => REFD[k] && !/Hi$/.test(k)).concat(cls === 'road' || cls === 'tram' ? ['litfass', 'ampelOst', 'ampelCar'] : ['bvgBench']).concat(rs5Twins(sd)))].filter(k => refRaw(k));
    let ti = 0; [[-1, tr.gapL], [1, tr.gapR]].forEach(([sg, gaps]) => { if (!gaps) return; for (let q = s0; q < sEnd; q++) { if (gaps[q] !== 1 || gaps[q - 1] === 1) continue; const X = Math.max(tr.sideX || C.side, C.hw + 2 * MU);
      const k1 = twins[ti++ % twins.length]; put(q + 2, k1, sg * (X + 1.5 * MU), {}); const k2 = twins[ti++ % twins.length]; if (k2 !== k1) put(q + 6, k2, sg * (X + 9 * MU), {}); } });
  }
  // -- an oncoming tram on the other track (traced front view), only on the straight before the junction
  if (cls === 'tram' && REFD.tramFrontHi) { const a = SEAM + 30, b = Math.min(fork ? tr.sSplit - 12 : sEnd, tr.L - 10); if (b - a > 60) tr.onc = [{ key: 'tramFrontHi', s0: b, len: b - a, v: 11, ph: r() * (b - a) }]; placed.push('tramFrontHi'); }
  // -- near details: the scene's own furniture, sides alternating, never the same twice in a row
  const near = v5Pick(v5Keys(V, 'near'), sd).concat(anchors.slice(4)).filter(k => refRaw(k));
  const procK = (V.k || []).map(k => k.slice(2)).filter(k => SDEF[k] && !present.has(k) && !['crane', 'buoy', 'rlight', 'catmast', 'bridgerail', 'rail', 'treeline', 'trainLow'].includes(k));
  const pool = near.map(k => ['r', k]).concat(procK.map(k => ['k', k]));
  if (pool.length && !['rope'].includes(cls)) {
    let j = 0, last = ''; const cnt = {}; const maxOf = k => NEAR_MAX[k] != null ? NEAR_MAX[k] : /Hi$/.test(k) && refRaw(k) && refRaw(k).w * refRaw(k).m > 5 ? 1 : 3;
    for (let s = s0 + 4 + (tr.seed % 7), guard = 0; s < sEnd - 2 && guard < 200; s += 17 + ((j * 7) % 6), guard++) {
      if (busy(s)) continue; const free = pool.filter(p => (cnt[p[1]] || 0) < maxOf(p[1]) && p[1] !== last); if (!free.length) break;
      const p = free[j % free.length]; last = p[1]; cnt[p[1]] = (cnt[p[1]] || 0) + 1;
      const sg = j % 2 ? 1 : -1;
      if (p[0] === 'r') { const R = refRaw(p[1]); const sgk = /_[LR]$/.test(p[1]) ? sideOfKey(p[1], 0) : sg; put(s, p[1], nearX(sgk, R.w * R.m * MU), { plane: 'L' }); }
      else { const S = getSprite(p[1]); spr(s, p[1], nearX(sg, S.w * 30 * 1.25), 30 * 1.25, -0.5, { fps: 2 }); placed.push(p[1]); }
      j++;
    }
  }
}

