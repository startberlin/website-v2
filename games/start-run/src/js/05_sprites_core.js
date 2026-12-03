// ------------------------------------------------------------------
// Sprites: drawn once into small offscreen canvases, scaled by the road projection.
// ------------------------------------------------------------------
const SPR = {};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; return c; }
function mkSprite(key, w, h, frames, fn) {
  if (SPR[key]) return SPR[key];
  const cs = []; for (let f = 0; f < frames; f++) { const c = mkCanvas(w, h); fn(makeG(c.getContext('2d')), f); cs.push(c); }
  return (SPR[key] = { c: cs, w, h });
}
function mkFlip(key, srcKey) { if (SPR[key]) return SPR[key]; const s = getSprite(srcKey); const cs = s.c.map(src => { const c = mkCanvas(s.w, s.h); const x = c.getContext('2d'); x.translate(s.w, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; }); return (SPR[key] = { c: cs, w: s.w, h: s.h }); }
const SDEF = {}; // key -> () => sprite
function getSprite(key) {
  if (SPR[key]) return SPR[key];
  if (SDEF[key]) return SDEF[key]();
  const m = /^m_(\w\w)_(\d)_(\w+)$/.exec(key); if (m) return memberSprite(m[1], +m[2], m[3]);
  if (key.endsWith('~')) return mkFlip(key, key.slice(0, -1));
  if (key.startsWith('sn:')) return streetSign(key.slice(3));
  const l = /^l_(\d+)_(\d+)_(\w+)$/.exec(key); if (l) return localSprite(+l[1], +l[2], l[3]);
  return mkSprite('missing', 4, 4, 1, g => g.R(0, 0, 4, 4, '#f0f'));
}
function memberSprite(dept, seed, pose) {
  return mkSprite(`m_${dept}_${seed}_${pose}`, 14, 24, 2, (g, f) => {
    const base = pose === 'sign' ? 'idle' : pose;
    const t = ((((f - seed) % 2) + 2) % 2) * 28;
    drawChar(g, 2, 23, { pose: base, dept, seed, still: false }, t);
    if (pose === 'sign') { const lift = f; g.R(9, 6 - lift, 1, 10, C.wood); g.R(5, 0 - lift + 1, 9, 7, C.paper); g.txt(6, 2 - lift, 'GO', C.navy); }
  });
}
// street lamp: arm reaches over the road
SDEF.lampL = () => mkSprite('lampL', 16, 48, 1, g => {
  g.R(2, 8, 2, 40, C.steel); g.R(2, 8, 1, 40, C.steel2); g.R(1, 44, 4, 4, C.navy3);
  g.R(3, 6, 8, 1, C.steel2); g.R(3, 7, 8, 1, C.steel); g.R(9, 5, 6, 3, C.navy4); g.R(9, 5, 6, 1, C.steel2); g.R(10, 8, 4, 1, '#fff4c2');
  g.R(9, 9, 6, 1, 'rgba(255,240,190,.35)'); g.R(10, 10, 4, 1, 'rgba(255,240,190,.18)');
  g.P(7, 30, C.cyan);
});
SDEF.lampR = () => mkFlip('lampR', 'lampL');
// street furniture
SDEF.bollard = () => mkSprite('bollard', 4, 12, 1, g => { g.R(1, 0, 2, 12, C.grey3); g.R(1, 0, 2, 2, '#ff4d6d'); g.R(1, 5, 2, 1, C.grey2); g.R(0, 11, 4, 1, C.grey2); });
SDEF.bin = () => mkSprite('bin', 8, 11, 1, g => { g.R(0, 2, 8, 9, '#e69f00'); g.R(0, 2, 8, 1, '#ffd84a'); g.R(1, 0, 6, 2, '#5c5c80'); g.R(2, 5, 4, 3, C.ink); g.R(0, 10, 8, 1, '#8a6000'); });
SDEF.hydrant = () => mkSprite('hydrant', 6, 10, 1, g => { g.R(1, 2, 4, 8, '#ff4d6d'); g.R(2, 0, 2, 2, '#ff8fa3'); g.R(0, 4, 6, 2, '#ff4d6d'); g.R(1, 9, 4, 1, '#8a1f36'); });
['#8d8d9d', '#3ad17f', '#f0e442', '#cc79a7', '#e69f00', '#ffffff'].forEach((col, i) => { SDEF['pcar' + i] = () => mkSprite('pcar' + i, 28, 13, 1, g => {
  g.R(2, 4, 24, 6, col); g.R(6, 1, 14, 4, col); g.R(7, 2, 12, 2, '#9adfff'); g.R(13, 2, 1, 2, shade(col, -0.3)); g.R(2, 4, 24, 1, shade(col, 0.4)); g.R(2, 9, 24, 1, shade(col, -0.35));
  g.circ(7, 10, 2, C.ink, true); g.circ(21, 10, 2, C.ink, true); g.P(7, 10, C.grey); g.P(21, 10, C.grey); g.P(2, 6, '#ffd84a'); g.P(25, 6, '#ff4d6d'); g.R(0, 12, 28, 1, 'rgba(0,0,16,.5)'); }); });
SDEF.tramstop = () => mkSprite('tramstop', 30, 34, 1, g => { g.R(0, 0, 30, 3, C.steel2); g.R(0, 3, 30, 12, 'rgba(154,223,255,.22)'); g.R(1, 3, 1, 31, C.steel); g.R(28, 3, 1, 31, C.steel); g.R(4, 22, 22, 2, C.wood3); g.R(5, 24, 1, 10, C.steel); g.R(24, 24, 1, 10, C.steel); g.R(10, 5, 10, 8, C.navy2); g.O(10, 5, 10, 8, C.white); g.txt(13, 7, 'M', C.white); });

// --- Oberbaum Bridge set ---------------------------------------------
SDEF.oTower = () => mkSprite('oTower', 40, 76, 2, (g, f) => {
  const b = '#8c3a2a', bd = '#6a2a1e', bl = '#a84a36';
  g.R(6, 22, 28, 54, b); for (let y = 24; y < 76; y += 4) for (let x = 6 + ((y / 4) % 2) * 3; x < 34; x += 6) g.R(x, y, 4, 1, bd);
  g.R(6, 22, 1, 54, bl); g.R(4, 18, 32, 5, bd); for (let x = 4; x < 36; x += 6) g.R(x, 14, 4, 4, b);
  g.R(14, 6, 12, 12, b); g.R(14, 6, 1, 12, bl); g.tri(20, 0, 7, bd); g.R(19, 9, 2, 4, f ? C.yellow : C.warm);
  [[11, 30], [24, 30], [11, 46], [24, 46]].forEach(([x, y], i) => { g.R(x + 1, y - 1, 3, 1, (i + f) % 3 ? C.warm : '#2a1030'); g.R(x, y, 5, 8, (i + f) % 3 ? C.warm : '#2a1030'); g.R(x + 2, y, 1, 8, bd); });
  g.R(10, 62, 20, 14, '#12061e'); g.R(12, 60, 16, 2, '#12061e'); g.R(14, 59, 12, 1, '#12061e');
});
SDEF.rail = () => mkSprite('rail', 26, 12, 1, g => { g.R(0, 2, 26, 2, '#b8a888'); g.R(0, 2, 26, 1, '#d8c8a8'); for (let x = 1; x < 26; x += 5) g.R(x, 4, 2, 7, '#a08868'); g.R(0, 10, 26, 2, '#8c3a2a'); });
// --- Event venue -------------------------------------------------------
SDEF.hall = () => mkSprite('hall', 100, 98, 2, (g, f) => {
  for (let y = 0; y < 32; y++) { const d = 32 - y, sw = f ? 2 : -2; g.R(30 - d * 0.7 + sw * d / 32 - 1, y, 2 + d * 0.25, 1, 'rgba(255,230,176,.16)'); g.R(70 + d * 0.7 - sw * d / 32 - 1, y, 2 + d * 0.25, 1, 'rgba(2,195,222,.14)'); }
  g.R(0, 32, 100, 66, '#2a1640'); for (let y = 36; y < 98; y += 5) g.R(0, y, 100, 1, '#231236');
  g.R(0, 32, 100, 3, '#3a2058');
  g.R(14, 40, 72, 19, C.navy2);
  for (let x = 14; x < 86; x += 3) { g.P(x, 40, (x / 3 + f) % 2 ? C.yellow : '#5a4a1a'); g.P(x, 58, (x / 3 + f + 1) % 2 ? C.yellow : '#5a4a1a'); }
  for (let y = 41; y < 58; y += 3) { g.P(14, y, (y / 3 + f) % 2 ? C.yellow : '#5a4a1a'); g.P(85, y, (y / 3 + f + 1) % 2 ? C.yellow : '#5a4a1a'); }
  g.txt(26, 43, 'FOUNDER TALK', C.white); g.txt(28, 50, 'TONIGHT 8PM', C.warm);
  g.R(89, 38, 9, 27, C.navy2); 'LIVE'.split('').forEach((ch, i) => g.txt(92, 40 + i * 6, ch, f ? '#ff7a3d' : '#d55e00'));
  g.R(30, 66, 40, 4, '#d55e00'); g.R(30, 66, 40, 1, '#ff8a4d'); for (let x = 32; x < 70; x += 4) g.P(x, 70, C.warm2);
  g.R(36, 71, 28, 27, C.warm); g.R(36, 71, 28, 2, C.warm2); g.R(49, 71, 2, 27, '#2a1640');
  g.R(4, 70, 10, 15, '#cc79a7'); g.R(5, 72, 8, 4, C.white); g.R(86, 70, 10, 15, C.cyan); g.R(87, 72, 8, 4, C.navy);
});
SDEF.queue = () => mkSprite('queue', 46, 20, 2, (g, f) => {
  g.R(0, 9, 2, 11, C.grey3); g.R(44, 9, 2, 11, C.grey3); g.R(2, 11, 42, 1, '#d55e00');
  const cols = ['#3a2a5a', '#2a3a5a', '#4a2a3a', '#2a4a4a'];
  for (let i = 0; i < 4; i++) { const x = 5 + i * 10, b = (i + f) % 2; g.R(x + 2, 1 + b, 4, 4, SKIN[i % SKIN.length]); g.R(x + 2, 1 + b, 4, 1, HAIR[i * 2 % HAIR.length]); g.R(x + 1, 5 + b, 6, 8, cols[i]); g.R(x + 2, 13, 1, 6, C.ink); g.R(x + 5, 13, 1, 6, C.ink); if (i === 2) g.R(x + 6, 4 + b, 2, 4, C.grey3); }
});
SDEF.truck = () => mkSprite('truck', 50, 28, 1, g => {
  g.R(0, 2, 36, 20, C.grey3); g.R(0, 2, 36, 1, C.white); g.txt(4, 8, 'STAGE', '#d55e00'); g.txt(4, 14, 'CREW', C.navy4);
  g.R(36, 8, 13, 14, '#d55e00'); g.R(39, 10, 8, 5, '#9adfff'); g.R(0, 22, 49, 2, C.grey2);
  g.circ(9, 24, 3, C.ink, true); g.circ(40, 24, 3, C.ink, true); g.P(9, 24, C.grey); g.P(40, 24, C.grey);
});
// --- Laptop café ---------------------------------------------------------
SDEF.cafe = () => mkSprite('cafe', 86, 60, 2, (g, f) => {
  g.R(0, 0, 86, 26, '#3a2a50'); for (let i = 0; i < 6; i++) { const x = 4 + i * 14; g.R(x, 4, 7, 8, (i * 3 + f) % 4 ? C.warm : '#1a1030'); g.R(x + 3, 4, 1, 8, '#3a2a50'); }
  g.R(24, 15, 38, 9, C.navy2); g.O(24, 15, 38, 9, '#cc79a7'); g.txt(28, 17, 'CAFE', '#ffb3d9'); g.R(48, 17, 5, 4, C.white); g.R(53, 18, 1, 2, C.white); g.P(50, 15 - f, C.grey3);
  g.R(0, 26, 86, 34, '#20163a');
  for (let x = 0; x < 86; x += 6) { g.R(x, 26, 3, 5, C.cyan); g.R(x + 3, 26, 3, 5, '#e8e8ff'); g.P(x + 1, 31, C.cyan); g.P(x + 4, 31, '#e8e8ff'); }
  [[3, 35], [47, 35]].forEach(([wx, wy], k) => {
    g.R(wx, wy, 36, 22, C.warm); g.R(wx, wy, 36, 1, C.warm2); g.O(wx - 1, wy - 1, 38, 24, '#3a2a50');
    for (let p = 0; p < 2; p++) { const px = wx + 4 + p * 17, hc = HAIR[(k * 2 + p + 1) % HAIR.length], bc = [C.navy4, '#4a2a5a', '#2a4a5a', C.navy5][(k * 2 + p) % 4];
      g.R(px + 1, wy + 6, 5, 5, hc); g.R(px, wy + 11, 7, 9, bc); g.R(px + 7, wy + 13, 8, 1, C.wood); g.R(px + 9, wy + 8, 6, 5, C.grey3); g.R(px + 10, wy + 9, 4, 3, (p + f + k) % 3 ? '#9ff' : C.cyan); g.R(px + 15, wy + 11, 2, 2, C.white); }
  });
  g.R(39, 34, 8, 26, '#140c28'); g.R(41, 36, 4, 22, '#ffb36a');
});
SDEF.terrace = () => mkSprite('terrace', 42, 22, 2, (g, f) => {
  [[2, 0], [22, 1]].forEach(([x, k]) => { g.R(x + 4, 10, 14, 2, C.wood3); g.R(x + 10, 12, 2, 10, C.wood2); g.R(x + 7, 5, 8, 5, C.grey3); g.R(x + 8, 6, 6, 3, (f + k) % 2 ? C.cyan : '#9ff'); g.R(x + 1, 6, 2, 16, C.grey2); g.R(x + 17, 14, 4, 1, C.grey2); g.R(x + 17, 14, 1, 8, C.grey2); g.R(x + 20, 14, 1, 8, C.grey2); g.R(x + 15, 7, 2, 3, C.paper); });
});
SDEF.bike = () => mkSprite('bike', 18, 12, 1, g => { g.circ(4, 8, 3, C.grey3, false); g.circ(13, 8, 3, C.grey3, false); g.line(4, 8, 8, 4, C.cyan); g.line(8, 4, 13, 8, C.cyan); g.line(8, 4, 12, 4, C.cyan); g.line(7, 8, 8, 4, C.cyan); g.R(6, 2, 4, 1, C.ink); g.R(12, 3, 3, 1, C.grey3); });
// --- Co-working loft ----------------------------------------------------
SDEF.loft = () => mkSprite('loft', 78, 92, 2, (g, f) => {
  g.R(12, 0, 54, 9, C.navy2); g.O(12, 0, 54, 9, C.cyan); g.txt(19, 2, 'CO-WORK', f ? '#9ff' : C.cyan); g.R(36, 9, 2, 3, C.steel);
  g.R(0, 12, 78, 4, '#2a2a5e'); g.R(0, 16, 78, 76, '#0e2a4a');
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const x = 1 + c * 13, y = 17 + r * 15, h = (c * 7 + r * 3) % 5; const lit = h !== 0; const meet = h === 3;
    g.R(x, y, 12, 14, lit ? (meet ? '#3a1a5a' : '#0d5a74') : '#0a1e36');
    if (lit) { g.R(x + 1, y + 11, 10, 1, C.grey); g.R(x + 3, y + 6, 5, 4, C.grey2); g.R(x + 4, y + 7, 3, 2, (c + r + f) % 4 ? C.cyan : '#9ff'); g.R(x + 8, y + 7, 2, 4, HAIR[(c + r) % HAIR.length]); g.R(x + 8, y + 9, 3, 2, [D.EV.color, D.GR.color, D.OD.color, D.PE.color, D.PA.color][(c + r * 2) % 5]); }
    if ((c + r) % 4 === 1) { g.R(x + 1, y + 8, 2, 3, '#2e9a4a'); g.P(x + 2, y + 7, '#3ad17f'); }
  }
  for (let x = 0; x < 78; x += 13) g.R(x, 16, 1, 76, '#1f4a74'); for (let y = 16; y < 92; y += 15) g.R(0, y, 78, 1, '#1f4a74');
  g.R(30, 80, 18, 12, C.warm2); g.R(38, 80, 1, 12, '#0e2a4a');
});
SDEF.scoot = () => mkSprite('scoot', 12, 16, 1, g => { g.R(8, 0, 4, 1, C.ink); g.R(9, 1, 1, 12, '#3ad17f'); g.R(2, 13, 9, 1, '#3ad17f'); g.circ(2, 14, 1, C.ink, true); g.circ(10, 14, 1, C.ink, true); });
// --- Park ----------------------------------------------------------------
SDEF.tree = () => mkSprite('tree', 34, 44, 2, (g, f) => {
  g.R(15, 28, 4, 16, '#4a3020'); g.R(15, 28, 1, 16, '#6a4430');
  g.circ(17, 16, 12, '#0c3a26', true); g.circ(11, 18, 8, '#105033', true); g.circ(23, 13, 8, '#105033', true); g.circ(16, 10, 7, '#17683f', true); g.circ(20, 7, 4, '#1f7a4a', true);
  for (let i = 0; i < 8; i++) g.P(8 + (i * 5) % 20, 6 + (i * 7) % 16, '#3aa060');
  for (let x = 6; x < 30; x += 2) { const y = 20 + Math.round(Math.sin((x - 6) / 24 * Math.PI) * 4); g.P(x, y, ((x / 2) + f) % 3 === 0 ? C.yellow : (((x / 2) + f) % 3 === 1 ? '#a08020' : C.warm2)); }
});
SDEF.picnic = () => mkSprite('picnic', 48, 22, 2, (g, f) => {
  g.R(2, 16, 44, 5, '#c0304a'); for (let x = 2; x < 46; x += 4) for (let y = 16; y < 21; y += 2) if (((x / 4) + y / 2) % 2 < 1) g.R(x, y, 2, 2, C.paper);
  ['PE', 'GR', 'EV'].forEach((d, i) => drawChar(g, 4 + i * 13, 18, { pose: 'sit', dept: d, seed: i * 2 + 1, still: false }, f * 28));
  g.R(40, 11, 6, 5, C.wood3); g.R(41, 9, 4, 2, C.wood2); g.R(35, 12, 2, 4, '#3ad17f');
});
SDEF.bench = () => mkSprite('bench', 24, 12, 1, g => { g.R(0, 4, 24, 2, C.wood3); g.R(0, 1, 24, 2, C.wood2); g.R(2, 6, 2, 6, C.ink); g.R(20, 6, 2, 6, C.ink); });
SDEF.kite = () => mkSprite('kite', 22, 60, 2, (g, f) => {
  const ox = f; g.R(6 + ox, 2, 1, 1, C.cyan); for (let j = 0; j < 6; j++) g.R(6 + ox - j, 2 + j, j * 2 + 1, 1, j < 3 ? C.cyan : '#cc79a7'); for (let j = 0; j < 5; j++) g.R(6 + ox - (4 - j), 8 + j, (4 - j) * 2 + 1, 1, '#cc79a7');
  for (let y = 13; y < 22; y += 2) g.P(6 + ox + Math.round(Math.sin(y / 2 + f) * 1.5), y, C.yellow);
  g.line(6 + ox, 12, 18, 52, 'rgba(255,255,255,.4)');
  drawChar(g, 13, 60, { pose: 'cheer', dept: 'PE', seed: 4, still: false }, f * 28);
});
// --- Rooftop -------------------------------------------------------------
SDEF.roof = () => mkSprite('roof', 62, 108, 2, (g, f) => {
  g.R(5, 28, 52, 80, '#1c1440');
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) { const h = (r * 5 + c * 3) % 7; g.R(9 + c * 8, 44 + r * 7, 5, 4, h < 2 ? '#120c2a' : h < 4 ? C.warm : h < 6 ? C.yellow : '#7ab0ff'); }
  g.R(11, 33, 40, 8, C.navy2); g.O(11, 33, 40, 8, '#cc79a7'); g.txt(13, 34, 'ROOFTOP', f ? '#ffb3d9' : '#cc79a7');
  g.R(3, 25, 56, 3, '#2a2058'); g.R(4, 9, 1, 17, C.steel2); g.R(57, 9, 1, 17, C.steel2);
  const cols = [D.EV.color, D.GR.color, D.OD.color, D.PE.color, D.PA.color, C.cyan];
  for (let x = 5; x < 57; x += 2) { const y = 10 + Math.round(Math.sin((x - 5) / 52 * Math.PI) * 5); g.P(x, y, (x / 2 + f) % 2 < 1 ? cols[(x / 2) % 6 | 0] : '#3a2a4a'); }
  [[12, 'EV'], [22, 'PA'], [36, 'GR'], [46, 'PE']].forEach(([x, d], i) => { const b = (i + f) % 2; g.R(x + 1, 15 + b, 3, 3, SKIN[i]); g.R(x + 1, 15 + b, 3, 1, HAIR[i + 1]); g.R(x, 18 + b, 5, 7 - b, D[d].color); if (i === 1 && f) g.R(x + 5, 13, 1, 5, D[d].color); });
});
SDEF.crane = () => mkSprite('crane', 46, 100, 2, (g, f) => {
  const c = '#8a6a20', cd = '#5a4414';
  g.R(31, 10, 4, 90, c); for (let y = 12; y < 100; y += 6) { g.line(31, y, 34, y + 5, cd); g.line(34, y, 31, y + 5, cd); }
  g.R(0, 8, 46, 2, c); for (let x = 0; x < 46; x += 4) g.P(x + 2, 10, cd); g.R(36, 10, 9, 6, C.steel); g.R(30, 2, 6, 6, c); g.line(33, 2, 2, 8, cd); g.line(33, 2, 44, 8, cd);
  g.R(6, 10, 1, 34, C.grey); g.R(4, 44, 5, 3, C.grey2); g.P(33, 0, f ? '#ff3344' : '#5a1020'); g.P(1, 7, f ? '#5a1020' : '#ff3344');
});
// --- Billboards (Alexanderplatz screens) ---------------------------------
SDEF.bboard = () => mkSprite('bboard', 68, 64, 2, (g, f) => {
  g.R(31, 40, 5, 24, C.steel); g.R(31, 40, 1, 24, C.steel2); g.R(24, 60, 20, 4, C.navy3);
  g.R(0, 0, 68, 42, '#cc79a7'); g.R(2, 2, 64, 38, C.navy2);
  g.R(6, 5, 22, 33, C.paper); g.R(8, 8, 18, 25, '#2a1640'); g.R(9, 9, 16, 12, C.cyan); g.circ(20, 13, 2, C.yellow, true); g.R(9, 17, 16, 4, '#0a7f90'); g.R(9, 23, 12, 1, C.white); g.R(9, 26, 9, 1, C.grey); g.R(14, 35, 6, 1, C.grey);
  const hs = f ? ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] : ['.......', '.XX.XX.', '.XXXXX.', '..XXX..', '...X...', '.......'];
  g.spr(34, 22, hs, { X: '#ff4d6d' }); g.txt(43, 23, '1.2K', C.white);
  g.txt(34, 6, 'NEW', C.white); g.txt(34, 13, 'REEL', C.yellow);
  for (let x = 8; x < 64; x += 14) { g.R(x, -1 + 1, 3, 2, C.grey2); }
});
SDEF.vwall = () => mkSprite('vwall', 62, 54, 2, (g, f) => {
  g.R(4, 36, 2, 18, C.steel); g.R(56, 36, 2, 18, C.steel); g.line(4, 40, 58, 52, C.steel2); g.line(58, 40, 4, 52, C.steel2);
  g.R(0, 0, 62, 37, C.black); g.O(0, 0, 62, 37, C.steel);
  for (let y = 2; y < 35; y += 2) for (let x = 2; x < 60; x += 2) if (((x * 3 + y * 5 + f * 7) % 23) === 0) g.P(x, y, C.navy4);
  if (f) { g.spr(24, 9, ['X....', 'XXX..', 'XXXXX', 'XXX..', 'X....'].map(r => r), { X: C.white }); g.txt(6, 26, 'SUMMIT LIVE', C.cyan); }
  else { g.R(10, 8, 20, 14, '#cc79a7'); g.R(32, 8, 20, 14, '#e69f00'); g.txt(6, 26, 'BATCH #11', C.white); }
  g.circ(55, 5, 1, '#ff3344', true);
});
// --- Partner HQ (Mediaspree) ---------------------------------------------
SDEF.glass = () => mkSprite('glass', 64, 108, 2, (g, f) => {
  g.R(6, 16, 52, 92, '#123a5e');
  for (let x = 6; x < 58; x += 8) g.R(x, 16, 4, 92, '#16466e');
  for (let y = 18; y < 106; y += 6) g.R(6, y, 52, 1, '#0b2a48');
  for (let i = 0; i < 26; i++) { const x = 7 + (i * 13) % 50, y = 20 + (i * 17) % 82; g.R(x, y, 3, 3, (i + f) % 5 ? '#ffe6b0' : '#5ab0ff'); }
  for (let j = 0; j < 40; j++) g.P(44 - j * 0.6 + 6, 30 + j, 'rgba(160,220,255,.35)');
  g.R(14, 4, 36, 12, C.navy2); g.O(14, 4, 36, 12, '#e69f00'); g.circ(22, 10, 3, '#e69f00', true); g.R(27, 8, 2, 5, C.white); g.txt(31, 7, 'HQ', C.white);
  g.R(4, 14, 56, 2, C.steel); g.R(22, 96, 20, 12, C.warm2); g.R(32, 96, 1, 12, '#123a5e'); g.R(20, 94, 24, 2, '#e69f00');
});
SDEF.flags = () => mkSprite('flags', 36, 36, 2, (g, f) => { [[2, C.cyan], [14, '#e69f00'], [26, C.paper]].forEach(([x, col], i) => { g.R(x, 0, 1, 36, C.grey3); for (let c = 0; c < 9; c++) g.R(x + 1 + c, 1 + (((c + f + i) % 4) < 2 ? 0 : 1), 1, 6, col); }); });
// --- Späti corner --------------------------------------------------------
SDEF.spati = () => mkSprite('spati', 62, 46, 2, (g, f) => {
  g.R(0, 4, 62, 42, '#2a1a3a'); g.R(0, 4, 62, 2, '#3a2a4a');
  ['#cc79a7', C.cyan, '#e69f00', '#3ad17f'].forEach((col, i) => { g.R(2 + i * 15, 6 + (i % 2) * 2, 12, 5, col); g.R(4 + i * 15, 8 + (i % 2) * 2, 8, 1, C.navy); });
  g.R(5, 14, 40, 9, C.navy2); g.O(5, 14, 40, 9, f ? '#3ad17f' : '#1f7a4a'); g.txt(8, 16, 'SPÄTI', f ? '#7dffb0' : '#3ad17f'); g.txt(30, 16, '24/7', C.white);
  g.R(4, 25, 30, 19, C.warm); for (let r = 0; r < 3; r++) { g.R(5, 30 + r * 5, 28, 1, C.wood2); for (let x = 6; x < 33; x += 2) g.R(x, 27 + r * 5, 1, 3, [C.red, '#3ad17f', C.yellow, C.cyan, '#e69f00'][(x + r) % 5]); }
  g.R(38, 25, 11, 21, C.warm2); g.R(38, 25, 11, 1, C.white); g.R(51, 39, 10, 7, C.yellow); g.R(51, 39, 10, 1, '#c8a020'); g.R(52, 32, 8, 7, '#e69f00');
});
SDEF.graffiti = () => mkSprite('graffiti', 66, 32, 1, g => {
  g.R(0, 0, 66, 32, '#3a3a5a'); for (let y = 4; y < 32; y += 6) g.R(0, y, 66, 1, '#33334f');
  g.txt2(4, 7, 'BERLIN', '#00002c', 2); g.txt2(3, 6, 'BERLIN', '#cc79a7', 2); g.txt2(3, 6, 'BER', '#e69f00', 2);
  g.R(4, 22, 58, 1, C.cyan); for (let i = 0; i < 6; i++) g.R(8 + i * 9, 22, 1, 3 + i % 3, C.cyan); g.circ(56, 26, 3, '#3ad17f', true);
});
// --- U1 viaduct ----------------------------------------------------------
function viaduct(g, train, f) {
  const gr = '#2f6a50', gd = '#1f4a38', gl = '#4a8a6a';
  g.R(0, 16, 28, 6, gr); g.R(0, 16, 28, 1, gl); for (let x = 1; x < 28; x += 3) g.P(x, 19, gd); g.R(0, 14, 28, 1, C.grey2);
  g.R(9, 22, 6, 40, gr); g.R(9, 22, 1, 40, gl); g.R(7, 58, 10, 4, gd);
  for (let i = 0; i < 6; i++) { g.P(15 + i, 22 + i, gd); g.P(8 - i, 22 + i, gd); }
  if (train) { g.R(0, 2, 28, 11, '#f0c020'); g.R(0, 1, 28, 1, '#c89a10'); g.R(0, 9, 28, 1, '#c89a10'); for (let x = 2; x < 28; x += 7) g.R(x, 4, 5, 4, (x + f * 7) % 3 ? C.warm2 : '#fff8d0'); g.R(0, 12, 28, 2, C.ink); }
}
SDEF.via = () => mkSprite('via', 28, 62, 1, g => viaduct(g, false, 0));
SDEF.viaT = () => mkSprite('viaT', 28, 62, 2, (g, f) => viaduct(g, true, f));
SDEF.usign = () => mkSprite('usign', 12, 26, 1, g => { g.R(5, 9, 2, 17, C.steel); g.R(0, 0, 12, 10, '#1f4fb0'); g.O(0, 0, 12, 10, C.white); g.txt(4, 2, 'U', C.white); g.P(2, 8, C.white); });
// --- Unter den Linden (finale) --------------------------------------------
SDEF.linden = () => mkSprite('linden', 28, 46, 2, (g, f) => {
  g.R(12, 30, 4, 16, '#4a3020'); g.circ(14, 20, 10, '#0c3a26', true); g.circ(14, 11, 8, '#105033', true); g.circ(12, 8, 4, '#17683f', true);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.P(14 + Math.cos(a) * 8, 16 + Math.sin(a) * 10, (i + f) % 2 ? C.warm2 : '#806a40'); }
});
// gates, goal --------------------------------------------------------------
IDS.forEach(id => { SDEF['arch_' + id] = () => mkSprite('arch_' + id, 36, 84, 2, (g, f) => {
  const dc = D[id].color, hi = shade(dc, 0.5), dk = shade(dc, -0.45);
  // sign on top
  g.R(1, 0, 34, 15, C.navy); g.O(1, 0, 34, 15, dc); g.O(0, -1, 36, 17, rgba(dc, .35));
  const l = D[id].gate; g.txt(18 - Math.floor(tw(l) / 2), 5, l, C.white);
  g.R(17, 15, 2, 4, dc);
  // glow inside the arch
  g.R(6, 36, 24, 48, rgba(dc, f ? .2 : .12)); g.R(9, 40, 18, 44, rgba(dc, f ? .12 : .08));
  // arch
  for (let a = 0; a <= 48; a++) { const t = Math.PI * a / 48; for (let r = 13; r <= 17; r++) g.P(18 - Math.cos(t) * r, 36 - Math.sin(t) * r, r === 13 ? hi : (r === 17 ? dk : dc)); }
  for (let a = 0; a <= 14; a++) { const t = Math.PI * a / 14; g.P(18 - Math.cos(t) * 19, 36 - Math.sin(t) * 19, rgba(dc, f ? .6 : .3)); }
  // pillars with neon tubes
  g.R(1, 36, 5, 48, dc); g.R(30, 36, 5, 48, dc); g.R(1, 36, 1, 48, dk); g.R(34, 36, 1, 48, dk); g.R(3, 36, 1, 48, hi); g.R(32, 36, 1, 48, hi);
  for (let y = 40; y < 82; y += 6) { g.P(0, y + (f ? 2 : 0), rgba(dc, .6)); g.P(35, y + (f ? 0 : 2), rgba(dc, .6)); }
  g.R(0, 80, 7, 4, dk); g.R(29, 80, 7, 4, dk);
}); });
IDS.forEach(id => { SDEF['goal_' + id] = () => mkSprite('goal_' + id, 64, 50, 2, (g, f) => {
  const dc = D[id].color;
  g.R(2, 18, 3, 32, C.grey3); g.R(59, 18, 3, 32, C.grey3); g.R(2, 18, 1, 32, dc); g.R(61, 18, 1, 32, dc);
  g.R(0, 0, 64, 24, C.navy); g.O(0, 0, 64, 24, dc);
  for (let x = 0; x < 64; x += 2) { const on = ((x / 2) + f) % 2; g.P(x + (on ? 0 : 1), 0, C.white); g.P(x + (on ? 1 : 0), 23, C.white); }
  g.txt2(17, 3, 'GOAL', f ? C.cyan : C.white, 2);
  const nm = D[id].gate; g.R(2, 14, 60, 8, rgba(dc, .25)); g.txt(32 - Math.floor(tw(nm) / 2), 16, nm, dc);
}); });

