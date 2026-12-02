// ------------------------------------------------------------------
// The player's own vehicle sprites (website v1.5 visuals)
// ------------------------------------------------------------------
// The convertible also drives through some sceneries as traffic, so the player gets its own copy
// ('<key>_player', registered in the REFRAW cache) and the traffic keeps the original sprite.
//  - convertible: START badge | BERLIN number plate (sketch 04 A, one row lower)
const PLAYER_VEH = { car: 'cabrioRear_player' };
function playerVehKey(vstyle) {
  const k = PLAYER_VEH[vstyle]; if (!k) return VSPR[vstyle] || VSPR.car;
  if (!REFRAW[k]) REFRAW[k] = playerCabrio();
  return k;
}
const PLATE_ROWS = (() => {
  // 33 x 8: frame o, navy O, badge (light I, mid i corners) | divider | BERLIN in 5 px condensed letters
  const F5 = { B: ['110', '101', '110', '101', '110'], E: ['11', '10', '11', '10', '11'], R: ['110', '101', '110', '101', '101'], L: ['10', '10', '10', '10', '11'], I: ['1', '1', '1', '1', '1'], N: ['110', '101', '101', '101', '101'] };
  const badge = ['iIIIIIi', 'IIIOIII', 'IIOIOII', 'IOIIIOI', 'IIIIIII', 'iIIIIIi'];
  const word = []; for (let j = 0; j < 5; j++) word.push('BERLIN'.split('').map(c => F5[c][j].replace(/1/g, 'I').replace(/0/g, 'O')).join('O'));
  const rows = ['o'.repeat(33)];
  for (let j = 0; j < 6; j++) rows.push('oO' + badge[j] + 'OoO' + (word[j] || 'O'.repeat(19)) + 'Oo');
  rows.push('o'.repeat(33)); return rows;
})();
function setCh(rows, y, x, ch) { const r = rows[y]; if (x < 0 || x >= r.length) return; rows[y] = r.slice(0, x) + ch + r.slice(x + 1); }
function playerCabrio() {
  const R = refRaw('cabrioRear');
  const pal = Object.assign({}, R.pal, { o: '#9aa0b8', O: '#0b0b3a', i: '#5c6084', I: '#eef2f8' });
  const frames = R.frames.map(f => {
    const rows = f.slice();
    PLATE_ROWS.forEach((r, j) => { for (let i = 0; i < r.length; i++) setCh(rows, 20 + j, 8 + i, r[i]); });
    return rows;
  });
  return Object.assign({}, R, { pal, frames });
}
