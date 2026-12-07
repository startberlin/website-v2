// ------------------------------------------------------------------
// v2: Berlin street furniture, buildings and vehicles (all invented / generic; no real logos or artworks)
// ------------------------------------------------------------------
const hsh = (...a) => hashStr(a.join('|'));
// Altbau facades: stucco cornices, balconies, window boxes. Night-dimmed palettes (wall, stucco).
const ALT_PAL = [['#7a6040', '#b8a070'], ['#7a4848', '#c48a80'], ['#4a5a6e', '#8aa0b4'], ['#6e6650', '#b8ae8e'], ['#566246', '#98a47c'], ['#6a4a5e', '#a88a9e']];
function altbau(g, v, W0, floors, shopKind) {
  const [wc, stc] = ALT_PAL[v % ALT_PAL.length]; const dk = shade(wc, -0.3), li = shade(stc, 0.15);
  const top = 8, fh = 16, groundY = top + 3 + floors * fh;
  g.R(0, 0, W0, 8, '#241e30'); for (let x = 6; x < W0 - 8; x += 20) { g.R(x, 1, 8, 7, '#33293f'); g.R(x + 2, 3, 4, 4, (hsh(v, x) % 3) ? '#140f20' : C.warm); }
  g.R(0, top, W0, groundY + 22 - top, wc);
  g.R(0, top, W0, 3, stc); g.R(0, top + 3, W0, 1, dk); for (let x = 1; x < W0; x += 4) g.P(x, top + 1, li);
  const cols = Math.floor((W0 - 4) / 14);
  for (let r = 0; r < floors; r++) {
    const y = top + 6 + r * fh;
    for (let c = 0; c < cols; c++) {
      const x = 4 + c * 14; const h = hsh(v, r, c) % 10; const lit = h < 5; const lc = h < 3 ? C.warm : h < 5 ? '#ffd89a' : '#16122a';
      g.R(x - 1, y - 3, 10, 2, stc); g.P(x + 3, y - 4, li); g.P(x + 4, y - 4, li);
      g.R(x, y, 8, 11, lc); if (lit) g.R(x, y, 8, 2, shade(lc, 0.2));
      g.R(x + 4, y, 1, 11, dk); g.R(x, y + 4, 8, 1, dk); g.R(x - 1, y + 11, 10, 1, stc);
      if (r >= 1 && r <= 2 && c === Math.floor(cols / 2)) { g.R(x - 3, y + 12, 14, 2, stc); g.R(x - 3, y + 7, 14, 1, '#14141e'); for (let b = x - 3; b < x + 11; b += 2) g.R(b, y + 7, 1, 5, '#14141e'); }
      else if (h % 3 === 0) { g.R(x - 1, y + 12, 10, 2, '#4a2e1a'); for (let p = 0; p < 8; p += 2) g.P(x + p, y + 11, ['#ff4d6d', '#ffd84a', '#3ad17f', '#ff8fa3'][(p + r + c) % 4]); }
    }
    g.R(0, y + 14, W0, 1, dk);
  }
  const gy = groundY; g.R(0, gy, W0, 2, stc);
  g.R(Math.floor(W0 / 2) - 6, gy + 3, 12, 19, '#2a1a10'); g.R(Math.floor(W0 / 2) - 4, gy + 2, 8, 1, stc); g.R(Math.floor(W0 / 2) - 4, gy + 5, 8, 14, '#5a3a24'); g.R(Math.floor(W0 / 2), gy + 5, 1, 14, '#2a1a10'); g.P(Math.floor(W0 / 2) + 7, gy + 6, '#1f4fb0');
  if (shopKind !== 'none') { const lc = (hsh(v, 'shop') % 2) ? C.warm : '#9adfff'; g.R(3, gy + 5, Math.floor(W0 / 2) - 12, 12, lc); g.R(Math.floor(W0 / 2) + 9, gy + 5, Math.floor(W0 / 2) - 12, 12, (hsh(v, 'shop2') % 3) ? C.warm : '#1a1430'); g.R(3, gy + 3, Math.floor(W0 / 2) - 12, 2, ['#cc79a7', '#e69f00', '#3ad17f', C.cyan][v % 4]); }
}
for (let v = 0; v < 6; v++) SDEF['alt' + v] = ((vv) => () => mkSprite('alt' + vv, 72, 97, 1, g => altbau(g, vv, 72, 4, 'shop')))(v);
// Plattenbau block (east)
for (let v = 0; v < 2; v++) SDEF['platte' + v] = ((vv) => () => mkSprite('platte' + vv, 86, 116, 1, g => {
  g.R(0, 0, 86, 6, '#2e2e3e'); g.R(70, -1, 1, 6, C.grey2); g.R(66, 0, 9, 1, C.grey2);
  g.R(0, 6, 86, 110, vv ? '#4a4658' : '#44485a');
  for (let r = 0; r < 11; r++) { const y = 8 + r * 9; g.R(0, y + 8, 86, 1, '#383a4a');
    for (let c = 0; c < 10; c++) { const x = 3 + c * 8; const h = hsh('pl', vv, r, c) % 9; g.R(x, y + 1, 5, 5, h < 3 ? C.warm : h === 3 ? '#7ab0ff' : h === 4 ? '#ffd89a' : '#1a1a2a'); g.R(x - 1, y, 1, 8, '#3c3e50'); }
    for (const c of [2, 7]) { g.R(3 + c * 8 - 2, y + 6, 9, 2, '#5a5a6e'); g.R(3 + c * 8 - 2, y + 4, 9, 1, '#2a2a38'); }
  }
  if (vv) { g.R(0, 6, 4, 110, 'rgba(204,121,167,.45)'); g.R(82, 6, 4, 110, 'rgba(240,228,66,.4)'); g.R(40, 6, 3, 110, 'rgba(2,195,222,.3)'); }
  g.R(30, 104, 26, 12, '#24242e'); g.R(28, 102, 30, 2, '#5a5a6e'); g.R(36, 106, 14, 10, C.warm2);
}))(v);
// Gründerzeit corner house with a corner turret and a Späti on the ground floor
SDEF.eckhaus = () => mkSprite('eckhaus', 62, 118, 2, (g, f) => {
  g.R(25, 6, 12, 8, '#3a4a3a'); g.circ(31, 6, 6, '#4a6a50', true); g.R(25, 6, 12, 1, '#6a8a6a'); g.R(30, 0, 2, 2, C.grey3); g.R(30, -1, 2, 1, C.yellow);
  const c = mkCanvas(62, 77); altbau(makeG(c.getContext('2d')), 3, 62, 3, 'none'); g.ctx.drawImage(c, 0, 12, 62, 77);
  g.R(24, 12, 14, 66, 'rgba(0,0,0,.12)');
  g.ctx.drawImage(getSprite('spati').c[f], 0, 72);
});
// Litfaßsäule (round advertising column) with invented posters
SDEF.litfass = () => mkSprite('litfass', 20, 46, 1, g => {
  g.R(3, 3, 14, 3, '#1f4a3a'); g.R(5, 1, 10, 2, '#1f4a3a'); g.R(9, 0, 2, 1, '#2a6a52'); g.R(1, 6, 18, 2, '#2a5a46');
  g.R(2, 8, 16, 30, '#16382c');
  g.R(2, 9, 16, 10, '#f0e442'); g.circ(8, 14, 3, '#14142b', true); g.R(12, 11, 4, 1, '#14142b'); g.R(12, 13, 5, 1, '#14142b'); g.R(12, 15, 3, 1, '#14142b');
  g.R(2, 20, 16, 9, '#cc79a7'); g.txt(3, 22, 'KINO', C.white);
  g.R(2, 30, 8, 8, C.cyan); g.R(3, 31, 6, 2, C.navy); g.R(10, 30, 8, 8, '#d55e00'); g.tri(14, 31, 4, '#ffd84a');
  g.R(2, 8, 2, 30, 'rgba(0,0,0,.35)'); g.R(16, 8, 2, 30, 'rgba(0,0,0,.35)'); g.R(5, 8, 1, 30, 'rgba(255,255,255,.12)');
  g.R(1, 38, 18, 8, '#2a5a46'); g.R(1, 38, 18, 1, '#3a7a5e');
});
// Traffic light with the classic East German walking / standing pedestrian figure (drawn generically)
const WALKER = ['..XX..', '.XXXX.', '..XX..', '.XXX..', 'X.XX.X', '..XX..', '.X..X.', 'X....X'];
const STANDER = ['..XX..', '.XXXX.', '..XX..', 'XXXXXX', '.XXXX.', '..XX..', '.X..X.', '.X..X.'];
SDEF.ampel = () => mkSprite('ampel', 14, 52, 2, (g, f) => {
  g.R(6, 12, 2, 40, '#3a3a46'); g.R(6, 12, 1, 40, '#5a5a6a'); g.R(5, 50, 4, 2, '#2a2a34');
  g.R(3, 0, 8, 20, '#14141c'); g.O(3, 0, 8, 20, '#2a2a34');
  g.circ(7, 4, 2, f ? '#5a1020' : '#ff3344', true); g.circ(7, 10, 2, '#4a3a10', true); g.circ(7, 16, 2, f ? '#3ad17f' : '#103a20', true);
  g.R(2, 24, 10, 12, '#14141c'); g.O(2, 24, 10, 12, '#2a2a34');
  g.spr(4, 26, f ? STANDER : WALKER, { X: f ? '#ff4d6d' : '#3ad17f' });
  g.R(9, 39, 4, 3, '#ffd84a'); g.P(10, 40, C.ink);
});
// Chestnut tree with an iron tree grate (autumn colours)
SDEF.chestnut = () => mkSprite('chestnut', 38, 50, 2, (g, f) => {
  g.R(17, 30, 4, 17, '#4a3020'); g.R(17, 30, 1, 17, '#6a4430'); g.line(19, 32, 12, 24, '#4a3020'); g.line(19, 30, 27, 22, '#4a3020');
  [[19, 16, 12, '#0f3a22'], [11, 19, 8, '#164a2a'], [27, 15, 8, '#164a2a'], [18, 9, 8, '#1f5e32'], [23, 6, 4, '#2a6e3a']].forEach(([x, y, r, c]) => g.circ(x, y, r, c, true));
  for (let i = 0; i < 16; i++) g.P(8 + (i * 7) % 24, 4 + (i * 11) % 22, ['#c86a1a', '#e0a030', '#a84a14', '#3aa060'][i % 4]);
  for (let i = 0; i < 5; i++) g.P(6 + (i * 9 + f * 3) % 28, 34 + (i * 5 + f * 4) % 10, ['#c86a1a', '#e0a030'][i % 2]);
  g.R(9, 47, 20, 3, '#1a1a24'); for (let x = 10; x < 28; x += 2) g.P(x, 48, '#4a4a5c'); g.R(9, 47, 20, 1, '#3a3a48');
});
SDEF.lindenG = () => mkSprite('lindenG', 30, 50, 2, (g, f) => {
  g.ctx.drawImage(getSprite('linden').c[f], 1, 0); g.R(5, 46, 20, 3, '#1a1a24'); for (let x = 6; x < 24; x += 2) g.P(x, 47, '#4a4a5c');
});
// cyclists (rear view, red tail light)
['#02c3de', '#d55e00', '#cc79a7', '#009e73', '#e69f00', '#f0e442'].forEach((col, i) => { SDEF['cyc' + i] = () => mkSprite('cyc' + i, 12, 22, 2, (g, f) => {
  g.R(5, 14, 2, 8, C.ink); g.R(5, 13, 2, 1, '#8a8ab4'); g.P(5, 16, f ? '#ff3344' : '#7a1020'); g.P(6, 16, f ? '#ff3344' : '#7a1020');
  g.R(2, 9, 8, 1, C.grey2); g.R(3, 2, 6, 3, i % 2 ? '#e8e8f0' : '#3a3a4a'); g.R(4, 4, 4, 2, HAIR[i % HAIR.length]);
  g.R(3, 6, 6, 6, col); g.R(2, 7, 1, 3, col); g.R(9, 7, 1, 3, col);
  g.R(4 - f, 12, 2, 4 + f, C.navy4); g.R(6 + f, 12, 2, 5 - f, C.navy4); if (i % 3 === 0) g.R(3, 7, 6, 4, '#2a2a3a');
}); });
// yellow tram (front view, number display) + catenary span wire
SDEF.tram = () => mkSprite('tram', 34, 42, 2, (g, f) => {
  g.R(15, 0, 4, 1, C.grey3); g.line(12, 6, 17, 1, C.grey3); g.line(22, 6, 17, 1, C.grey3);
  g.R(2, 6, 30, 34, '#f0c020'); g.R(2, 6, 30, 2, '#ffe070'); g.R(4, 9, 26, 4, C.ink); g.txt(6, 9, 'M10', '#ffb030');
  g.R(4, 14, 26, 12, '#9adfff'); g.R(4, 14, 26, 12, 'rgba(0,0,40,.35)'); g.R(16, 14, 1, 12, '#c89a10'); for (let p = 0; p < 3; p++) g.R(7 + p * 7, 20, 3, 6, HAIR[p + 1]);
  g.R(2, 28, 30, 3, '#d8a010'); g.R(4, 32, 4, 3, f ? '#fff8d0' : C.warm2); g.R(26, 32, 4, 3, f ? '#fff8d0' : C.warm2); g.R(2, 37, 30, 3, '#3a3a46'); g.R(0, 40, 34, 2, 'rgba(0,0,16,.5)');
});
SDEF.catenary = () => mkSprite('catenary', 300, 132, 1, g => {
  g.R(2, 0, 3, 132, '#3a3a50'); g.R(295, 0, 3, 132, '#3a3a50'); g.R(2, 0, 1, 132, '#5a5a74'); g.R(295, 0, 1, 132, '#5a5a74');
  for (let x = 5; x < 295; x++) g.P(x, 4 + Math.round(Math.sin((x - 5) / 290 * Math.PI) * 5), '#5c5c80');
  g.R(41, 8, 1, 4, '#5c5c80'); for (let x = 20; x < 64; x++) g.P(x, 12, '#7a7a9e');
});
// yellow double-decker bus (rear view)
SDEF.bus = () => mkSprite('bus', 30, 44, 1, g => {
  g.R(1, 1, 28, 40, '#f0c020'); g.R(1, 1, 28, 2, '#ffe070'); g.R(3, 4, 24, 10, '#9adfff'); g.R(3, 4, 24, 10, 'rgba(0,0,40,.45)'); g.R(3, 16, 24, 2, C.ink); g.txt(10, 16, '100', '#ffb030');
  g.R(3, 20, 24, 9, '#9adfff'); g.R(3, 20, 24, 9, 'rgba(0,0,40,.45)'); for (let p = 0; p < 3; p++) g.R(5 + p * 8, 7, 3, 4, HAIR[p + 2]);
  g.R(1, 31, 28, 2, '#d8a010'); g.R(3, 34, 4, 3, '#e0234a'); g.R(23, 34, 4, 3, '#e0234a'); g.R(11, 34, 8, 4, C.paper); g.R(1, 39, 28, 2, '#3a3a46'); g.R(3, 41, 5, 3, C.ink); g.R(22, 41, 5, 3, C.ink);
});
// S-Bahn bridge across the street (red/ochre train, side view, moving)
SDEF.sbridge = () => mkSprite('sbridge', 220, 132, 2, (g, f) => {
  const o = f * 9;
  for (let i = -1; i < 4; i++) { const x = i * 64 + o + 4; g.R(x, 2, 60, 15, '#a8323a'); g.R(x, 2, 60, 6, '#d89a2a'); g.R(x, 2, 60, 1, '#f0c060'); for (let w = 0; w < 6; w++) g.R(x + 3 + w * 10, 4, 6, 4, (w + i) % 3 ? C.warm2 : '#fff8d0'); g.R(x + 30, 9, 4, 7, '#7a2228'); }
  g.R(0, 17, 220, 3, '#2a2a38'); g.R(0, 20, 220, 12, '#3a4a5a'); g.R(0, 20, 220, 1, '#5a6a7a'); for (let x = 3; x < 220; x += 6) { g.P(x, 23, '#6a7a8a'); g.P(x, 29, '#6a7a8a'); }
  g.R(0, 32, 220, 2, '#24303c');
  for (const x of [0, 204]) { g.R(x, 34, 16, 98, '#7a3424'); for (let y = 36; y < 132; y += 4) g.R(x + ((y / 4) % 2) * 3, y, 13, 1, '#5e281c'); g.R(x, 34, 16, 2, '#9a4a34'); }
  g.R(70, 22, 80, 8, C.navy); g.txt(74, 24, 'WARSCHAUER BR.', C.white);
});
// Döner and currywurst stands (generic)
SDEF.doener = () => mkSprite('doener', 42, 38, 2, (g, f) => {
  g.R(0, 2, 42, 7, '#c0202a'); for (let x = 0; x < 42; x += 6) g.R(x, 9, 3, 2, '#c0202a'); g.txt(5, 4, 'DÖNER', '#ffd84a'); g.R(28, 4, 10, 3, C.white);
  g.R(1, 11, 40, 27, '#3a2a20'); g.R(3, 13, 36, 14, C.warm); g.R(8, 14, 1, 13, C.grey2); g.R(6, 15, 5, 11, '#8a4a20'); for (let y = 15; y < 26; y += 2) g.R(6, y + f % 2, 5, 1, '#b86a30'); g.R(26, 15, 10, 6, C.paper); g.R(27, 16, 8, 1, C.ink); g.R(27, 18, 6, 1, C.ink);
  g.R(1, 27, 40, 3, C.grey3); g.R(3, 30, 36, 8, '#2a1e18'); g.R(8, 33, 3, 5, C.grey2); g.R(30, 33, 3, 5, C.grey2);
});
SDEF.curry = () => mkSprite('curry', 42, 38, 2, (g, f) => {
  g.R(0, 2, 42, 7, C.white); for (let x = 0; x < 42; x += 6) g.R(x, 9, 3, 2, '#e0234a'); g.txt(2, 4, 'CURRY', '#e0234a'); g.R(24, 4, 14, 3, '#c86a1a'); g.R(25, 3, 12, 1, '#e08a3a');
  g.R(1, 11, 40, 27, '#2a2a3a'); g.R(3, 13, 36, 14, C.warm); g.R(6, 20, 16, 3, '#8a4a20'); g.R(6, 19, 16, 1, '#c0202a'); g.P(10 + f, 18, C.paper); g.R(26, 15, 10, 8, C.paper); g.txt(27, 16, '3,5', C.ink);
  g.R(1, 27, 40, 3, '#5a5a6e'); g.R(3, 30, 36, 8, '#1e1e2a'); g.R(34, 22, 4, 16, C.grey2); g.R(32, 20, 8, 2, C.grey3);
});
// Firewall (Brandmauer) with an ORIGINAL abstract mural
for (let v = 0; v < 2; v++) SDEF['mural' + v] = ((vv) => () => mkSprite('mural' + vv, 62, 104, 1, g => {
  g.R(0, 0, 62, 104, '#4a3e4a'); for (let y = 2; y < 104; y += 3) g.R(((y / 3) % 2) * 3, y, 62, 1, '#423642');
  if (vv === 0) { g.circ(31, 34, 22, '#d55e00', true); g.circ(31, 34, 16, '#f0e442', true); g.circ(31, 34, 9, '#02c3de', true); g.circ(31, 34, 4, '#00002c', true); for (let x = 0; x < 62; x++) { g.P(x, 70 + Math.round(Math.sin(x / 7) * 5), '#cc79a7'); g.P(x, 71 + Math.round(Math.sin(x / 7) * 5), '#cc79a7'); g.P(x, 80 + Math.round(Math.sin(x / 7 + 2) * 5), '#009e73'); g.P(x, 81 + Math.round(Math.sin(x / 7 + 2) * 5), '#009e73'); } }
  else { for (let i = 0; i < 7; i++) { const col = ['#cc79a7', '#02c3de', '#e69f00', '#009e73', '#f0e442', '#d55e00', '#ffffff'][i]; g.tri(10 + i * 7, 8 + i * 12, 12, col); } g.R(6, 88, 50, 6, '#02c3de'); g.R(12, 94, 38, 4, '#cc79a7'); }
  g.R(0, 0, 62, 2, '#5a4e5a');
}))(v);
// East Side Gallery-style wall segments with ORIGINAL abstract murals
for (let v = 0; v < 4; v++) SDEF['esg' + v] = ((vv) => () => mkSprite('esg' + vv, 40, 28, 1, g => {
  g.R(0, 4, 40, 24, '#c8c8d0'); g.circ(0, 4, 3, '#c8c8d0', true); g.R(0, 2, 40, 3, '#d8d8e0'); g.R(0, 27, 40, 1, '#8a8a96');
  const pal = [['#cc79a7', '#02c3de', '#f0e442'], ['#d55e00', '#009e73', '#00002c'], ['#e69f00', '#cc79a7', '#14142b'], ['#02c3de', '#f0e442', '#d55e00']][vv];
  if (vv === 0) { g.circ(12, 15, 8, pal[0], true); g.circ(26, 16, 7, pal[1], true); g.R(4, 22, 32, 3, pal[2]); }
  if (vv === 1) { for (let x = 0; x < 40; x++) { g.R(x, 10 + Math.round(Math.sin(x / 5) * 4), 1, 4, pal[0]); g.R(x, 18 + Math.round(Math.sin(x / 5 + 1) * 3), 1, 3, pal[1]); } }
  if (vv === 2) { g.tri(10, 7, 14, pal[0]); g.tri(28, 9, 12, pal[1]); g.R(18, 6, 3, 20, pal[2]); }
  if (vv === 3) { for (let i = 0; i < 5; i++) g.R(3 + i * 7, 6 + (i % 2) * 6, 5, 14, pal[i % 3]); }
}))(v);
// Spree tour boat and buoy
SDEF.boat = () => mkSprite('boat', 64, 24, 2, (g, f) => {
  g.R(2, 14, 60, 6, C.white); g.R(0, 14, 64, 2, '#e8e8f0'); g.R(4, 20, 56, 2, '#1f4fb0'); g.R(8, 6, 46, 8, '#24304a'); g.R(9, 7, 44, 6, C.warm); for (let x = 12; x < 52; x += 6) g.R(x, 7, 1, 6, '#24304a');
  for (let p = 0; p < 5; p++) { g.R(14 + p * 8, 3, 3, 3, SKIN[p % 6]); g.R(13 + p * 8, 0, 5, 1, 'rgba(0,0,0,0)'); }
  g.R(56, 2, 1, 12, C.grey3); g.R(57, 2, 5, 3, f ? '#d55e00' : '#e69f00'); g.R(2, 22, 60, 2, f ? 'rgba(255,207,122,.35)' : 'rgba(255,207,122,.2)');
});
SDEF.buoy = () => mkSprite('buoy', 8, 14, 2, (g, f) => { g.R(2, 4, 4, 8, '#e0234a'); g.R(2, 7, 4, 2, C.white); g.tri(4, 0, 4, '#e0234a'); g.P(4, 0, f ? '#ffd84a' : '#5a4a1a'); g.R(0, 12, 8, 2, '#3a7ad0'); });
// World clock at Alexanderplatz (generic drum + atom model)
SDEF.wzu = () => mkSprite('wzu', 36, 64, 2, (g, f) => {
  g.R(14, 58, 8, 6, '#5c5c80'); g.R(10, 62, 16, 2, '#3b3b6e'); g.R(16, 26, 4, 32, '#8a8ab4');
  g.R(2, 16, 32, 10, '#c8c8dc'); g.R(2, 16, 32, 1, C.white); for (let i = 0; i < 8; i++) g.R(3 + ((i * 4 + f * 2) % 32), 18, 3, 6, ['#d55e00', '#02c3de', '#f0e442', '#009e73', '#cc79a7', '#e69f00', '#1f4fb0', '#ff4d6d'][i]); g.R(2, 25, 32, 1, '#8a8ab4');
  g.R(17, 8, 2, 8, '#8a8ab4'); for (let a = 0; a < 24; a++) { const t = a / 24 * 6.283; g.P(18 + Math.cos(t) * 9, 6 + Math.sin(t) * 3, '#d8c080'); g.P(18 + Math.cos(t) * 3, 6 + Math.sin(t) * 6, '#d8c080'); }
  g.circ(18, 6, 2, '#f0e442', true); g.P(27, 6, '#f0e442'); g.P(9, 6, '#f0e442');
});
// Berlin street-name sign: white plate, black frame and lettering
function streetSign(name) {
  const w = Math.max(18, tw(name) + 9);
  return mkSprite('sn:' + name, w, 30, 1, g => { g.R(Math.floor(w / 2), 11, 1, 19, C.grey3); g.R(0, 0, w, 11, C.ink); g.R(1, 1, w - 2, 9, '#f4f1e8'); g.O(2, 2, w - 4, 7, '#14142b'); g.txt(5, 3, name, '#14142b'); });
}

