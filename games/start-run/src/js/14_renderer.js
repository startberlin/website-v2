// ==================================================================
// v4 renderer: sky, skyline, far layer, two ground planes (vehicle plane + land plane),
// textured street walls with end faces, billboards, in-world signs, the traced player vehicle.
// ==================================================================
const FARB = {};
// skyline: traced *Sky silhouettes recoloured to the haze, other kinds from the v3 silhouette set
function skylineCanvas(id) {
  id = id || 'oberbaum'; if (SKYLINES[id]) return SKYLINES[id];
  const s = SETS[id] || SETS.oberbaum; const c = mkCanvas(480, 68); const g = makeG(c.getContext('2d')); const r = rng(hashStr('sky' + id)); const b = 68;
  const dark = ['night', 'blue', 'dusk'].includes(s.time);
  const near = dark ? mix(s.pal.sky1, '#05051a', 0.5) : mix(mix(s.pal.sky1, s.pal.sky2, 0.55), '#2a2a4a', 0.35), far = mix(near, s.pal.sky2, 0.35);
  for (let x = 0; x < 480;) { const w = 6 + Math.floor(r() * 10), h = 3 + Math.floor(r() * 6); g.R(x, b - h, w, h, far); x += w; }
  c.tv = null;
  let list = (s.rs.sk || []).concat(EXTRA_SKY[id] || []);
  { // v5: hand-drawn skyline kinds replaced by the traced silhouettes, then every other traced silhouette of the scene at a free place
    const V = typeof V5SCN !== 'undefined' ? V5SCN[id] : null; const vs = V ? (V.sky || []).filter(k => REFD[k]) : [];
    if (V && typeof V5SUB !== 'undefined') list = list.filter(e => { const loc = V5SUB[id] || {}; const v = e[0] in loc ? loc[e[0]] : V5SUB['*'][e[0]]; return v !== null || !Object.keys(V.p).length; });
    list = list.map(e => { const rk = SKY_REPL[e[0]]; const pick = rk && (vs.find(k => rk.includes(k)) || rk.find(k => REFD[k])); return pick ? [pick, e[1], e[2], e[3]] : e; });
    (V5SKYSUB[id] || []).forEach(([kind, key, n]) => { if (!REFD[key]) return; let left = n, done = false; list = list.filter(e => { if (e[0] !== kind || left <= 0) return true; left--; if (done) return false; done = true; e[0] = key; return true; }); });
    const have = new Set(list.map(e => SKY_REF[e[0]] || e[0])); if (have.has('thfTerminalSky')) { list = list.filter(e => (SKY_REF[e[0]] || e[0]) !== 'tempelhofSky'); have.delete('tempelhofSky'); vs.splice(0, vs.length, ...vs.filter(k => k !== 'tempelhofSky')); }
    vs.filter(k => !have.has(k) && !(k === 'treptowersSky' && have.has('oberbaumTreptowersSky')) && !(k === 'oberbaumTreptowersSky' && have.has('treptowersSky'))).forEach((k, i) => { let x = (70 + i * 137) % 480; for (let q = 0; q < 9 && list.some(e => Math.abs(e[1] - x) < 34); q++) x = (x + 53) % 480; list.push([k, x]); have.add(k); });
  }
  list.forEach(([kind, x, p1, p2]) => {
    const rk = SKY_REF[kind] || (REFD[kind] ? kind : null);
    if (rk) { const S = skySil(rk, near, far); if (!S) return; (c.used = c.used || []).push(rk); const sc = kind === 'tv' && p1 ? Math.min(1.25, p1) : 1; const w = Math.round(S.w * sc), h = Math.round(S.h * sc); g.ctx.drawImage(S.c[0], Math.round(x - w / 2), b - h, w, h); if (kind === 'tv') c.tv = [x, b - h + 1]; return; }
    if (!LM[kind]) return; LM[kind](g, x, b, kind === 'siege' ? near : (kind === 'cityfar' || kind === 'treeline' || kind === 'altroofs' || kind === 'buerger' ? far : near), p1, p2);
  });
  return (SKYLINES[id] = c);
}
// far layer (third depth layer): roofscape / tree line / far bank, a bit more parallax than the skyline
function farBand(id) {
  if (FARB[id]) return FARB[id]; const s = SETS[id] || SETS.oberbaum; const c = mkCanvas(480, 46); const g = makeG(c.getContext('2d'));
  const T = TINTS[s.tint] || TINTS.day; const dark = ['night', 'blue', 'dusk'].includes(s.time);
  const base = dark ? mix(s.pal.sky1, '#0a0a24', 0.35) : mix(s.pal.sky2, '#3a3a5a', 0.5);
  const greenSide = GREEN_SIDES.has(s.rs.L) && GREEN_SIDES.has(s.rs.R) || s.cls === 'path' || s.cls === 'runway';
  if (s.cls === 'roof' || (!greenSide && (URBAN_SIDES.has(s.rs.L) || URBAN_SIDES.has(s.rs.R) || s.cls === 'via'))) {
    const src = refCanvas('roofCityFar', { tint: T.m, lit: 0 })[0]; (c.used = c.used || []).push('roofCityFar'); g.ctx.globalAlpha = 0.9; g.ctx.drawImage(src, 0, 0); g.ctx.globalAlpha = 1;
    if (!dark) { g.ctx.globalCompositeOperation = 'source-atop'; g.ctx.fillStyle = rgba(base, 0.35); g.ctx.fillRect(0, 0, 480, 46); g.ctx.globalCompositeOperation = 'source-over'; }
  } else {
    const tc = mix(s.gr.green[0], base, 0.55); for (let x = 0; x < 480; x++) { const h = 6 + Math.round(3 * Math.sin(x * 0.11) + 2 * Math.sin(x * 0.37 + 2) + (hashStr('fb' + id + x) % 3)); g.R(x, 46 - h, 1, h, (x % 9 < 4) ? tc : shade(tc, -0.08)); }
  }
  { // v5: very wide far landmarks (a 1.2 km airport terminal) as a strip in the far band, at the size they have from about 500 m
    const V = typeof V5SCN !== 'undefined' ? V5SCN[id] : null; if (V) Object.keys(V.p).filter(k => V.p[k] === 'far' && isBand(k)).forEach((k, i) => { const R = refRaw(k); const cv = refCanvas(k, { tint: T.m, lit: T.lit })[0]; const w = Math.min(470, Math.round(R.w * R.m * 0.28)), h = Math.max(4, Math.round(R.h * w / R.w)); g.ctx.drawImage(cv, (60 + i * 200) % 480 - (w > 400 ? 50 : 0), 46 - h, w, h); (c.used = c.used || []).push(k); }); }
  return (FARB[id] = c);
}

// ---- projection helpers --------------------------------------------------------
function mkView(V) {
  const tr = V.tr, nx = tr.next, JN = nx ? nx.J : Infinity;
  const camZ = V.camZ, camd = V.camd || CAMD_CRUISE, CH = V.ch || chU('car'), hh = HH + Math.round(V.sway || 0);
  const base = Math.floor(camZ / SEG), pct = (camZ - base * SEG) / SEG;
  const cvAt = s => (s >= JN) ? (nx.tr.curve[s - JN] || 0) : (tr.curve[s] || 0);
  const xs = new Float32Array(DRAW + 4); let x = 0, dx = -(cvAt(base) * pct);
  for (let n = 0; n <= DRAW + 3; n++) { xs[n] = x; x += dx; dx += cvAt(base + n); }
  const P = { tr, nx, JN, camZ, camd, CH, hh, base, xs, camX: V.camX, t: V.t };
  P.own = s => s >= JN ? { T: nx.tr, sR: s - JN, SX: nx.X } : { T: tr, sR: s, SX: 0 };
  P.xc = sf => { const n = sf - base; const i = Math.floor(n); if (i < 0) return xs[0]; if (i >= DRAW + 3) return xs[DRAW + 3]; return xs[i] + (xs[i + 1] - xs[i]) * (n - i); };
  P.kAt = zr => camd / zr * HW;
  P.sx = (sf, X, k) => HW + (P.xc(sf) + X - P.camX) * k;
  P.landY = T => (T.C.land || 0) * MU;
  return P;
}

// ---- v5 transition zone: terrain colours and side types of two sceneries blend over 70 segments (40 before the seam, 30 after) ----
const TZ_BEFORE = 40, TZ_AFTER = 30;
const MIXSD = new Map();
function mixColors(a, b, u) {
  if (typeof a === 'string' && typeof b === 'string' && /^#[0-9a-f]{6}$/i.test(a) && /^#[0-9a-f]{6}$/i.test(b)) return mix(a, b, u);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mixColors(x, b[i] != null ? b[i] : x, u));
  return u < 0.5 ? a : b;
}
function mixedSd(sdA, sdB, u, flip) {
  const q = Math.round(u * 16) / 16; const key = sdA.id + '>' + sdB.id + ':' + q + (flip ? 'f' : ''); let m = MIXSD.get(key); if (m) return m;
  const gr = {}; for (const k in sdA.gr) gr[k] = mixColors(sdA.gr[k], sdB.gr[k] != null ? sdB.gr[k] : sdA.gr[k], q);
  m = Object.assign({}, sdA, { gr, rs: flip ? Object.assign({}, sdA.rs, { L: sdB.rs.L, R: sdB.rs.R }) : sdA.rs }); if (MIXSD.size > 4000) MIXSD.clear(); MIXSD.set(key, m); return m;
}
function zoneO(P, o, sAbs, y) {
  let other = null, w = 0; const span = TZ_BEFORE + TZ_AFTER;
  if (o.T === P.tr && P.nx && sAbs > P.JN - TZ_BEFORE) { other = P.nx.tr.sd; w = smooth((sAbs - (P.JN - TZ_BEFORE)) / span); }
  else if (o.T !== P.tr && sAbs - P.JN < TZ_AFTER) { other = P.tr.sd; w = 1 - smooth((sAbs - (P.JN - TZ_BEFORE)) / span); }
  else if (o.T === P.tr && P.tr.prevSd && sAbs < TZ_AFTER) { other = P.tr.prevSd; w = 1 - smooth((sAbs + TZ_BEFORE) / span); }
  if (!other || w <= 0.02 || other === o.T.sd) return o;
  const flip = (((y * 7 + Math.floor(sAbs) * 5) % 16) + 0.5) / 16 < w;   // the other scene's side types appear row by row (dithered), not at one line
  return { T: o.T, sR: o.sR, SX: o.SX, sd: mixedSd(o.T.sd, other, w, flip) };
}
// ---- ground: two planes ----------------------------------------------------------
function drawGround(g, ctx, P, V) {
  const { hh, CH, camd } = P; const t = V.t;
  const yTop = Math.ceil(hh + 0.6);
  for (let y = H - 1; y >= yTop; y--) {
    const dy = y + 0.5 - hh;
    // vehicle plane
    const zT = camd * HW * CH / dy; const sTf = (P.camZ + zT) / SEG; const sT = Math.floor(sTf); let oT = P.own(sT); const TT = oT.T;
    // land plane of whichever track owns that depth
    let LY = P.landY(TT); let zL = LY < CH ? camd * HW * (CH - LY) / dy : Infinity; let sLf = (P.camZ + zL) / SEG; let oL = P.own(Math.floor(sLf));
    if (oL.T !== TT) { const LY2 = P.landY(oL.T); const zL2 = LY2 < CH ? camd * HW * (CH - LY2) / dy : Infinity; LY = LY2; zL = zL2; sLf = (P.camZ + zL) / SEG; oL = P.own(Math.floor(sLf)); }
    const far = Math.min(zT, zL) > DRAW * SEG;
    if (far) { g.R(0, y, W, 1, TT.sd.gr.haze); continue; }
    oT = zoneO(P, oT, sTf, y); oL = zoneO(P, oL, sLf, y);
    if (LY === 0 || TT.cls === 'rope' && false) { landRow(g, P, y, zT, sTf, oT, V, true); trackRow(g, P, y, zT, sTf, oT, V, false); }
    else if (LY < 0) { landRow(g, P, y, zL, sLf, oL, V, false); trackRow(g, P, y, zT, sTf, oT, V, true); }
    else { trackRow(g, P, y, zT, sTf, oT, V, true, true); landRow(g, P, y, zL, sLf, oL, V, false, true); }
    const fz = Math.min(zT, zL); const fog = clamp((fz - 11000) / (DRAW * SEG - 11000), 0, 1);
    if (fog > 0.02) { ctx.globalAlpha = Math.pow(fog, 1.3) * 0.9; g.R(0, y, W, 1, TT.sd.gr.haze); ctx.globalAlpha = 1; }
  }
}
// land plane row: sidewalks, side streets, grass, the street below a viaduct, gardens below the cable car
function landRow(g, P, y, z, sf, o, V, samePlane, masked) {
  const T = o.T, sd = o.sd || T.sd, gr = sd.gr, cls = T.cls, sR = sf - (o.T === P.tr ? 0 : P.JN), s = Math.floor(sR);
  const k = P.kAt(z), cx = HW + (P.xc(sf) + o.SX - P.camX) * k; const band = (Math.floor(sf) >> 2) & 1; const t = P.t;
  const X2 = X => cx + X * k;
  const regs = regionsAt(T, sR);
  const fill = (x0, x1, col) => { if (x1 > x0) g.R(x0, y, x1 - x0, 1, col); };
  const sideCol = type => GREEN_SIDES.has(type) ? gr.green[band] : WATER_SIDES.has(type) ? gr.water[((Math.floor(sf) + Math.floor(t * 3)) >> 1) & 1] : gr.land[band];
  const rs = sd.rs;
  if (T.tor && sR >= T.plazaS) { torRow(g, P, y, z, sf, o); return; }   // v5 finale: Pariser Platz, the gate, Platz des 18. Maerz
  if (cls === 'rope') {   // gardens of the world far below: patchwork beds and paths
    for (let m = -16; m <= 16; m++) { const p0 = X2(m * 700), p1 = X2(m * 700 + 700); if (p1 < 0 || p0 > W) continue; const hv = hsh('gd', m, Math.floor(sf / 5)) % 6; fill(Math.max(0, p0), Math.min(W, p1), ['#4a8a3a', '#5a9a4a', '#6a8a3a', '#d890b0', '#8a6a3a', '#c8b060'][hv]); g.P(p0, y, '#c8b890'); }
    if (Math.floor(sf / 5) !== Math.floor((sf - 0.25) / 5)) g.R(0, y, W, 1, '#c8b890'); return;
  }
  if (cls === 'roof') {   // the city far below the deck
    g.R(0, y, W, 1, band ? '#141430' : '#18183a'); if ((Math.floor(sf) * 7 + y) % 4 === 0) for (let xx = (Math.floor(sf) * 13) % 9; xx < W; xx += 7) g.P(xx, y, (xx + Math.floor(sf)) % 3 ? '#c9a640' : '#0a8fa6'); return;
  }
  if (cls === 'via') {    // Skalitzer Straße below the viaduct: two carriageways, median in the viaduct's shadow, sidewalks
    g.R(0, y, W, 1, gr.land[band]);
    const sw = mix(gr.walk[band], '#000000', 0.15); fill(Math.max(0, X2(-2.9 * ROADW)), Math.min(W, X2(2.9 * ROADW)), sw);
    fill(Math.max(0, X2(-2.3 * ROADW)), Math.min(W, X2(2.3 * ROADW)), gr.road[band]);
    fill(Math.max(0, X2(-0.9 * ROADW)), Math.min(W, X2(0.9 * ROADW)), shade(gr.road[band], -0.35));
    if (((Math.floor(sf) >> 1) & 1) === 0) for (const X of [-1.6, 1.6]) g.R(X2(X * ROADW) - 0.5, y, Math.max(1, 40 * k), 1, gr.lane);
    return;
  }
  // same-plane or water-bank land: start with the side colours split at the centre line
  const LT = rs.L, RT = rs.R;
  if (!masked) { fill(0, Math.min(W, cx), sideCol(cls === 'water' ? 'altbau' : LT)); fill(Math.max(0, cx), W, sideCol(cls === 'water' ? 'altbau' : RT)); }
  // track edges at this depth
  let eL = Infinity, eR = -Infinity; regs.forEach(rg => { eL = Math.min(eL, rg.c - rg.hw); eR = Math.max(eR, rg.c + rg.hw); });
  if (masked) {           // water class: land only outside the canal regions
    const segsX = []; regs.forEach(rg => segsX.push([X2(rg.c - rg.hw), X2(rg.c + rg.hw)])); segsX.sort((a, b) => a[0] - b[0]);
    let x0 = 0; const landCol = gr.walk[band];
    segsX.forEach(([a, b]) => { fill(Math.max(0, x0), Math.min(W, a), landCol); x0 = Math.max(x0, b); }); fill(Math.max(0, x0), W, landCol);
    // promenade, then grass strip, then street/lot behind the trees
    const pl = X2(eL - 7 * MU), pr = X2(eR + 7 * MU); fill(0, Math.min(W, pl), gr.green[band]); fill(Math.max(0, pr), W, gr.green[band]);
    const sl = X2(eL - 12 * MU), sr2 = X2(eR + 12 * MU); fill(0, Math.min(W, sl), gr.road[band]); fill(Math.max(0, sr2), W, gr.road[band]);
    const bl = X2(-(T.sideX || 0) - 1 * MU), br = X2((T.sideX || 0) + 1 * MU); fill(0, Math.min(W, bl), gr.walk[band]); fill(Math.max(0, br), W, gr.walk[band]);
    return;
  }
  if (sR < SEAM && T.kind !== 'start') {   // seam: water under the bridge / jetty / station surroundings
    const wc = gr.water[((Math.floor(sf) + Math.floor(t * 3)) >> 1) & 1];
    if (T.seamType === 'bridge' || T.seamType === 'jetty') { fill(0, W, wc); return; }
    if (T.seamType === 'station') { fill(0, W, '#2a2a3a'); return; }
  }
  if ((T.kind === 'fork' || T.kind === 'duel' || T.kind === 'finale') && sR > T.sPortal - 0.5 && regs.length > 1) {
    const gc = cls === 'runway' || cls === 'path' || cls === 'road' || cls === 'tram' ? gr.green[band] : gr.land[band]; fill(Math.max(0, X2(eL)), Math.min(W, X2(eR)), gc);
    if (cls === 'road' && (Math.floor(sf * 2) % 3) === 0) fill(Math.max(0, X2(eL)), Math.min(W, X2(eR)), shade(gc, 0.08));
  }
  // sidewalks and building lines (urban), side streets in the gaps, promenades along water
  const sX = T.sideX || T.C.side;
  [[-1, LT, T.gapL], [1, RT, T.gapR]].forEach(([sg, type, gaps]) => {
    const edge = sg < 0 ? eL : eR; const gp = gaps ? gaps[Math.max(0, Math.min(gaps.length - 1, s))] : 0;
    const a = X2(edge), b = X2(sg * sX);
    if (cls === 'path' || cls === 'runway') { if (cls === 'path' && URBAN_SIDES.has(type)) { const lo = Math.min(X2(edge + sg * 1.2 * MU), b), hi = Math.max(X2(edge + sg * 1.2 * MU), b); fill(Math.max(0, lo), Math.min(W, hi), gr.walk[band]); } return; }
    if (URBAN_SIDES.has(type) || type === 'linden' || type === 'plaza' || type === 'market' || type === 'viaduct' || type === 'brickvia') {
      const lo = Math.min(a, b), hi = Math.max(a, b); const wc = gr.walk[band];
      fill(Math.max(0, lo), Math.min(W, hi), wc);
      if (gr.mosaic && hi - lo > 6) for (let xx = Math.ceil(Math.max(0, lo)); xx < Math.min(W, hi); xx += 2) if (((xx + y + Math.floor(sf)) % 4) === 0) g.P(xx, y, shade(wc, 0.1));
      // contact shadow at the wall base
      const shw = Math.max(1, 1.2 * MU * k); if (gp === 0 && (URBAN_SIDES.has(type))) fill(sg < 0 ? Math.max(0, b - 0) : Math.max(0, b - shw), sg < 0 ? Math.min(W, b + shw) : Math.min(W, b), 'rgba(0,0,20,.28)');
      if (gp === 1) { const c0 = X2(sg * (sX - 2.5 * MU)); fill(sg < 0 ? 0 : Math.max(0, c0), sg < 0 ? Math.min(W, c0) : W, gr.road[band]); if ((Math.floor(sf) % 3) === 0) fill(sg < 0 ? 0 : Math.max(0, c0), sg < 0 ? Math.min(W, c0) : W, shade(gr.road[band], 0.06)); }
      if (gp === 2) { const c0 = X2(sg * sX); fill(sg < 0 ? 0 : Math.max(0, c0), sg < 0 ? Math.min(W, c0) : W, mix(gr.land[band], '#5a6a4a', 0.3)); }
    } else if (WATER_SIDES.has(type)) {
      const p = X2(edge + sg * 3.2 * MU); const lo = Math.min(a, p), hi = Math.max(a, p); fill(Math.max(0, lo), Math.min(W, hi), gr.walk[band]);
      if (((Math.floor(sf) + Math.floor(t * 2)) % 3) === 0) { const span = sg < 0 ? lo : W - hi; if (span > 2) g.P(sg < 0 ? (hashStr(Math.floor(sf) + '/' + y) % Math.max(1, Math.floor(lo))) : hi + (hashStr(Math.floor(sf) + 'r' + y) % Math.max(1, Math.floor(span))), y, gr.sparkle); }
    }
  });
}
// vehicle plane row: asphalt, rails, deck, water, path, roof deck, runway, seam surfaces, fork lanes
function trackRow(g, P, y, z, sf, o, V, fullFill, waterUnder) {
  const T = o.T, sd = o.sd || T.sd, gr = sd.gr, cls = T.cls, sR = sf - (o.T === P.tr ? 0 : P.JN), s = Math.floor(sR);
  const k = P.kAt(z), cx = HW + (P.xc(sf) + o.SX - P.camX) * k; const band = (Math.floor(sf) >> 2) & 1; const t = P.t;
  const X2 = X => cx + X * k; const fill = (x0, x1, col) => { x0 = Math.max(0, x0); x1 = Math.min(W, x1); if (x1 > x0) g.R(x0, y, x1 - x0, 1, col); };
  const wcol = gr.water[((Math.floor(sf) + Math.floor(t * 4)) >> 1) & 1];
  if (cls === 'rope' && !(sR < SEAM && T.kind !== 'start')) return;
  if (T.tor && sR >= T.plazaS) return;   // the plaza rows are drawn whole by torRow
  if (waterUnder) { fill(0, W, wcol); if (((Math.floor(sf) * 3 + Math.floor(t * 3)) % 4) === 0) for (let xx = (Math.floor(sf) * 13) % 17; xx < W; xx += 23) g.R(xx, y, 2, 1, gr.sparkle); }
  const regs = regionsAt(T, sR); const seam = sR < SEAM && T.kind !== 'start';
  const segStart = Math.floor(sf) !== Math.floor(sf - 0.06 * (z / 4000 + 0.5));
  for (const rg of regs) {
    const hw = rg.hw, L = X2(rg.c - hw), R = X2(rg.c + hw); if (R < -2 || L > W + 2) continue;
    const cw = Math.max(1, hw * 0.06 * k);
    if (seam) { seamRow(g, P, y, sf, T, rg, L, R, k, band); continue; }
    if (cls === 'water') {
      if (!waterUnder) fill(L, R, wcol);
      if (((Math.floor(sf) + Math.floor(t * 4)) % 3) === 0) { const hx = L + (hashStr(Math.floor(sf) + 'w' + y) % Math.max(1, Math.floor(R - L))); g.R(hx, y, Math.max(1, k * 60), 1, 'rgba(255,255,255,.5)'); }
      if (rg.lanes > 2 && rg.split) for (let j = 1; j < rg.lanes; j++) { const X = rg.c - hw + j * 2 * hw / rg.lanes; if (((Math.floor(sf * 2)) & 1) === 0) g.R(X2(X) - 0.5, y, Math.max(1, 30 * k), 1, 'rgba(255,255,255,.35)'); }
      continue;
    }
    if (cls === 'via') { viaRow(g, P, y, sf, sR, T, rg, L, R, k, band, X2); continue; }
    if (cls === 'path') {
      const pc = mix(gr.road[0], '#c8b890', 0.5); fill(L, R, band ? pc : shade(pc, -0.05)); fill(L - cw, L, '#7a8a6a'); fill(R, R + cw, '#7a8a6a');
      for (let xx = Math.ceil(Math.max(0, L)); xx < Math.min(W, R); xx += 3) if (((xx + y + Math.floor(sf)) % 5) === 0) g.P(xx, y, shade(pc, -0.12));
      // green cycle-lane markings, split into one lane per exit at the junction
      const gm = '#2e9a4a'; if (rg.split || rg.i != null) { fill(L + cw, L + cw + Math.max(1, 14 * k), gm); fill(R - cw - Math.max(1, 14 * k), R - cw, gm); if (rg.split) for (let j = 1; j < rg.lanes; j++) { const X = rg.c - hw + j * 2 * hw / rg.lanes; if (sR > T.sSplit + 0.8) g.R(X2(X) - Math.max(1, 10 * k), y, Math.max(1, 20 * k), 1, gm); } }
      else if (((Math.floor(sf) >> 1) & 1) === 0) g.R(X2(rg.c) - Math.max(1, 8 * k) / 2, y, Math.max(1, 8 * k), 1, 'rgba(255,255,255,.7)');
      laneExtras(g, P, y, sf, sR, T, rg, k, X2, '#ffffff'); continue;
    }
    // road, tram, roof, runway
    if (cls === 'roof' && rg.i === 0 && regs.length > 1) { const last = regs[regs.length - 1]; fill(L, X2(last.c + last.hw), band ? '#7a7a82' : '#72727a'); }
    let rc = gr.road[band]; if (cls === 'runway') rc = band ? mix(gr.road[0], '#8a8a92', 0.45) : mix(gr.road[0], '#8a8a92', 0.4); if (cls === 'roof') rc = band ? '#7a7a82' : '#72727a';
    const rum = ((Math.floor(sf) >> 1) & 1) ? gr.curbA : gr.curbB;
    if (cls === 'road' || cls === 'tram') { fill(L - cw, L, rum); fill(R, R + cw, rum); }
    fill(L, R, rc);
    if (sd.surf === 'cobble' || cls === 'roof') { const pc = shade(rc, 0.1); for (let xx = Math.ceil(Math.max(0, L)) + ((y + Math.floor(sf)) % 2); xx < Math.min(W, R); xx += 2) if (((xx * 3 + y * 5 + Math.floor(sf)) % 7) < 2) g.P(xx, y, pc); }
    if (cls === 'runway') { if ((Math.floor(sf) % 50) < 4 && !rg.split && rg.i == null) for (let j = 0; j < 12; j++) { if (j === 5 || j === 6) continue; const X = rg.c - hw * 0.9 + j * hw * 0.16; g.R(X2(X), y, Math.max(1, hw * 0.08 * k), 1, '#f4f4f4'); } fill(L + cw, L + cw + Math.max(1, k * 18), '#f4f4f4'); fill(R - cw - Math.max(1, k * 18), R - cw, '#f4f4f4'); }
    if (cls === 'roof') { if (Math.floor(sf) % 3 === 0 && segStart && !rg.split) { fill(L + 6, X2(rg.c - hw * 0.45), '#e8e8ec'); fill(X2(rg.c + hw * 0.45), R - 6, '#e8e8ec'); } }
    // lane markings
    const lw = Math.max(1, Math.round(ROADW * 0.022 * k));
    if (rg.split) { for (let j = 1; j < rg.lanes; j++) { const X = rg.c - hw + j * 2 * hw / rg.lanes; if (sR > T.sSplit + 0.6 && ((Math.floor(sf * 1.5) & 1) === 0 || sR > T.sPortal - 3)) g.R(Math.round(X2(X) - lw / 2), y, lw, 1, cls === 'runway' ? '#f0d020' : gr.lane); } }
    else if (rg.i == null && cls !== 'tram' && cls !== 'runway' && ((Math.floor(sf) >> 1) & 1) === 0) { const X = rg.c; g.R(Math.round(X2(X) - lw / 2), y, lw, 1, gr.lane); }
    if (rg.i != null && cls === 'runway') g.R(Math.round(X2(rg.c) - lw / 2), y, lw, 1, '#f0d020');
    if (cls === 'tram') tramRails(g, P, y, sf, sR, T, rg, k, X2);
    laneExtras(g, P, y, sf, sR, T, rg, k, X2, cls === 'runway' ? '#f0d020' : '#f4f4f4');
  }
}
// stop line and painted arrows / numbers at the split
function laneExtras(g, P, y, sf, sR, T, rg, k, X2, col) {
  if (!(T.kind === 'fork' || T.kind === 'duel')) return;
  if (sR >= T.sLine && sR < T.sLine + 0.45 && !rg.split && rg.i == null) g.R(X2(rg.c - rg.hw) + 1, y, (2 * rg.hw) * k - 2, 1, col);
  const sA = T.kind === 'finale' ? T.sSplit : T.sArrow; if (rg.split && sR > sA + 1.6 && sR < sA + 4.4) {   // painted arrows, one per exit lane
    const u = (sR - (sA + 1.6)) / 2.8; const n = rg.lanes;
    for (let i = 0; i < n; i++) { const X = rg.c - rg.hw + (i + 0.5) * 2 * rg.hw / n; const ak = arrowKind(i, n); const bend = ak === 'L' || ak === 'UL' ? -1 : ak === 'R' || ak === 'UR' ? 1 : 0;
      const head = u > 0.55; const wdt = head ? (1 - u) / 0.45 * 0.5 * MU : 0.12 * MU; const off = head ? bend * (u - 0.55) * 1.4 * MU : 0;
      g.R(X2(X + off - wdt), y, Math.max(1, 2 * wdt * k), 1, col); }
  }
}
function tramRails(g, P, y, sf, sR, T, rg, k, X2) {
  const rail = '#b8bcc8', gauge = 0.72 * MU; const rw = Math.max(1, 8 * k);
  const draw = c => { g.R(X2(c - gauge) - rw / 2, y, rw, 1, rail); g.R(X2(c + gauge) - rw / 2, y, rw, 1, rail); };
  if (rg.split) { for (let i = 0; i < T.n; i++) draw(laneC(T, i, sR)); draw(-T.C.home); }
  else if (rg.i != null) draw(rg.c);
  else { draw(T.homeAt(sR)); draw(-T.homeAt(sR)); }
}
// U-Bahn deck (colours from the traced kottiDeckTop): walkways with yellow edge, ballast, sleepers every 0.75 m, rails
function viaRow(g, P, y, sf, sR, T, rg, L, R, k, band, X2) {
  const fill = (x0, x1, col) => { x0 = Math.max(0, x0); x1 = Math.min(W, x1); if (x1 > x0) g.R(x0, y, x1 - x0, 1, col); };
  const tm = (TINTS[T.sd.tint] || TINTS.day).m; const tc = h => { const v = hexRGB(h); return '#' + v.map((q, i) => Math.round(Math.min(255, q * tm[i])).toString(16).padStart(2, '0')).join(''); };
  const BAL = tc('#8c8372'), BAL2 = tc('#6b6457'), WALK = tc('#9da6a1'), YEL = tc('#d9b02e'), SLP = tc('#4b3a2c'), RAIL = tc('#d0d6d0'), EDGE = tc('#353c3e');
  fill(L, R, band ? BAL : shade(BAL, -0.04)); fill(L, L + Math.max(1, 0.25 * MU * k), EDGE); fill(R - Math.max(1, 0.25 * MU * k), R, EDGE);
  const ww = 1.1 * MU * k; fill(L + 0.25 * MU * k, L + ww, WALK); fill(R - ww, R - 0.25 * MU * k, WALK); fill(L + ww, L + ww + Math.max(1, 0.15 * MU * k), YEL); fill(R - ww - Math.max(1, 0.15 * MU * k), R - ww, YEL);
  const tracks = []; if (rg.split) { for (let i = 0; i < T.n; i++) tracks.push(laneC(T, i, sR)); tracks.push(-T.homeAt(sR)); } else if (rg.i != null) tracks.push(rg.c); else { tracks.push(T.homeAt(sR), -T.homeAt(sR)); }
  const sleeper = (Math.floor(sf * 1.28) !== Math.floor((sf - 0.05) * 1.28));
  tracks.forEach(c => { if (sleeper) fill(X2(c - 1.25 * MU), X2(c + 1.25 * MU), SLP); else fill(X2(c - 1.1 * MU), X2(c + 1.1 * MU), BAL2); const rw = Math.max(1, 0.07 * MU * k * 1.6); g.R(X2(c - 0.75 * MU) - rw / 2, y, rw, 1, RAIL); g.R(X2(c + 0.75 * MU) - rw / 2, y, rw, 1, RAIL); });
  if ((T.kind === 'fork' || T.kind === 'duel') && sR >= T.sLine && sR < T.sLine + 0.4 && !rg.split) fill(X2(T.homeAt(sR) - 1.3 * MU), X2(T.homeAt(sR) + 1.3 * MU), '#e8e8ec');
}
function seamRow(g, P, y, sf, T, rg, L, R, k, band) {
  const fill = (x0, x1, col) => { x0 = Math.max(0, x0); x1 = Math.min(W, x1); if (x1 > x0) g.R(x0, y, x1 - x0, 1, col); };
  const t = T.seamType; const tm = (TINTS[T.sd.tint] || TINTS.day).m; const tc = h => { const v = hexRGB(h); return '#' + v.map((q, i) => Math.round(Math.min(255, q * tm[i])).toString(16).padStart(2, '0')).join(''); };
  if (t === 'jetty') { fill(L, R, band ? tc('#a8804a') : tc('#987040')); if (Math.floor(sf * 3) !== Math.floor((sf - 0.08) * 3)) fill(L, R, tc('#6a4a2a')); return; }
  if (t === 'station') { fill(L, R, tc('#8a8a90')); fill(X2c(-1.6), X2c(1.6), tc('#c8c8c0')); const yl = tc('#e8c040'); fill(X2c(-1.75), X2c(-1.6), yl); fill(X2c(1.6), X2c(1.75), yl); [7, -7].forEach(c => { fill(X2c(c - 1.1), X2c(c + 1.1), tc('#5a5048')); fill(X2c(c - 0.8), X2c(c - 0.72), tc('#d0d6d0')); fill(X2c(c + 0.72), X2c(c + 0.8), tc('#d0d6d0')); }); return; }
  if (t === 'bikegate') { fill(L, R, tc('#2e9a4a')); return; }
  if (t === 'ropeway' || t === 'ramp' || t === 'hangar') { fill(L, R, band ? tc('#8a8a92') : tc('#7e7e86')); if (t === 'ramp' && Math.floor(sf) % 2 === 0) fill(L, R, tc('#f0c020')); return; }
  // bridge / tram stop: asphalt with brick sidewalks
  const rc = T.sd.gr.road[band]; fill(L, R, rc); const sw = Math.max(1, 1.6 * MU * k); fill(L, L + sw, band ? '#6e3022' : '#5e281c'); fill(R - sw, R, band ? '#6e3022' : '#5e281c');
  function X2c(m) { return HW + (P.xc(sf) + (T === P.tr ? 0 : P.nx.X) + m * MU - P.camX) * k; }
}

// ---- items (walls, billboards, signs, events), far to near -------------------------------------
function drawItems(g, ctx, P, V, planes) {
  const { hh, CH } = P; const t = V.t;
  for (let n = DRAW - 1; n >= 0; n--) {
    const s = P.base + n; const o = P.own(s); const T = o.T; const sR = s - (T === P.tr ? 0 : P.JN);
    if (T !== P.tr && V.nxA != null && V.nxA < 1) drawOldBeyond(g, ctx, P, V, s, planes);   // v5: the old scenery fades out beyond the join while the new one fades in
    if (T.onc && T === P.tr) for (const d of T.onc) { const sp = d.s0 - ((V.t * d.v + d.ph) % d.len); if (Math.floor(sp) === sR) drawOncoming(ctx, P, T, d, sp, o, V); }
    let list = T.segs[sR]; if (!list || !list.length) continue;
    if (list.tor) list = torOrder(list, P, o, s);
    for (const it of list) {
      const plane = it.wall ? it.wall.plane : (it.plane || 'L');
      if (planes && !planes.includes(T.C.land === 0 ? 'L' : plane)) continue;
      const nxa = T !== P.tr && V.nxA != null ? V.nxA : 1; if (nxa <= 0.02) continue;
      if (it.wall) { if (nxa < 1) ctx.globalAlpha = nxa; drawWall(g, ctx, P, V, it, s, o); ctx.globalAlpha = 1; continue; }
      const zr = s * SEG - P.camZ; if (zr < 120) continue;
      const k = P.kAt(zr); const LY = plane === 'L' ? P.landY(T) : 0; const yb = hh + (CH - LY - (it.y0 || 0)) * k;
      const X = (it.fn ? it.fn(sR) : typeof it.x === 'function' ? it.x(sR) : it.x) + o.SX; const cx = HW + (P.xc(s) + X - P.camX) * k;
      const fade = (1 - Math.pow(clamp((zr - 14000) / (DRAW * SEG - 14000), 0, 1), 1.5)) * nxa;
      if (fade < 0.99) ctx.globalAlpha = Math.max(0.08, fade);
      if (it.sign) drawSign(g, ctx, P, V, it, T, sR, zr, k, yb, cx);
      else if (it.seam) drawSeamFrame(g, ctx, T, it, k, yb, cx);
      else if (it.bridge) drawBridgeEvent(g, ctx, P, V, it, T, s, zr, k, yb, cx);
      else if (it.mover) drawMover(g, ctx, P, V, it, T, zr, k, yb, cx);
      else if (it.wire) { const top = yb - 6.2 * MU * k; const l = HW + (P.xc(s) - T.C.hw - P.camX) * k, r2 = HW + (P.xc(s) + T.C.hw - P.camX) * k; ctx.fillStyle = '#5a5a6a'; ctx.fillRect(Math.round(l), Math.round(top), Math.max(1, Math.round(r2 - l)), 1); const hx = HW + (P.xc(s) + T.homeAt(sR) - P.camX) * k; ctx.fillRect(Math.round(hx - 1), Math.round(top), 1, Math.max(1, Math.round(0.6 * MU * k))); }
      else if (it.pylon) drawPylon(g, ctx, P, T, zr, k, cx);
      else if (it.cabin) drawCabin(g, ctx, P, V, it, T, s, zr, k, cx);
      else if (it.buoyRow != null) { const sp = getSprite('buoy'); const c0 = laneC(T, it.buoyRow - 1, sR), c1 = laneC(T, it.buoyRow, sR); const bx = HW + (P.xc(s) + (c0 + c1) / 2 + o.SX - P.camX) * k; const w = sp.w * 16 * k, h = sp.h * 16 * k; if (w >= 1) ctx.drawImage(sp.c[Math.floor(t * 1.2 + sR) % 2], Math.round(bx - w / 2), Math.round(yb - h), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
      else if (it.fx) { /* screen-space flourish, see drawFx */ }
      else if (it.torCeil) drawTorCeil(g, ctx, P, T, o);
      else drawBillboard(ctx, it, T, k, yb, cx, t);
      ctx.globalAlpha = 1;
    }
  }
}
// v5: a vehicle coming towards the camera on the other track / lane
function drawOncoming(ctx, P, T, d, sp, o, V) {
  const zr = sp * SEG - P.camZ; if (zr < 300) return; const k = P.kAt(zr); const R = refRaw(d.key); if (!R) return; const X = -T.homeAt(sp) + o.SX; const cx = HW + (P.xc(sp) + X - P.camX) * k; const yb = P.hh + P.CH * k;
  const fade = 1 - Math.pow(clamp((zr - 14000) / (DRAW * SEG - 14000), 0, 1), 1.5); const a = Math.min(1, (d.s0 - sp) / 6) * Math.min(1, (sp - (d.s0 - d.len)) / 6) * fade; if (a <= 0.02) return;
  ctx.globalAlpha = a; drawBillboard(ctx, { ref: d.key, k: R.m * MU, al: -0.5, fr: 0 }, T, k, yb, cx, V.t); ctx.globalAlpha = 1;
}
function drawOldBeyond(g, ctx, P, V, s, planes) {
  const T = P.tr, list = T.segs[s]; if (!list || !list.length) return; const a = 1 - V.nxA; const { hh, CH } = P; const t = V.t; const o = { T, sR: s, SX: 0 };
  for (const it of list) {
    if (it.sign || it.seam || it.torCeil || it.fx) continue; const plane = it.wall ? it.wall.plane : (it.plane || 'L'); if (planes && !planes.includes(T.C.land === 0 ? 'L' : plane)) continue;
    if (it.wall) { ctx.globalAlpha = a; drawWall(g, ctx, P, V, it, s, o); ctx.globalAlpha = 1; continue; }
    const zr = s * SEG - P.camZ; if (zr < 120) continue; const k = P.kAt(zr); const LY = plane === 'L' ? P.landY(T) : 0; const yb = hh + (CH - LY - (it.y0 || 0)) * k;
    const X = it.fn ? it.fn(s) : typeof it.x === 'function' ? it.x(s) : it.x; if (typeof X !== 'number') continue; const cx = HW + (P.xc(s) + X - P.camX) * k;
    if (it.bridge || it.mover || it.pylon || it.cabin || it.buoyRow != null || it.wire) continue;
    ctx.globalAlpha = a * (1 - Math.pow(clamp((zr - 14000) / (DRAW * SEG - 14000), 0, 1), 1.5)); drawBillboard(ctx, it, T, k, yb, cx, t); ctx.globalAlpha = 1;
  }
}
function spriteOf(it, T) {
  if (it.ref) return refSprite(it.ref, T.sd.tint, it.flip, it.big);
  return litSprite(it.key, T.sd.tint);
}
function drawBillboard(ctx, it, T, k, yb, cx, t) {
  const S = spriteOf(it, T); const dw = S.w * it.k * k, dh = S.h * it.k * k; if (dw < 0.6 || dh < 0.6) return;
  const dx0 = cx + dw * (it.al == null ? -0.5 : it.al); if (dx0 > W || dx0 + dw < 0) return; const dy0 = yb - dh; if (dy0 > H) return;
  let fi = 0; const nf = S.c.length;
  if (typeof it.fr === 'number') fi = Math.min(nf - 1, it.fr); else if (it.fr === 'cycle') fi = Math.floor(t * 0.5 + (it.ph || 0)) % nf; else if (nf > 1) fi = Math.floor(t * (it.fps || 2.5) + (it.ph || 0)) % nf;
  if (dh > 6 && dw > 4 && (it.ref || it.key)) { ctx.fillStyle = 'rgba(0,0,20,.22)'; ctx.fillRect(Math.round(dx0 + dw * 0.1), Math.round(yb - Math.max(1, dh * 0.02)), Math.round(dw * 0.8), Math.max(1, Math.round(dh * 0.02))); }
  ctx.drawImage(S.c[fi], Math.round(dx0), Math.round(dy0), Math.max(1, Math.round(dx0 + dw) - Math.round(dx0)), Math.max(1, Math.round(dy0 + dh) - Math.round(dy0)));
  if (it.ref === 'olympiaTowers') drawOlyRings(ctx, T, it, dx0, dy0, dw / S.w);
}
// the Olympic rings hanging on a cable between the two towers of the Olympiastadion's east gate (Olympisches Tor).
// Sprite coordinates of the olympiaTowers trace (160 x 146 px, 4 px per metre): the gap runs from x 36 to 124, the rings
// (13 px = 3.25 m each) hang centred in it, level with the clock, from a cable just below the towers' upper band.
const OLY = { cx: 80, top: 33, cable: 30, gx0: 36, gx1: 124, D: 13, cols: ['#2a7ad0', '#202020', '#d83a3a', '#f4b432', '#2ea050'] };   // blue, black, red (upper row), yellow, green (lower row)
const OLY_RC = {};
// the five rings at diameter D px, interlocked 3 over 2: where an upper and a lower ring cross, the upper ring is in front
// on one side of the line through their centres and behind on the other. Small sizes become a coloured dot cluster.
function olyRingsCanvas(D, tint, lm) {
  const ck = D + ':' + tint + (lm ? ':lm' : ''); if (OLY_RC[ck]) return OLY_RC[ck];
  const T = TINTS[tint] || TINTS.day; const m = lm && T.lit > 0.3 ? T.m.map((v, i) => lerp(v, [1.0, 0.9, 0.74][i], 0.55)) : T.m;   // the towers' floodlit tint (refSprite)
  const col = h => hexRGB(h).map((v, i) => Math.min(255, Math.round(v * m[i])));
  const dark = T.lit > 0.3; const cols = OLY.cols.map((h, i) => col(i === 1 && dark ? '#343434' : h)); const halo = col('#cfc4a6');
  let w, h, px, o = 0;   // px: array of [x, y, colour index or -1 for the halo]; o: rim width
  if (D < 4) {   // far away: one pixel per ring
    const wide = D >= 2; w = wide ? 5 : 3; h = 2;
    px = wide ? [[0, 0, 0], [2, 0, 1], [4, 0, 2], [1, 1, 3], [3, 1, 4]] : [[0, 0, 0], [1, 0, 1], [2, 0, 2], [0, 1, 3], [2, 1, 4]];
  } else {
    const r = D / 2, th = Math.max(1, Math.round(D * 0.15)), sp = D * 1.1, dy = D * 0.46;
    const C = [[r, r], [r + sp, r], [r + 2 * sp, r], [r + sp / 2, r + dy], [r + 1.5 * sp, r + dy]];
    w = Math.ceil(D + 2 * sp); h = Math.ceil(D + dy); px = [];
    const ro = D >= 8 ? r - 0.35 : r;   // pulled in a little: no single-pixel nubs at the ring's top, bottom and sides (small rings need the full radius to stay open)
    const dist = (i, x, y) => Math.hypot(x + 0.5 - C[i][0], y + 0.5 - C[i][1]);
    const on = (i, x, y) => { const d = dist(i, x, y); return d <= ro && d > ro - th; };
    const front = (u, l, x, y) => ((C[l][0] - C[u][0]) * (y + 0.5 - C[u][1]) - (C[l][1] - C[u][1]) * (x + 0.5 - C[u][0])) > 0 ? u : l;
    const grid = new Int8Array(w * h).fill(-2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const hit = [0, 1, 2, 3, 4].filter(i => on(i, x, y)); if (!hit.length) continue;
      let c = hit[0]; if (hit.length > 1) { const u = hit.find(i => i < 3), l = hit.find(i => i >= 3); c = u != null && l != null ? front(u, l, x, y) : hit[0]; }
      grid[y * w + x] = c;
    }
    const gw = w, gh = h; const at = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh ? grid[y * gw + x] : -2;
    if (dark && D >= 10) { o = 1; w += 2; h += 2; }   // after dark a light rim keeps the black ring readable against the sky (smaller, the rim would swallow it)
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const c = at(x, y); if (c >= 0) px.push([x + o, y + o, c]); }
    if (o) for (let y = -1; y <= gh; y++) for (let x = -1; x <= gw; x++) { if (at(x, y) >= 0 || dist(1, x, y) < ro) continue;   // the rim runs outside the black ring only
      let nb = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && at(x + b, y + a) === 1) nb = true;
      if (nb) px.push([x + 1, y + 1, -1]); }
  }
  const c = mkCanvas(w, h); const g = c.getContext('2d'); const id = g.createImageData(w, h);
  px.forEach(([x, y, i]) => { const v = i < 0 ? halo : cols[i]; const q = (y * w + x) * 4; id.data[q] = v[0]; id.data[q + 1] = v[1]; id.data[q + 2] = v[2]; id.data[q + 3] = i < 0 ? 120 : 255; });
  const cb = col('#4e4a40');
  g.putImageData(id, 0, 0); return (OLY_RC[ck] = { c, w, h, o, cable: `rgb(${cb[0]},${cb[1]},${cb[2]})` });
}
// f: screen px per sprite px. Close up the rings share the towers' pixel grid; further away they are redrawn at screen size, so they stay rings / a coloured cluster
function drawOlyRings(ctx, T, it, dx0, dy0, f) {
  const Ds = OLY.D * f; if (Ds < 1) return;
  const near = f >= 1; const D = near ? OLY.D : Math.max(1, Math.round(Ds)); const R = olyRingsCanvas(D, T.sd.tint, it.big); const sc = near ? f : 1;
  const ring0 = R.w - 2 * R.o;   // width of the rings themselves
  const x0 = Math.round(dx0 + OLY.cx * f - (ring0 / 2 + R.o) * sc), y0 = Math.round(dy0 + OLY.top * f - R.o * sc);
  const cy = Math.round(dy0 + OLY.cable * f);
  if (OLY.D * f >= 6) {   // the cable between the towers and the hangers down to the rings
    const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.7; ctx.fillStyle = R.cable;
    const ch = Math.max(1, Math.round(f * 0.6)); ctx.fillRect(Math.round(dx0 + OLY.gx0 * f), cy, Math.round((OLY.gx1 - OLY.gx0) * f), ch);
    [0.5, 1.6, 2.7].forEach(u => ctx.fillRect(Math.round(dx0 + (OLY.cx - 1.6 * OLY.D + u * OLY.D) * f), cy, ch, Math.max(1, y0 + R.o * sc - cy)));
    ctx.globalAlpha = a;
  }
  ctx.drawImage(R.c, x0, y0, Math.round(R.w * sc), Math.round(R.h * sc));
}
const SHADED = {};
function shadedTex(tex, f) { if (f >= 0.999) return tex.c; const ck = tex; if (!SHADED.m) SHADED.m = new Map(); const key = f.toFixed(2); let m = SHADED.m.get(tex); if (!m) { m = {}; SHADED.m.set(tex, m); } if (m[key]) return m[key]; const c = mkCanvas(tex.w, tex.h); const x = c.getContext('2d'); x.filter = `brightness(${f})`; x.drawImage(tex.c, 0, 0); return (m[key] = c); }
function drawWall(g, ctx, P, V, it, s, o) {
  const w = it.wall, T = o.T; if (w.hidden) return; const ba = ctx.globalAlpha; const off = T === P.tr ? 0 : P.JN; const { hh, CH } = P;
  if (w.face && (P.camX - P.xc(s) - o.SX - w.fx) * w.face <= 0) return;   // passage walls of the gate: only the faces turned towards the camera
  const LY = (w.plane === 'L' ? P.landY(T) : 0) + (w.y0 || 0);
  const tex = w.tex; const texC = shadedTex(tex, it.endFace ? 1 : w.shadeF || 1); const hz = clamp((s * SEG - P.camZ - 16000) / (DRAW * SEG - 16000), 0, 1);
  if (it.endFace) {
    const z0 = (w.s0 + off) * SEG - P.camZ; if (z0 < 150) return; const k = P.kAt(z0);
    const sg = w.sg; const X1 = sg * (w.xFn ? w.xFn(w.s0) : w.x), X2 = sg * ((w.xFn ? w.xFn(w.s0) : w.x) + w.depth);
    const a = HW + (P.xc(w.s0 + off) + X1 + o.SX - P.camX) * k, b = HW + (P.xc(w.s0 + off) + X2 + o.SX - P.camX) * k;
    const yb = hh + (CH - LY) * k, ht = w.h * k; const x0 = Math.min(a, b), ww = Math.abs(b - a); if (x0 > W || x0 + ww < 0 || ww < 0.5) return;
    const E = w.end; ctx.drawImage(E.c, 0, 0, E.w, E.h, Math.round(x0), Math.round(yb - ht), Math.max(1, Math.round(ww)), Math.max(1, Math.round(ht)));
    if (hz > 0.02) { ctx.globalAlpha = hz * 0.85 * ba; ctx.fillStyle = T.sd.gr.haze; ctx.fillRect(Math.round(x0), Math.round(yb - ht), Math.max(1, Math.round(ww)), Math.max(1, Math.round(ht))); ctx.globalAlpha = ba; }
    return;
  }
  const sa = Math.max(s - off, w.s0), sb = Math.min(s - off + 1, w.s1); if (sb <= sa) return;
  let za = (sa + off) * SEG - P.camZ, zb = (sb + off) * SEG - P.camZ; if (zb < 60) return; if (za < 60) za = 60;
  const sAa = (P.camZ + za) / SEG, sBb = (P.camZ + zb) / SEG;
  const ka = P.kAt(za), kb = P.kAt(zb); const sg = w.sg;
  const Xa = sg * (w.xFn ? w.xFn(sAa - off) : w.x) + o.SX, Xb = sg * (w.xFn ? w.xFn(sBb - off) : w.x) + o.SX;
  const xa = HW + (P.xc(sAa) + Xa - P.camX) * ka, xb = HW + (P.xc(sBb) + Xb - P.camX) * kb;
  let x0 = Math.floor(Math.min(xa, xb)), x1 = Math.ceil(Math.max(xa, xb)); if (x1 < 0 || x0 > W) return; x0 = Math.max(0, x0); x1 = Math.min(W, x1);
  const ia = 1 / za, ib = 1 / zb; const upm = 1 / ((tex.m || 0.25) * MU);   // texture px per world unit
  const haze = T.sd.gr.haze;
  for (let px = x0; px < x1; px++) {
    let u = (px + 0.5 - xa) / (xb - xa); if (!(u >= -0.01 && u <= 1.01)) continue; u = clamp(u, 0, 1);
    const iz = ia + (ib - ia) * u; const z = 1 / iz; const k = P.kAt(z);
    const wz = (P.camZ + z) / SEG - off; let tu = ((wz - w.s0) * SEG * upm + (w.u0 || 0)) % tex.w; if (tu < 0) tu += tex.w;
    const yb = hh + (CH - LY) * k; const ht = w.h * k;
    ctx.drawImage(texC, Math.floor(tu), 0, 1, tex.h, px, Math.round(yb - ht), 1, Math.max(1, Math.round(ht)));
    const fz = clamp((z - 16000) / (DRAW * SEG - 16000), 0, 1);
    if (fz > 0.02) { ctx.globalAlpha = Math.pow(fz, 1.2) * 0.85 * ba; ctx.fillStyle = haze; ctx.fillRect(px, Math.round(yb - ht), 1, Math.max(1, Math.round(ht))); ctx.globalAlpha = ba; }
  }
}
// moving walls (U-Bahn trains on a viaduct beside the street)
function drawDynWalls(g, ctx, P, V) {
  const T = P.tr; if (!T.dyn || !T.dyn.length) return; const t = V.t;
  T.dyn.forEach(d => {
    if (d.type !== 'trainWall') return; const S = refSprite(d.ref, T.sd.tint); const len = d.len;
    const s0 = ((d.phase + t * d.speed) % 300 + 300) % 300 + P.camZ / SEG - 40; const w = { sg: d.sg, x: d.x, s0, s1: s0 + len, tex: { c: S.c[0], w: S.w, h: S.h, m: 0.25 }, h: S.h * 0.25 * MU, plane: 'L', y0: d.y0, shadeF: 1 };
    for (let s = Math.floor(s0); s < Math.ceil(s0 + len); s++) { if (s < P.base || s > P.base + DRAW) continue; drawWall(g, ctx, P, V, { wall: w }, s, { T, SX: 0 }); }
  });
}

// ---- signs drawn at their projected size (crisp pixel text) ------------------------------
function signName(d, max) { return wrapName(SETS[d].name, max); }
// German compounds break at their parts (LANDWEHR-KANAL, ALEXANDER-PLATZ), never mid-syllable
const SIGN_PARTS = ['STRASSE', 'STR.', 'STR', 'PLATZ', 'ALLEE', 'KANAL', 'INSEL', 'STADT', 'WEIDE', 'BERG', 'SEE', 'KIEZ', 'HALLE', 'HEIDE', 'STADION', 'BRAUEREI', 'DREIECK', 'MARKT', 'PARK', 'DAMM', 'UFER', 'FELD', 'TOR', 'GARTEN', 'BRUECKE', 'HAFEN', 'HOF', 'WALD', 'TURM', 'BAHNHOF', 'KREUZ', 'HAUS', 'HOEFE', 'STEG', 'WEG', 'RING', 'WERK', 'HAUSER'];
function splitWord(w, max) {
  if (w.length <= max) return [w];
  const U = w.toUpperCase(); let best = null;
  for (const p of SIGN_PARTS) { let at = U.lastIndexOf(p); while (at > 2) { const a = w.slice(0, at), b = w.slice(at); if (a.length + 1 <= max && b.length <= max && (!best || a.length > best[0].length)) best = [a + '-', b]; at = U.lastIndexOf(p, at - 1); } }
  if (best) return best;
  return null;   // no clean break: the caller uses the short form
}
function wrapName(name, max) { const out = []; let cur = ''; name.split(/(?<=[ -])/).forEach(w => { if ((cur + w).trim().length <= max) cur += w; else { if (cur) out.push(cur.trim()); cur = w; } }); if (cur) out.push(cur.trim()); const res = []; for (const l of out) { const q = splitWord(l, max); if (!q) return [shortName(name, max)]; res.push(...q); } return res.length > 2 ? [shortName(name, max)] : res; }
// one line only: the usual sign abbreviations, then a clean cut with a full stop
const SIGN_SHORT = { 'ALEXANDERPLATZ': 'ALEX', 'KOTTBUSSER TOR': 'KOTTI', 'BOXHAGENER PLATZ': 'BOXI', 'RAVE THE PLANET': 'RAVE', 'NOLLENDORFPLATZ': 'NOLLI', 'SAVIGNYPLATZ': 'SAVIGNY', 'KARL-MARX-ALLEE': 'KARL-MARX', 'TREPTOWER PARK': 'TREPTOW', 'OLYMPIASTADION': 'OLYMPIA', 'KULTURBRAUEREI': 'KULTURBR.', 'KASTANIENALLEE': 'KASTANIEN', 'STR. 17. JUNI': '17. JUNI', 'LANDWEHRKANAL': 'KANAL', 'MUSEUMSINSEL': 'MUSEEN', 'SCHOENEWEIDE': 'SCHOENEW.', 'SIEMENSSTADT': 'SIEMENSST.', 'GLEISDREIECK': 'GLEISDR.', 'TEUFELSBERG': 'TEUFELSB.', 'WRANGELKIEZ': 'WRANGEL', 'BERGMANNSTR': 'BERGMANN', 'HACKESCHER MARKT': 'HACKESCHER', 'SCHLACHTENSEE': 'SCHL.SEE', 'ROSENTHALER PL': 'ROSENTH.PL', 'SONNENALLEE': 'SONNENALL.' };
function shortName(name, max) {
  if (name.length <= max) return name;
  const ab = name.replace(/STRASSE\b/g, 'STR.').replace(/PLATZ\b/g, 'PL.'); if (ab.length <= max) return ab;
  const c = SIGN_SHORT[name]; if (c && c.length <= max) return c;
  const b = c || ab; return b.slice(0, Math.max(2, max - 1)).replace(/[ .-]+$/, '') + '.';
}
function destVeh(id) { const s = SETS[id]; return s ? (s.vstyle === 'truck' ? 'float' : s.veh) : 'car'; }
function drawBoard(g, x, y, w, h, i, n, dest, sty, hl, compact, fillHl) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w < 2 || h < 2) return;
  g.R(x, y, w, h, sty.edge); g.R(x + 1, y + 1, w - 2, h - 2, (hl || fillHl) ? mix(sty.bg, '#02c3de', 0.35) : sty.bg);
  if (hl) { g.O(x - 1, y - 1, w + 2, h + 2, '#02c3de'); }
  if (w < 14 || h < 9) return;
  const ak = arrowKind(i, n);
  if (w < 30 || h < 16) { const s2 = String(i + 1); g.txt(x + Math.round(w / 2) - 5, y + Math.round(h / 2) - 2, s2, sty.fg); g.spr(x + Math.round(w / 2), y + Math.round(h / 2) - 3, ARROW_PX[ak].map(r => r.slice(1, 6)), { X: sty.fg }); return; }
  // row 1: number box, arrow, vehicle pictogram
  const top = y + 2; g.R(x + 2, top, 7, 7, sty.numBg); g.txt(x + 4, top + 1, String(i + 1), sty.num);
  g.spr(x + 11, top, ARROW_PX[ak], { X: sty.fg });
  if (dest) { const pv = destVeh(dest); g.spr(x + w - 9, top + 1, PICTO[pv] || PICTO.car, { X: sty.picto }); }
  if (!dest) return;
  const mx = Math.max(3, Math.floor((w - 3) / 4)); const room = Math.max(1, Math.floor((y + h - 1 - (top + 9) - 5) / 6) + 1); const lines = room >= 2 ? signName(dest, mx) : [shortName(SETS[dest].name, mx)];
  lines.forEach((l, j) => { const yy = top + 9 + j * 6; if (yy + 5 <= y + h - 1) g.txt(x + Math.round(w / 2 - tw(l) / 2), yy, l, sty.name); });
}
// ---- signs are painted once at a fixed reference size and then simply scaled with distance (no level-of-detail switching) ----
const SIGN_TEX = new Map();
function signTex(key, w, h, draw) {
  let c = SIGN_TEX.get(key); if (c) return c;
  c = mkCanvas(Math.max(1, Math.round(w)) * 2, Math.max(1, Math.round(h)) * 2); const cx2 = c.getContext('2d'); cx2.scale(2, 2); draw(makeG(cx2));   // painted at 2x: at the reference size every 2x2 block becomes exactly one screen pixel
  if (SIGN_TEX.size > 600) SIGN_TEX.clear(); SIGN_TEX.set(key, c); return c;
}
const SIGN_RECTS = [];   // sign faces drawn this frame (weather and particles leave them clear)
// Close to the reference size (the stop line, while the focal length still eases in by ~1 %) a face is drawn at exactly half its
// texture size, unsmoothed, centred where it belongs: every 2x2 block becomes one screen pixel. Without this the width rounded from
// sub-pixel edges flips between the reference and +-1 px, and the bilinear resample smears every other letter. The band is at most
// 2.5 px, so entering or leaving it moves an edge by about one pixel, no more than a normal frame of growth.
const snapTol = r => Math.min(2.5, Math.max(1, 0.035 * r));
const SIGN_LOG = { on: false, rows: [] };   // test hook (__K4.signLog): [reference w, h, geometric w, h, snapped] per sign face drawn
function blit(ctx, c, x, y, w, h) {
  const rw = c.width / 2, rh = c.height / 2;
  if (SIGN_LOG.on) SIGN_LOG.rows.push([rw, rh, +w.toFixed(3), +h.toFixed(3), Math.abs(w - rw) <= snapTol(rw) && Math.abs(h - rh) <= snapTol(rh)]);
  if (Math.abs(w - rw) <= snapTol(rw) && Math.abs(h - rh) <= snapTol(rh)) { x = x + w / 2 - rw / 2; w = rw; h = rh; }
  const x0 = Math.round(x), y0 = Math.round(y), snap = w === rw && h === rh, ww = snap ? rw : Math.round(x + w) - x0, hh = snap ? rh : Math.round(y + h) - y0; if (ww < 1 || hh < 1 || x0 > W || y0 > H || x0 + ww < 0 || y0 + hh < 0) return;
  SIGN_RECTS.push([x0, y0, x0 + ww, y0 + hh]);
  const sc = ww / c.width; const down = !snap && sc < 0.999; if (down) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = sc > 0.4 ? 'low' : 'high'; } ctx.drawImage(c, x0, y0, ww, hh); if (down) ctx.imageSmoothingEnabled = false;
}
const SIGN_M = { count: 10, ann: 16, board: 10, finger: 12 };   // reference pixels per metre for each sign face
// portal faces are painted at exactly the size they have when the vehicle waits at the stop line, so they are pixel-sharp where they are read
// (the portal item sits on a whole segment, Math.round(sPortal), so its real distance from the stop line is D_APP +- 0.5 segments)
function stopM(T) { const d = T.sPortal < 1e8 && T.sStop < 1e8 ? Math.round(T.sPortal) - T.sStop : D_APP; return MU * CAMD_STOP / (d * SEG + playerZ(CAMD_STOP, chU(T.vstyle || 'car'))) * HW; }
function drawSign(g, ctx, P, V, it, T, sR, zr, k, yb, cx) {
  const st = T.st, cls = T.cls, sty = SIGNSTYLE[cls] || SIGNSTYLE.road; const n = T.n; const dests = st.dests || [];
  const pick = (T === P.tr && V.pick != null) ? V.pick : (st.chosen != null ? st.chosen : null);
  const m = MU * k; // px per metre here
  if (it.sign === 'count') { const w = 0.9 * m, h = 2.0 * m; const x = cx - w / 2, y = yb - h - 0.6 * m; g.R(cx - Math.max(1, 0.1 * m) / 2, y + h, Math.max(1, 0.12 * m), 0.6 * m, sty.post);
    const M0 = SIGN_M.count, w0 = Math.round(0.9 * M0), h0 = Math.round(2.0 * M0);
    blit(ctx, signTex(`count|${cls}|${it.num}`, w0, h0, q => { q.R(0, 0, w0, h0, sty.bg); q.O(0, 0, w0, h0, sty.edge); q.txt(Math.round(w0 / 2 - 1), Math.round(h0 / 2 - 2), String(it.num), sty.fg); }), x, y, w, h); return; }
  if (it.sign === 'ann') {   // advance sign, Z 449 proportions (autobahnSignBlue): exits listed with number, arrow, pictogram, name
    const bwM = 4.4, bhM = Math.max(3.2, 1.0 + n * 0.9); const bw = bwM * m, bh = bhM * m; const bottom = (cls === 'water' || cls === 'via' || cls === 'roof' ? 1.4 : 2.0) * m; const x = cx - bw / 2, y = yb - bottom - bh;
    for (const px of [x + bw * 0.22, x + bw * 0.78]) g.R(px - Math.max(1, 0.12 * m) / 2, y + bh, Math.max(1, 0.12 * m), bottom, sty.post);
    const M0 = SIGN_M.ann, w0 = Math.round(bwM * M0), h0 = Math.round(bhM * M0); const title = T.kind === 'duel' ? 'TIEBREAK' : (FORK[st.fid] ? FORK[st.fid].sign : 'EXIT');
    const tex = signTex(`ann|${cls}|${n}|${title}|${dests.join(',')}`, w0, h0, q => {
      q.R(0, 0, w0, h0, sty.edge); q.R(1, 1, w0 - 2, h0 - 2, sty.bg);
      const rowH = (h0 - 0.8 * M0) / n; q.R(2, 2, w0 - 4, Math.max(1, 0.55 * M0), sty.head); q.txt(4, Math.round(2 + 0.55 * M0 / 2 - 2), title, cls === 'road' ? '#ffffff' : sty.bg === '#ffffff' ? '#ffffff' : sty.bg);
      for (let i = 0; i < n; i++) { const ry = Math.round(0.8 * M0 + i * rowH + (rowH - 8) / 2);
        q.R(2, ry + 1, 6, 6, sty.numBg); q.txt(3, ry + 1, String(i + 1), sty.num); q.spr(10, ry, ARROW_PX[arrowKind(i, n)], { X: sty.fg });
        if (dests[i]) { q.spr(19, ry + 1, PICTO[destVeh(dests[i])] || PICTO.car, { X: sty.picto }); const mx = Math.floor((w0 - 30) / 4); q.txt(28, ry + 1, shortName(SETS[dests[i]].name, mx), sty.name); } }
    });
    blit(ctx, tex, x, y, bw, bh);
    return;
  }
  if (it.sign === 'portal') {
    const bw = LWP * k * 0.97, bh = (cls === 'runway' ? 2.5 : 3.0) * m; const eyeC = ((VCH[T.vstyle] || 2.7) + 1.0) * m; const clear = Math.max(eyeC, cls === 'water' ? 2.4 * m : cls === 'runway' ? 0.5 * m : cls === 'roof' ? 2.8 * m : cls === 'path' ? 0 : 4.6 * m);   // v5 R1: never below eye height + 1 m
    const xOf = i => HW + (P.xc(sR + (T === P.tr ? 0 : P.JN)) + T.portX[i] + (T === P.tr ? 0 : P.nx.X) - P.camX) * k;
    const yBot = yb - clear, yTop = yBot - bh;
    if (cls === 'path') {   // one big signpost at the junction: finger boards on both sides of the post, pointing to their exits
      const fw = 6.4 * m, fh = 1.9 * m, gap = 0.18 * m; const post = Math.max(1, 0.24 * m);
      const sideOf = i => { const ak = arrowKind(i, n); return ak === 'L' || ak === 'UL' ? -1 : ak === 'U' ? (i < n / 2 ? -1 : 1) : 1; };
      const rows = { '-1': [], '1': [] }; for (let i = 0; i < n; i++) rows[sideOf(i)].push(i);
      const nr = Math.max(rows['-1'].length, rows['1'].length); const y0 = yb - eyeC - nr * (fh + gap) + gap;   // v5 R2: the lowest finger board hangs above eye height + 1 m
      g.R(cx - post / 2, y0 - 0.5 * m, post, yb - y0 + 0.5 * m, sty.post); g.R(cx - post, y0 - 0.7 * m, post * 2, Math.max(1, 0.25 * m), sty.post);
      [-1, 1].forEach(sd => rows[sd].forEach((i, ri) => {
        const ak = arrowKind(i, n); const x = sd < 0 ? cx - fw - post / 2 : cx + post / 2; const y = y0 + ri * (fh + gap);
        const M0 = stopM(T), w0 = Math.round(6.4 * M0), h0 = Math.round(1.9 * M0); const hl = pick === i;
        blit(ctx, signTex(`finger|${cls}|${i}|${n}|${dests[i] || ''}|${hl ? 1 : 0}|${w0}x${h0}`, w0, h0, q => {
          q.R(0, 0, w0, h0, sty.edge); q.R(1, 1, w0 - 2, h0 - 2, hl ? mix(sty.bg, '#02c3de', 0.35) : sty.bg);
          const pv = dests[i] ? destVeh(dests[i]) : 'bike'; q.R(2, 2, 7, 7, sty.numBg); q.txt(4, 3, String(i + 1), sty.num); q.spr(11, 2, ARROW_PX[ak], { X: sty.fg }); q.spr(w0 - 10, 3, PICTO[pv] || PICTO.bike, { X: sty.picto });
          if (dests[i]) { const mx = Math.floor((w0 - 4) / 4); wrapName(SETS[dests[i]].name, mx).slice(0, 2).forEach((l, j) => q.txt(Math.round(w0 / 2 - tw(l) / 2), 11 + j * 6, l, sty.name)); }
        }), x, y, fw, fh);
        if (hl) g.O(x - 1, y - 1, fw + 2, fh + 2, '#02c3de');
        const tip = Math.min(fh / 2, 0.7 * m); for (let q = 0; q < tip; q++) g.R(sd < 0 ? x - q - 1 : x + fw + q, y + q * (fh / 2) / tip, 1, Math.max(1, fh - 2 * q * (fh / 2) / tip), sty.edge);
      }));
      return;
    }
    // supports
    const L = xOf(0) - bw / 2, R = xOf(n - 1) + bw / 2; const pw = Math.max(1, 0.35 * m);
    if (cls === 'water') { for (let i = 0; i <= n; i++) { const px = i === 0 ? L - 0.8 * m : i === n ? R + 0.8 * m : (xOf(i - 1) + xOf(i)) / 2; for (const d of [-0.35, 0, 0.35]) g.R(px + d * m - pw / 2, yTop - 0.4 * m + Math.abs(d) * m, pw, yb - yTop + 0.4 * m, d ? '#5a3a1a' : '#6a4a2a'); } }
    else if (cls === 'tram') { for (let i = 0; i < n; i++) { const px = xOf(i) - bw / 2 + Math.max(1, 0.2 * m); g.R(px, yTop - 1.2 * m, pw, yb - yTop + 1.2 * m, sty.post); } g.R(L, yTop - 1.3 * m, R - L, Math.max(1, 0.12 * m), '#3a3a4a'); }
    else if (cls === 'runway') { /* low boards on short legs */ for (let i = 0; i < n; i++) { const xm = xOf(i); g.R(xm - bw * 0.3, yBot, Math.max(1, 0.15 * m), clear, sty.post); g.R(xm + bw * 0.3, yBot, Math.max(1, 0.15 * m), clear, sty.post); } }
    else if (cls === 'roof') { g.R(L - 0.5 * m, yTop - 0.9 * m, R - L + m, Math.max(1, 0.4 * m), '#6a6a72'); for (let i = 0; i < n; i++) { const xm = xOf(i); g.R(xm - bw * 0.3, yTop - 0.6 * m, 1, 0.6 * m, '#3a3a40'); g.R(xm + bw * 0.3, yTop - 0.6 * m, 1, 0.6 * m, '#3a3a40'); } }
    else {   // gantry / signal bridge / ropeway station frame
      const pc = sty.post; const pL = L - 0.9 * m, pR = R + 0.9 * m; const bt = yTop - 0.7 * m;
      g.R(pL - pw / 2, bt, pw, yb - bt, pc); g.R(pR - pw / 2, bt, pw, yb - bt, pc); g.R(pL, bt, pR - pL, Math.max(1, 0.45 * m), pc); g.R(pL, bt + Math.max(1, 0.45 * m), pR - pL, Math.max(1, 0.12 * m), shade(pc, -0.3));
      if (cls === 'via' || cls === 'rope') for (let xx = pL; xx < pR; xx += Math.max(2, 0.9 * m)) g.R(xx, bt - Math.max(1, 0.5 * m), 1, Math.max(1, 0.5 * m), pc);
      if (cls === 'rope') { g.R(pL - m, bt - 2.2 * m, pR - pL + 2 * m, 1.6 * m, '#c8ccd8'); g.R(pL - m, bt - 2.2 * m, pR - pL + 2 * m, Math.max(1, 0.2 * m), '#e8735a'); }
      // header with the fork title
      const title = T.kind === 'duel' ? 'TIEBREAK' : (FORK[st.fid] ? FORK[st.fid].sign : ''); const hh2 = Math.max(1, 0.8 * m);
      if (title) { const M0 = stopM(T), w0 = Math.max(8, Math.round((R - L) / m * M0)), h0 = Math.round(0.8 * M0);
        blit(ctx, signTex(`head|${cls}|${title}|${w0}x${h0}`, w0, h0, q => { q.R(0, 0, w0, h0, sty.head); q.txt(Math.round(w0 / 2 - tw(title) / 2), Math.round(h0 / 2 - 2), title, cls === 'road' ? '#ffffff' : '#14141c'); }), L, yTop - hh2 - 1, R - L, hh2); }
    }
    { const M0 = stopM(T), w0 = Math.round(bw / m * M0), h0 = Math.round(bh / m * M0);
      for (let i = 0; i < n; i++) { const hl = pick === i; blit(ctx, signTex(`board|${cls}|${i}|${n}|${dests[i] || ''}|${hl ? 1 : 0}|${w0}x${h0}`, w0, h0, q => drawBoard(q, 0, 0, w0, h0, i, n, dests[i], sty, false, false, hl)), xOf(i) - bw / 2, yTop, bw, bh); if (hl) g.O(xOf(i) - bw / 2 - 1, yTop - 1, bw + 2, bh + 2, '#02c3de'); } }
    if (cls === 'via' || cls === 'tram') for (let i = 0; i < n; i++) { const sx = xOf(i), sy = yBot + Math.max(1, 0.25 * m); const on = pick === i; g.R(sx - 1, sy, 3, 2, '#14141c'); g.P(sx, sy, on ? '#3ad17f' : '#ff3344'); }
  }
}
function drawSeamFrame(g, ctx, T, it, k, yb, cx) {
  const m = MU * k, t = it.seam; const eye = (T.eyeClear || 3.7) * m; /* v5 R1: lowest edge of anything over the lane */ const hw = T.seamHW * k; const tm = (TINTS[T.sd.tint] || TINTS.day).m;
  const tc = h => { const v = hexRGB(h); return '#' + v.map((q, i) => Math.round(Math.min(255, q * tm[i])).toString(16).padStart(2, '0')).join(''); };
  const post = (x, top, col) => g.R(x - Math.max(1, 0.4 * m) / 2, top, Math.max(1, 0.4 * m), yb - top, col);
  if (t === 'bridge') { const top = yb - 7 * m; post(cx - hw - 0.6 * m, top, tc('#8a3a2a')); post(cx + hw + 0.6 * m, top, tc('#8a3a2a')); g.R(cx - hw - m, top, 2 * hw + 2 * m, Math.max(1, 0.6 * m), tc('#5a6a7a')); for (let x = cx - hw; x < cx + hw; x += Math.max(2, m)) g.line(x, top + 0.6 * m, x + m * 0.5, top + 1.6 * m, tc('#5a6a7a')); }
  else if (t === 'jetty') { const top = yb - Math.max(3.6 * m, eye); post(cx - hw, top, tc('#6a4a2a')); post(cx + hw, top, tc('#6a4a2a')); for (let q = 0; q < 1.2 * m; q++) g.R(cx - hw - 0.6 * m + q * 0.3, top - 1.2 * m + q, 2 * hw + 1.2 * m - q * 0.6, 1, q % 3 ? tc('#c8b088') : tc('#8a6a4a')); if (m > 3) g.txt(Math.round(cx - tw('ANLEGER') / 2), Math.round(top + 0.2 * m), 'ANLEGER', tc('#123c8c')); }
  else if (t === 'tramstop') { /* shelters only (sprites) */ }
  else if (t === 'bikegate') { const top = yb - Math.max(3.4 * m, eye + 0.9 * m); post(cx - hw, top, '#2e9a4a'); post(cx + hw, top, '#2e9a4a'); g.R(cx - hw, top, 2 * hw, Math.max(1, 0.9 * m), '#ffffff'); g.O(cx - hw, top, 2 * hw, Math.max(1, 0.9 * m), '#c8102e'); if (m > 3.5) { g.spr(Math.round(cx - 18), Math.round(top + 0.45 * m - 2), PICTO.bike, { X: '#c8102e' }); g.txt(Math.round(cx - 8), Math.round(top + 0.45 * m - 2), 'RADWEG', '#c8102e'); } }
  else if (t === 'ropeway') { const top = yb - 6 * m; post(cx - hw - m, top, tc('#c8ccd8')); post(cx + hw + m, top, tc('#c8ccd8')); g.R(cx - hw - 2 * m, top - m, 2 * hw + 4 * m, 1.4 * m, tc('#e8e8ec')); g.R(cx - hw - 2 * m, top - m, 2 * hw + 4 * m, Math.max(1, 0.25 * m), '#e8735a'); if (m > 3) g.txt(Math.round(cx - tw('SEILBAHN') / 2), Math.round(top - m + 0.5 * m), 'SEILBAHN', tc('#2a2a3a')); }
  else if (t === 'ramp' || t === 'hangar') { const top = yb - Math.max((t === 'hangar' ? 9 : 4.2) * m, eye); const c0 = tc(t === 'hangar' ? '#9aa0a8' : '#a8a8b0'); post(cx - hw - 0.4 * m, top, c0); post(cx + hw + 0.4 * m, top, c0); g.R(cx - hw - 0.8 * m, top - 1.2 * m, 2 * hw + 1.6 * m, 1.2 * m, c0); if (t === 'ramp') { g.R(cx - 0.6 * m, top - 1.1 * m, 1.2 * m, m, '#1a4aa8'); if (m > 4) g.txt(Math.round(cx - 1), Math.round(top - 0.6 * m - 2), 'P', '#ffffff'); } else for (let q = 0; q < 4; q++) g.R(cx - hw - 0.8 * m, top - 1.2 * m + q * 0.3 * m, 2 * hw + 1.6 * m, 1, tc('#6a6a72')); }
}
function drawBridgeEvent(g, ctx, P, V, it, T, s, zr, k, yb, cx) {
  // a viaduct span crossing the street (traced side elevation), a train crossing on it
  const span = refSprite('kottiSpanSide', T.sd.tint); const sw = span.w * 0.25 * MU * k, sh = span.h * 0.25 * MU * k; const deck = yb - it.y0 * k;
  if (sw < 1) return;
  for (let x = cx - 4 * sw; x < cx + 4 * sw; x += sw - 1) if (x + sw > 0 && x < W) ctx.drawImage(span.c[0], Math.round(x), Math.round(deck - sh * 0.35), Math.round(sw), Math.round(sh));
  const tr2 = refSprite(it.train, T.sd.tint); const tw2 = tr2.w * 0.25 * MU * k, th = tr2.h * 0.25 * MU * k;
  const d = zr / SEG; const p = clamp((60 - d) / 55, 0, 1); const tx = cx + it.dir * lerp(-3.2, 2.6, ((V.t * 0.12 + s * 0.13) % 1)) * ROADW * k;
  const flip = it.dir < 0; const S = flip ? refSprite(it.train, T.sd.tint, true) : tr2; ctx.drawImage(S.c[0], Math.round(tx - tw2 / 2), Math.round(deck - sh * 0.35 - th), Math.round(tw2), Math.max(1, Math.round(th)));
}
function drawMover(g, ctx, P, V, it, T, zr, k, yb, cx) {
  // crossing traffic: timed by the player's distance so it has always crossed before the player arrives
  const S = refSprite(it.mover, T.sd.tint, it.dir < 0); const d = zr / SEG; const p = clamp((110 - d) / 75, 0, 1); if (p <= 0 || p >= 1) return;
  const X = (it.offX || 0) + it.dir * lerp(-it.span / 2, it.span / 2, p); const w = S.w * 0.25 * MU * k, h = S.h * 0.25 * MU * k; const x = cx + X * k;
  const y = yb - (it.y0 || 0) * k; ctx.drawImage(S.c[Math.floor(V.t * 2) % S.c.length], Math.round(x - w / 2), Math.round(y - h), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}
function drawPylon(g, ctx, P, T, zr, k, cx) {
  const LY = P.landY(T); const yb = P.hh + (P.CH - LY) * k; const top = P.hh + (P.CH - 1.5 * MU) * k; const m = MU * k; const col = '#c8ccd8';
  for (let y = Math.round(top); y < yb; y++) { const f = (y - top) / (yb - top); const hw = (0.6 + f * 2.2) * m; g.P(cx - hw, y, col); g.P(cx + hw, y, col); if ((y - Math.round(top)) % Math.max(2, Math.round(2.5 * m)) === 0) g.R(cx - hw, y, 2 * hw, 1, shade(col, -0.2)); }
  g.R(cx - 3.5 * m, top - 0.4 * m, 7 * m, Math.max(1, 0.4 * m), '#e8735a');
}
function drawCabin(g, ctx, P, V, it, T, s, zr, k, cx) {
  const m = MU * k; const yRope = P.hh + (P.CH - 2.6 * MU) * k; const w = 2 * m, h = 2.5 * m; const x = cx; if (w < 1) return;
  g.R(x - 1, yRope, 1, 0.6 * m, '#8a8e9a'); g.R(x - w / 2, yRope + 0.6 * m, w, h, '#e8e8ec'); g.R(x - w / 2 + 1, yRope + 0.8 * m, w - 2, h * 0.45, '#9adfff'); g.R(x - w / 2, yRope + 0.6 * m + h - Math.max(1, 0.2 * m), w, Math.max(1, 0.2 * m), '#3ad17f');
}
function drawRopes(g, ctx, P, V) {
  const T = P.tr; if (T.cls !== 'rope' && !(P.nx && P.nx.tr.cls === 'rope')) return;
  const ropeY = 2.9 * MU; const cols = ['#d8dce8', '#a8acb8'];
  [V.vehX, -6 * MU].forEach((rx, ri) => { let prev = null; for (let n = 2; n < DRAW; n += 2) { const s = P.base + n; const o = P.own(s); if (o.T.cls !== 'rope') { prev = null; continue; } const zr = s * SEG - P.camZ; if (zr < 300) continue; const k = P.kAt(zr); const X = (ri === 0 ? laneOrHome(o.T, s - (o.T === P.tr ? 0 : P.JN), V) : rx) + o.SX; const x = HW + (P.xc(s) + X - P.camX) * k, y = P.hh + (P.CH - ropeY) * k; if (prev) g.line(prev[0], prev[1], x, y, cols[ri]); prev = [x, y]; } });
}
function laneOrHome(T, sR, V) { if (T.st && T.st.chosen != null && sR > T.sPortal - 2) return laneC(T, T.st.chosen, sR); return T.homeAt(sR); }

// ---- screen-space flourishes (local events: birds, leaves, confetti, plane, drone) --------------
function drawFx(g, ctx, P, V) {
  const T = P.tr; const t = V.t;
  for (let n = 0; n < 90; n++) { const s = P.base + n; const o = P.own(s); const list = o.T.segs[s - (o.T === P.tr ? 0 : P.JN)]; if (!list) continue;
    for (const it of list) { if (!it.fx) continue; const d = (s * SEG - P.camZ) / SEG; const p = clamp(1 - d / 90, 0, 1); if (p <= 0) continue;
      if (it.fx === 'birds') for (let i = 0; i < 7; i++) { const bx = 250 - p * 290 + i * 9 + (i % 2) * 4, by = 18 + (i * 7) % 16 + Math.sin(t * 5 + i) * 2; const fl = Math.floor(t * 6 + i) % 2; g.P(bx, by, '#1a1a2a'); g.P(bx - 1, by - fl, '#1a1a2a'); g.P(bx + 1, by - fl, '#1a1a2a'); }
      if (it.fx === 'plane') { const bx = -20 + p * 280, by = 14 + p * 6; g.R(bx, by, 10, 2, '#e8e8f0'); g.R(bx + 3, by - 2, 2, 6, '#c8c8d0'); g.P(bx + 10, by, '#ff3344'); }
      if (it.fx === 'drone') { const bx = 180 - p * 80, by = 30 + Math.sin(t * 3) * 3; g.R(bx, by, 5, 2, '#3a3a4a'); g.P(bx - 1, by - 1, '#c8c8d0'); g.P(bx + 5, by - 1, '#c8c8d0'); if (Math.floor(t * 4) % 2) g.P(bx + 2, by + 2, '#3ad17f'); }
      if (it.fx === 'leaves' || it.fx === 'confetti') { const cols = it.fx === 'leaves' ? ['#c86a1a', '#e0a030', '#7a9a3a'] : ['#ff4fa3', '#f0e442', '#02c3de', '#3ad17f']; for (let i = 0; i < 26; i++) { const lx = ((i * 37 + t * (20 + i % 5 * 8)) % 260) - 10, ly = ((i * 23 + t * 30 + p * 40) % 120); g.P(lx, ly, cols[i % cols.length]); } }
    } }
}

// ---- the player's vehicle (traced, 25 px per metre) -----------------------------------------
function frameIndex(R, name) { const i = R.names.indexOf(name); return i < 0 ? 0 : i; }
const VMASK = {};
function vehOverlay(key, name) {   // pixels where a signal frame differs from the straight frame (indicator lamps, brake lights)
  const ck = key + ':' + name; if (VMASK[ck] !== undefined) return VMASK[ck];
  const R = refRaw(key); const fi = R.names.indexOf(name); if (fi < 0) return (VMASK[ck] = null);
  const S = refSprite(key, null); const a = S.c[0].getContext('2d').getImageData(0, 0, R.w, R.h).data, b = S.c[fi].getContext('2d').getImageData(0, 0, R.w, R.h).data;
  const c = mkCanvas(R.w, R.h); const x = c.getContext('2d'); const id = x.createImageData(R.w, R.h);
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) { id.data[i] = b[i]; id.data[i + 1] = b[i + 1]; id.data[i + 2] = b[i + 2]; id.data[i + 3] = b[i + 3]; }
  x.putImageData(id, 0, 0); return (VMASK[ck] = c);
}
// v5.1 (user feedback): big player vehicles (tram, U-Bahn, ferry, parade float, sound truck, gondola) covered the road ahead.
// Taller than VEHCFG.maxH they are drawn smaller than true scale: clearly bigger than the car (34 px) but the view to the horizon stays open.
// Each frame is shrunk once by a coverage-weighted mode filter with an outline bias (crisp pixel art, no blur, outlines kept) and cached.
// target heights in px (canvas 135 px high, horizon at 67): the narrow tall ones (float, sound truck, gondola) keep a little more height so they still read bigger than the car
const VEHCFG = { maxH: { tram: 56, ubahn: 56, ferry: 54, float: 60, truck: 60, gondola: 58 }, mode: 'mode' };
function vehScale(R, vstyle) { const m = typeof VEHCFG.maxH === 'number' ? VEHCFG.maxH : VEHCFG.maxH[vstyle]; return m && R.h > m ? m / R.h : 1; }
const VSHR = {};
function shrinkCanvas(src, s, ck, thr) {
  ck += '@' + s.toFixed(4) + VEHCFG.mode; if (VSHR[ck]) return VSHR[ck];
  const w = src.width, h = src.height, W2 = Math.max(1, Math.round(w * s)), H2 = Math.max(1, Math.round(h * s));
  const c = document.createElement('canvas'); c.width = W2; c.height = H2; const cx = c.getContext('2d');
  if (VEHCFG.mode === 'nn') { cx.imageSmoothingEnabled = false; cx.drawImage(src, 0, 0, W2, H2); return (VSHR[ck] = c); }
  const a = src.getContext('2d').getImageData(0, 0, w, h).data; const id = cx.createImageData(W2, H2); const o = id.data; const fx = w / W2, fy = h / H2;
  for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) {
    const x0 = X * fx, x1 = x0 + fx, y0 = Y * fy, y1 = y0 + fy; const acc = new Map(); let cov = 0, tot = 0, darkK = -1, darkL = 1e9;
    for (let y = Math.floor(y0); y < Math.ceil(y1 - 1e-9); y++) { const wy = Math.min(y + 1, y1) - Math.max(y, y0); if (wy <= 0) continue;
      for (let x = Math.floor(x0); x < Math.ceil(x1 - 1e-9); x++) { const wx = Math.min(x + 1, x1) - Math.max(x, x0); if (wx <= 0) continue; const wg = wx * wy; tot += wg;
        const i = (y * w + x) * 4; if (a[i + 3] < 128) continue; cov += wg; const k = (a[i] << 16) | (a[i + 1] << 8) | a[i + 2]; acc.set(k, (acc.get(k) || 0) + wg);
        const L = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; if (L < darkL) { darkL = L; darkK = k; } } }
    if (!tot || cov / tot < thr) continue;
    let best = -1, bw = -1; acc.forEach((v, k) => { if (v > bw) { bw = v; best = k; } });
    if (darkK !== best && darkL < 70 && acc.get(darkK) >= 0.34 * cov) best = darkK;   // outlines and window frames survive the shrink
    const j = (Y * W2 + X) * 4; o[j] = (best >> 16) & 255; o[j + 1] = (best >> 8) & 255; o[j + 2] = best & 255; o[j + 3] = 255;
  }
  cx.putImageData(id, 0, 0); return (VSHR[ck] = c);
}
function drawPlayer(g, ctx, V, vstyle, x, alpha, dy) {
  const CS = crewState(V);   // what the answers so far show (14e_drivers.js)
  const key = playerVehKey(vstyle, CS.sticker, CS.livery); const R = refRaw(key); const S = refSprite(key, null); const t = V.t;   // playerVehKey: 14d_player_vehicle.js
  const moving = V.v > 0.4; const sig = VSIG[vstyle] || 'blink';
  let name = 'straight';
  if (vstyle === 'float' || vstyle === 'truck') name = Math.floor(t * 3) % 2 ? 'beatB' : 'beatA';
  if (V.lean < -0.25) name = vstyle === 'gondola' ? 'swingL' : 'left'; else if (V.lean > 0.25) name = vstyle === 'gondola' ? 'swingR' : 'right';
  if (sig === 'hand' && V.signal) name = V.signal < 0 ? 'signalL' : 'signalR';
  if (V.look) name = V.look < 0 ? 'lookL' : 'lookR';
  if (name === 'straight' && moving) { if (R.names.includes('pedal2') && Math.floor(t * 4) % 2) name = 'pedal2'; if (R.names.includes('push') && Math.floor(t * 1.5) % 3 === 0) name = 'push'; if (R.names.includes('wake2') && Math.floor(t * 5) % 2) name = 'wake2'; }
  const fi = frameIndex(R, name);
  const bounce = moving && !['gondola', 'boat', 'ferry'].includes(vstyle) ? (Math.floor(t * 12) % 2) : 0;
  const bob = (vstyle === 'boat' || vstyle === 'ferry') ? Math.round(Math.sin(t * 1.8)) : vstyle === 'gondola' ? Math.round(Math.sin(t * 1.1) * 0.6) : 0;
  const sc = vehScale(R, vstyle), rw = Math.round(R.w * sc), rh = Math.round(R.h * sc); const shr = (cv, ck, thr) => sc < 1 ? shrinkCanvas(cv, sc, key + ':' + ck, thr) : cv;
  const x0 = Math.round(x - rw / 2), y0 = H - rh - bounce + bob + Math.round(dy || 0);
  Object.assign(PLAYER_AT, { x0, y0, vstyle, key, sticker: CS.sticker, livery: CS.livery, flag: null, ant: 0 });   // test hook (14d_player_vehicle.js)
  ctx.globalAlpha = alpha;
  if (vstyle === 'gondola') { // rope from the grip to the vanishing point is drawn by drawRopes; grip line here
    g.R(x0 + Math.round(26 * sc), 0, 1, y0 + 2, '#c8ccd8'); }
  else if (!['boat', 'ferry'].includes(vstyle)) { ctx.fillStyle = 'rgba(0,0,16,.5)'; ctx.fillRect(x0 + 2, H - 3, rw - 4, 3); }
  ctx.drawImage(liftShrunk(vstyle, shr(S.c[fi], fi, 0.5)), x0, y0);
  drawPlate(ctx, vstyle, x0, y0, rw);   // START BERLIN plate on the shrunk trucks (14d_player_vehicle.js)
  // indicator overlay (lamps of the blink frames), brake lights
  if (V.blink && sig === 'blink') { const nm = V.blink < 0 ? 'blinkL' : 'blinkR'; const ov = vehOverlay(key, nm); if (ov) ctx.drawImage(shr(ov, nm, 0.2), x0, y0); }
  if (V.brake) { const ov = vehOverlay(key, 'brake'); if (ov) ctx.drawImage(shr(ov, 'brake', 0.2), x0, y0); }
  drawCrew(g, ctx, V, vstyle, R, fi, x0, y0, sc, t, CS);   // driver and co-driver: 14e_drivers.js
  if (sc === 1) drawAntenna(g, vstyle, CS.flag, CS.ant, x0, y0);   // from the last answer to the halt at the gate (14d_player_vehicle.js)
  ctx.globalAlpha = 1;
}

// ---- main ------------------------------------------------------------------------------------
function renderDrive(ctx, V) {
  ctx.imageSmoothingEnabled = false; const g = makeG(ctx); const tr = V.tr; const nx = tr.next; const t = V.t;
  const P = mkView(V); const hh = P.hh;
  SIGN_RECTS.length = 0;
  const JN = P.JN; const blend = nx ? clamp((V.camZ - (JN - 75) * SEG) / (75 * SEG), 0, 1) : 0;   // v5: sky and skyline announce the next scene early and slowly
  const sdA = tr.sd, sdB = nx ? nx.tr.sd : null;
  // sky, skyline, far layer (three depth layers + skyline + sky)
  const sway = hh - HH;
  g.R(0, 0, W, Math.max(0, sway) + 1, sdA.pal.sky1);
  ctx.drawImage(skyCanvas(sdA.id), 0, sway); if (blend > 0) { ctx.globalAlpha = blend; ctx.drawImage(skyCanvas(sdB.id), 0, sway); ctx.globalAlpha = 1; }
  const off = ((Math.round(V.skyX || 0) % 480) + 480) % 480, off2 = ((Math.round((V.skyX || 0) * 1.7) % 480) + 480) % 480;
  const drawSk = (c, a, o, yb) => { if (a <= 0.01) return; ctx.globalAlpha = a; ctx.drawImage(c, -o, yb - c.height); ctx.drawImage(c, 480 - o, yb - c.height); ctx.globalAlpha = 1; };
  drawSk(skylineCanvas(sdA.id), 1 - blend, off, Math.round(hh) + 1); if (nx) drawSk(skylineCanvas(sdB.id), blend, off, Math.round(hh) + 1);
  const sk = blend > 0.5 && nx ? skylineCanvas(sdB.id) : skylineCanvas(sdA.id);
  if (sk.tv) { const tvx = ((sk.tv[0] - off) % 480 + 480) % 480; if (Math.floor(t * 1.4) % 2 === 0) { g.P(tvx, sk.tv[1] + sway, '#ff3344'); } }
  if (V.fire) fireworks(g, t, V.fireCols || [C.cyan]);
  if (!(tr.cls === 'rope' || tr.cls === 'roof')) { drawSk(farBand(sdA.id), (1 - blend) * 0.95, off2, Math.round(hh) + 1); if (nx && !(nx.tr.cls === 'rope' || nx.tr.cls === 'roof')) drawSk(farBand(sdB.id), blend * 0.95, off2, Math.round(hh) + 1); }
  else drawSk(farBand('rooftop'), 1, off2, Math.round(hh) + 1 + 6);
  // ground (two planes) and objects
  drawGround(g, ctx, P, V);
  const elevated = tr.C.land < 0;
  if (elevated) {   // land-plane objects first, then the deck re-drawn over them, then the deck's own objects
    drawItems(g, ctx, P, V, ['L']); drawDynWalls(g, ctx, P, V);
    redrawDeck(g, ctx, P, V);
    drawItems(g, ctx, P, V, ['T']);
  } else { drawDynWalls(g, ctx, P, V); drawItems(g, ctx, P, V, null); }
  drawRopes(g, ctx, P, V);
  // v5 problem 1: particles and weather never cover sign faces
  const gP = g.P, gR = g.R, inSign = (x, y) => { for (const r of SIGN_RECTS) if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return true; return false; };
  g.P = (x, y, c) => { if (!inSign(Math.round(x), Math.round(y))) gP(x, y, c); }; g.R = (x, y, w, h, c) => { if (w <= 2 && h <= 2 && inSign(Math.round(x), Math.round(y))) return; gR(x, y, w, h, c); };
  drawFx(g, ctx, P, V);
  // weather (season)
  const sdW = blend > 0.5 && sdB ? sdB : sdA;
  const season = sdW.season, Pt = (n, cols, sp, wob) => { for (let i = 0; i < n; i++) { const vx = (i % 5) * 4 - 6, vy = sp + (i % 4) * 4; const lx = (((i * 53 + t * vx) % (W + 20)) + W + 20) % (W + 20) - 10, ly = ((i * 31 + t * vy) % 130) + 2; g.P(lx + Math.round(Math.sin(t * 2 + i) * wob), ly, cols[i % cols.length]); } };
  if (season === 'winter') Pt(46, ['#ffffff', '#e8eeff', '#dfe6f8'], 10, 1.5);
  if (season === 'spring') Pt(18, ['#ffc0d8', '#ffe0ec', '#f0a0c0'], 12, 2);
  if (season === 'autumn') Pt(20, ['#c86a1a', '#e0a030', '#a84a14', '#d88a2a'], 16, 2.5);
  if (sdW.vstyle === 'float' || sdW.vstyle === 'truck') Pt(30, ['#ff4fa3', '#f0e442', '#02c3de', '#3ad17f', '#e8735a'], 18, 3);
  g.P = gP; g.R = gR;
  // vehicle (with the staging swap at a seam)
  const kP = HH / P.CH; const vx = HW + (P.xc((V.camZ + playerZ(P.camd, P.CH)) / SEG) + V.vehX - V.camX) * kP;
  if (V.swap != null && V.swap < 1 && V.prevStyle && V.prevStyle !== V.vstyle) {
    const p = smooth(V.swap); drawPlayer(g, ctx, V, V.prevStyle, vx, 1 - p, p * 10); drawPlayer(g, ctx, V, V.vstyle, vx, p, (1 - p) * 10);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t; const rr = 14 + p * 26; g.P(vx + Math.cos(a) * rr, H - 22 + Math.sin(a) * rr * 0.35, rgba('#ffffff', 0.8 * (1 - p))); }
  } else drawPlayer(g, ctx, V, V.vstyle, vx, 1, 0);
  // HUD
  if (!V.attract) {
    drawTacho(g, ctx, V);   // 14c_tacho.js
    if (V.waiting && !V.frozen) { const s2 = `PICK 1-${V.st.n}`; if (Math.floor(t * 1.6) % 2 === 0 || V.frozen) { g.R(3, H - 15, tw(s2) + 6, 12, 'rgba(0,0,44,.72)'); g.txt(6, H - 12, s2, C.yellow); } }
  }
  if (V.attract) attractOverlay(g, t, V.frozen);
  if (V.title > 0 && V.titleText) { const a = clamp(V.title / 0.4, 0, 1); ctx.globalAlpha = a; const tt = V.titleText; const bw = Math.max(tw(tt), tw(V.sub || '')) + 10; const bx = Math.round(W - bw - 3); g.R(bx, 3, bw, 16, 'rgba(0,0,44,.78)'); g.O(bx, 3, bw, 16, C.cyan); g.txt(bx + 5, 5, tt, C.white); if (V.sub) g.txt(bx + 5, 12, V.sub, C.cyan); ctx.globalAlpha = 1; }
  if (V.paused) { g.R(0, 56, W, 22, 'rgba(0,0,44,.8)'); g.txt2(120 - tw('PAUSED', 2) / 2, 59, 'PAUSED', C.white, 2); g.txt(120 - tw('SPACE TO RESUME') / 2, 71, 'SPACE TO RESUME', C.cyan); }
}
// for elevated tracks the deck must cover the street-level objects drawn before it
function redrawDeck(g, ctx, P, V) {
  const { hh, CH, camd } = P; const yTop = Math.ceil(hh + 0.6);
  for (let y = H - 1; y >= yTop; y--) { const dy = y + 0.5 - hh; const zT = camd * HW * CH / dy; if (zT > DRAW * SEG) continue; const sTf = (P.camZ + zT) / SEG; const oT = P.own(Math.floor(sTf)); if (oT.T.C.land >= 0 && oT.T.cls !== 'via') continue; trackRow(g, P, y, zT, sTf, oT, V, false);
    const fog = clamp((zT - 11000) / (DRAW * SEG - 11000), 0, 1); if (fog > 0.02) { const regs = regionsAt(oT.T, sTf - (oT.T === P.tr ? 0 : P.JN)); const k = P.kAt(zT); const cx = HW + (P.xc(sTf) + oT.SX - P.camX) * k; ctx.globalAlpha = Math.pow(fog, 1.3) * 0.9; regs.forEach(rg => { const L = Math.max(0, cx + (rg.c - rg.hw) * k), R = Math.min(W, cx + (rg.c + rg.hw) * k); if (R > L) g.R(L, y, R - L, 1, oT.T.sd.gr.haze); }); ctx.globalAlpha = 1; } }
}
