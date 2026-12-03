// ------------------------------------------------------------------
// The player's own vehicle sprites (website v1.5 visuals)
// ------------------------------------------------------------------
// The convertible and the sports car also drive through some sceneries as traffic, so the player gets its own copies
// ('<key>_player', registered in the REFRAW cache) and the traffic keeps the original sprites.
//  - convertible: START badge | BERLIN number plate (sketch 04 A, one row lower), and the traced driver taken out of
//    the sprite (the driver's seat back is drawn there instead); 14e_drivers.js draws the run's driver and co-driver
//  - sports car: driver lifted 2 px, with tinted shoulders behind the rear window (sketch 06), and the same START badge |
//    BERLIN plate; the sound truck and the parade float carry a small START badge | B plate (drawPlate)
//  - ferry and cable car: driver lifted 1 px at the size the game draws them (liftShrunk)
//  - both cars: the crossroad 3 sticker and the crossroad 4 livery detail (sketch 17, main variants), baked into extra
//    copies '<key>~<sticker>|<livery>' so lean, brake and indicator frames carry them too
const PLAYER_VEH = { car: 'cabrioRear_player', sports: 'sportsRear_player' };
const PLAYER_AT = { flag: null, ant: 0 };   // test hook (__K4.playerAt): where drawPlayer put the vehicle and what it showed, last frame
function playerVehKey(vstyle, sticker, livery) {
  const k = PLAYER_VEH[vstyle]; if (!k) return VSPR[vstyle] || VSPR.car;
  if (!REFRAW[k]) REFRAW[k] = vstyle === 'car' ? playerCabrio() : playerSports();
  if (!STICKER[sticker]) sticker = null; if (!LIVERY[livery]) livery = null;
  if (!sticker && !livery) return k;
  const kd = k + '~' + (sticker || '-') + '|' + (livery || '-');
  if (!REFRAW[kd]) REFRAW[kd] = withLivery(REFRAW[k], vstyle, sticker, livery);
  return kd;
}
// Sticker and livery colours (palette letters 1-9 are free in both player cars): no department colours. The livery is
// paint, so it only lands on the body colour (BODY); the BERLIN plate, the START badge, lights and glass stay untouched.
const LIV_PAL = { 1: '#f2f2f6', 2: '#14141c', 3: '#e0b040', 4: '#a8802a', 5: '#d83a3a', 7: '#d9b25a', 8: '#ef7d32', 9: '#f6c344' };
const LIV_CH = { W: '1', K: '2', Y: '3', y: '4', R: '5', G: '7', O: '8', S: '9' };
// crossroad 3 (TERM SHEETS): one sticker on the boot lid, right of centre (W white, K black, Y / y gold, R red)
const STICKER = {
  DEAL: ['.YYY.', 'YyYyY', 'YYyYY', 'YyYyY', '.YYY.'],      // gold seal
  FORMAT: ['KKKK', 'WWWW', 'WKKW', 'WWWW', 'YYYY'],         // ALL ACCESS pass
  GOALS: ['.WWW.', 'WWKWW', 'WKKWW', 'WWKWW', '.WWW.'],     // racing-number roundel
  PODCAST: ['KKKKKKK', 'KRRRRRK', 'KRWRWRK', 'KKKKKKK'],    // ON AIR light box
};
// crossroad 4 (FEEDBACK): one livery detail; p(x, y, colour) in convertible deck coordinates (dy moves them to the
// sports car's deck), stripes(colour) paints the centre stripes down the whole rear
const LIVERY = {
  'CHECK-IN': p => { for (let x = 5; x <= 45; x++) p(x, 12, 'G'); p(5, 13, 'G'); p(45, 13, 'G'); },                  // gold coachline
  REACH: (p, stripes) => stripes([20, 21, 27, 28], 'W'),                                                            // twin racing stripes
  SPONSORS: p => { for (const [xs, c] of [[[6, 7, 8], 'W'], [[10, 11], 'S'], [[13, 14, 15], 'W'], [[33, 34, 35], 'W'], [[37, 38], 'S'], [[40, 41, 42], 'W']]) xs.forEach(x => { p(x, 12, c); p(x, 13, c === 'W' && (x === 14 || x === 41) ? 'K' : c); }); },   // rally sponsor-decal row
  PACING: p => { for (let x = 0; x < 49; x++) { p(x, 12, 'S'); p(x, 13, 'O'); } },                                    // retro sunset stripe
};
// per car: body letters, deck offset, rows of the centre stripes, sticker anchor (right edge, bottom row) and the
// centre the sticker moves to between the REACH stripes (as in sketch 17's full run)
const LIV_AT = { car: { body: 'BbvH', dy: 0, stripe: [10, 19], st: [32, 18], mid: 24 }, sports: { body: 'bvH', dy: -3, stripe: [8, 20], st: [30, 15], mid: 24 } };
function withLivery(R, vstyle, sticker, livery) {
  const A = LIV_AT[vstyle]; const pal = Object.assign({}, R.pal, LIV_PAL);
  const frames = R.frames.map(f => {
    const rows = f.slice(); const body = (x, y) => y >= 0 && y < rows.length && A.body.includes(rows[y][x]);
    const paint = (x, y, c) => { if (body(x, y)) setCh(rows, y, x, LIV_CH[c]); };
    if (livery) LIVERY[livery]((x, y, c) => paint(x, y + A.dy, c), (xs, c) => { for (let y = A.stripe[0]; y <= A.stripe[1]; y++) xs.forEach(x => paint(x, y, c)); });
    if (sticker) {
      const S = STICKER[sticker], w = S[0].length;
      const x0 = livery === 'REACH' ? A.mid - Math.floor(w / 2) : A.st[0] - w + 1, y0 = A.st[1] - S.length + 1;
      const onCar = (x, y) => body(x, y) || LIV_PAL[rows[y][x]];   // a sticker also goes over the livery paint
      S.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] !== '.' && onCar(x0 + i, y0 + j)) setCh(rows, y0 + j, x0 + i, LIV_CH[r[i]]); });
    }
    return rows;
  });
  return Object.assign({}, R, { pal, frames });
}
// Antenna flag of the final approach: the icon of the department whose gate the car heads for (the result's gate,
// fixed once the last question locks). Natural object colours on a cream flag, no department colours. 12 x 10 icon
// area; each icon has its own silhouette: a microphone (round ball on a thin handle), a wide camera with a round lens,
// a laptop (screen over a wider base), two people (two round heads), a briefcase (handle arc over a brown case).
const FLAG_PAL = {
  k: '#16161e', g: '#5a5e6c', s: '#b4b8c4', w: '#ffffff', b: '#2a5ab8', B: '#6ab4f4', l: '#d4ecff', r: '#e02a3a',
  t: '#f1c9a5', T: '#8a5530', h: '#3a2414', H: '#14100c', c: '#3456c8', m: '#9a2438', u: '#7a7e8c', j: '#4a2c14', L: '#9a6232',
};
const FLAG_ICON = {
  // Events: classic vocal microphone, a round silver mesh ball (white highlight, 1 px dark outline) on a dark rim, a
  // tapered black handle and the cable curling off its end
  EV: ['....kkkk....', '...kwwsuk...', '..kwwsusuk..', '..kwsususk..', '..ksususuk..', '...kggggk...', '....kkkk....', '.....kk.....', '.....kk..k..', '......kkk...'],
  // Growth: black camera, viewfinder bump, silver-ringed blue lens, red record dot
  GR: ['..kkkk......', 'kkkkkkkkkkkk', 'kkkkssskkkrk', 'kkksbbbskkkk', 'kkksbBbskkkk', 'kkksbbbskkkk', 'kkkksssskkkk', 'kkkkkkkkkkkk'],
  // Operations & Digital: laptop, lit blue screen in a black bezel over a wider silver keyboard base
  OD: ['...kkkkkk...', '..kBBBBBBk..', '..kBllBBBk..', '..kBBBllBk..', '..kBBBBBBk..', '..kkkkkkkk..', '..ssssssss..', '.sgsgsgsgss.', 'ssssssssssss'],
  // People: two people, different hair, skin and shirts
  PE: ['..hh....HH..', '.hhhh..HHHH.', '.tttt..TTTT.', '.tttt..TTTT.', '..tt....TT..', '.cccc..mmmm.', 'ccccccmmmmmm', 'ccccccmmmmmm', 'ccccccmmmmmm'],
  // Partnerships: brown leather briefcase, darker handle arc and edges, a seam with a silver clasp
  PA: ['....jjjj....', '...j....j...', '...j....j...', '.jjjjjjjjjj.', '.jLLLLLLLLj.', '.jLLLssLLLj.', '.jjjjssjjjj.', '.jLLLLLLLLj.', '.jLLLLLLLLj.', '..jjjjjjjj..'],
};
const ANTENNA = { car: { x: 41, deck: 10 }, sports: { x: 41, deck: 7 } };
const ANT_TOP = -9, FLAG_W = 14, FLAG_H = 12, ANT_FLAG = '#f4f1e6', ANT_EDGE = '#c4c0b2', ANT_MAST = '#8a8ea8';
// k = 0..1 share raised (antennaShare): it rises out of the rear deck and slides back in at the gate
function drawAntenna(g, vstyle, d, k, x0, y0) {
  const A = ANTENNA[vstyle]; const I = FLAG_ICON[d]; if (!A || !I || !(k > 0)) return;
  PLAYER_AT.flag = d; PLAYER_AT.ant = k;
  const len = A.deck - ANT_TOP, off = Math.round((1 - k) * len);   // pixels still hidden in the body
  const put = (x, y, col) => { y += off; if (y < A.deck) g.R(x0 + x, y0 + y, 1, 1, col); };
  for (let y = ANT_TOP; y < A.deck; y++) put(A.x, y, ANT_MAST);
  for (let y = 0; y < FLAG_H; y++) for (let x = 0; x < FLAG_W; x++) put(A.x + 1 + x, ANT_TOP + y, y === 0 || y === FLAG_H - 1 || x === FLAG_W - 1 ? ANT_EDGE : ANT_FLAG);
  const ix = A.x + 1 + Math.floor((FLAG_W - I[0].length) / 2), iy = ANT_TOP + Math.floor((FLAG_H - I.length) / 2);
  I.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (FLAG_PAL[r[x]]) put(ix + x, iy + y, FLAG_PAL[r[x]]); });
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
const PLATE_PAL = { o: '#9aa0b8', O: '#0b0b3a', i: '#5c6084', I: '#eef2f8' };
// the trucks (sound truck, parade float) are drawn shrunk and have only about 18 px between their rear wheels: a
// 17 x 8 plate with the same frame, the same unaltered badge and the same font, cut to the city letter B (as on real
// Berlin plates). It is painted at screen size after the shrink, so the badge stays pixel-identical.
const PLATE_MINI = PLATE_ROWS.map(r => r.slice(0, 15) + r.slice(31));   // frame, badge, divider, B, frame
// top-left corner of the small plate in the shrunk vehicle: centred, hanging from the rear bumper between the wheels
const PLATE_AT = { truck: { y: 43 }, float: { y: 51 } };
let PLATE_CANVAS = null;
function drawPlate(ctx, vstyle, x0, y0, rw) {
  const P = PLATE_AT[vstyle]; if (!P) return;
  if (!PLATE_CANVAS) {
    const w = PLATE_MINI[0].length, h = PLATE_MINI.length; PLATE_CANVAS = mkCanvas(w, h); const cx = PLATE_CANVAS.getContext('2d');
    PLATE_MINI.forEach((r, y) => { for (let x = 0; x < w; x++) { cx.fillStyle = PLATE_PAL[r[x]]; cx.fillRect(x, y, 1, 1); } });
  }
  ctx.drawImage(PLATE_CANVAS, x0 + Math.round((rw - PLATE_CANVAS.width) / 2), y0 + P.y);
}
const SEAT_ROWS = ['.dddddddd.', '.dEEEEEEd.', 'dEEEEEEEEd', 'deeeeeeeed', 'deeeeeeeed', 'deeeeeeeed'];
function setCh(rows, y, x, ch) { const r = rows[y]; if (x < 0 || x >= r.length) return; rows[y] = r.slice(0, x) + ch + r.slice(x + 1); }
function playerCabrio() {
  const R = refRaw('cabrioRear');
  const pal = Object.assign({}, R.pal, PLATE_PAL);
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
// the sports car has the same width: the same 33 x 8 plate over its rear panel (rows 21-28), in palette letters the
// sports car does not use (its o / O are the driver's shoulders)
const PLATE_SPORTS = { o: 'Q', O: 'U', i: 'i', I: 'I' };
function playerSports() {
  const R = refRaw('sportsRear'); const k = 2;
  const pal = Object.assign({}, R.pal, { o: '#127080', O: '#0e5866', Q: PLATE_PAL.o, U: PLATE_PAL.O, i: PLATE_PAL.i, I: PLATE_PAL.I });
  const frames = R.frames.map(f => {
    const rows = f.slice(); const dx = frameDx(rows, 0, 'b', 11);
    PLATE_ROWS.forEach((r, j) => { for (let i = 0; i < r.length; i++) setCh(rows, 21 + j, 8 + i, PLATE_SPORTS[r[i]]); });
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
