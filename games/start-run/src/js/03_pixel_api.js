// ------------------------------------------------------------------
// Pixel drawing API (from K6, extended)
// ------------------------------------------------------------------
const W = 240, H = 135, HW = W / 2, HH = H / 2;
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, a = Math.abs(f);
  r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function mix(a, b, t) { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); const r = Math.round((x >> 16) + ((y >> 16) - (x >> 16)) * t), g = Math.round(((x >> 8) & 255) + (((y >> 8) & 255) - ((x >> 8) & 255)) * t), bl = Math.round((x & 255) + ((y & 255) - (x & 255)) * t); return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1); }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function makeG(ctx) {
  const g = {
    ctx,
    R(x, y, w, h, c) { const x0 = Math.round(x), y0 = Math.round(y); const ww = Math.round(x + w) - x0, hh = Math.round(y + h) - y0; if (ww <= 0 || hh <= 0) return; ctx.fillStyle = c; ctx.fillRect(x0, y0, ww, hh); },
    P(x, y, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); },
    O(x, y, w, h, c) { g.R(x, y, w, 1, c); g.R(x, y + h - 1, w, 1, c); g.R(x, y, 1, h, c); g.R(x + w - 1, y, 1, h, c); },
    spr(x, y, rows, pal) { for (let j = 0; j < rows.length; j++) { const row = rows[j]; for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch !== '.' && pal[ch]) g.P(x + i, y + j, pal[ch]); } } },
    txt(x, y, s, c, bg) {
      s = String(s).toUpperCase(); if (bg) g.R(x - 1, y - 1, s.length * 4 + 1, 7, bg);
      for (let i = 0; i < s.length; i++) { const gl = FONT[s[i]] || FONT[' ']; for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) if (gl[j][k] === '1') g.P(x + i * 4 + k, y + j, c); }
    },
    txt2(x, y, s, c, sc) { s = String(s).toUpperCase(); for (let i = 0; i < s.length; i++) { const gl = FONT[s[i]] || FONT[' ']; for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) if (gl[j][k] === '1') g.R(x + (i * 4 + k) * sc, y + j * sc, sc, sc, c); } },
    circ(cx, cy, r, c, fill) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (fill ? d <= r * r + r * .5 : (d <= r * r + r * .5 && d >= (r - 1) * (r - 1) + (r - 1) * .5)) g.P(cx + x, cy + y, c); } },
    tri(cx, top, h, c) { for (let r = 0; r < h; r++) g.R(cx - r, top + r, 2 * r + 1, 1, c); },
    line(x1, y1, x2, y2, c) { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) || 1; for (let i = 0; i <= n; i++) g.P(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, c); },
  };
  return g;
}
function tw(s, sc) { return (String(s).length * 4 - 1) * (sc || 1); }
const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'], 'Ä': ['101', '010', '101', '111', '101'], 'Ö': ['101', '010', '101', '101', '010'], 'É': ['001', '111', '110', '100', '111'], 'Ü': ['101', '000', '101', '101', '111'], '(': ['010', '100', '100', '100', '010'], ')': ['010', '001', '001', '001', '010'],
  '0': ['010', '101', '101', '101', '010'], '1': ['010', '110', '010', '010', '111'], '2': ['110', '001', '010', '100', '111'], '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '110', '001', '110'], '6': ['011', '100', '110', '101', '010'], '7': ['111', '001', '010', '010', '010'],
  '8': ['010', '101', '010', '101', '010'], '9': ['010', '101', '011', '001', '110'],
  '#': ['101', '111', '101', '111', '101'], '!': ['010', '010', '010', '000', '010'], ':': ['000', '010', '000', '010', '000'], '.': ['000', '000', '000', '000', '010'],
  '-': ['000', '000', '111', '000', '000'], ' ': ['000', '000', '000', '000', '000'], '&': ['010', '101', '010', '101', '011'], "'": ['010', '010', '000', '000', '000'],
  '/': ['001', '001', '010', '100', '100'], '+': ['000', '010', '111', '010', '000'], '%': ['101', '001', '010', '100', '101'], '?': ['110', '001', '010', '000', '010'],
  ',': ['000', '000', '000', '010', '100'], '<': ['001', '010', '100', '010', '001'], '>': ['100', '010', '001', '010', '100'], '·': ['000', '000', '010', '000', '000'],
};

// characters (from K6) ------------------------------------------------
const POSES = {
  idle: ['...HHH...', '..HHHHH..', '.HHHHHHH.', '.HSSSSSH.', '.HSESESH.', '..SSSSS..', '...SSS...', '..BBBBB..', '.BBBBBBB.', '.B.BBB.B.', '.S.bbb.S.', '...PPP...', '...P.P...', '...P.P...', '...F.F...'],
  cheer: ['.S.....S.', '.B.HHH.B.', '.BHHHHHB.', '.BHHHHHB.', '..HSSSH..', '..SESES..', '...SSS...', '..BBBBB..', '..BBBBB..', '..BbbbB..', '...PPP...', '...P.P...', '...P.P...', '...F.F...', '.........'],
  wave: ['......S..', '...HHH.B.', '..HHHHHB.', '.HHHHHHB.', '.HSSSSSB.', '.HSESESH.', '..SSSSS..', '..BBBBB..', '.BBBBBB..', '.B.bbb...', '.S.bbb...', '...PPP...', '...P.P...', '...P.P...', '...F.F...'],
  sit: ['...HHH...', '..HHHHH..', '.HHHHHHH.', '.HSSSSSH.', '.HSESESH.', '..SSSSS..', '...SSS...', '..BBBBB..', '.BBBBBBB.', '.S.bbb.S.'],
};
const HAIR = ['#2b1b10', '#5a3a1a', '#c9a14a', '#101018', '#8a4b2a', '#e8e0d0', '#3d2a6b', '#b33a2a'];
const SKIN = ['#f1c9a5', '#d9a079', '#b07a52', '#7a4b2a', '#f7dcc4', '#c68b5a'];
function drawChar(g, x, y, o, t) {
  const dept = D[o.dept]; const body = o.color || (dept ? dept.color : C.white);
  const i = o.seed || 0;
  const pal = { H: HAIR[i % HAIR.length], S: SKIN[(i * 7 + 2) % SKIN.length], E: C.ink, B: body, b: shade(body, -0.25), P: o.pants || C.navy4, F: C.ink };
  const pose = o.pose || 'idle'; let rows = POSES[pose]; let bob = 0;
  const f = Math.floor(t / 28 + i) % 2;
  if (!o.still) { if (pose === 'idle' && f) bob = 1; if (pose === 'cheer') bob = f ? -1 : 0; if (pose === 'wave') bob = f ? 0 : 1; }
  if (pose === 'wave' && !o.still && f) rows = POSES.wave.map((r, j) => j === 0 ? '.........' : j === 1 ? '...HHH.S.' : r);
  g.spr(x, y - rows.length + bob, rows, pal);
}

