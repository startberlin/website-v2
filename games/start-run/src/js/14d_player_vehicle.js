// ------------------------------------------------------------------
// The player's own vehicle sprites (website v1.5 visuals)
// ------------------------------------------------------------------
// The convertible and the sports car also drive through some sceneries as traffic, so the player gets its own copies
// ('<key>_player', registered in the REFRAW cache) and the traffic keeps the original sprites.
//  - convertible: START badge | BERLIN number plate (sketch 04 A, one row lower), and the traced driver taken out of
//    the sprite (the driver's seat back is drawn there instead); 14e_drivers.js draws the run's driver and co-driver
//  - sports car: driver lifted 2 px, with tinted shoulders behind the rear window (sketch 06)
//  - ferry and cable car: driver lifted 1 px at the size the game draws them (liftShrunk)
const PLAYER_VEH = { car: 'cabrioRear_player', sports: 'sportsRear_player' };
function playerVehKey(vstyle) {
  const k = PLAYER_VEH[vstyle]; if (!k) return VSPR[vstyle] || VSPR.car;
  if (!REFRAW[k]) REFRAW[k] = vstyle === 'car' ? playerCabrio() : playerSports();
  return k;
}
// horizontal shift of a lean frame against the straight frame (the whole cabin moves with the lean)
function frameDx(rows, y, ch, x0) { const i = rows[y].indexOf(ch); return i < 0 ? 0 : i - x0; }
const PLATE_ROWS = (() => {
  // 33 x 8: frame o, navy O, badge (light I, mid i corners) | divider | BERLIN in 5 px condensed letters
  const F5 = { B: ['110', '101', '110', '101', '110'], E: ['11', '10', '11', '10', '11'], R: ['110', '101', '110', '101', '101'], L: ['10', '10', '10', '10', '11'], I: ['1', '1', '1', '1', '1'], N: ['110', '101', '101', '101', '101'] };
  const badge = ['iIIIIIi', 'IIIOIII', 'IIOIOII', 'IOIIIOI', 'IIIIIII', 'iIIIIIi'];
  const word = []; for (let j = 0; j < 5; j++) word.push('BERLIN'.split('').map(c => F5[c][j].replace(/1/g, 'I').replace(/0/g, 'O')).join('O'));
  const rows = ['o'.repeat(33)];
  for (let j = 0; j < 6; j++) rows.push('oO' + badge[j] + 'OoO' + (word[j] || 'O'.repeat(19)) + 'Oo');
  rows.push('o'.repeat(33)); return rows;
})();
const SEAT_ROWS = ['.dddddddd.', '.dEEEEEEd.', 'dEEEEEEEEd', 'deeeeeeeed', 'deeeeeeeed', 'deeeeeeeed'];
function setCh(rows, y, x, ch) { const r = rows[y]; if (x < 0 || x >= r.length) return; rows[y] = r.slice(0, x) + ch + r.slice(x + 1); }
function playerCabrio() {
  const R = refRaw('cabrioRear');
  const pal = Object.assign({}, R.pal, { o: '#9aa0b8', O: '#0b0b3a', i: '#5c6084', I: '#eef2f8' });
  const frames = R.frames.map(f => {
    const rows = f.slice(); const dx = frameDx(rows, 2, 'Q', 9);
    // the traced driver (hair, skin, cyan jacket) goes; behind it: glass (rows 1, 3), the windscreen bar (row 2), the cabin (rows 4-9)
    for (let y = 1; y <= 9; y++) for (let x = 11 + dx; x <= 21 + dx; x++) if ('hjsSCXc'.includes(rows[y][x])) setCh(rows, y, x, y === 2 ? 'q' : y < 4 ? '.' : 'e');
    SEAT_ROWS.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') setCh(rows, 4 + j, 11 + dx + i, r[i]); });
    PLATE_ROWS.forEach((r, j) => { for (let i = 0; i < r.length; i++) setCh(rows, 20 + j, 8 + i, r[i]); });
    return rows;
  });
  return Object.assign({}, R, { pal, frames });
}
function playerSports() {
  const R = refRaw('sportsRear'); const k = 2;
  const pal = Object.assign({}, R.pal, { o: '#127080', O: '#0e5866' });
  const frames = R.frames.map(f => {
    const rows = f.slice(); const dx = frameDx(rows, 0, 'b', 11);
    const pts = []; for (let y = 2; y <= 6; y++) for (let x = 12 + dx; x <= 22 + dx; x++) if ('xsS'.includes(rows[y][x])) pts.push([x, y, rows[y][x]]);
    if (!pts.length) return rows;
    pts.forEach(([x, y, c]) => setCh(rows, y - k, x, c));
    const yb = Math.max(...pts.map(p => p[1])); pts.filter(p => p[1] === yb).forEach(([x, , c]) => { for (let y = yb - k + 1; y <= yb; y++) setCh(rows, y, x, c); });
    for (let y = 7 - k; y < 7; y++) for (let x = 13 + dx; x <= 21 + dx; x++) setCh(rows, y, x, y > 7 - k ? 'O' : 'o');
    setCh(rows, 7 - k, 13 + dx, 'g'); setCh(rows, 7 - k, 21 + dx, 'g');   // rounded shoulders
    return rows;
  });
  return Object.assign({}, R, { pal, frames });
}
// ferry and cable car are drawn shrunk (VEHCFG.maxH); their driver is lifted 1 px in the shrunk frame: driver pixels
// (by colour, inside the driver box) move up, the lowest row is stretched down to fill
const LIFT_SHRUNK = {
  ferry: { box: [18, 33, 22, 37], cols: ['#2b1b10', '#02c3de', '#0a7f90', '#7ae8f8'] },
  gondola: { box: [9, 34, 16, 41], cols: ['#2b1b10', '#5a3a1a', '#7ae8f8', '#0a7f90', '#02c3de', '#3e6a4e'] },
};
const LIFTED = new WeakMap();
function liftShrunk(vstyle, src) {
  const L = LIFT_SHRUNK[vstyle]; if (!L) return src; if (LIFTED.has(src)) return LIFTED.get(src);
  const w = src.width, h = src.height; const c = mkCanvas(w, h); const cx = c.getContext('2d'); cx.drawImage(src, 0, 0);
  const id = cx.getImageData(0, 0, w, h), d = id.data, a = src.getContext('2d').getImageData(0, 0, w, h).data;
  const want = new Set(L.cols.map(hx => parseInt(hx.slice(1), 16))); const [x0, y0, x1, y1] = L.box; const pts = [];
  for (let y = y0; y <= Math.min(y1, h - 1); y++) for (let x = x0; x <= Math.min(x1, w - 1); x++) { const i = (y * w + x) * 4; if (a[i + 3] > 0 && want.has((a[i] << 16) | (a[i + 1] << 8) | a[i + 2])) pts.push([x, y, i]); }
  const put = (x, y, i) => { if (y < 0) return; const o = (y * w + x) * 4; d[o] = a[i]; d[o + 1] = a[i + 1]; d[o + 2] = a[i + 2]; d[o + 3] = 255; };
  pts.forEach(([x, y, i]) => put(x, y - 1, i));
  if (pts.length) { const yb = Math.max(...pts.map(p => p[1])); pts.filter(p => p[1] === yb).forEach(([x, y, i]) => put(x, y, i)); }
  cx.putImageData(id, 0, 0); LIFTED.set(src, c); return c;
}
