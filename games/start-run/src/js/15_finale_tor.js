// ==================================================================
// v5 finale: the five passages of the Brandenburger Tor are the five department gates.
// Measurements from research group A (ref/v5/A/dims.json brandenburgerTorV5, 1820 plan, de.wikipedia):
// x = metres from the gate axis (+ = north = right when driving west), d = metres from the east column axis (+ = west).
// Sprites at 8 px/m: lindenTorHi_cols (frame 0 east row, frame 1 west row), _atticNoQ, _quadriga, _wall, _soffitC/_soffitS,
// lindenTorhausHi_L/R + SideHi, lindenTorWingHi_L/R, hausLiebermann_R / hausSommer_L, schupmann*, pariser*, lindeUdL, udlBenchHi.
// ==================================================================
const TOR = {
  pc: [-11.985, -6.455, 0, 6.455, 11.985],   // passage centres (lanes run on them)
  cw: [3.8, 3.8, 5.65, 3.8, 3.8],            // clear widths
  rowW: 9.4,                                 // east to west column axis
  soffit: 12.55, archi: 13.51, quadD: 4.5, quadZ: 20.33,
  thF: -18.1, thR: -2.97, thIn: 20.44, thX: 25.66, wingX: 22.18, wingD: 1.9,
  plaza: -110,                               // Pariser Platz begins here, Unter den Linden before
  lawnX: [17, 43], lawnD: [-88, -30], fount: [30, -59], fountR: 4.2,
  sideX: 60, houseX: 46.6, houseD: -17,
  west: 46,                                  // Platz des 18. März ends, Strasse des 17. Juni begins
};
const M2S = MU / SEG;                        // segments per metre
// ---- textures: traced parts in the floodlit night palette, optionally washed with a department colour ----
function torTex(key, tint, frame, col, a, grad) {
  const ck = 'tor:' + key + ':' + tint + ':' + frame + ':' + (col || '') + ':' + (a || 0) + (grad ? ':g' : ''); if (TEX[ck]) return TEX[ck];
  const R = refRaw(key); const Tn = TINTS[tint] || TINTS.day;
  const cs = R.palN && Tn.lit > 0.3 ? refCanvas(key, { tint: Tn.m, palRaw: R.palN, lit: Tn.lit, win: R.win || 'kg' }) : refCanvas(key, { tint: Tn.m, lit: Tn.lit, win: R.win || 'kg' });
  const src = cs[Math.min(frame || 0, cs.length - 1)]; const c = mkCanvas(src.width, src.height); const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  if (col && a > 0) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); }
  if (grad) {   // floodlights stand on the ground: the passage walls are brightest and most coloured at the bottom, darker towards the soffit
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; const gr = x.createLinearGradient(0, 0, 0, c.height);
    gr.addColorStop(0, 'rgba(10,8,30,0.42)'); gr.addColorStop(0.5, 'rgba(10,8,30,0.08)'); gr.addColorStop(0.78, rgba(col || '#fff0c8', 0.0)); gr.addColorStop(1, rgba(col || '#fff0c8', 0.42));
    x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
  }
  return (TEX[ck] = { c, w: c.width, h: c.height, m: R.m, key });
}
// ---- the world of the finale track (replaces street walls, catalogue beat/fill and people for linden_finale) ----
function buildTorWorld(tr, r, spr, ref, add) {
  const g = tr.sGate, T = tr.sd.tint, C = tr.C; const S = d => g + d * M2S;
  const keep = ex => Object.assign({ keep: true, big: true, plane: 'L', al: -0.5 }, ex);
  const R = key => refRaw(key);
  tr.plazaS = S(TOR.plaza);
  // -- the gate, far to near: west row + its attic, ceilings and lintels, passage walls, quadriga, east row + attic
  const sW = Math.round(S(TOR.rowW));
  add(sW, keep({ ref: 'lindenTorHi_cols', x: 0, k: R('lindenTorHi_cols').m * MU, fr: 1, z: 3 }));
  add(sW, keep({ ref: 'lindenTorHi_atticNoQ', x: 0, k: R('lindenTorHi_atticNoQ').m * MU, y0: TOR.archi * MU, z: 2 }));
  add(sW, { torCeil: true, x: 0, plane: 'L', z: 1, keep: true });
  tr.torBlocks = [];
  for (let i = 0; i <= 5; i++) { const a = i === 0 ? -15.7 : TOR.pc[i - 1] + TOR.cw[i - 1] / 2, b = i === 5 ? 15.7 : TOR.pc[i] - TOR.cw[i] / 2; tr.torBlocks.push([a * MU, b * MU]); }
  TOR.pc.forEach((c, i) => [[c - TOR.cw[i] / 2, 1], [c + TOR.cw[i] / 2, -1]].forEach(([x, dir]) => {
    const tex = torTex('lindenTorHi_wall', T, dir > 0 ? 0 : 1, D[IDS[i]].color, 0.16, true);
    addWall(tr, { sg: x < 0 ? -1 : 1, x: Math.abs(x) * MU, s0: g, s1: S(TOR.rowW), u0: 7, tex, h: TOR.soffit * MU, end: null, depth: 0, shadeF: 1, plane: 'L', y0: 0, keep: true, tor: true, face: dir, fx: x * MU });
  }));
  add(Math.round(S(TOR.quadD)), keep({ ref: 'lindenTorHi_quadriga', x: 0, k: R('lindenTorHi_quadriga').m * MU, y0: TOR.quadZ * MU }));
  add(g, keep({ ref: 'lindenTorHi_cols', x: 0, k: R('lindenTorHi_cols').m * MU, fr: 0, z: -1 }));
  for (let s = g - 1; s <= sW + 1; s++) if (tr.segs[s]) tr.segs[s].tor = true;   // painter's order of the passage walls follows the camera (drawItems)
  add(g, keep({ ref: 'lindenTorHi_atticNoQ', x: 0, k: R('lindenTorHi_atticNoQ').m * MU, y0: TOR.archi * MU, z: -2 }));
  // -- wings, Torhaeuser (temple fronts 18.1 m east of the gate, inner colonnades along the road), Kleihues houses
  [-1, 1].forEach(sg => {
    const sd = sg < 0 ? 'L' : 'R';
    add(Math.round(S(TOR.wingD)), keep({ ref: 'lindenTorWingHi_' + sd, x: sg * TOR.wingX * MU, k: R('lindenTorWingHi_' + sd).m * MU, z: 4 }));
    const st = torTex('lindenTorhausSideHi_' + sd, T, 0, null, 0);
    addWall(tr, { sg, x: TOR.thIn * MU, s0: S(TOR.thF), s1: S(TOR.thR), u0: 4, tex: st, h: st.h * st.m * MU, end: null, depth: 0, shadeF: sg < 0 ? 0.88 : 1, plane: 'L', keep: true });
    add(Math.round(S(TOR.thF)), keep({ ref: 'lindenTorhausHi_' + sd, x: sg * TOR.thX * MU, k: R('lindenTorhausHi_' + sd).m * MU }));
    const hk = sg > 0 ? 'hausLiebermann_R' : 'hausSommer_L';
    add(Math.round(S(TOR.houseD)), keep({ ref: hk, x: sg * TOR.houseX * MU, k: R(hk).m * MU }));
    // the north and south sides of Pariser Platz: stone fronts of the same family, Altbau beyond
    const texs = [refTex(sg > 0 ? 'hausSommer_L' : 'hausLiebermann_R', T), facadeTex('altB', 2 + (sg > 0 ? 1 : 0), T, sg), refTex(hk, T), facadeTex('altA', 5, T)];
    let s = S(TOR.plaza) + 2, j = sg > 0 ? 1 : 0; while (s < S(TOR.houseD - 3)) { const tex = texs[j % texs.length]; const len = tex.w * tex.m * MU / SEG; addWall(tr, { sg, x: TOR.sideX * MU, s0: s, s1: Math.min(s + len, S(TOR.houseD - 3)), u0: 0, tex, h: tex.h * tex.m * MU, end: null, depth: 0, shadeF: sg < 0 ? 0.86 : 1, plane: 'L', keep: true }); s += len; j++; }
    // Unter den Linden: Altbau rows, four rows of lindens, single Schupmann candelabra, benches
    // website v1.5: the approach is shorter (TIMING.finScale); the rows keep their v1.4 count and are re-spaced over the shorter stretch
    const span = S(TOR.plaza) - 2 - (SEAM + 3), span0 = (tr.sGate0 || g) + TOR.plaza * M2S - 2 - (SEAM + 3); const ks = span > 0 && span0 > 0 ? Math.min(1, span / span0) : 1;
    let u = SEAM + 2; j = 0; while (u < S(TOR.plaza) + 2) { const tex = facadeTex(j % 2 ? 'altA' : 'altB', (j * 3 + (sg > 0 ? 1 : 4)) % 8, T, sg); const len = tex.w * tex.m * MU / SEG; addWall(tr, { sg, x: 26 * MU, s0: u, s1: Math.min(u + len, S(TOR.plaza) + 2), u0: 0, tex, h: tex.h * tex.m * MU, end: j === 0 ? null : null, depth: 13 * MU, shadeF: sg < 0 ? 0.86 : 1, plane: 'L', keep: true }); u += len; j++; }
    for (let q = SEAM + 3, n = 0; q < S(TOR.plaza) - 2; q += 7 * ks, n++) { ref(q + (sg > 0 ? 3 * ks : 0), 'lindeUdL', sg * 7.6 * MU, -0.5, { fr: 0, keep: true }); ref(q + (sg > 0 ? 0 : 3 * ks), 'lindeUdL', sg * 14.5 * MU, -0.5, { fr: 0, keep: true }); if (n % 2 === 0) ref(q + 1.5 * ks, 'schupmannSingleHi', sg * 6.1 * MU, -0.5, { keep: true, light: true }); else ref(q + 1.5 * ks, 'schupmannSingle', sg * 21 * MU, -0.5, { keep: true, light: true }); if (n % 3 === 1) ref(q + 4 * ks, 'udlBenchHi', sg * 11.2 * MU, -0.5, { keep: true }); }
    // Pariser Platz: lawn beds with railings, fountains, double Schupmann candelabra, bollards at the house fronts
    const rail = torTex('pariserRailHi', T, 0, null, 0);
    addWall(tr, { sg, x: TOR.lawnX[0] * MU, s0: S(TOR.lawnD[0]), s1: S(TOR.lawnD[1]), u0: 0, tex: rail, h: rail.h * rail.m * MU, end: null, depth: 0, shadeF: 1, plane: 'L', keep: true, open: true });
    for (let x = TOR.lawnX[0] + 2; x < TOR.lawnX[1]; x += 4.1) { ref(S(TOR.lawnD[0]), 'pariserRailHi', sg * x * MU, -0.5, { keep: true }); ref(S(TOR.lawnD[1]), 'pariserRailHi', sg * x * MU, -0.5, { keep: true }); }
    add(Math.round(S(TOR.fount[1])), keep({ ref: 'pariserBrunnenHi', x: sg * TOR.fount[0] * MU, k: R('pariserBrunnenHi').m * MU, fps: 3, ph: sg > 0 ? 0.5 : 0 }));
    [-100, -76, -52, -28].forEach(dd => ref(S(dd), 'schupmannDoubleHi', sg * 15.2 * MU, -0.5, { keep: true, light: true }));
    [-96, -70, -44].forEach(dd => ref(S(dd), 'schupmannDouble', sg * 52 * MU, -0.5, { keep: true, light: true }));   // the 4 px/m twins along the far house fronts
    for (let dd = TOR.plaza + 4; dd < TOR.houseD - 4; dd += 3) ref(S(dd), 'pariserPollerHi', sg * 56.5 * MU, -0.5, { keep: true });
    // behind the gate: Platz des 18. März, the Tiergarten on both sides of Strasse des 17. Juni
    [16, 32].forEach(dd => ref(S(dd), 'schupmannDoubleHi', sg * 16 * MU, -0.5, { keep: true, light: true }));
    treeWall(tr, sg, 24 * MU, S(TOR.west - 6), tr.L - 2, 'trees', r, { hs: 1.15 });
    treeWall(tr, sg, 44 * MU, S(14), tr.L - 2, 'trees', r, { hs: 1.35 });
    for (let dd = TOR.west + 4; S(dd) < tr.L - 4; dd += 9) ref(S(dd), 'lindeUdL', sg * (18 + (dd % 2) * 2) * MU, -0.5, { fr: 0, keep: true });
  });
  tr.walls.forEach(w => { w.keep = true; });
  // -- people: a guard of honour in all department colours along the lanes, locals at the Torhaus porticos
  const poses = ['cheer', 'wave', 'cheer', 'sign', 'wave'];
  for (let dd = -66, j = 0; dd < -22; dd += 2.6, j++) [-1, 1].forEach(sg => spr(S(dd) + (sg > 0 ? 1 : 0), `m_${IDS[(j + (sg > 0 ? 2 : 0)) % 5]}_${(j * 3 + (sg > 0 ? 1 : 0)) % 6}_${poses[j % poses.length]}`, sg * (15.6 + (j % 2) * 0.7) * MU, 26, -0.5, { fps: 3, ph: j * 0.37, keep: true }));
  for (let q = 0; q < 4; q++) [-1, 1].forEach(sg => spr(S(TOR.thF - 2 - q * 1.3), `l_${(q * 3 + (sg > 0 ? 1 : 0)) % 8}_${q % 6}_${q % 2 ? 'wave' : 'cheer'}`, sg * (19 + q * 1.4) * MU, 26, -0.5, { fps: 2.5, ph: q * 0.5, keep: true }));
}
// painter's order inside the gate: items behind the walls (z > 0), the passage walls from the face farthest from the camera to the nearest, then the east row and attic (z < 0)
function torOrder(list, P, o, s) {
  const cam = P.camX - P.xc(s) - o.SX; const key = it => it.wall ? (it.wall.fx != null ? Math.abs(it.wall.fx - cam) : Math.abs(it.wall.x * it.wall.sg - cam)) : 0;
  return list.slice().sort((a, b) => (b.z || 0) - (a.z || 0) || key(b) - key(a));
}
// ---- ground of Pariser Platz, the passages and Platz des 18. März (one row of the vehicle plane) ----
const TORCOL = new Map();
function torCols(sd) {
  let c = TORCOL.get(sd); if (c) return c; const gr = sd.gr; const tm = (TINTS[sd.tint] || TINTS.day).m;
  const tc = h => { const v = hexRGB(h); return '#' + v.map((q, i) => Math.round(Math.min(255, q * tm[i] * 1.25)).toString(16).padStart(2, '0')).join(''); };
  c = { pave: tc('#8f8f94'), pave2: tc('#86868c'), joint: tc('#6f7076'), slab: tc('#a9a7a2'), lawn: tc('#5f8f3a'), lawn2: tc('#57853a'), flower: tc('#b8506a'), yew: tc('#2f4a2a'), rim: tc('#c8c0b0'),
    water: gr.water ? gr.water[0] : tc('#2a4a6a'), asph: gr.road[0], asph2: gr.road[1], walk: gr.walk[0], wood: tc('#24361f'), lane: gr.lane || '#e8e8ec' };
  if (TORCOL.size > 200) TORCOL.clear(); TORCOL.set(sd, c); return c;
}
function torRow(g, P, y, z, sf, o) {
  const T = o.T, sd = o.sd || T.sd, sR = sf - (o.T === P.tr ? 0 : P.JN); const k = P.kAt(z), km = k * MU;
  const cx = HW + (P.xc(sf) + o.SX - P.camX) * k; const X2 = xm => cx + xm * km;
  const fill = (x0, x1, col) => { x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1)); if (x1 > x0) g.R(x0, y, x1 - x0, 1, col); };
  const d = (sR - T.sGate) / M2S; const pc = torCols(sd); const t = P.t;
  // granite setts in rows, light slab bands every 12 m
  fill(0, W, (Math.floor(d * 2.4) & 1) ? pc.pave : pc.pave2);
  if ((((d % 12) + 12) % 12) < 0.7) fill(0, W, pc.slab);
  else if (km * 0.6 >= 3) { const off = (Math.floor(d * 2.4) & 1) * 0.3; const x0 = (0 - cx) / km; for (let xm = Math.floor((x0 - off) / 0.6) * 0.6 + off; ; xm += 0.6) { const px = X2(xm); if (px > W) break; if (px >= 0) g.P(Math.round(px), y, pc.joint); } }
  if (d > TOR.west) {   // Strasse des 17. Juni through the Tiergarten
    fill(0, X2(-15), pc.wood); fill(X2(15), W, pc.wood); fill(X2(-15), X2(-12), pc.walk); fill(X2(12), X2(15), pc.walk);
    const b = (Math.floor(d / 4) & 1); fill(X2(-12), X2(12), b ? pc.asph : pc.asph2); fill(X2(-0.5), X2(0.5), pc.yew);
    if ((Math.floor(d / 3) & 1) === 0) for (const xm of [-8, -4, 4, 8]) fill(X2(xm - 0.08), X2(xm + 0.08) + 1, pc.lane);
    return;
  }
  // lawn beds (Schmuckbeete) with flower borders and the round fountain basins
  if (d >= TOR.lawnD[0] && d <= TOR.lawnD[1]) for (const sg of [-1, 1]) {
    const a = sg * TOR.lawnX[0], b = sg * TOR.lawnX[1]; const lo = Math.min(a, b), hi = Math.max(a, b);
    fill(X2(lo), X2(hi), (Math.floor(d) & 1) ? pc.lawn : pc.lawn2);
    const edgeD = Math.min(d - TOR.lawnD[0], TOR.lawnD[1] - d); if (edgeD < 0.8) fill(X2(lo), X2(hi), pc.flower); else { fill(X2(lo), X2(lo + 0.8), pc.flower); fill(X2(hi - 0.8), X2(hi), pc.flower); }
    const dd = d - TOR.fount[1]; if (Math.abs(dd) < TOR.fountR) { const hw = Math.sqrt(TOR.fountR * TOR.fountR - dd * dd); const fx = sg * TOR.fount[0]; fill(X2(fx - hw - 0.6), X2(fx + hw + 0.6), pc.rim); fill(X2(fx - hw), X2(fx + hw), pc.water); if (((Math.floor(t * 4) + y) % 5) === 0) g.P(Math.round(X2(fx + ((y * 7) % 5 - 2) * hw / 3)), y, '#ffffff'); }
    if (((Math.floor(d / 6) + 64) % 2) === 0 && Math.abs(dd) > TOR.fountR + 2) for (const yx of [0.35, 0.65]) { const xm = lo + (hi - lo) * yx; if (((d % 6) + 6) % 6 < 1.6) fill(X2(xm - 0.8), X2(xm + 0.8), pc.yew); }
  }
  // the passages: floors lit in the department colours, the light spilling onto the square in front and behind
  TOR.pc.forEach((c, i) => {
    const col = D[IDS[i]].color; let a = 0;
    if (d >= 0 && d <= TOR.rowW) a = 0.5; else if (d < 0 && d > -9) a = 0.5 * (1 + d / 9); else if (d > TOR.rowW && d < TOR.rowW + 7) a = 0.5 * (1 - (d - TOR.rowW) / 7);
    if (a > 0.02) { const sp = d >= 0 && d <= TOR.rowW ? 0 : Math.min(1.5, Math.abs(d < 0 ? d : d - TOR.rowW) * 0.15); fill(X2(c - TOR.cw[i] / 2 - sp), X2(c + TOR.cw[i] / 2 + sp), mix(pc.pave, col, a)); }
  });
  // guide lights set into the paving along the five lanes (one colour per passage)
  if (d > TOR.plaza + 8 && d < -1.5 && (((d % 3) + 3) % 3) < 0.3) for (let i = 0; i < T.n; i++) { const xm = laneC(T, i, sR) / MU; const col = D[IDS[i]].color; fill(X2(xm - 0.14), Math.max(X2(xm + 0.14), X2(xm - 0.14) + 1), col); }
}
// ---- passage ceilings (coffered soffits), lintels and the department name bands, drawn from the west row's segment ----
function drawTorCeil(g, ctx, P, T, o) {
  const off = T === P.tr ? 0 : P.JN; const g0 = T.sGate + off; const { hh, CH } = P;
  const zAt = dm => (g0 + dm * M2S) * SEG - P.camZ; const yAt = (hm, z) => hh + (CH - hm * MU) * P.kAt(z);
  const xAt = (xm, z) => HW + (P.xc((P.camZ + z) / SEG) + xm * MU + o.SX - P.camX) * P.kAt(z);
  const tint = T.sd.tint; const stone = torCols(T.sd).slab;
  const lintel = (xl, xr, dm, i, band) => {
    const z = zAt(dm); if (z < 90) return; const x0 = xAt(xl, z), x1 = xAt(xr, z), y0 = yAt(TOR.archi, z), y1 = yAt(TOR.soffit, z); if (x1 < 0 || x0 > W || y1 < 0) return;
    if (!band) { g.R(Math.round(x0), Math.round(y0), Math.max(1, Math.round(x1) - Math.round(x0)), Math.max(1, Math.round(y1) - Math.round(y0)), shade(stone, -0.25)); return; }
    const d = D[IDS[i]]; const bw = Math.round(TOR.cw[i] * 10); const c = signTex('torband:' + i + ':' + bw, bw, 10, gg => { gg.R(0, 0, bw, 10, d.color); gg.R(0, 0, bw, 1, '#ffffff'); gg.R(0, 9, bw, 1, shade(d.color, -0.4)); const s = d.gate; gg.txt(Math.round((bw - tw(s)) / 2), 3, s, '#0b0d1c'); });
    blit(ctx, c, x0, y0, x1 - x0, y1 - y0);
  };
  const ceilTop = Math.max(0, Math.ceil(yAt(TOR.soffit, Math.max(90, zAt(0)))));
  TOR.pc.forEach((c, i) => {
    const xl = c - TOR.cw[i] / 2, xr = c + TOR.cw[i] / 2;
    lintel(xl, xr, TOR.rowW, i, false);
    const tex = torTex(i === 2 ? 'lindenTorHi_soffitC' : 'lindenTorHi_soffitS', tint, 0, D[IDS[i]].color, 0.28);
    const yFar = Math.min(hh - 1, Math.floor(yAt(TOR.soffit, zAt(TOR.rowW))));
    for (let y = ceilTop; y <= yFar; y++) {
      const dy = hh - (y + 0.5); if (dy <= 0) break; const z = P.camd * HW * (TOR.soffit * MU - CH) / dy; const dm = ((P.camZ + z) / SEG - g0) / M2S; if (dm < 0 || dm > TOR.rowW || z < 90) continue;
      const x0 = xAt(xl, z), x1 = xAt(xr, z); if (x1 < 0 || x0 > W) continue; const v = Math.min(tex.h - 1, Math.max(0, Math.floor((dm + 0.8) / 11 * tex.h)));
      ctx.drawImage(tex.c, 0, v, tex.w, 1, Math.round(x0), y, Math.max(1, Math.round(x1) - Math.round(x0)), 1);
    }
    lintel(xl, xr, 0, i, true);
  });
}
