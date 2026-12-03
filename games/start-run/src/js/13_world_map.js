// ------------------------------------------------------------------
// Pixel world map (map view / reduced motion)
// ------------------------------------------------------------------
const GATE_Y = i => 34 + i * 18, GATE_X = 226;
function mapBG() {
  if (MAPBG) return MAPBG; const c = mkCanvas(W, H); const g = makeG(c.getContext('2d')); const r = rng(1311);
  g.R(0, 0, W, H, '#04042a');
  for (let i = 0; i < 1400; i++) g.P(Math.floor(r() * W), Math.floor(r() * H), r() < 0.5 ? '#07073a' : '#050532');
  for (let by = 14; by < H - 4; by += 9) for (let bx = 3; bx < 206; bx += 11) { if (r() < 0.5) { const w = 5 + Math.floor(r() * 4), h = 4 + Math.floor(r() * 2); g.R(bx, by, w, h, '#11114c'); g.R(bx, by, w, 1, '#1d1d66'); if (r() < 0.75) g.P(bx + 1 + Math.floor(r() * (w - 2)), by + 2, r() < 0.8 ? '#c9a640' : '#0a8fa6'); } }
  // Tiergarten: the big green west of the Brandenburg Gate, with the Siegessäule in the middle
  for (let y = -10; y <= 10; y++) for (let x = -30; x <= 30; x++) if ((x * x) / 900 + (y * y) / 100 <= 1) g.P(166 + x, 22 + y, (x * 7 + y * 13) % 5 ? '#0a3324' : '#0e3e2c');
  for (let i = 0; i < 36; i++) { const a = r() * 6.28, d = r(); g.circ(Math.round(166 + Math.cos(a) * d * 27), Math.round(22 + Math.sin(a) * d * 8), 1, r() < 0.5 ? '#1f7a4a' : '#17683f', true); }
  g.R(165, 15, 2, 9, '#c8c8dc'); g.P(165, 14, '#e8c050'); g.P(166, 14, '#e8c050'); g.txt(146, 34, 'TIERGARTEN', '#2f8a5a');
  // other parks (Tempelhofer Feld bottom, Görli, Treptower)
  [[150, 122, 9], [104, 118, 5], [190, 112, 6], [30, 26, 6]].forEach(([x, y, rr]) => { g.circ(x, y, rr, '#0a3324', true); for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = r() * (rr - 2); g.circ(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, r() < 0.5 ? '#1f7a4a' : '#17683f', true); } });
  g.R(140, 121, 20, 1, '#3a5a4a'); g.txt(132, 128, 'TEMPELHOF', '#2f8a5a');
  // Ringbahn: dashed ellipse in S-Bahn red/ochre
  for (let a = 0; a < 360; a += 1.6) { const t = a * Math.PI / 180; const x = Math.round(116 + Math.cos(t) * 106), y = Math.round(70 + Math.sin(t) * 58); if (x < 0 || x >= W || y < 0 || y >= H) continue; g.P(x, y, Math.floor(a / 8) % 2 ? '#a8323a' : '#d89a2a'); }
  g.R(4, 92, 16, 7, '#00002c'); g.txt(5, 93, 'RING', '#d89a2a');
  // the Spree, winding from the south-east through the centre to the west
  const yc = x => Math.round(112 - x * 0.18 - 16 * Math.sin((x - 30) / 52) + 3 * Math.sin(x / 9));
  for (let x = 0; x < W; x++) { const y = yc(x); g.R(x, y - 3, 1, 7, '#0b2a72'); g.P(x, y - 4, '#1a4aa8'); g.P(x, y + 4, '#1a4aa8'); if ((x * 7) % 13 === 0) g.P(x, y - 1 + (x % 3), '#5aa0ff'); }
  g.R(74, yc(80) + 6, 22, 7, '#00002c'); g.txt(76, yc(80) + 7, 'SPREE', '#5a8ae0');
  // TV tower at Alexanderplatz
  const tx = 120; g.R(tx - 2, 44, 5, 3, '#8a8ab4'); g.R(tx, 14, 1, 32, '#8a8ab4'); g.R(tx - 1, 20, 3, 26, '#6a6a94'); g.circ(tx, 20, 3, '#c8c8dc', true); g.R(tx - 3, 20, 7, 1, C.cyan); g.R(tx, 6, 1, 8, '#c8c8dc');
  g.R(tx - 9, 48, 19, 7, '#00002c'); g.txt(tx - 7, 49, 'ALEX', '#9adfff');
  // Brandenburg Gate (finale)
  g.R(198, 4, 38, 20, '#00002c'); g.O(198, 4, 38, 20, '#2a2a6a'); g.R(203, 9, 28, 2, C.grey3); g.R(211, 7, 12, 2, C.grey3); g.R(215, 5, 4, 2, C.grey3); for (let i = 0; i < 6; i++) g.R(204 + i * 5, 11, 2, 7, C.grey3); g.R(202, 18, 30, 1, C.grey3);
  return (MAPBG = c);
}
function mapLayout(stages, F) {
  const extra = stages.filter(s => s.kind === 'duel' || s.kind === 'street').length; const cols = F + extra; const step = (196 - 26) / Math.max(1, cols - 1 + 0.6);
  const pos = []; let drift = 0; let col = -1;
  stages.forEach((st, i) => {
    if (st.kind === 'finale') { pos.push({ x: GATE_X, y: GATE_Y(st.chosen), finale: true }); return; }
    col = st.kind === 'fork' ? st.k : col + 1;
    pos.push({ x: Math.round(26 + col * step), y: Math.round(clamp(66 + drift * 7, 16, 114)), drift });
    if (st.chosen != null) drift += st.chosen - (st.n - 1) / 2;
  });
  return { pos, step };
}
function dotted(g, x1, y1, x2, y2, col, out, gap) {
  const d = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(1, Math.round(d / (gap || 3)));
  for (let i = 0; i <= n; i++) { const x = Math.round(x1 + (x2 - x1) * i / n), y = Math.round(y1 + (y2 - y1) * i / n); if (out) g.R(x - 1, y - 1, 3, 3, out); }
  for (let i = 0; i <= n; i++) { const x = Math.round(x1 + (x2 - x1) * i / n), y = Math.round(y1 + (y2 - y1) * i / n); g.R(x, y, 1, 1, col); if (!out) continue; g.R(x, y, 2, 1, col); }
}
function renderMap(ctx, M) {
  ctx.imageSmoothingEnabled = false; const g = makeG(ctx); const t = M.t;
  ctx.drawImage(mapBG(), 0, 0);
  if (Math.floor(t * 1.4) % 2 === 0 || M.frozen) g.P(120, 5, '#ff3344');
  const res = M.result;
  IDS.forEach((id, i) => { const x = GATE_X, y = GATE_Y(i), dc = D[id].color; const win = res && res.r1 === id;
    if (win) { g.R(x - 10, y - 8, 21, 15, rgba(dc, 0.25)); }
    g.R(x - 7, y - 6, 3, 12, dc); g.R(x + 5, y - 6, 3, 12, dc); g.R(x - 7, y - 7, 15, 3, dc); g.R(x - 4, y - 4, 9, 10, '#00002c'); g.txt(x - 3, y - 1, id, C.white);
    if (res && res.r2 === id) { g.R(x - 12, y - 2, 3, 3, dc); }
  });
  const { pos, step } = mapLayout(M.stages, M.F);
  const home = { x: 9, y: 66 };
  g.R(home.x - 5, home.y - 4, 10, 8, '#2a2a6a'); g.tri(home.x, home.y - 9, 5, '#3b3b96'); g.R(home.x - 2, home.y, 4, 4, C.warm); g.txt(1, home.y + 6, 'HOME', C.grey3);
  if (pos.length) dotted(g, home.x + 5, home.y, pos[0].x, pos[0].y, C.paper, '#00002c');
  else { dotted(g, home.x + 5, home.y, 26, 66, 'rgba(244,241,232,.35)', null, 3); g.circ(26, 66, 2, '#5c5c80', false); }
  M.stages.forEach((st, i) => {
    const p = pos[i]; if (p.finale) return;
    if (st.chosen != null) {
      for (let l = 0; l < st.n; l++) { if (l === st.chosen) continue; const o = l - (st.n - 1) / 2; const ex = p.x + step * 0.42, ey = p.y + o * 7 * 0.45; dotted(g, p.x, p.y, ex, ey, 'rgba(244,241,232,.25)', null, 2); }
      const q = pos[i + 1]; if (q) { const tx = q.finale ? q.x - 9 : q.x, ty = q.y; dotted(g, p.x, p.y, tx, ty, C.paper, '#00002c'); }
    }
  });
  const cur = M.cur; const cst = M.stages[cur];
  if (cst && cst.kind !== 'finale' && cst.chosen == null) {
    const p = pos[cur];
    for (let l = 0; l < cst.n; l++) { const o = l - (cst.n - 1) / 2; const ex = Math.round(p.x + step * 0.82), ey = Math.round(clamp(p.y + o * 9, 10, 124)); const on = M.hl === l; dotted(g, p.x, p.y, ex, ey, on ? C.cyan : 'rgba(170,190,255,.45)', on ? '#00002c' : null, 2); g.circ(ex, ey, 2, on ? C.cyan : '#7a7ab4', !on); g.R(ex + 3, ey - 3, 5, 7, on ? C.cyan : C.paper); g.txt(ex + 4, ey - 2, String(l + 1), C.navy); }
  }
  M.stages.forEach((st, i) => { const p = pos[i]; if (p.finale) return; if (SETS[st.set]) { g.R(p.x - 7, p.y - 17, 15, 12, 'rgba(0,0,44,.85)'); setIcon(g, st.set, p.x - 5, p.y - 15); if (i <= cur) { const nm = SETS[st.set].name.split(/[ -.]/)[0].slice(0, 8); const ly = i % 2 ? p.y - 25 : p.y + 6; g.R(p.x - tw(nm) / 2 - 1, ly - 1, tw(nm) + 2, 7, 'rgba(0,0,44,.85)'); g.txt(Math.round(p.x - tw(nm) / 2), ly, nm, i === cur ? C.yellow : C.grey3); } }
    if (i < cur || st.chosen != null) { g.R(p.x - 2, p.y - 2, 5, 5, '#00002c'); g.R(p.x - 1, p.y - 1, 3, 3, C.yellow); g.P(p.x - 1, p.y - 1, '#fff8b0'); }
  });
  let carP = null;
  if (cst) {
    const p = pos[cur];
    if (cst.kind === 'finale') { carP = { x: p.x - 16, y: p.y }; }
    else { carP = p; const pr = M.frozen ? 0 : Math.floor(t * 2.5) % 2; g.circ(p.x, p.y, 3, '#ff4d6d', true); g.P(p.x - 1, p.y - 1, '#ffb0c0'); g.circ(p.x, p.y, 5 + pr, C.cyan, false); if (M.frozen) g.circ(p.x, p.y, 7, 'rgba(2,195,222,.45)', false); }
  } else carP = { x: home.x + 7, y: home.y - 1 };
  if (carP) { const x = carP.x + 3, y = carP.y - 9; g.R(x, y + 1, 10, 4, '#1a1a92'); g.R(x + 2, y, 5, 2, '#3434c8'); g.R(x, y + 3, 10, 1, C.cyan); g.R(x + 1, y + 5, 2, 2, C.ink); g.R(x + 7, y + 5, 2, 2, C.ink); g.P(x + 9, y + 2, '#ff4d6d');
    if (res && cst && cst.kind === 'finale') { g.R(x + 5, y - 1, 2, 2, D[res.r2].color); drawChar(g, x - 12, y + 7, { pose: 'wave', dept: res.r2, seed: 3, still: M.frozen }, Math.floor(t * 60)); drawChar(g, x + 12, y + 8, { pose: 'cheer', dept: res.r1, seed: 1, still: M.frozen }, Math.floor(t * 60) + 28); } }
  // title box (bottom left, under the Spree; the HTML nameplate sits top left)
  const head = M.head || 'BERLIN BY NIGHT'; const lines = [M.sub, M.sub2].filter(Boolean);
  const bw = Math.max(tw(head), ...lines.map(l => tw(l))) + 8, bh = 10 + lines.length * 7; const by = H - 3 - bh;
  g.R(3, by, bw, bh, 'rgba(0,0,44,.9)'); g.O(3, by, bw, bh, C.cyan); g.txt(7, by + 3, head, C.white); lines.forEach((l, i) => g.txt(7, by + 10 + i * 7, l, i === 0 ? C.yellow : C.cyan));
  if (M.paused) { g.R(0, 58, W, 18, 'rgba(0,0,44,.85)'); g.txt2(120 - tw('PAUSED', 2) / 2, 62, 'PAUSED', C.white, 2); }
}

