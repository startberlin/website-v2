// ------------------------------------------------------------------
// v3: sprites for the 50-scenery catalogue (architecture silhouettes only; all art, murals, signs and projections are own designs)
// ------------------------------------------------------------------
const HV = {
  brick(g, x, y, w, h, c) { c = c || '#8c3a2a'; const d = shade(c, -0.22); g.R(x, y, w, h, c); for (let yy = y + 2; yy < y + h; yy += 3) g.R(x, yy, w, 1, d); for (let yy = y; yy < y + h; yy += 6) for (let xx = x + ((yy - y) / 6 % 2) * 3; xx < x + w; xx += 6) g.P(xx, yy + 1, d); },
  wins(g, x, y, cols, rows, dx, dy, w, h, seed, lit, dark) { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const hv = hsh(seed, r, c) % 10; g.R(x + c * dx, y + r * dy, w, h, hv < 4 ? (lit || C.warm) : hv < 5 ? '#ffd89a' : (dark || '#16122a')); } },
  arch(g, cx, y, r, h, c) { for (let dy = 0; dy <= r; dy++) { const hw = Math.round(Math.sqrt(r * r - (r - dy) * (r - dy))); g.R(cx - hw, y + dy, hw * 2 + 1, 1, c); } g.R(cx - r, y + r, r * 2 + 1, h - r, c); },
  person(g, x, y, col, f, hair) { g.R(x + 1, y, 2, 2, SKIN[(x * 3 + y) % 6]); g.R(x + 1, y, 2, 1, hair || HAIR[(x + y) % 8]); g.R(x, y + 2, 4, 4, col); g.R(x + (f ? 0 : 1), y + 6, 1, 3, C.navy4); g.R(x + (f ? 3 : 2), y + 6, 1, 3, C.navy4); },
  crowd(g, x, y, w, n, f, cols) { for (let i = 0; i < n; i++) HV.person(g, x + (i * 7) % w, y + ((i * 5) % 3) - ((i + f) % 2), (cols || ['#cc79a7', '#02c3de', '#e69f00', '#3a3a5a', '#d55e00', '#009e73', '#8a8ab4'])[i % 7], (i + f) % 2); },
  lights(g, x1, x2, y, sag, f, cols) { cols = cols || [C.yellow, '#ff8fa3', C.cyan, '#3ad17f']; for (let x = x1; x <= x2; x++) { const yy = y + Math.round(Math.sin((x - x1) / (x2 - x1) * Math.PI) * sag); g.P(x, yy, '#3a3a4a'); if ((x - x1) % 3 === 0) g.P(x, yy + 1, ((x / 3) + f) % 2 ? cols[(x / 3 | 0) % cols.length] : '#5a4a2a'); } },
  snowcap(g, x, y, w) { g.R(x, y, w, 2, '#f4f6ff'); for (let i = 0; i < w; i += 3) g.P(x + i, y + 2, '#dfe6f8'); },
};
const S3 = (key, w, h, fr, fn) => { SDEF[key] = () => mkSprite(key, w, h, fr, fn); };
// ---- people: local residents (non-department colours) ----
const LOC_COLS = ['#5a6a8a', '#8a6a4a', '#3a4a3a', '#7a3a4a', '#c8c0b0', '#2a2a3a', '#4a6a7a', '#9a8a6a'];
function localSprite(c, seed, pose) { return mkSprite(`l_${c}_${seed}_${pose}`, 14, 24, 2, (g, f) => { const t = ((((f - seed) % 2) + 2) % 2) * 28; drawChar(g, 2, 23, { pose: pose === 'dance' ? 'cheer' : POSES[pose] ? pose : 'idle', color: LOC_COLS[c % 8], pants: ['#2a2a4a', '#3a3a3a', '#4a3a2a'][seed % 3], seed: seed + 2 }, t); if (pose === 'cup') { g.R(10, 12 - f, 2, 3, C.paper); } if (pose === 'scarf') { g.R(3, 9, 8, 2, ['#c0202a', '#1f4fb0', '#e8e8f0'][seed % 3]); } }); }
// ---- generic street pieces ----
S3('gaslamp', 10, 46, 2, (g, f) => { g.R(4, 12, 2, 34, '#2a3a2a'); g.R(3, 42, 4, 4, '#2a3a2a'); g.R(2, 2, 6, 9, '#2a3a2a'); g.R(3, 3, 4, 7, f ? '#ffe6b0' : '#ffd890'); g.R(1, 1, 8, 1, '#2a3a2a'); g.P(4, 0, '#2a3a2a'); g.R(0, 2, 10, 9, 'rgba(255,220,150,.18)'); });
S3('paulick', 18, 56, 1, g => { g.R(8, 10, 2, 46, '#c8c0a0'); g.R(6, 52, 6, 4, '#a8a080'); g.R(2, 8, 14, 1, '#c8c0a0'); for (const x of [1, 7, 13]) { g.R(x, 2, 4, 6, '#fff4d0'); g.R(x, 1, 4, 1, '#a8a080'); } g.R(0, 0, 18, 10, 'rgba(255,240,200,.15)'); });
S3('poplar', 14, 60, 1, g => { g.R(6, 46, 2, 14, '#4a3020'); for (let y = 2; y < 48; y++) { const w = Math.round(2 + Math.sin(y / 48 * Math.PI) * 5); g.R(7 - w, y, w * 2, 1, (y % 4) ? '#2e6a36' : '#3a8a44'); } });
S3('pine', 22, 64, 1, g => { g.R(10, 20, 3, 44, '#7a4a2a'); g.R(10, 20, 1, 44, '#9a6a3a'); [[11, 6, 9], [7, 14, 7], [15, 12, 6], [11, 22, 6]].forEach(([x, y, r]) => g.circ(x, y, r, '#1f4a2a', true)); [[9, 4], [14, 9], [6, 13], [12, 18]].forEach(([x, y]) => g.circ(x, y, 2, '#2e6a36', true)); });
S3('platane', 34, 54, 1, g => { g.R(15, 28, 5, 26, '#9a9070'); for (let i = 0; i < 9; i++) g.R(15 + (i * 3) % 5, 30 + i * 3, 2, 2, ['#c8c0a0', '#6a6a4a'][i % 2]); [[17, 18, 13, '#2a5a2a'], [9, 20, 8, '#336a30'], [26, 16, 8, '#336a30'], [18, 9, 8, '#3a7a36']].forEach(([x, y, r, c]) => g.circ(x, y, r, c, true)); for (let i = 0; i < 10; i++) g.P(8 + (i * 7) % 20, 6 + (i * 5) % 20, '#4a8a3a'); });
S3('youngtree', 14, 34, 1, g => { g.R(6, 16, 2, 18, '#5a3a20'); g.circ(7, 10, 6, '#3a8a3a', true); g.circ(5, 8, 3, '#4aa04a', true); g.R(2, 30, 10, 1, '#5a5a6a'); g.R(2, 16, 1, 14, '#8a7a5a'); });
S3('willow', 44, 50, 2, (g, f) => { g.R(20, 22, 4, 28, '#4a3020'); g.circ(22, 16, 13, '#3a6a2a', true); for (let x = 6; x < 40; x += 2) { const len = 14 + ((x * 7) % 9); g.R(x + ((x / 2 + f) % 2), 14, 1, len, (x % 4) ? '#4a8a36' : '#5aa040'); } });
S3('cherry', 32, 42, 2, (g, f) => { g.R(14, 24, 4, 18, '#4a3028'); g.line(16, 26, 8, 18, '#4a3028'); g.line(16, 26, 25, 17, '#4a3028'); [[16, 13, 11, '#f0a0c0'], [9, 16, 7, '#f6b8d0'], [24, 14, 7, '#e890b0'], [16, 6, 6, '#ffd0e0']].forEach(([x, y, r, c]) => g.circ(x, y, r, c, true)); for (let i = 0; i < 7; i++) g.P(4 + (i * 5 + f * 2) % 26, 30 + (i * 3 + f) % 10, '#ffd0e0'); });
S3('hedge', 30, 12, 1, g => { g.R(0, 2, 30, 10, '#2a5a2a'); for (let x = 0; x < 30; x += 3) g.circ(x + 1, 3, 2, '#3a7a36', true); });
S3('bikerack', 30, 12, 1, g => { for (let i = 0; i < 4; i++) { g.R(2 + i * 7, 4, 1, 8, C.grey3); g.R(2 + i * 7, 4, 5, 1, C.grey3); g.R(6 + i * 7, 4, 1, 8, C.grey3); } g.circ(10, 9, 3, '#3a3a4a', false); g.circ(18, 9, 3, '#3a3a4a', false); });
S3('beerbench', 34, 14, 1, g => { g.R(0, 4, 34, 2, C.wood3); g.R(0, 9, 34, 2, C.wood2); g.R(3, 6, 2, 8, C.wood2); g.R(29, 6, 2, 8, C.wood2); g.R(8, 1, 3, 3, '#e8b040'); g.R(20, 1, 3, 3, '#e8b040'); });
S3('xstall', 42, 36, 2, (g, f) => { g.tri(21, 0, 9, '#6a3a20'); g.R(1, 8, 40, 3, '#6a3a20'); HV.snowcap(g, 3, 6, 36); g.R(3, 11, 36, 25, '#8a5a30'); g.R(5, 13, 32, 12, C.warm); for (let i = 0; i < 5; i++) g.R(7 + i * 6, 17, 4, 4, ['#c0202a', '#e8c040', '#3a8a3a'][i % 3]); HV.lights(g, 2, 40, 10, 2, f); g.R(3, 25, 36, 3, '#6a3a20'); });
S3('foodstall', 42, 36, 2, (g, f) => { g.R(0, 0, 42, 6, '#e69f00'); for (let x = 0; x < 42; x += 6) g.R(x, 6, 3, 2, '#e69f00'); g.R(2, 8, 38, 28, '#3a2a2a'); g.R(4, 10, 34, 12, C.warm); g.R(8, 14, 10, 4, '#8a4a20'); g.R(22, 13, 12, 6, C.paper); for (let i = 0; i < 3; i++) g.P(12 + i * 3, 9 - ((f + i) % 3), 'rgba(255,255,255,.6)'); g.R(2, 22, 38, 3, C.grey3); HV.crowd(g, 4, 26, 34, 4, f); });
S3('fleastall', 40, 30, 2, (g, f) => { g.R(19, 2, 2, 28, C.grey2); g.tri(20, 0, 7, f ? '#3a8a8a' : '#2a7a7a'); g.R(13, 6, 15, 1, '#1a5a5a'); g.R(2, 18, 36, 3, C.wood3); for (let i = 0; i < 8; i++) g.R(3 + i * 4, 14 + (i % 2), 3, 4, ['#c0202a', '#e8c040', '#3a3a5a', '#cc79a7', '#f4f1e8'][i % 5]); g.R(4, 21, 2, 9, C.wood2); g.R(34, 21, 2, 9, C.wood2); g.R(24, 22, 8, 6, '#1a1a1a'); g.circ(28, 25, 2, '#c0202a', true); });
S3('gardenbox', 30, 16, 1, g => { g.R(0, 6, 30, 10, C.wood3); g.R(0, 6, 30, 1, '#d09a50'); for (let x = 2; x < 28; x += 4) { g.R(x, 1, 2, 5, '#3a8a3a'); g.P(x, 0, ['#e8c040', '#c0202a', '#f4f1e8'][x % 3]); } });
S3('grill', 14, 16, 2, (g, f) => { g.R(2, 6, 10, 3, '#2a2a2a'); g.R(3, 9, 1, 7, C.grey2); g.R(10, 9, 1, 7, C.grey2); g.R(3, 5, 8, 1, f ? '#ff8a3a' : '#c84a1a'); for (let i = 0; i < 3; i++) g.P(4 + i * 3, 2 - (f + i) % 2, 'rgba(200,200,220,.5)'); });
S3('deckchairs', 46, 16, 1, g => { for (let i = 0; i < 4; i++) { const x = 2 + i * 11; g.line(x, 15, x + 6, 6, C.wood2); g.R(x + 1, 8, 7, 5, ['#e8735a', '#f0e442', '#02c3de', '#f4f1e8'][i]); g.R(x + 2, 5, 3, 3, SKIN[i]); } });
S3('popcorn', 26, 32, 2, (g, f) => { g.R(2, 10, 22, 22, '#c0202a'); for (let x = 2; x < 24; x += 4) g.R(x, 10, 2, 22, C.white); g.R(5, 2, 16, 9, '#f4f1e8'); for (let i = 0; i < 6; i++) g.P(7 + (i * 3) % 12, 4 + (i + f) % 4, '#f0d060'); });
S3('flagmast', 14, 54, 2, (g, f) => { g.R(1, 0, 1, 54, C.grey3); for (let c = 0; c < 11; c++) g.R(2 + c, 2 + (((c + f) % 4) < 2 ? 0 : 1), 1, 8, ['#2a6aa0', '#e8e8f0'][(c >> 1) % 2]); });
S3('floodlight', 26, 104, 2, (g, f) => { g.R(12, 18, 2, 86, C.grey2); g.line(13, 30, 6, 104, C.grey2); g.line(13, 30, 20, 104, C.grey2); g.R(1, 0, 24, 16, '#3a3a4a'); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) g.R(2 + c * 4, 1 + r * 5, 3, 4, f ? '#fffbe0' : '#6a6a5a'); if (f) g.R(0, 16, 26, 10, 'rgba(255,250,220,.12)'); });
S3('guardrail', 40, 10, 1, g => { g.R(0, 2, 40, 3, '#b8bcc8'); g.R(0, 2, 40, 1, '#e8ecf4'); for (let x = 2; x < 40; x += 10) g.R(x, 5, 2, 5, '#8a8e9a'); });
S3('leitpfosten', 4, 12, 1, g => { g.R(0, 0, 4, 12, '#f4f4f4'); g.R(0, 1, 4, 3, '#1a1a1a'); g.R(1, 2, 2, 1, '#ff9a3a'); });
S3('rlight', 6, 6, 2, (g, f) => { g.R(2, 2, 2, 4, C.grey2); g.R(1, 0, 4, 3, f ? '#fff4b0' : '#e0c060'); g.R(0, 0, 6, 3, 'rgba(255,240,170,.25)'); });
S3('bfence', 34, 16, 1, g => { g.R(0, 0, 1, 16, C.grey2); g.R(33, 0, 1, 16, C.grey2); for (let x = 1; x < 33; x += 6) { g.R(x, 2, 3, 6, '#e0234a'); g.R(x + 3, 2, 3, 6, C.white); } g.R(1, 9, 32, 1, C.grey3); g.R(0, 14, 34, 2, '#3a3a3a'); });
S3('container', 40, 22, 1, g => { g.R(0, 2, 40, 20, '#3a7ab0'); for (let x = 2; x < 40; x += 3) g.R(x, 3, 1, 18, '#2a5a8a'); g.R(0, 2, 40, 1, '#5a9ad0'); g.R(6, 8, 8, 6, '#9adfff'); });
S3('charger', 8, 20, 2, (g, f) => { g.R(1, 2, 6, 18, '#e8ecf0'); g.R(2, 4, 4, 4, '#1a2a3a'); g.R(3, 5, 2, 2, f ? '#3ad17f' : '#1a6a3a'); g.R(0, 0, 8, 2, '#3ad17f'); });
S3('solar', 30, 14, 1, g => { for (let i = 0; i < 3; i++) { g.R(1 + i * 10, 2, 9, 7, '#1a2a6a'); g.R(1 + i * 10, 2, 9, 1, '#4a6ac0'); g.R(4 + i * 10, 9, 1, 5, C.grey2); } });
S3('cargobike', 26, 16, 1, g => { g.R(1, 3, 12, 8, '#3a7a3a'); g.R(1, 3, 12, 1, '#5a9a5a'); g.circ(4, 13, 2, C.ink, false); g.circ(22, 13, 2, C.ink, false); g.line(13, 9, 22, 13, C.grey3); g.line(17, 4, 19, 12, C.grey3); g.R(16, 3, 4, 1, C.ink); });
S3('litLabel', 46, 14, 2, (g, f) => { g.R(0, 0, 46, 14, '#14142b'); g.O(0, 0, 46, 14, f ? C.cyan : '#0a7f90'); g.txt(4, 4, 'OPEN LAB', f ? C.cyan : '#9adfff'); });
S3('posters', 24, 40, 1, g => { g.R(10, 22, 4, 18, '#3a3a4a'); g.R(0, 0, 24, 24, '#4a4a5a'); g.R(1, 1, 10, 11, '#f0e442'); g.R(13, 1, 10, 11, '#02c3de'); g.R(1, 13, 10, 10, '#e8735a'); g.R(13, 13, 10, 10, '#f4f1e8'); g.circ(6, 6, 3, '#14142b', true); g.tri(18, 3, 5, '#14142b'); g.R(3, 17, 6, 1, C.white); g.R(15, 16, 6, 1, '#14142b'); g.R(15, 19, 4, 1, '#14142b'); });
S3('tablechairs', 36, 16, 1, g => { for (const x of [3, 21]) { g.R(x, 6, 12, 2, '#f4f1e8'); g.R(x + 5, 8, 2, 8, C.grey2); g.R(x - 2, 9, 2, 7, C.grey2); g.R(x + 12, 9, 2, 7, C.grey2); g.R(x + 3, 4, 3, 2, '#c08060'); } });
S3('stroller', 16, 16, 1, g => { g.R(3, 4, 9, 6, '#3a4a6a'); g.circ(7, 4, 4, '#3a4a6a', true); g.circ(4, 13, 2, C.ink, false); g.circ(11, 13, 2, C.ink, false); g.line(12, 4, 15, 0, C.grey2); });
S3('pfand', 16, 18, 1, g => { g.R(2, 4, 8, 14, '#e69f00'); g.R(2, 4, 8, 1, '#ffd84a'); g.R(3, 7, 6, 3, C.ink); for (let i = 0; i < 3; i++) { g.R(11 + (i % 2) * 2, 10 - i, 2, 8, ['#3a8a3a', '#7a5a2a', '#c8e0e0'][i]); g.P(11 + (i % 2) * 2, 9 - i, '#c8c8c8'); } });
S3('herbbox', 26, 14, 1, g => { g.R(0, 5, 26, 9, C.wood2); for (let x = 1; x < 25; x += 2) g.R(x, 1 + (x % 3), 1, 4, ['#3a8a3a', '#5aa04a'][x % 2]); });
S3('fire', 12, 18, 2, (g, f) => { g.R(2, 10, 8, 4, '#2a2a2a'); g.R(5, 14, 2, 4, '#2a2a2a'); g.tri(6, 2 + f, 7, '#e8732a'); g.tri(6, 5, 4, '#ffd84a'); g.R(0, 0, 12, 10, 'rgba(255,150,60,.2)'); });
S3('vinyl', 30, 14, 1, g => { g.R(0, 4, 30, 10, C.wood3); for (let i = 0; i < 9; i++) g.R(1 + i * 3, 1 + (i % 2), 2, 6, ['#14142b', '#cc79a7', '#e8c040', '#02c3de'][i % 4]); });
S3('strandkorb', 18, 20, 1, g => { g.R(1, 4, 16, 16, '#e8dcc0'); for (let x = 2; x < 17; x += 3) g.R(x, 4, 1, 16, '#c8b890'); g.R(3, 7, 12, 8, '#1f4fb0'); g.R(3, 7, 12, 2, C.white); g.R(1, 2, 16, 3, '#e8dcc0'); });
S3('lounger', 30, 12, 1, g => { for (const x of [1, 16]) { g.line(x, 11, x + 11, 6, C.wood3); g.R(x + 2, 6, 10, 3, '#f0a630'); } });
S3('vent', 12, 22, 1, g => { g.R(4, 6, 4, 16, '#8a8e9a'); g.R(2, 2, 8, 5, '#a8acb8'); g.R(2, 2, 8, 1, '#c8ccd8'); });
S3('parapet', 30, 10, 1, g => { g.R(0, 2, 30, 8, '#8a8a92'); g.R(0, 2, 30, 1, '#b8b8c0'); for (let x = 4; x < 30; x += 8) g.R(x, 4, 1, 5, '#6a6a72'); });
S3('gnome', 8, 12, 1, g => { g.tri(4, 0, 4, '#c0202a'); g.R(2, 4, 4, 3, SKIN[0]); g.R(2, 6, 4, 2, C.white); g.R(1, 8, 6, 3, '#1f4fb0'); g.R(2, 11, 4, 1, '#3a2a1a'); });
S3('parasol', 22, 26, 1, g => { g.R(10, 6, 2, 20, C.grey3); for (let r = 0; r < 6; r++) g.R(10 - r * 2, r + 1, r * 4 + 2, 1, r % 2 ? '#e8735a' : '#f4f1e8'); });
S3('bauzaun', 40, 18, 1, g => { g.R(0, 2, 40, 14, 'rgba(200,200,220,.25)'); g.O(0, 2, 40, 14, '#b8b8c8'); for (let x = 0; x < 40; x += 3) g.R(x, 2, 1, 14, 'rgba(200,200,220,.4)'); g.R(4, 6, 14, 6, '#f4f1e8'); g.R(5, 7, 12, 1, '#e0234a'); g.R(5, 9, 8, 1, '#14142b'); g.R(0, 16, 6, 2, '#5a5a5a'); g.R(34, 16, 6, 2, '#5a5a5a'); });
S3('tramstop2', 30, 30, 1, g => { g.R(0, 0, 30, 3, '#3a3a50'); g.R(0, 3, 30, 12, 'rgba(154,223,255,.22)'); g.R(1, 3, 1, 27, C.steel); g.R(28, 3, 1, 27, C.steel); g.R(4, 20, 22, 2, C.wood3); g.R(10, 5, 10, 8, '#f0c020'); g.txt(12, 7, 'H', '#14142b'); });
S3('catmast', 10, 76, 1, g => { g.R(4, 6, 2, 70, '#4a4a5c'); g.R(4, 6, 1, 70, '#6a6a7c'); g.R(0, 8, 10, 1, '#4a4a5c'); g.R(0, 4, 1, 6, '#4a4a5c'); });
S3('bridgerail', 30, 12, 1, g => { g.R(0, 2, 30, 2, '#4a5a6a'); g.R(0, 2, 30, 1, '#7a8a9a'); for (let x = 1; x < 30; x += 3) g.R(x, 4, 1, 7, '#4a5a6a'); g.R(0, 10, 30, 2, '#3a4a5a'); });
S3('quay', 30, 10, 1, g => { g.R(0, 0, 30, 10, '#8a8278'); g.R(0, 0, 30, 2, '#b0a898'); for (let x = 0; x < 30; x += 7) g.R(x, 2, 1, 8, '#6a6258'); g.R(10, 3, 2, 2, '#3a3a3a'); });
S3('reeds', 24, 16, 1, g => { for (let x = 0; x < 24; x += 2) g.R(x, 2 + (x * 7) % 6, 1, 14, (x % 4) ? '#6a8a3a' : '#8aa04a'); g.P(5, 3, '#6a4a2a'); g.P(15, 4, '#6a4a2a'); });
S3('wegleuchte', 8, 18, 1, g => { g.R(3, 4, 2, 14, '#3a3a4a'); g.R(1, 0, 6, 4, '#3a3a4a'); g.R(2, 1, 4, 2, '#fff4c2'); g.R(0, 0, 8, 5, 'rgba(255,244,194,.2)'); });

// ---- anchors: one signature object per scenery ----
// S04 two elevated viaducts crossing above the road + museum roof with a propeller plane
S3('xviaduct', 230, 124, 2, (g, f) => {
  const o = f * 8;
  g.R(0, 6, 230, 8, '#2f6a50'); g.R(0, 6, 230, 1, '#4a8a6a'); for (let x = 2; x < 230; x += 5) g.P(x, 10, '#1f4a38');
  for (let i = -1; i < 4; i++) { const x = i * 70 + o; g.R(x, 0, 60, 6, '#f0c020'); for (let w = 0; w < 5; w++) g.R(x + 4 + w * 11, 1, 7, 3, C.warm2); }
  g.R(0, 40, 230, 10, '#7a3424'); g.R(0, 40, 230, 1, '#9a4a34'); for (let x = 3; x < 230; x += 8) g.R(x, 43, 4, 1, '#5e281c');
  for (let i = 0; i < 3; i++) { const x = 230 - i * 80 - o * 1.5; if (x > -60 && x < 230) { g.R(x - 60, 32, 56, 8, '#f0c020'); for (let w = 0; w < 4; w++) g.R(x - 56 + w * 13, 34, 8, 3, C.warm2); } }
  for (const x of [0, 214]) { g.R(x, 14, 16, 26, '#2f6a50'); HV.brick(g, x, 50, 16, 74, '#7a3424'); }
});
S3('museumPlane', 78, 66, 1, g => {
  g.R(0, 26, 78, 40, '#5a6070'); HV.wins(g, 4, 32, 9, 3, 8, 10, 5, 6, 'mp', '#9adfff'); g.R(0, 24, 78, 3, '#8a90a0');
  g.R(14, 14, 46, 6, '#c8ccd8'); g.R(10, 16, 4, 3, '#c8ccd8'); g.R(30, 8, 8, 16, '#c8ccd8'); g.R(56, 10, 5, 8, '#c8ccd8'); g.R(52, 12, 12, 2, '#c8ccd8'); g.R(8, 15, 2, 6, '#8a8e9a'); g.R(6, 13, 1, 10, '#8a8e9a'); g.R(18, 20, 2, 4, '#8a8e9a'); g.R(40, 20, 2, 4, '#8a8e9a');
});
// S05 small street stage with speakers in front of a corner pub
S3('streetStage', 76, 56, 2, (g, f) => {
  g.R(2, 2, 72, 3, '#3a3a4a'); g.R(2, 2, 2, 40, '#3a3a4a'); g.R(72, 2, 2, 40, '#3a3a4a'); for (let x = 8; x < 70; x += 10) { g.R(x, 5, 4, 3, '#2a2a3a'); g.R(x, 8, 4, 3, ['#e8735a', '#f0e442', '#02c3de', '#cc79a7'][(x / 10 + f) % 4 | 0]); }
  g.R(0, 42, 76, 6, '#2a2a3a'); g.R(0, 42, 76, 1, '#5a5a6a'); g.R(0, 48, 76, 8, '#1a1a2a');
  g.R(4, 26, 10, 16, '#14141c'); g.circ(9, 31, 3, '#3a3a4a', true); g.circ(9, 38, 2, '#3a3a4a', true); g.R(62, 26, 10, 16, '#14141c'); g.circ(67, 31, 3, '#3a3a4a', true); g.circ(67, 38, 2, '#3a3a4a', true);
  ['EV', 'PE', 'GR'].forEach((d, i) => drawChar(g, 20 + i * 14, 42, { pose: i === 1 ? 'cheer' : 'wave', dept: d, seed: i + 2, still: false }, f * 28));
  g.R(30, 30, 2, 12, C.grey2); for (let i = 0; i < 4; i++) g.P(44 + i * 6, 16 + ((i + f) % 3), C.white);
});
// S06 Frankfurter Tor domed towers, cream tiled blocks, parade float
S3('kmaTower', 44, 124, 1, g => {
  g.R(6, 40, 32, 84, '#e8dcc0'); for (let y = 42; y < 124; y += 4) g.R(6, y, 32, 1, '#d4c8a8'); for (let x = 8; x < 38; x += 4) g.R(x, 40, 1, 84, '#ddd0b2');
  HV.wins(g, 10, 46, 4, 16, 7, 5, 4, 3, 'kt', C.warm, '#5a5040');
  g.R(10, 30, 24, 10, '#e8dcc0'); for (let x = 12; x < 34; x += 4) g.R(x, 32, 2, 6, '#5a5040'); g.R(8, 28, 28, 2, '#c8bca0');
  for (let dy = 0; dy < 14; dy++) { const hw = Math.round(Math.sqrt(196 - dy * dy)); g.R(22 - hw, 28 - dy, hw * 2, 1, dy % 3 ? '#4a8a7a' : '#5aa08a'); } g.R(21, 8, 2, 7, '#4a8a7a'); g.R(20, 4, 4, 4, '#5aa08a'); g.R(21, 0, 2, 4, '#c9a640');
});
S3('kmaBlock', 96, 84, 1, g => { g.R(0, 8, 96, 76, '#e8dcc0'); for (let y = 10; y < 84; y += 4) g.R(0, y, 96, 1, '#d8ccb0'); HV.wins(g, 3, 12, 12, 9, 8, 7, 5, 4, 'kb', C.warm, '#6a604c'); g.R(0, 4, 96, 4, '#c8bca0'); for (let x = 0; x < 96; x += 6) g.R(x, 2, 3, 2, '#c8bca0'); g.R(0, 72, 96, 12, '#b8ac90'); for (let x = 4; x < 96; x += 12) HV.arch(g, x + 4, 73, 3, 11, '#4a4436'); });
S3('paradeFloat', 64, 46, 2, (g, f) => {
  g.R(2, 24, 60, 14, ['#e8735a', '#cc79a7'][f]); g.R(2, 24, 60, 2, '#ffd84a'); for (let x = 4; x < 60; x += 8) g.circ(x, 31, 2, ['#3ad17f', '#02c3de', '#f0e442'][x % 3], true);
  g.R(6, 38, 52, 4, '#2a2a3a'); g.circ(14, 42, 4, C.ink, true); g.circ(50, 42, 4, C.ink, true);
  ['GR', 'EV', 'PA', 'PE'].forEach((d, i) => drawChar(g, 6 + i * 14, 24, { pose: 'cheer', dept: d, seed: i, still: false }, (f + i) * 28));
  for (let i = 0; i < 8; i++) g.P(4 + (i * 9 + f * 4) % 56, 2 + (i * 5 + f * 3) % 10, ['#f0e442', '#e8735a', '#02c3de', '#3ad17f'][i % 4]);
});
// S07 Kulturbrauerei crenellated brick gable with round-arched gate, carousel
S3('brewGable', 84, 96, 2, (g, f) => {
  HV.brick(g, 0, 20, 84, 76, '#b8743a'); for (let x = 0; x < 84; x += 8) g.R(x, 14, 5, 6, '#b8743a'); g.tri(42, 2, 18, '#b8743a'); for (let x = 30; x < 56; x += 6) g.R(x, 0, 4, 4, '#a8642a');
  HV.wins(g, 6, 26, 6, 3, 13, 14, 6, 9, 'bg', C.warm, '#2a1a10'); for (let i = 0; i < 6; i++) HV.arch(g, 9 + i * 13, 24, 3, 3, '#c8844a');
  HV.arch(g, 42, 66, 12, 30, '#2a1a10'); HV.arch(g, 42, 70, 9, 26, f ? C.warm : '#e0b060'); HV.snowcap(g, 0, 18, 84); HV.lights(g, 2, 82, 60, 4, f);
});
S3('carousel', 44, 46, 2, (g, f) => { g.tri(22, 0, 10, '#c0202a'); g.R(2, 10, 40, 4, '#e8c040'); for (let x = 4; x < 42; x += 3) g.P(x, 11, (x / 3 + f) % 2 ? C.white : '#c0202a'); g.R(20, 14, 4, 26, '#c8a040'); for (let i = 0; i < 4; i++) { const x = 4 + ((i * 10 + f * 5) % 36); g.R(x, 22 + (i % 2) * 3, 1, 10, C.grey3); g.R(x - 2, 28 + (i % 2) * 3, 6, 4, ['#f4f1e8', '#c08060', '#e8735a', '#8ab0e0'][i]); } g.R(0, 40, 44, 6, '#6a3a20'); HV.snowcap(g, 2, 10, 40); });
// S08 open-air cinema screen with a running (own) film
S3('cinemaScreen', 96, 70, 3, (g, f) => {
  g.R(4, 50, 3, 20, C.grey2); g.R(89, 50, 3, 20, C.grey2); g.R(0, 0, 96, 50, '#2a2a3a'); g.R(3, 3, 90, 44, '#f4f1e8');
  if (f === 0) { g.R(3, 3, 90, 44, '#1a3a6a'); g.circ(30, 22, 10, '#f0e442', true); g.R(3, 34, 90, 13, '#2a6a3a'); }
  if (f === 1) { g.R(3, 3, 90, 44, '#3a1a5a'); g.circ(60, 20, 12, '#cc79a7', true); g.R(20, 30, 20, 17, '#e8735a'); }
  if (f === 2) { g.R(3, 3, 90, 44, '#0a5a6a'); for (let i = 0; i < 5; i++) g.R(10 + i * 16, 10 + (i % 2) * 10, 10, 26, ['#f0e442', '#02c3de', '#f4f1e8'][i % 3]); }
  g.R(3, 3, 90, 2, 'rgba(255,255,255,.3)');
});
S3('projBeam', 220, 70, 2, (g, f) => { for (let x = 0; x < 220; x++) { const h = 2 + Math.round(x / 220 * 16); g.R(x, 30 - h / 2 + Math.round(x / 40), 1, h, `rgba(255,250,220,${0.06 + (f ? 0.03 : 0)})`); } g.R(210, 26, 10, 8, '#3a3a4a'); g.R(208, 28, 3, 4, '#fffbe0'); });
// S09 two square stone towers as a stadium gate (no rings), fans
S3('olyTower', 34, 110, 1, g => { g.R(4, 12, 26, 98, '#c8bca0'); for (let y = 14; y < 110; y += 6) g.R(4, y, 26, 1, '#b0a488'); for (let x = 8; x < 30; x += 7) g.R(x, 12, 1, 98, '#b8ac90'); g.R(2, 8, 30, 5, '#a89c80'); g.R(12, 30, 10, 14, '#5a5040'); g.R(10, 0, 14, 8, '#b0a488'); g.R(16, -2, 2, 2, '#3a3a3a'); });
// S10 Bode-Museum copper dome above the water, own light projections
S3('bodeDome', 104, 88, 3, (g, f) => {
  g.R(0, 40, 104, 48, '#7a7068'); for (let y = 44; y < 88; y += 6) g.R(0, y, 104, 1, '#6a6058'); HV.wins(g, 4, 46, 12, 4, 8, 10, 4, 6, 'bd', '#e8c070', '#3a3028');
  g.R(30, 30, 44, 12, '#8a8078'); for (let x = 32; x < 72; x += 5) g.R(x, 32, 2, 10, '#5a5048');
  for (let dy = 0; dy < 22; dy++) { const hw = Math.round(Math.sqrt(484 - dy * dy)); g.R(52 - hw, 30 - dy, hw * 2, 1, dy % 3 ? '#4a8a7a' : '#5aa090'); } g.R(50, 4, 4, 6, '#4a8a7a'); g.R(51, 0, 2, 4, '#c9a640');
  const P = [['#cc79a7', '#02c3de'], ['#f0e442', '#e8735a'], ['#3ad17f', '#cc79a7']][f];
  for (let i = 0; i < 6; i++) { g.R(4 + i * 17, 50 + (i % 2) * 8, 12, 12, rgba(P[i % 2], 0.45)); } for (let a = 0; a < 20; a++) g.P(52 + Math.cos(a / 3 + f) * 14, 18 + Math.sin(a / 3 + f) * 6, rgba(P[0], 0.8));
});
S3('colonnade', 70, 44, 1, g => { g.R(0, 0, 70, 6, '#9a9088'); g.R(0, 6, 70, 2, '#7a7068'); for (let x = 2; x < 70; x += 7) { g.R(x, 8, 3, 32, '#b0a8a0'); g.R(x, 8, 1, 32, '#d0c8c0'); } g.R(0, 40, 70, 4, '#8a8078'); });
S3('stoneBridge', 230, 100, 1, g => { g.R(0, 0, 230, 14, '#8a8078'); g.R(0, 0, 230, 2, '#b0a898'); for (let x = 4; x < 230; x += 8) g.R(x, 2, 2, 6, '#6a6258'); for (const x of [0, 200]) g.R(x, 14, 30, 86, '#7a7068'); for (let x = 30; x < 200; x++) { const d = (x - 115) / 85; const h = Math.round(14 + 50 * (1 - d * d)); g.R(x, 14, 1, Math.max(0, 70 - h), '#7a7068'); } g.R(0, 92, 230, 8, 'rgba(0,0,40,.3)'); });
S3('projWall', 70, 60, 3, (g, f) => { g.R(0, 0, 70, 60, '#5a5650'); const P = [['#cc79a7', '#02c3de', '#f0e442'], ['#3ad17f', '#e8735a', '#1f4fb0'], ['#f0e442', '#cc79a7', '#3ad17f']][f]; for (let i = 0; i < 7; i++) g.circ(10 + i * 9, 30 + Math.round(Math.sin(i + f) * 12), 6, rgba(P[i % 3], 0.6), true); g.R(0, 56, 70, 4, '#4a4640'); });
// S11 crooked wooden huts with string lights
S3('woodHuts', 92, 60, 2, (g, f) => {
  [[2, 18, 26, 42, -2], [30, 10, 30, 50, 3], [62, 22, 28, 38, -1]].forEach(([x, y, w, h, sk], i) => { for (let r = 0; r < h; r++) g.R(x + Math.round(sk * r / h), y + r, w, 1, ['#7a5030', '#8a6038', '#6a4428'][i]); for (let r = y; r < y + h; r += 4) g.R(x, r, w, 1, 'rgba(0,0,0,.15)'); g.tri(x + w / 2, y - 8, 9, '#4a3020'); HV.wins(g, x + 4, y + 8, 2, 2, 10, 12, 6, 6, 'wh' + i, C.warm, '#2a1a10'); });
  HV.lights(g, 0, 92, 4, 6, f, [C.yellow, C.warm2, '#ff9a5a']);
});
// S12 Ferris wheel above trees
S3('ferris', 84, 96, 2, (g, f) => {
  const cx = 42, cy = 40, R = 34; g.line(cx, cy, cx - 22, 96, '#8a8e9a'); g.line(cx, cy, cx + 22, 96, '#8a8e9a');
  for (let a = 0; a < 64; a++) { const t = a / 64 * 6.283; g.P(cx + Math.cos(t) * R, cy + Math.sin(t) * R, '#c8ccd8'); }
  for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283 + f * 0.26; g.line(cx, cy, cx + Math.cos(t) * R, cy + Math.sin(t) * R, '#6a6e7a'); g.R(cx + Math.cos(t) * R - 2, cy + Math.sin(t) * R, 5, 4, ['#e8735a', '#f0e442', '#02c3de', '#cc79a7'][i % 4]); }
  g.circ(cx, cy, 3, '#c8ccd8', true); g.R(cx - 26, 90, 52, 6, '#4a4a5a');
});
S3('steamer', 76, 30, 2, (g, f) => { g.R(2, 18, 72, 7, C.white); g.R(0, 17, 76, 2, '#e0e0e8'); g.R(4, 25, 68, 2, '#2a4a8a'); g.R(10, 9, 50, 9, '#f4f1e8'); for (let x = 13; x < 58; x += 6) g.R(x, 11, 4, 4, '#3a5a8a'); g.R(24, 3, 26, 6, '#e8e8f0'); g.R(46, 0, 5, 9, '#c0202a'); if (f) { g.P(48, -1, 'rgba(255,255,255,.6)'); g.txt(54, 1, 'TUUT', C.white); } HV.crowd(g, 26, -6, 20, 3, f); });
// S14 church tower ruin and the blue glowing octagon (silhouettes only)
S3('kwg', 96, 116, 2, (g, f) => {
  g.R(10, 30, 30, 86, '#4a4650'); g.R(14, 18, 22, 12, '#4a4650'); g.R(16, 10, 6, 8, '#4a4650'); g.R(26, 14, 8, 4, '#4a4650'); g.R(22, 6, 3, 4, '#4a4650');
  for (let y = 34; y < 110; y += 14) HV.arch(g, 25, y, 4, 10, '#2a2830'); g.R(10, 30, 2, 86, '#5a5660');
  g.R(50, 50, 40, 66, '#1a2a6a'); for (let r = 0; r < 10; r++) for (let c = 0; c < 6; c++) g.R(52 + c * 6, 52 + r * 6, 5, 5, f ? '#3a7aff' : '#2a5ad0'); g.R(48, 46, 44, 4, '#2a2a3a'); g.R(46, 50, 4, 66, '#2a3a8a'); g.R(90, 50, 4, 66, '#2a3a8a');
  if (f) g.R(44, 44, 52, 72, 'rgba(58,122,255,.12)');
});
// S15 blue-white tiled Jugendstil gateway; brick viaduct arches with S-Bahn
S3('tileArch', 80, 84, 1, g => {
  g.R(0, 6, 80, 78, '#d8d4cc'); for (let y = 8; y < 60; y += 4) for (let x = (y / 4 % 2) * 4; x < 80; x += 8) g.R(x, y, 4, 4, '#2a5ab0'); for (let y = 8; y < 60; y += 8) g.R(0, y, 80, 1, '#f4f4f8');
  g.R(0, 0, 80, 6, '#1a3a8a'); g.R(4, 2, 72, 1, '#c9a640'); HV.arch(g, 40, 50, 18, 34, '#3a2a20'); HV.arch(g, 40, 54, 15, 30, C.warm); g.R(25, 62, 30, 22, 'rgba(0,0,0,.25)'); HV.wins(g, 6, 14, 2, 3, 58, 12, 8, 6, 'ta', '#ffe6b0', '#1a1a3a');
});
S3('brickArches', 90, 64, 2, (g, f) => {
  const o = f * 12; for (let i = -1; i < 3; i++) { const x = i * 46 + o; g.R(x, 0, 42, 13, '#a8323a'); g.R(x, 0, 42, 6, '#d89a2a'); for (let w = 0; w < 4; w++) g.R(x + 3 + w * 10, 2, 6, 3, C.warm2); }
  g.R(0, 13, 90, 3, '#3a3a48'); HV.brick(g, 0, 16, 90, 48, '#8c3a2a'); for (let i = 0; i < 3; i++) { HV.arch(g, 15 + i * 30, 28, 11, 36, '#2a1410'); HV.arch(g, 15 + i * 30, 32, 8, 32, i === 1 ? C.warm : '#5a3020'); }
});
// S16 hill with a swing; amphitheatre with a singer
S3('swingHill', 110, 56, 2, (g, f) => { for (let x = 0; x < 110; x++) { const h = Math.round(Math.sin(x / 110 * Math.PI) * 34); g.R(x, 56 - h, 1, h, (x % 6) < 3 ? '#8a7a4a' : '#7a6a40'); } g.R(46, 8, 2, 16, '#3a3a3a'); g.R(64, 8, 2, 16, '#3a3a3a'); g.R(46, 8, 20, 2, '#3a3a3a'); const sx = f ? 50 : 58; g.line(56, 10, sx, 20, '#8a8a8a'); g.R(sx - 2, 20, 5, 2, C.wood); HV.person(g, sx - 2, 12, '#cc79a7', f); HV.crowd(g, 20, 38, 70, 6, f); });
S3('amphi', 96, 40, 2, (g, f) => { for (let r = 0; r < 5; r++) g.R(r * 6, 10 + r * 6, 96 - r * 12, 4, '#a8a090'); HV.crowd(g, 4, 2, 88, 12, f); HV.crowd(g, 14, 14, 70, 9, f + 1); g.R(40, 34, 16, 6, '#6a6a6a'); drawChar(g, 42, 34, { pose: f ? 'cheer' : 'wave', dept: 'GR', seed: 5, still: false }, f * 28); g.R(52, 24, 1, 10, C.grey2); });
// S17 steel dome of the elevated station in rainbow light
S3('rainbowDome', 100, 92, 2, (g, f) => {
  const RB = ['#e8403a', '#f08a2a', '#f0e442', '#3ad17f', '#2a8af0', '#8a4ad0'];
  g.R(0, 60, 100, 8, '#4a5a6a'); g.R(0, 60, 100, 1, '#7a8a9a'); for (const x of [6, 46, 86]) g.R(x, 68, 8, 24, '#3a4a5a');
  for (let dy = 0; dy < 36; dy++) { const hw = Math.round(Math.sqrt(1600 - (dy + 4) * (dy + 4)) * 1.1); g.R(50 - hw, 60 - dy, hw * 2, 1, RB[(Math.floor(dy / 6) + f) % 6]); }
  for (let x = 10; x < 92; x += 8) g.R(x, 24, 1, 36, 'rgba(20,20,40,.5)'); for (let y = 30; y < 60; y += 8) g.R(6, y, 88, 1, 'rgba(20,20,40,.4)'); g.R(46, 18, 8, 6, '#3a4a5a');
});
S3('pflag', 12, 34, 2, (g, f) => { g.R(1, 0, 1, 34, C.grey3); ['#e8403a', '#f08a2a', '#f0e442', '#3ad17f', '#2a8af0', '#8a4ad0'].forEach((c, i) => g.R(2, 1 + i * 2 + ((i + f) % 2 ? 0 : 0), 9 - ((i + f) % 2), 2, c)); });
// S18 staggered glass high-rise above the rail field
S3('stepTower', 56, 124, 2, (g, f) => { [[0, 70, 56], [8, 40, 40], [16, 10, 26]].forEach(([x, y, w], i) => { g.R(x, y, w, 124 - y, ['#1a3a5a', '#22486e', '#2a5680'][i]); for (let yy = y + 2; yy < 124; yy += 4) g.R(x + 1, yy, w - 2, 1, 'rgba(154,223,255,.3)'); }); for (let i = 0; i < 20; i++) g.R(2 + (i * 11) % 50, 14 + (i * 17) % 104, 3, 2, (i + f) % 4 ? C.warm2 : '#9adfff'); g.R(28, 4, 1, 6, C.grey3); g.P(28, 3, f ? '#ff3344' : '#5a1020'); });
S3('trainLow', 100, 14, 2, (g, f) => { g.R(0, 2, 96, 10, '#a8323a'); g.R(0, 2, 96, 4, '#d89a2a'); for (let w = 0; w < 9; w++) g.R(3 + w * 10, 4, 6, 3, C.warm2); g.R(96, 4, 4, 8, '#7a2228'); g.R(0, 12, 100, 2, C.ink); });
// S19 curved concrete slab behind the round square
S3('nkzSlab', 150, 60, 1, g => { for (let x = 0; x < 150; x++) { const top = 6 + Math.round(Math.pow((x - 75) / 75, 2) * 10); g.R(x, top, 1, 60 - top, (x % 10) < 1 ? '#6a6a70' : '#8a8a90'); for (let y = top + 3; y < 54; y += 6) g.P(x, y, (hsh('nk', x, y) % 5) ? '#4a4a52' : C.warm); } g.R(0, 52, 150, 8, '#5a5a62'); for (let x = 4; x < 150; x += 14) g.R(x, 53, 8, 7, (x / 14) % 2 ? C.warm : '#f0e442'); });
// S20 TU main building with its slab tower
S3('tuMain', 130, 70, 1, g => { g.R(0, 30, 130, 40, '#c8c0b0'); HV.wins(g, 3, 34, 16, 4, 8, 8, 5, 5, 'tu', '#ffe6b0', '#4a4a5a'); g.R(0, 28, 130, 2, '#a8a090'); g.R(50, 0, 30, 30, '#d8d0c0'); HV.wins(g, 53, 3, 4, 6, 7, 4, 5, 2, 'tut', '#9adfff', '#5a5a6a'); g.R(56, 52, 18, 18, '#4a4a5a'); g.R(54, 50, 22, 2, '#3ad17f'); });
// S21 Trudelturm egg, colourful lamella facades, wind tunnel tube
S3('trudelturm', 52, 74, 1, g => { g.R(8, 60, 36, 14, '#c8ccd0'); g.R(14, 48, 4, 12, '#b8bcc0'); g.R(34, 48, 4, 12, '#b8bcc0'); for (let dy = -24; dy <= 24; dy++) { const hw = Math.round(Math.sqrt(1 - Math.pow(dy / 25, 2)) * (dy < 0 ? 18 : 20)); g.R(26 - hw, 26 + dy, hw * 2, 1, dy < -10 ? '#f8f8fa' : dy < 10 ? '#eceef2' : '#d8dce2'); } g.R(16, 22, 8, 3, '#9aa0aa'); g.R(30, 30, 6, 2, '#9aa0aa'); g.R(20, 16, 2, 2, '#b8bcc4'); });
S3('lamella', 90, 64, 2, (g, f) => { g.R(0, 8, 90, 56, '#e8ecf0'); g.R(0, 4, 90, 4, '#c8ccd0'); const cols = ['#e8735a', '#f0e442', '#3ad17f', '#02c3de', '#cc79a7', '#e69f00']; for (let x = 2; x < 88; x += 3) g.R(x, 10, 2, 46, cols[(Math.floor(x / 9) + f) % 6]); g.R(30, 56, 30, 8, '#4a4a5a'); });
// S22 gasometer lattice with glass core
S3('gasometer', 80, 118, 2, (g, f) => { g.R(20, 30, 40, 88, f ? '#7ad0d0' : '#4a8a9a'); for (let y = 32; y < 118; y += 8) g.R(20, y, 40, 1, f ? '#bff6ff' : '#6aa0aa'); for (let x = 4; x <= 76; x += 6) { const s = Math.abs(x - 40) / 36; g.R(x, 4, 1, 114, s > 0.9 ? '#5a5a6a' : '#4a4a5a'); } for (let y = 4; y < 118; y += 14) { g.R(4, y, 73, 2, '#4a4a5a'); } for (let y = 4; y < 104; y += 14) for (let x = 4; x < 76; x += 12) { g.line(x, y, x + 6, y + 14, '#3a3a4a'); g.line(x + 6, y, x, y + 14, '#3a3a4a'); } if (f) g.R(0, 0, 80, 118, 'rgba(122,208,208,.08)'); });
// S23 hexagonal terminal with tower and crane
S3('hexTerminal', 130, 70, 1, g => { g.R(10, 40, 110, 30, '#8a8e98'); g.R(0, 46, 10, 24, '#7a7e88'); g.R(120, 46, 10, 24, '#7a7e88'); g.R(10, 38, 110, 3, '#c8ccd8'); HV.wins(g, 14, 46, 13, 2, 8, 10, 6, 6, 'hx', '#9adfff', '#3a3e48'); for (let x = 34; x < 96; x += 2) g.P(x, 38 - Math.round(Math.sin((x - 34) / 62 * Math.PI) * 4), '#c8ccd8'); g.R(96, 4, 8, 36, '#9a9ea8'); g.R(92, 0, 16, 8, '#2a3a5a'); g.R(93, 1, 14, 4, '#9adfff'); g.R(20, 4, 2, 36, '#e69f00'); g.R(6, 4, 40, 2, '#e69f00'); g.R(6, 6, 1, 12, '#8a8a8a'); });
// S24 rusty viaduct (pillar slice) + brick works tower
SDEF.viaR = () => mkSprite('viaR', 28, 62, 1, g => { const r = '#8a4a2a', rd = '#6a3a1a', rl = '#aa6a3a'; g.R(0, 16, 28, 6, r); g.R(0, 16, 28, 1, rl); for (let x = 1; x < 28; x += 3) g.P(x, 19, rd); g.R(0, 14, 28, 1, C.grey2); g.R(9, 22, 6, 40, r); g.R(9, 22, 1, 40, rl); g.R(7, 58, 10, 4, rd); for (let i = 0; i < 6; i++) { g.P(15 + i, 22 + i, rd); g.P(8 - i, 22 + i, rd); } g.P(11, 30, '#c87a3a'); g.P(12, 44, '#c87a3a'); });
S3('werkturm', 40, 124, 1, g => { HV.brick(g, 6, 20, 28, 104, '#9a4a30'); g.R(4, 16, 32, 5, '#7a3a24'); g.R(10, 4, 20, 12, '#9a4a30'); g.tri(20, -4, 8, '#5a3a3a'); g.circ(20, 30, 5, '#e8e0d0', true); g.R(20, 27, 1, 3, C.ink); g.R(20, 30, 3, 1, C.ink); HV.wins(g, 12, 44, 2, 6, 10, 12, 6, 8, 'wt', C.warm, '#2a1a10'); });
S3('rohbau', 60, 96, 1, g => { for (let r = 0; r < 6; r++) { g.R(0, 90 - r * 16, 60, 3, '#c8c0b0'); for (let x = 2; x < 60; x += 12) g.R(x, 76 - r * 16, 3, 14, '#c8a070'); } g.R(0, 0, 60, 10, 'rgba(200,192,176,.4)'); g.R(54, 0, 2, 96, '#e69f00'); });
// S25 Funkturm close (lattice)
S3('funkNear', 64, 134, 1, g => { const x = 32; for (let y = 20; y < 134; y++) { const w = Math.round(2 + (y - 20) / 4.2); g.P(x - w, y, '#8a8e9a'); g.P(x + w, y, '#8a8e9a'); if (y % 6 === 0) { g.R(x - w, y, w * 2 + 1, 1, '#7a7e8a'); g.line(x - w, y, x + w - 1, y + 6, '#6a6e7a'); } } g.R(x - 10, 64, 21, 4, '#9a9eaa'); g.R(x - 9, 60, 19, 4, C.warm2); g.R(x - 4, 24, 9, 3, '#9a9eaa'); g.R(x, 0, 1, 20, '#8a8e9a'); g.P(x, 0, '#ff3344'); });
S3('avusSign', 60, 46, 1, g => { g.R(10, 26, 2, 20, C.grey2); g.R(48, 26, 2, 20, C.grey2); g.R(0, 0, 60, 28, '#1f4fb0'); g.O(1, 1, 58, 26, C.white); g.txt(6, 5, 'CITY WEST', C.white); g.txt(6, 13, 'NORD 2', C.white); g.spr(46, 6, ARROW_PX.UR, { X: C.white }); g.R(6, 21, 20, 4, C.white); g.txt(8, 21, 'A115', '#1f4fb0'); });
// S26 thatched, half-timbered U-Bahn station
S3('thatchStation', 90, 64, 1, g => { g.R(4, 30, 82, 34, '#ece6d6'); for (let x = 4; x < 86; x += 10) g.R(x, 30, 2, 34, '#3a2a1a'); g.R(4, 30, 82, 2, '#3a2a1a'); g.R(4, 46, 82, 2, '#3a2a1a'); for (let i = 0; i < 8; i++) g.line(4 + i * 10, 46, 14 + i * 10, 32, '#3a2a1a'); for (let r = 0; r < 26; r++) g.R(45 - (r * 1.9) - 2, 4 + r, Math.round(r * 3.8) + 4, 1, (r % 3) ? '#9a7a3a' : '#b8944a'); g.R(36, 50, 18, 14, '#5a3a20'); g.R(60, 36, 10, 9, '#1f4fb0'); g.O(60, 36, 10, 9, C.white); g.txt(63, 38, 'U', C.white); HV.wins(g, 12, 50, 2, 1, 12, 0, 6, 6, 'th', C.warm); });
S3('corten', 70, 56, 1, g => { g.R(0, 4, 70, 52, '#8a4a2a'); for (let x = 2; x < 70; x += 4) g.R(x, 6, 1, 48, '#6a3a1a'); for (let i = 0; i < 12; i++) g.R(4 + (i * 13) % 60, 10 + (i * 7) % 36, 3, 6, C.warm); g.R(0, 0, 70, 4, '#5a3a2a'); });
S3('laser', 220, 80, 2, (g, f) => { for (let x = 0; x < 220; x++) { const y = 78 - Math.round(x * (f ? 0.34 : 0.3)); g.P(x, y, f ? '#3ad17f' : '#f04ad0'); g.P(x, y + 1, 'rgba(255,255,255,.4)'); } });
// S27 tall brick tower over an industrial row
S3('brickTowerTall', 34, 130, 1, g => { HV.brick(g, 6, 16, 22, 114, '#8a3a24'); g.R(4, 12, 26, 5, '#6a2a18'); g.R(8, 2, 18, 10, '#8a3a24'); for (let x = 8; x < 26; x += 4) g.R(x, 0, 2, 3, '#8a3a24'); g.circ(17, 24, 4, '#e8e0d0', true); for (let y = 36; y < 126; y += 12) g.R(14, y, 6, 8, '#2a1a10'); });
S3('industryRow', 110, 56, 1, g => { HV.brick(g, 0, 10, 110, 46, '#8a3a24'); for (let i = 0; i < 4; i++) { g.tri(14 + i * 27, 0, 10, '#7a3020'); HV.arch(g, 14 + i * 27, 18, 9, 22, '#2a3a4a'); for (let y = 20; y < 40; y += 4) g.R(5 + i * 27, y, 18, 1, '#5a6a7a'); } g.R(0, 50, 110, 6, '#5a2a1a'); });
// S28 radomes on the wooded hill
S3('radomes', 120, 90, 1, g => { for (let x = 0; x < 120; x++) { const h = Math.round(Math.sin(x / 120 * Math.PI) * 40) + 10; g.R(x, 90 - h, 1, h, (x % 5) < 2 ? '#2a5a2a' : '#1f4a24'); } g.R(50, 26, 22, 36, '#c8ccd0'); HV.wins(g, 52, 30, 3, 5, 7, 6, 4, 3, 'rd', '#3a3e48', '#8a8e98'); [[61, 20, 12], [30, 40, 9], [92, 40, 9], [74, 28, 7]].forEach(([x, y, r]) => { g.R(x - 2, y + r - 2, 4, 14, '#b8bcc0'); g.circ(x, y, r, '#f4f6fa', true); g.R(x - r, y, r * 2, 1, '#d8dce4'); }); });
// S29 kite bunch + wind skater
S3('kiteBunch', 70, 90, 2, (g, f) => { [[10, 6, '#e8735a'], [34, 0, '#02c3de'], [56, 10, '#f0e442'], [24, 22, '#cc79a7']].forEach(([x, y, c], i) => { const o = (f + i) % 2; for (let j = 0; j < 5; j++) g.R(x - j + o, y + j, j * 2 + 1, 1, c); for (let j = 0; j < 4; j++) g.R(x - (3 - j) + o, y + 5 + j, (3 - j) * 2 + 1, 1, shade(c, -0.25)); g.line(x + o, y + 9, 35, 88, 'rgba(255,255,255,.35)'); }); HV.crowd(g, 26, 80, 20, 3, f); });
S3('windskater', 26, 34, 2, (g, f) => { g.tri(12, 0, 22, f ? '#e8735a' : '#f0a020'); g.R(12, 0, 1, 22, '#3a3a3a'); HV.person(g, 13, 18, '#02c3de', f); g.R(8, 30, 14, 2, '#3a3a3a'); g.P(9, 32, C.ink); g.P(20, 32, C.ink); });
// S30 arched canal bridge full of people, house boat
S3('archBridge', 230, 92, 2, (g, f) => { g.R(0, 0, 230, 16, '#9a5a3a'); g.R(0, 0, 230, 2, '#c08a6a'); for (let x = 4; x < 230; x += 6) g.R(x, 2, 2, 6, '#7a3a2a'); HV.crowd(g, 20, -8, 190, 26, f); for (const x of [0, 196]) HV.brick(g, x, 16, 34, 76, '#9a5a3a'); for (let x = 34; x < 196; x++) { const d = (x - 115) / 81; g.R(x, 16, 1, Math.round(16 * (1 - d * d)), '#9a5a3a'); } });
S3('houseboat', 64, 30, 2, (g, f) => { g.R(0, 20, 64, 8, '#3a5a7a'); g.R(0, 20, 64, 2, '#5a7a9a'); g.R(6, 6, 46, 14, '#c8a070'); for (let x = 6; x < 52; x += 4) g.R(x, 6, 1, 14, '#a88050'); g.R(4, 2, 50, 4, '#5a3a2a'); HV.wins(g, 10, 9, 4, 1, 11, 0, 6, 6, 'hb', C.warm); g.R(54, 10, 6, 10, '#3a8a3a'); g.R(0, 28, 64, 2, f ? 'rgba(255,207,122,.3)' : 'rgba(255,207,122,.15)'); });
// S31 wooden jetty into the lake, SUP
S3('jetty', 80, 30, 2, (g, f) => { g.R(0, 18, 80, 5, '#a8804a'); for (let x = 0; x < 80; x += 4) g.R(x, 18, 1, 5, '#7a5a30'); for (let x = 4; x < 80; x += 14) g.R(x, 23, 2, 7, '#5a3a20'); drawChar(g, 70, 18 - (f ? 8 : 0), { pose: f ? 'cheer' : 'idle', color: '#e8735a', seed: 2, still: true }, 0); if (f) { g.R(64, 24, 14, 2, 'rgba(255,255,255,.5)'); } HV.person(g, 20, 9, '#3a8ab0', 0); HV.person(g, 30, 9, '#e8c040', 1); });
S3('sup', 26, 18, 2, (g, f) => { g.R(0, 14, 26, 3, '#f0e442'); HV.person(g, 11, 4, '#02c3de', f); g.line(9 + f, 2, 4 + f, 16, '#3a3a3a'); g.R(0, 17, 26, 1, 'rgba(255,255,255,.4)'); });
// S33 brick market hall with string lights and queues
S3('marketHall', 116, 76, 2, (g, f) => { HV.brick(g, 0, 14, 116, 62, '#a84a30'); g.tri(58, 0, 16, '#a84a30'); g.R(0, 12, 116, 3, '#c8784a'); for (let i = 0; i < 5; i++) { HV.arch(g, 12 + i * 23, 24, 8, 22, '#2a1a10'); HV.arch(g, 12 + i * 23, 26, 6, 20, i === 2 ? '#2a1a10' : C.warm); } HV.arch(g, 58, 50, 10, 26, C.warm2); HV.lights(g, 0, 116, 48, 4, f); HV.crowd(g, 6, 64, 40, 6, f); HV.crowd(g, 74, 64, 38, 5, f + 1); });
// S34 market umbrellas under lindens
S3('umbrellas', 96, 44, 2, (g, f) => { [[14, '#e8f0f0'], [40, '#3a6a8a'], [66, '#e8f0f0'], [88, '#c0602a']].forEach(([x, c], i) => { g.R(x, 10, 1, 24, C.grey2); for (let r = 0; r < 8; r++) g.R(x - r * 1.6, 2 + r, r * 3.2 + 1, 1, r % 3 ? c : shade(c, -0.2)); g.R(x - 10, 26, 20, 3, C.wood3); for (let j = 0; j < 5; j++) g.R(x - 9 + j * 4, 22 + (j % 2), 3, 4, ['#14142b', '#e8c040', '#cc79a7', '#f4f1e8', '#3a8a3a'][(j + i) % 5]); }); HV.crowd(g, 4, 30, 88, 8, f); });
// S35 pastel Plattenbau slab + cable car pylon
S3('platteColor', 86, 120, 1, g => { g.R(0, 6, 86, 114, '#e8d8c8'); const bands = ['#f0a0b0', '#a0c8e8', '#f0d080', '#a8d8a8']; for (let r = 0; r < 12; r++) { g.R(0, 8 + r * 9, 86, 2, bands[r % 4]); HV.wins(g, 3, 11 + r * 9, 10, 1, 8, 0, 5, 4, 'pc' + r, C.warm, '#5a5a6a'); } g.R(0, 0, 86, 6, '#c8b8a8'); g.R(30, 108, 26, 12, '#5a5a6a'); });
S3('pylon', 34, 124, 1, g => { g.line(17, 8, 4, 124, '#c8ccd8'); g.line(17, 8, 30, 124, '#c8ccd8'); for (let y = 20; y < 124; y += 12) { const w = (y - 8) / 116 * 13; g.R(17 - w, y, w * 2, 1, '#a8acb8'); } g.R(5, 4, 24, 5, '#e8ecf4'); g.R(3, 6, 2, 3, C.grey2); g.R(29, 6, 2, 3, C.grey2); });
S3('laubeSmall', 34, 30, 2, (g, f) => { g.R(4, 12, 26, 16, '#c87a4a'); g.tri(17, 2, 11, '#8a3a2a'); g.R(12, 18, 7, 10, '#5a3a20'); g.R(21, 16, 6, 5, C.warm2); g.R(30, 0, 1, 28, C.grey3); g.R(31, 1, 3 + f, 4, ['#e8735a', '#3ad17f'][f]); g.R(0, 26, 34, 4, '#3a6a2a'); });
// S36 café sign (own words), pastel Altbau palettes exist in altbau()
S3('nolaptop', 40, 30, 1, g => { g.R(18, 16, 3, 14, C.wood2); g.R(0, 0, 40, 17, '#1a1a1a'); g.O(0, 0, 40, 17, C.wood2); g.txt(3, 2, 'NO LAPTOP', C.white); g.txt(3, 9, 'WEEKENDS', '#f0e442'); });
// S37 corner café full of laptops
S3('cornerCafe', 96, 90, 2, (g, f) => { const c = mkCanvas(96, 72); altbau(makeG(c.getContext('2d')), 7, 96, 3, 'none'); g.ctx.drawImage(c, 0, 0, 96, 72); g.R(0, 64, 96, 26, '#2a3a4a'); g.R(2, 66, 92, 20, '#ffe6b0'); for (let x = 2; x < 94; x += 23) g.R(x, 66, 1, 20, '#2a3a4a'); for (let i = 0; i < 6; i++) { const x = 6 + i * 15; g.R(x, 72, 5, 4, HAIR[i % 8]); g.R(x - 1, 76, 7, 6, ['#3a4a6a', '#6a3a4a', '#3a6a5a'][i % 3]); g.R(x + 6, 76, 6, 4, C.grey3); g.R(x + 7, 77, 4, 2, (i + f) % 3 ? C.cyan : '#bff6ff'); } g.R(0, 62, 96, 3, '#02c3de'); g.txt(30, 57, 'CAFE 8 AM', '#02c3de'); });
// S38 brick brewery with glass top and a roll door
S3('brewGlass', 104, 100, 2, (g, f) => { g.R(10, 0, 84, 26, '#7ab0d0'); for (let x = 10; x < 94; x += 7) g.R(x, 0, 1, 26, '#4a7090'); for (let y = 4; y < 26; y += 7) g.R(10, y, 84, 1, '#4a7090'); for (let i = 0; i < 6; i++) g.R(14 + i * 13, 8 + (i % 2) * 7, 6, 4, C.warm2); HV.brick(g, 0, 26, 104, 74, '#8a3a24'); HV.wins(g, 6, 34, 7, 3, 14, 14, 8, 9, 'bw', C.warm, '#2a1a10'); for (let i = 0; i < 7; i++) HV.arch(g, 10 + i * 14, 32, 4, 2, '#b8643a'); g.R(34, 76, 36, 24, '#3a3a40'); if (f) { g.R(34, 76, 36, 14, '#3a3a40'); g.R(36, 90, 32, 10, C.warm); HV.crowd(g, 37, 90, 28, 4, f); } else for (let y = 77; y < 100; y += 2) g.R(34, y, 36, 1, '#5a5a62'); });
// S40 Savignyplatz viaduct arches with restaurants and S-Bahn on top
S3('viaArches', 100, 70, 2, (g, f) => { const o = f * 14; for (let i = -1; i < 3; i++) { const x = i * 50 + o; g.R(x, 0, 46, 13, '#a8323a'); g.R(x, 0, 46, 6, '#d89a2a'); for (let w = 0; w < 4; w++) g.R(x + 3 + w * 11, 2, 7, 3, C.warm2); } g.R(0, 13, 100, 3, '#3a3a48'); HV.brick(g, 0, 16, 100, 54, '#9a5a3a'); for (let i = 0; i < 3; i++) { HV.arch(g, 17 + i * 33, 26, 13, 44, '#2a1410'); HV.arch(g, 17 + i * 33, 30, 11, 40, C.warm); HV.crowd(g, 8 + i * 33, 56, 18, 3, f + i); g.R(6 + i * 33, 28, 22, 3, ['#c0202a', '#2a6a3a', '#1f4fb0'][i]); } });
// S41 sailboats on the Havel, villa
S3('sailboat', 30, 46, 2, (g, f) => { g.R(14, 2, 1, 36, '#8a8a8a'); g.tri(14, 2, 0, C.white); for (let r = 0; r < 32; r++) { g.R(15, 4 + r, Math.round(r * 0.45) + 1, 1, '#f8f8fa'); g.R(13 - Math.round(r * 0.25), 10 + r * 0.8, Math.round(r * 0.25), 1, '#e0e4ea'); } g.R(2 + f, 38, 26, 4, '#f4f4f8'); g.R(4 + f, 42, 22, 2, '#2a4a8a'); });
S3('villa', 80, 60, 1, g => { g.R(4, 20, 72, 40, '#e8e0d0'); g.tri(40, 0, 20, '#8a3a2a'); g.R(0, 18, 80, 3, '#7a2a1a'); HV.wins(g, 10, 26, 6, 2, 11, 14, 6, 8, 'vl', C.warm, '#3a4a5a'); g.R(34, 44, 12, 16, '#5a3a2a'); g.R(56, 12, 4, 8, '#8a6a5a'); });
// S42 parking-deck ramp and roof bar
S3('roofBar', 110, 50, 2, (g, f) => { g.R(0, 30, 110, 20, '#6a6a72'); g.R(0, 30, 110, 2, '#9a9aa2'); g.R(10, 12, 40, 18, '#2a2a3a'); g.R(12, 14, 36, 8, C.warm); g.txt(16, 15, 'BAR', '#14142b'); HV.lights(g, 0, 110, 4, 6, f); HV.crowd(g, 56, 22, 50, 6, f); g.R(60, 26, 40, 2, C.wood3); });
S3('rampSign', 40, 40, 1, g => { g.R(18, 16, 3, 24, C.grey2); g.R(0, 0, 40, 18, '#1f4fb0'); g.O(0, 0, 40, 18, C.white); g.txt(4, 3, 'P', C.white); g.txt(12, 3, 'DECK 7', C.white); g.spr(17, 9, ARROW_PX.U, { X: C.white }); });
// S43 Moabit market hall (round-arch windows, central gable)
S3('hallMoabit', 120, 70, 1, g => { HV.brick(g, 0, 18, 120, 52, '#b8603a'); g.R(40, 4, 40, 16, '#b8603a'); g.tri(60, -6, 12, '#a8502a'); g.R(0, 16, 120, 3, '#d8905a'); for (let i = 0; i < 7; i++) { const x = 9 + i * 17; if (i === 3) continue; g.circ(x, 30, 6, '#e8d8a0', true); g.circ(x, 30, 4, C.warm, true); g.R(x - 1, 26, 2, 8, '#a8502a'); } HV.arch(g, 60, 36, 12, 34, '#3a2010'); HV.arch(g, 60, 40, 9, 30, C.warm2); g.circ(60, 12, 4, '#e8e0d0', true); });
// S44 green octagonal pavilion, water pump
S3('achteck', 34, 46, 1, g => { g.R(4, 10, 26, 30, '#2a6a4a'); for (let x = 6; x < 30; x += 4) g.R(x, 12, 1, 26, '#1a4a32'); g.R(2, 6, 30, 4, '#3a7a5a'); g.R(6, 2, 22, 4, '#2a6a4a'); g.R(15, -1, 4, 3, '#3a7a5a'); for (let x = 6; x < 30; x += 4) g.R(x, 14, 2, 4, '#9ad0b0'); g.R(2, 40, 30, 6, '#1a4a32'); });
S3('pump', 14, 32, 1, g => { g.R(4, 6, 6, 26, '#2a5a3a'); g.R(3, 4, 8, 3, '#3a7a5a'); g.R(5, 0, 4, 4, '#2a5a3a'); g.line(9, 8, 14, 2, '#2a5a3a'); g.R(0, 12, 4, 2, '#2a5a3a'); g.R(3, 30, 8, 2, '#1a3a2a'); });
// S45 Panke bridge railing + atelier courtyard
S3('atelier', 90, 70, 2, (g, f) => { HV.brick(g, 0, 10, 90, 60, '#9a4a30'); g.R(0, 8, 90, 3, '#7a3a24'); HV.wins(g, 6, 16, 6, 2, 14, 16, 8, 10, 'at', '#e8f0ff', '#2a2a3a'); g.R(28, 48, 34, 22, '#3a2a1a'); if (f) { g.R(30, 50, 30, 20, C.warm); g.R(36, 54, 8, 10, '#e8735a'); g.R(48, 52, 8, 12, '#02c3de'); } HV.person(g, 22, 58, '#cc79a7', f); });
S3('ringBridge', 230, 120, 2, (g, f) => { const o = f * 10; for (let i = -1; i < 4; i++) { const x = i * 66 + o; g.R(x, 2, 62, 14, '#a8323a'); g.R(x, 2, 62, 6, '#d89a2a'); for (let w = 0; w < 6; w++) g.R(x + 3 + w * 10, 4, 6, 3, C.warm2); } g.R(0, 16, 230, 3, '#2a2a38'); g.R(0, 19, 230, 12, '#4a4a5a'); for (let x = 0; x < 230; x += 10) g.line(x, 19, x + 10, 31, '#3a3a48'); g.R(0, 31, 230, 2, '#2a2a38'); for (const x of [0, 212]) { g.R(x, 33, 18, 87, '#5a5a6a'); g.R(x, 33, 2, 87, '#7a7a8a'); } });
// S46 shop row with neon signs (Latin words + own pseudo-script ornaments)
S3('neonShops', 100, 60, 2, (g, f) => { g.R(0, 0, 100, 60, '#3a3440'); HV.wins(g, 4, 4, 9, 2, 11, 9, 6, 6, 'ns', C.warm, '#1a1620'); const S = [['SAFT', '#3ad17f'], ['SUESS', '#f0a630'], ['GRILL', '#e8403a']]; S.forEach(([w, c], i) => { const x = 2 + i * 33; g.R(x, 24, 31, 16, '#14141c'); g.O(x, 24, 31, 16, f ? c : shade(c, -0.4)); g.txt(x + 3, 26, w, c); for (let j = 0; j < 7; j++) { g.R(x + 3 + j * 4, 34 + (j % 2), 3, 1, c); g.P(x + 4 + j * 4, 33, c); } g.R(x, 42, 31, 18, C.warm); g.R(x + 4, 46, 10, 8, ['#c08040', '#e8c070', '#c05040'][i]); }); });
// S47 Plattenbau next to an Altbau in one view, neon bar
S3('platteAltbau', 120, 110, 1, g => { g.ctx.drawImage(getSprite('platte0').c[0], 0, 0, 64, 110); const c = mkCanvas(56, 82); altbau(makeG(c.getContext('2d')), 2, 56, 3, 'shop'); g.ctx.drawImage(c, 64, 28, 56, 82); HV.snowcap(g, 64, 28, 56); HV.snowcap(g, 0, 0, 64); });
S3('neonBar', 46, 34, 2, (g, f) => { g.R(0, 10, 46, 24, '#1a1a2a'); g.R(2, 0, 42, 10, '#14141c'); g.O(2, 0, 42, 10, f ? '#02c3de' : '#0a5a6a'); g.txt(6, 3, 'BAR 24', f ? '#02c3de' : '#0a7f90'); g.R(4, 14, 16, 14, '#cc79a7'); g.R(26, 14, 14, 20, '#2a1a2a'); HV.snowcap(g, 0, 8, 46); });
// S48 round fortress tower behind a moat wall
S3('zitadelle', 70, 110, 1, g => { g.R(0, 76, 70, 34, '#8a8078'); for (let y = 78; y < 110; y += 5) g.R(0, y, 70, 1, '#6a6258'); g.R(14, 14, 42, 66, '#b8a890'); for (let x = 16; x < 56; x += 6) g.R(x, 14, 2, 66, '#a8987e'); for (let y = 20; y < 80; y += 8) g.R(14, y, 42, 1, '#a08e74'); for (let x = 12; x < 58; x += 6) g.R(x, 6, 4, 8, '#b8a890'); g.R(12, 12, 46, 3, '#9a8a70'); g.R(30, 30, 6, 10, '#2a2a2a'); HV.snowcap(g, 12, 4, 46); HV.snowcap(g, 0, 74, 70); });
S3('oldHouse', 40, 54, 1, g => { g.R(2, 20, 36, 34, '#e0c8a0'); g.tri(20, 2, 18, '#8a3a2a'); HV.wins(g, 6, 26, 4, 2, 8, 12, 5, 7, 'oh', C.warm, '#3a3a4a'); g.R(16, 42, 8, 12, '#5a3a20'); });
// S50 Köpenick brick town hall tower at the water
S3('rathausK', 90, 120, 1, g => { HV.brick(g, 0, 50, 90, 70, '#a84a30'); for (let x = 0; x < 90; x += 10) g.tri(x + 5, 42, 8, '#a84a30'); HV.wins(g, 6, 58, 8, 4, 11, 14, 6, 9, 'rk', C.warm, '#2a1a10'); HV.brick(g, 34, 10, 22, 50, '#b85a3a'); g.tri(45, -6, 16, '#4a6a5a'); g.circ(45, 22, 5, '#e8e0d0', true); g.R(45, 19, 1, 3, C.ink); });
// S02 runway gate apron / terminal arc (on the field itself)
S3('terminalNear', 160, 50, 1, g => { for (let x = 0; x < 160; x++) { const top = 10 + Math.round(Math.pow((x - 80) / 80, 2) * 18); g.R(x, top, 1, 50 - top, '#8a8478'); if (x % 6 === 0) g.R(x, top + 4, 3, 30 - top / 2, '#ffe6b0'); } g.R(0, 46, 160, 4, '#6a6458'); g.R(70, 0, 20, 12, '#9a9488'); g.circ(80, 0, 6, '#e8e8ec', true); });
// transform gates (vehicle colours) and countdown posts
const VEH = {
  car: { n: 'CAR', c: '#02c3de' }, boat: { n: 'BOAT', c: '#2a8af0' }, ferry: { n: 'FERRY', c: '#1f6fd0' }, tram: { n: 'TRAM', c: '#f0c020' }, ubahn: { n: 'U-BAHN', c: '#f0c020' },
  bike: { n: 'BIKE', c: '#3ad17f' }, cargo: { n: 'CARGO BIKE', c: '#3ad17f' }, scooter: { n: 'SCOOTER', c: '#3ad17f' }, board: { n: 'LONGBOARD', c: '#e8735a' }, sports: { n: 'SPORTS CAR', c: '#e8403a' },
  gondola: { n: 'GONDOLA', c: '#cc79a7' }, float: { n: 'PARADE FLOAT', c: '#f0a630' },
};
const PICTO = {
  car: ['.XXXX..', 'XXXXXXX', 'X.XXX.X', '.......'], sports: ['..XXX..', 'XXXXXXX', 'XX...XX', '.......'], boat: ['...X...', '..XX...', 'XXXXXXX', '.XXXXX.'], ferry: ['.XXXXX.', '.X.X.X.', 'XXXXXXX', '.XXXXX.'],
  tram: ['...X...', 'XXXXXXX', 'X.X.X.X', 'XXXXXXX', '.X...X.'], ubahn: ['XXXXXXX', 'X.X.X.X', 'XXXXXXX', '.X...X.'], bike: ['...XX..', '..X.X..', 'XX.X.XX', 'XX...XX'],
  cargo: ['.....X.', 'XXX.X..', 'XXXX.XX', 'X.X..XX'], scooter: ['.....X.', '.....X.', '.....X.', 'XXXXXX.', 'X....X.'], board: ['.......', 'XXXXXXX', '.X...X.'],
  gondola: ['XXXXXXX', '...X...', '.XXXXX.', '.X.X.X.', '.XXXXX.'], float: ['X.X.X.X', 'XXXXXXX', 'XXXXXXX', '.X...X.'],
};
Object.keys(VEH).forEach(v => S3('tgate_' + v, 200, 112, 2, (g, f) => {
  const c = VEH[v].c; for (const x of [2, 190]) { g.R(x, 18, 8, 94, c); g.R(x, 18, 2, 94, shade(c, 0.4)); }
  g.R(0, 0, 200, 20, '#14142b'); g.O(0, 0, 200, 20, c); g.O(1, 1, 198, 18, f ? C.white : shade(c, -0.3));
  const name = (v === 'car' ? 'BACK TO THE CAR' : 'CHANGE: ' + VEH[v].n); g.txt(100 - Math.floor(tw(name) / 2) + 8, 8, name, C.white);
  g.spr(100 - Math.floor(tw(name) / 2) - 6, 7, PICTO[v], { X: c });
  for (let i = 0; i < 12; i++) g.R(12 + i * 15, 22, 8, 2, (i + f) % 2 ? c : C.white);
}));
['3', '2', '1'].forEach(n => S3('bake' + n, 12, 46, 1, g => { g.R(0, 0, 12, 40, C.white); g.O(0, 0, 12, 40, '#c8c8d0'); for (let i = 0; i < +n; i++) for (let j = 0; j < 6; j++) g.R(1 + j * 2 - 0, 6 + i * 11 + j, 2, 1, '#d9234a'); for (let i = 0; i < +n; i++) g.line(1, 10 + i * 11, 11, 4 + i * 11, '#d9234a'); g.R(5, 40, 2, 6, C.grey2); }));
S3('exitAhead', 70, 54, 1, g => { g.R(14, 34, 3, 20, C.grey2); g.R(53, 34, 3, 20, C.grey2); g.R(0, 0, 70, 36, '#123c8c'); g.O(1, 1, 68, 34, C.white); g.txt(10, 6, 'EXIT AHEAD', '#f0e442'); g.spr(31, 15, ARROW_PX.UR, { X: C.white }); g.txt(10, 26, 'CHOOSE NOW', C.white); });

// ---- S51 Rave the Planet, S17 CSD float (no slogans), helpers ----
S3('soundTruck', 70, 64, 2, (g, f) => {
  g.R(2, 30, 64, 22, '#1a1a22'); g.R(2, 30, 64, 2, '#ff4fa3'); g.R(56, 34, 12, 18, '#2a2a34'); g.R(58, 36, 8, 7, '#9adfff');
  for (const x of [6, 22, 38]) { g.R(x, 33, 14, 17, '#0e0e14'); g.circ(x + 7, 38, 4, '#3a3a48', true); g.circ(x + 7, 38, f ? 2 : 1, '#ff4fa3', true); g.circ(x + 7, 46, 2, '#3a3a48', true); }
  g.R(2, 52, 66, 4, '#2a2a34'); g.circ(12, 57, 5, C.ink, true); g.circ(56, 57, 5, C.ink, true); g.P(12, 57, C.grey); g.P(56, 57, C.grey);
  ['EV', 'GR', 'PA', 'PE', 'OD'].forEach((d, i) => drawChar(g, 2 + i * 12, 30 - (f && i % 2 ? 2 : 0), { pose: 'cheer', dept: d, seed: i + 1, still: false }, (f + i) * 28));
  for (let i = 0; i < 4; i++) g.line(34, 30, 6 + i * 20, 0, f ? (i % 2 ? '#3ad17f' : '#ff4fa3') : 'rgba(0,0,0,0)');
});
S3('csdFloat', 64, 46, 2, (g, f) => {
  const RB = ['#e8403a', '#f08a2a', '#f0e442', '#3ad17f', '#2a8af0', '#8a4ad0']; for (let i = 0; i < 6; i++) g.R(2, 24 + i * 2, 60, 2, RB[(i + f) % 6]);
  g.R(6, 38, 52, 4, '#2a2a3a'); g.circ(14, 42, 4, C.ink, true); g.circ(50, 42, 4, C.ink, true); g.R(48, 8, 2, 16, C.grey3); for (let i = 0; i < 6; i++) g.R(50, 9 + i * 2, 10 - f, 2, RB[i]);
  ['GR', 'PE', 'EV'].forEach((d, i) => drawChar(g, 8 + i * 13, 24, { pose: 'cheer', dept: d, seed: i + 3, still: false }, (f + i) * 28)); for (let i = 0; i < 4; i++) g.P(4 + i * 3, 6 + (i + f) % 3, '#ff8fd0');
});
S3('pulse', 70, 64, 3, (g, f) => { g.ctx.drawImage(getSprite('soundTruck').c[f % 2], 0, 0); const r = 10 + f * 9; for (let a = 0; a < 48; a++) { const t = a / 48 * 6.283; g.P(30 + Math.cos(t) * r, 26 + Math.sin(t) * r * 0.5, rgba('#ff4fa3', 0.9 - f * 0.25)); g.P(30 + Math.cos(t) * (r + 5), 26 + Math.sin(t) * (r + 5) * 0.5, rgba('#3ad17f', 0.6 - f * 0.18)); } });
S3('balloons', 26, 40, 2, (g, f) => { ['#ff4fa3', '#f0e442', '#02c3de', '#3ad17f'].forEach((c, i) => { const x = 4 + i * 6, y = 4 + (i % 2) * 5 - f; g.circ(x, y, 3, c, true); g.P(x - 1, y - 1, shade(c, 0.5)); g.line(x, y + 4, 13, 38, '#c8c8dc'); }); g.R(10, 36, 6, 4, '#3a3a4a'); });
S3('fflag', 14, 40, 2, (g, f) => { g.R(1, 0, 1, 40, C.grey3); for (let c = 0; c < 11; c++) { g.R(2 + c, 1 + ((c + f) % 4 < 2 ? 0 : 1), 1, 4, '#ff4fa3'); g.R(2 + c, 5 + ((c + f) % 4 < 2 ? 0 : 1), 1, 4, '#02c3de'); } });
S3('brickwall', 60, 40, 1, g => { HV.brick(g, 0, 6, 60, 34, '#a8643a'); for (let x = 0; x < 60; x += 8) g.R(x, 0, 5, 6, '#a8643a'); HV.snowcap(g, 0, 4, 60); });
S3('wireSpan', 220, 120, 1, g => { g.R(2, 0, 3, 120, '#4a4a5c'); g.R(215, 0, 3, 120, '#4a4a5c'); for (let x = 5; x < 215; x++) g.P(x, 4 + Math.round(Math.sin((x - 5) / 210 * Math.PI) * 4), '#6a6a84'); g.R(109, 8, 1, 6, '#6a6a84'); for (let x = 70; x < 150; x++) g.P(x, 14, '#8a8aa4'); });
S3('sleeperMark', 8, 6, 1, g => g.R(0, 0, 8, 6, '#ffffff'));
// BVG-style "urban jungle" seat pattern (permitted by the user): a small moquette swatch used on vehicle seats and benches
function moquette(g, x, y, w, h) { g.R(x, y, w, h, '#1f2a4a'); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const v = (xx * 7 + yy * 13 + (xx * yy)) % 11; if (v === 0) g.P(x + xx, y + yy, '#e8403a'); else if (v === 3) g.P(x + xx, y + yy, '#3ad17f'); else if (v === 6) g.P(x + xx, y + yy, '#f0c020'); else if (v === 8) g.P(x + xx, y + yy, '#02c3de'); } }
S3('bvgbench', 28, 14, 1, g => { moquette(g, 0, 2, 28, 5); g.R(0, 7, 28, 2, '#3a3a4a'); g.R(2, 9, 2, 5, '#3a3a4a'); g.R(24, 9, 2, 5, '#3a3a4a'); g.R(0, 0, 28, 2, '#4a4a5c'); });
// pastel Altbau variants (Kastanienallee, Bergmannstraße)
ALT_PAL.push(['#c8a0b0', '#f0d8e0'], ['#a8c0d8', '#e0ecf8'], ['#d8c890', '#f8f0c8'], ['#a8c8a8', '#e0f0e0']);
for (let v = 6; v < 10; v++) SDEF['alt' + v] = ((vv) => () => mkSprite('alt' + vv, 72, 97, 1, g => altbau(g, vv, 72, 4, 'shop')))(v);
// ---- vehicles (rear view, ~48 px wide, readable at 240x135); o.steer -1/0/1, o.f animation frame ----
function drawVehicle(g, type, cx, by, o) {
  const st = o.steer || 0, f = o.f || 0, x0 = Math.round(cx - 24), y0 = by - 26;
  const shadow = (w) => g.R(cx - w / 2, by - 3, w, 3, 'rgba(0,0,16,.55)');
  const rider = (x, y, col, arm) => { g.R(x + 1, y, 5, 5, '#2b1b10'); g.R(x + 2, y - 1, 3, 1, '#2b1b10'); g.R(x, y + 5, 7, 7, col); if (arm) { g.R(arm < 0 ? x - 6 : x + 7, y + 6, 6, 2, col); g.R(arm < 0 ? x - 7 : x + 13, y + 6, 1, 2, SKIN[0]); } };
  if (type === 'car') return drawCar(g, cx, by, o);
  if (type === 'sports') { shadow(46); g.R(x0 + 1, by - 11, 8, 8, C.ink); g.R(x0 + 39, by - 11, 8, 8, C.ink); g.R(x0 + 2, y0 + 12, 44, 10, '#d9234a'); g.R(x0 + 4, y0 + 9, 40, 3, '#ff4d6d'); g.R(x0 + 12 + st, y0 + 3, 24, 7, '#2a2a3a'); g.R(x0 + 14 + st, y0 + 4, 20, 4, '#9adfff'); g.R(x0 + 2, y0 + 6, 44, 2, C.ink); g.R(x0 + 4, y0 + 14, 9, 3, '#ffb0b0'); g.R(x0 + 35, y0 + 14, 9, 3, '#ffb0b0'); g.R(x0 + 18, y0 + 15, 12, 5, C.paper); g.txt(x0 + 19, y0 + 15, 'ST1', C.navy); g.R(x0 + 2, y0 + 21, 44, 2, C.cyan); if (o.moving && f % 2) { g.R(x0 + 8, y0 + 23, 3, 2, '#ff8a3a'); g.R(x0 + 37, y0 + 23, 3, 2, '#ff8a3a'); } return; }
  if (type === 'boat' || type === 'ferry') { const big = type === 'ferry'; const w = big ? 60 : 48, xb = Math.round(cx - w / 2); g.R(xb, by - 8, w, 6, '#e8e8f0'); g.R(xb + 2, by - 2, w - 4, 2, '#1f4fb0'); g.R(xb + 4, by - 22, w - 8, 14, big ? '#24304a' : '#2a6aa0'); g.R(xb + 6, by - 20, w - 12, 6, C.warm); moquette(g, xb + 6, by - 13, w - 12, 3); g.R(xb + 4, by - 24, w - 8, 2, '#f4f4f8'); rider(cx - 4 + st, by - 32, C.cyan); if (big) { g.R(cx + 14, by - 34, 4, 12, '#c0202a'); } for (let i = 0; i < 5; i++) g.P(xb + (i * 13 + f * 3) % w, by - 1 + (i % 2), 'rgba(255,255,255,.7)'); g.R(xb - 4, by, w + 8, 1, 'rgba(255,255,255,.35)'); return; }
  if (type === 'tram' || type === 'ubahn') { const tram = type === 'tram'; shadow(48); g.R(x0, y0 - 4, 48, 26, '#f0c020'); g.R(x0, y0 - 4, 48, 2, '#ffe070'); g.R(x0 + 4, y0, 40, 9, '#9adfff'); g.R(x0 + 4, y0, 40, 9, 'rgba(0,0,40,.35)'); moquette(g, x0 + 6, y0 + 5, 36, 4); g.R(x0 + 3, y0 + 12, 6, 3, '#e0234a'); g.R(x0 + 39, y0 + 12, 6, 3, '#e0234a'); g.R(x0 + 16, y0 + 12, 16, 5, C.ink); g.txt(x0 + 18, y0 + 12, tram ? 'M10' : 'U1', '#ffb030'); g.R(x0, y0 + 20, 48, 2, '#3a3a46'); if (tram) { g.line(cx, y0 - 4, cx - 6, y0 - 14, C.grey3); g.line(cx - 6, y0 - 14, cx + 4, y0 - 20, C.grey3); } else { g.R(x0 + 2, y0 + 22, 6, 3, C.ink); g.R(x0 + 40, y0 + 22, 6, 3, C.ink); } return; }
  if (type === 'bike' || type === 'cargo' || type === 'scooter' || type === 'board') {
    const lean = st; const cxl = cx + lean; shadow(type === 'cargo' ? 30 : 20);
    if (type === 'board') { g.R(cx - 10, by - 5, 20, 3, '#e8735a'); g.R(cx - 8, by - 2, 2, 2, C.ink); g.R(cx + 6, by - 2, 2, 2, C.ink); g.R(cxl - 3, by - 18, 2, 13, C.navy4); g.R(cxl + 1, by - 18, 2, 13, C.navy4); rider(cxl - 3, by - 31, C.cyan, o.arm); return; }
    if (type === 'cargo') { g.R(cx - 14, by - 20, 28, 12, '#3a7a3a'); g.R(cx - 14, by - 20, 28, 2, '#5a9a5a'); g.R(cx - 14, by - 8, 4, 6, C.ink); g.R(cx + 10, by - 8, 4, 6, C.ink); }
    if (type === 'scooter') { g.R(cx - 1, by - 22, 2, 18, '#3ad17f'); g.R(cx - 6, by - 22, 12, 2, C.ink); g.R(cx - 2, by - 5, 4, 4, C.ink); rider(cxl - 3, by - 38, C.cyan, o.arm); g.R(cxl - 2, by - 26, 2, 8, C.navy4); g.R(cxl + 1, by - 26, 2, 8, C.navy4); return; }
    g.R(cx - 1, by - 12, 3, 10, C.ink); g.P(cx, by - 9, o.moving && f % 2 ? '#ff3344' : '#7a1020'); g.R(cx - 6, by - 20, 13, 1, C.grey2); rider(cxl - 3, by - 32, C.cyan, o.arm); g.R(cxl - 2 - (f % 2), by - 20, 2, 8 + (f % 2), C.navy4); g.R(cxl + 2 + (f % 2), by - 20, 2, 9 - (f % 2), C.navy4); return;
  }
  if (type === 'gondola') { g.R(cx - 1, 0, 2, by - 30, '#c8ccd8'); g.R(cx - 2, by - 32, 4, 4, '#8a8e9a'); g.R(cx - 16, by - 28, 32, 22, '#e8735a'); g.R(cx - 16, by - 28, 32, 2, '#ffa080'); g.R(cx - 13, by - 24, 26, 10, '#9adfff'); g.R(cx - 13, by - 24, 26, 10, 'rgba(0,0,40,.25)'); rider(cx - 4, by - 24, C.cyan); g.R(cx - 16, by - 8, 32, 2, '#a84a3a'); return; }
  if (type === 'float') { const rave = o.style === 'truck'; g.ctx.drawImage(getSprite(rave ? 'soundTruck' : 'paradeFloat').c[f % 2], Math.round(cx - (rave ? 35 : 32)), Math.round(by - (rave ? 60 : 44))); return; }
  return drawCar(g, cx, by, o);
}
