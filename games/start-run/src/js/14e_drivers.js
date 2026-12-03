// ------------------------------------------------------------------
// Drivers and live outfits in the convertible (website v1.5 visuals, sketches 07 and 08 as revised)
// ------------------------------------------------------------------
// Each run seats one of twelve drivers (seeded by the run, so a seed always shows the same person and "Drive again"
// usually shows someone else). Every answer adds one small everyday item in its own slot (sketch 16, "Every choice
// shows"): crossroad 1 the head, 2 the neck, 3 the hand, 4 the jacket, 5 a shoulder patch, the tiebreak a wristband.
// Natural colours, no department colour code; the gate adds nothing. Crossroad 3 also puts a sticker on the boot lid,
// crossroad 4 a livery detail on the paint (14d_player_vehicle.js, sketch 17). The antenna flag of the final approach
// shows the icon of the gate's department (sketch 18).
// The co-driver (rank 2) wears that department's look and waves. The seed also picks the slight jacket shade.
// No religious items or symbols.
//
// Grids: 12 columns from sprite x 10 (driver) or x 27 (co-driver); rows are sprite rows of the traced convertible with
// the driver sitting 1 px higher than before (head rows -2..5, jacket rows 6..9). Drawing lifts everything one more
// pixel and repeats the lowest jacket row, so the driver sits 2 px higher than the traced one (sketch 06).
const CREW_CAST = [
  { id: 'blonde', name: 'Blonde bob', skin: '#f7dcc4', build: 'slim', pal: { H: '#d9b866', h: '#f0d894', d: '#b39448' },
    head: ['............', '............', '....HhhH....', '...HhHHHH...', '...HHhHHH...', '...dHHHHd...', '...dHHHHd...', '....SSSS....'] },
  { id: 'bun', name: 'Brunette bun', skin: '#f1c9a5', build: 'mid', pal: { H: '#5a3a1a', h: '#7a5230', d: '#40280f' },
    head: ['.....dd.....', '....dHHd....', '....HHHH....', '...HHhHHH...', '...HhHHHH...', '..SHHHHHHS..', '...HHHHHH...', '....SSSS....'] },
  { id: 'curly', name: 'Freckled redhead, curls', skin: '#f7dcc4', build: 'mid', pal: { H: '#b4522a', h: '#d8783e' },
    head: ['............', '............', '....HhHH....', '...HhHHhH...', '..HHHhHHhH..', '..hHHHHHHh..', '..HHhHHhHH..', '...HSSSSH...'] },
  { id: 'braids', name: 'Long box braids', skin: '#7a4b2a', build: 'mid', pal: { H: '#1a1210', h: '#4a3428', g: '#e0b040' },
    head: ['............', '............', '....HHHH....', '...HhHHhH...', '...HhHhHh...', '...HhHhHh...', '...HhHhHh...', '...HhHhHh...'],
    over: ['...HhHhHh...', '...HhHhHh...', '...gHhHhg...'] },
  { id: 'afro', name: 'Afro', skin: '#5a3820', build: 'mid', pal: { H: '#1e1614', h: '#3a2c26' },
    head: ['............', '....HHHH....', '...HHhHHH...', '..HHHHHhHH..', '..HhHHHHHH..', '..HHHHhHHH..', '...HHhHHH...', '....SSSS....'] },
  { id: 'ponytail', name: 'Straight hair, ponytail', skin: '#d9a079', build: 'slim', pal: { H: '#4a2e18', h: '#6a4428', P: '#3a2412' },
    head: ['............', '............', '....HHHH....', '...HHhHHH...', '...HHhHHH...', '..SHHhHHHS..', '...HHPPHH...', '....SPPS....'],
    over: ['.....PP.....', '.....PP.....', '......P.....'] },
  { id: 'grey', name: 'Silver-dyed crop', skin: '#e8b896', build: 'broad', pal: { H: '#b8b8c4', h: '#dcdce4' },
    head: ['............', '............', '....HhhH....', '...HhHHhH...', '...HHHHHH...', '..SHHHHHHS..', '...HHhHHH...', '....SSSS....'] },
  { id: 'undercut', name: 'Undercut', skin: '#f1c9a5', build: 'mid', pal: { H: '#c8a060', h: '#e0bc7c', u: '#a8907a' },
    head: ['............', '....HHH.....', '...HHhHH....', '...HHHhHH...', '...uHHHHu...', '..SuuuuuuS..', '...uuuuuu...', '....SSSS....'] },
  { id: 'beard', name: 'Short hair, full beard', skin: '#e0b090', build: 'broad', pal: { H: '#4a2e18', h: '#6a4428', B: '#3a2414' },
    head: ['............', '............', '....HHHH....', '...HHhHHH...', '...HHHHhH...', '..SHHHHHHS..', '..BHHHHHHB..', '...BSSSSB...'] },
  { id: 'locs', name: 'Locs', skin: '#7a4b2a', build: 'mid', pal: { H: '#2e1c10', h: '#5a3a1e' },
    head: ['............', '............', '....HHHH....', '...HhHHhH...', '...HHhHhH...', '..hHhHHhHh..', '..HHhHHhHH..', '..HhSSSShH..'],
    over: ['..HH....HH..', '..hH....hH..'] },
  { id: 'bald', name: 'Shaved head, full beard', skin: '#c68b5a', build: 'broad', pal: { s: '#a06a3e', w: '#e8b888', E: '#a06a3e', B: '#2b1b10' },
    head: ['............', '............', '....SSSS....', '...SwSSSs...', '...SSSSSs...', '..ESSSSSsE..', '..BSSSSSsB..', '...BssssB...'] },
  { id: 'shortcurl', name: 'Short curls', skin: '#c8956a', build: 'mid', pal: { H: '#2a1a10', h: '#4a3020' },
    head: ['............', '............', '....HhHH....', '...HHHhHH...', '...hHHHHh...', '..SHHhHHHS..', '...HHHHHH...', '....SSSS....'] },
];
const CREW_BUILD = { slim: [2, 9], mid: [1, 11], broad: [0, 11] };
// garments: m main, s side seams, st stripes (null: none), co collar; base = the neutral racing jacket every run starts in
const CREW_STYLE = {
  base: { m: '#e8e2d0', s: '#a8a294', st: '#7a7e96', co: '#5a5e72' },
  EV: { m: '#26262e', s: '#16161c', st: '#d55e00', co: '#d55e00' },     // black crew jacket, orange racing stripes
  GR: { m: '#b9789c', s: '#8e5576', st: '#f4f1e8', co: '#8e5576' },     // dusty-rose bomber, cream stripes
  OD: { m: '#d8c838', s: '#a89a24', st: null, co: '#8a8420' },          // mustard hoodie
  PE: { m: '#4a6aa8', s: '#34508a', st: '#6a8ac8', co: '#2a4070' },     // denim jacket (pins: see the prop list)
  PA: { m: '#34343f', s: '#202028', st: null, co: '#f4f1e8', vent: '#1a1a22' },   // charcoal blazer, white shirt collar
};
const CREW_VOCAB = {
  EV: { head: ['headset', 'bucket'], prop: ['clipboard', 'wristband'] },
  GR: { head: ['beanie', 'beanieRose'], prop: ['camera', 'filmcam'] },
  OD: { head: ['hood', 'headphones'], prop: ['laptop', 'mate'] },
  PE: { head: ['bandana', 'scarf'], prop: ['wave', 'pins'] },
  PA: { head: ['lanyard', 'silkscarf'], prop: ['phone', 'phonelow'] },
};
// answers -> items: crossroad id -> slot, and per answer label the item; `car` says what the answer also changes on the
// car ('sticker': the boot sticker of that label, 'livery': the livery detail of that label). Crossroads of the full run
// that are not listed add nothing.
const LOOK_SLOT = {
  campus: { slot: 'head', items: { POSTERS: 'beanie', STAY: 'capBack', 'QR CODES': 'headset', CAREER: 'flatcap' } },
  after: { slot: 'neck', items: { INVESTOR: 'collar', ENCORE: 'lanyard', NEWCOMER: 'scarf', TOOLS: 'neckphones' } },
  terms: { slot: 'hand', car: 'sticker', items: { DEAL: 'phone', FORMAT: 'clipboard', GOALS: 'notebook', PODCAST: 'mic' } },
  feedback: { slot: 'jacket', car: 'livery', items: { 'CHECK-IN': 'hoodie', REACH: 'denim', SPONSORS: 'blazer', PACING: 'bomber' } },
  yearon: { slot: 'patch', items: { SERIES: 'rust', BRAND: 'mauve', TOOL: 'mustard', BATCH: 'sage' } },
  duel: { slot: 'wrist', items: { SCOUT: 'rust', TEST: 'mauve', AUTOMATE: 'mustard', 'CHECK-IN': 'sage', INTRO: 'tweed' } },
};
const LOOK_COL = { rust: '#b0552a', mauve: '#8a6a9a', mustard: '#d9c24a', sage: '#4f7f63', tweed: '#8a6a3a' };
// crossroad 4 jackets (m main, s side seams, co collar; no stripes)
const LOOK_JACKET = {
  hoodie: { m: '#d4bc48', s: '#a8942e', st: null, co: '#a8942e' },
  denim: { m: '#5a7fb8', s: '#44669a', st: null, co: '#44669a' },
  blazer: { m: '#26304e', s: '#181f36', st: null, co: '#e4e8f0', vent: '#181f36' },
  bomber: { m: '#a8522c', s: '#843e1e', st: null, co: '#5e2a14' },
};
const CREW_TEST = { state: null };   // test hook (__K4.crew): a fixed { seed, cast, coCast, look: {head, neck, hand, jacket, patch, wrist}, sticker, livery, flag, ant } instead of the live run
// per-run choices: driver, co-driver, item variants, stripe pattern, shade
function crewPick(seed) {
  const r = rng(Math.imul((seed >>> 0) + 0x9e37, 2654435761) >>> 0 || 7); for (let i = 0; i < 4; i++) r();
  const n = CREW_CAST.length; const di = Math.floor(r() * n); const ci = (di + 1 + Math.floor(r() * (n - 1))) % n;
  const head = {}, prop = {}; IDS.forEach(d => { head[d] = CREW_VOCAB[d].head[Math.floor(r() * 2)]; prop[d] = CREW_VOCAB[d].prop[Math.floor(r() * 2)]; });
  return { driver: CREW_CAST[di], co: CREW_CAST[ci], head, prop, stripes: r() < 0.5 ? 'twin' : 'single', shade: [-0.06, 0, 0.06][Math.floor(r() * 3)] };
}
// items, sticker, livery and flag symbol earned so far, from the run's answer log (a skip to the conclusion keeps them);
// ant: share of the antenna raised (driveView, only on the final approach)
function crewState(V) {
  const ant = V && V.ant || 0;
  if (CREW_TEST.state) return Object.assign({ seed: 1, look: {}, sticker: null, livery: null, flag: null, ant }, CREW_TEST.state);
  const look = {}; let sticker = null, livery = null;
  if (G && G.log) G.log.forEach(l => {
    const e = LOOK_SLOT[l.fid]; const it = e && e.items[l.lab]; if (!it) return;
    look[e.slot] = it;
    if (e.car === 'sticker') sticker = l.lab; else if (e.car === 'livery') livery = l.lab;
  });
  // the flag shows the gate: G.result exists from the moment the last question locks (G.phase 'finale')
  const flag = G && G.phase === 'finale' && G.result ? G.result.r1 : null;
  return { seed: G ? G.seed : settings.seed, look, sticker, livery, flag, ant };
}
// a tiny pixel layer: cols -8..13 (the door items reach left of the cabin), rows -8..13
const CREW_OX = 8, CREW_OY = 8, CREW_W = 22, CREW_H = 22;
function crewLayer() {
  const px = new Map();
  const L = {
    px,
    p(c, r, col) { if (col && c >= -CREW_OX && c < CREW_W - CREW_OX && r >= -CREW_OY && r < CREW_H - CREW_OY) px.set(c + ',' + r, col); },
    rows(c0, r0, rows, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (pal[row[i]]) L.p(c0 + i, r0 + j, pal[row[i]]); }); },
    has(c, r) { return px.has(c + ',' + r); },
  };
  return L;
}
function headInfo(cast) {
  const span = r => { const row = cast.head[r + 2]; if (!row) return null; let a = -1, b = -1; for (let i = 0; i < row.length; i++) if (row[i] !== '.') { if (a < 0) a = i; b = i; } return a < 0 ? null : [a, b]; };
  let top = -2; while (!span(top) && top < 5) top++;
  return { top, span: r => span(r) || span(top) };
}
function drawJacket(L, st, build, accent, stripes, sh) {
  const [a, b] = CREW_BUILD[build]; let m = st.m, s = st.s, sc = accent || st.st, co = st.co;
  if (sh && st !== CREW_STYLE.base) { m = shadeHex(m, sh); s = shadeHex(s, sh); }
  if (accent) { if (sh) sc = shadeHex(accent, sh); co = shadeHex(sc, -0.3); }
  for (let c = a; c <= b; c++) { L.p(c, 6, c === a || c === b ? s : (c === 5 || c === 6) ? co : m); for (let r = 7; r <= 9; r++) L.p(c, r, c === a || c === b ? s : m); }
  if (st.vent) { for (let r = 7; r <= 9; r++) L.p(6, r, st.vent); return; }
  if (!sc) return;
  const cols = stripes === 'single' ? [5, 6] : [4, 7];
  for (let r = 6; r <= 9; r++) cols.forEach(c => L.p(c, r, sc));
}
function shadeHex(hex, f) { return shade(hex, f); }
function drawHead(L, cast, overOnly) {
  const pal = Object.assign({ S: cast.skin }, cast.pal);
  if (!overOnly) L.rows(0, -2, cast.head, pal);
  else if (cast.over) L.rows(0, 6, cast.over, pal);
}
function drawHeadItem(L, item, cast, dept, garment) {
  const hi = headInfo(cast); const t = hi.top; const dc = D[dept] ? D[dept].color : C.cyan;
  const fill = (r, a, b, col) => { for (let c = a; c <= b; c++) L.p(c, r, col); };
  if (item === 'headset' || item === 'headphones') {
    const band = item === 'headset' ? '#1a1a22' : '#5a5a6e', cup = item === 'headset' ? '#1a1a22' : '#2a2a36';
    const s0 = hi.span(t); fill(t, s0[0] + 1, s0[1] - 1, band);
    const s1 = hi.span(t + 1); L.p(s1[0], t + 1, band); L.p(s1[1], t + 1, band);
    const se = hi.span(t + 3); const l = se[0] - 1, r = se[1] + 1;
    for (let k = 2; k <= 4; k++) { L.p(l, t + k, cup); L.p(r, t + k, cup); }
    if (item === 'headphones') { for (let k = 2; k <= 4; k++) { L.p(l - 1, t + k, cup); L.p(r + 1, t + k, cup); } }
    L.p(l, t + 3, dc); L.p(r, t + 3, dc);
  } else if (item === 'bucket') {
    const hat = '#262a3c', s0 = hi.span(t), s1 = hi.span(t + 1), s2 = hi.span(t + 2);
    fill(t - 1, s0[0] + 1, s0[1] - 1, hat); fill(t, s1[0], s1[1], hat); fill(t + 1, s1[0], s1[1], dc); fill(t + 2, s2[0] - 1, s2[1] + 1, hat);
  } else if (item === 'beanie' || item === 'beanieRose') {
    const knit = item === 'beanie' ? '#3a3a48' : shade(dc, -0.15), fold = item === 'beanie' ? dc : shade(dc, 0.3), s0 = hi.span(t), s1 = hi.span(t + 1), s2 = hi.span(t + 2);
    fill(t - 1, s0[0] + 1, s0[1] - 1, knit); fill(t, s1[0], s1[1], knit); fill(t + 1, s1[0], s1[1], knit); fill(t + 2, s2[0], s2[1], fold);
  } else if (item === 'hood') {
    const h = garment === 'OD' ? CREW_STYLE.OD.m : '#d8c838', d = '#8a8420';
    L.rows(0, 5, ['..h......h..', '..hhddddhh..', '...hhhhhh...'], { h, d });
  } else if (item === 'bandana') {
    L.rows(0, 5, ['...gGggggg..', '.....gg.....'], { g: dc, G: shade(dc, 0.35) });
  } else if (item === 'scarf') {
    L.rows(0, 5, ['...gwgwgwg..', '........g...', '........w...'], { g: dc, w: '#f4f1e8' });
  } else if (item === 'lanyard') {
    L.rows(0, 5, ['....aaaa....', '...a....a...'], { a: dc });
  } else if (item === 'silkscarf') {
    L.rows(0, 5, ['....adaa....', '.....aa.....'], { a: dc, d: '#f4f1e8' });
  }
}
function drawProp(L, item, cast, sleeve, build) {
  const A = CREW_BUILD[build][0] - 1, sk = cast.skin; const arm = (r0, r1) => { for (let r = r0; r <= r1; r++) { L.p(A, r, sleeve); L.p(A + 1, r, sleeve); } };
  const hand = r => { L.p(A, r, sk); L.p(A + 1, r, sk); };
  if (item === 'clipboard') { arm(3, 7); hand(2); L.rows(A - 1, -2, ['.c.', 'bbb', 'bbb', 'bbb'], { c: '#c8ccd8', b: '#8a5a2a' }); }
  else if (item === 'wristband') { arm(3, 7); L.p(A, 2, '#3ad17f'); L.p(A + 1, 2, '#3ad17f'); hand(1); hand(0); }
  else if (item === 'camera') { arm(3, 7); hand(2); L.rows(A - 2, -1, ['.kk.', 'kssk', 'kkkk'], { k: '#1a1a22', s: '#5ad0f0' }); }
  else if (item === 'filmcam') { arm(3, 7); hand(2); L.rows(A - 2, -1, ['.kk.', 'wwww', 'wkkw'], { k: '#1a1a22', w: '#c8ccd8' }); }
  else if (item === 'laptop') { for (let r = 3; r <= 8; r++) { L.p(A - 1, r, '#6a6e82'); L.p(A, r, '#a8aebc'); L.p(A + 1, r, sleeve); } L.p(A, 4, '#02c3de'); L.p(A - 1, 6, '#cc79a7'); L.p(A, 7, '#009e73'); }
  else if (item === 'mate') { arm(4, 7); hand(3); L.rows(A, -1, ['k.', 'o.', 'oo', 'bb'], { k: '#1a1a22', o: '#e8a020', b: '#2a4aa0' }); }
  else if (item === 'wave') { arm(2, 7); L.rows(A - 1, 0, ['s.s', 'sss'], { s: sk }); }
  else if (item === 'pins') { const [a, b] = CREW_BUILD[build]; L.p(a + 2, 7, '#f0e442'); L.p(b - 2, 8, '#cc79a7'); L.p(a + 4, 9, '#02c3de'); L.p(b - 1, 7, '#e0234a'); }
  else if (item === 'phone') { for (let r = 3; r <= 6; r++) L.p(A, r, sleeve); L.p(A + 1, 3, sleeve); L.p(A + 1, 2, sk); L.p(A + 2, 2, sk); L.p(A + 2, 1, '#1a1a22'); L.p(A + 2, 0, '#5ad0f0'); }
  else if (item === 'phonelow') { arm(4, 7); hand(3); L.rows(A, 1, ['kk', 'kc'], { k: '#1a1a22', c: '#5ad0f0' }); }
}
// ---- the answer items (back view) ----
// crossroad 1: on the head, sitting on the hair like the beanie always did
function drawLookHead(L, item, cast) {
  const hi = headInfo(cast), t = hi.top, s0 = hi.span(t), s1 = hi.span(t + 1), s2 = hi.span(t + 2);
  const fill = (r, a, b, col) => { for (let c = a; c <= b; c++) L.p(c, r, col); };
  const mid = (s1[0] + s1[1] + 1) / 2;
  if (item === 'beanie') {        // knit beanie with a turned-up cuff
    const k = '#8a6a9a', f = '#6a4e7a';
    fill(t - 1, s0[0] + 1, s0[1] - 1, k); fill(t, s1[0], s1[1], k); fill(t + 1, s1[0], s1[1], k); fill(t + 2, s2[0], s2[1], f);
    for (let c = s1[0] + 1; c < s1[1]; c += 2) L.p(c, t, '#9e80ae');
  } else if (item === 'capBack') { // cap worn backwards: the peak sits at the back, over the neck side
    const k = '#4f7f63', d = '#365a45';
    fill(t - 1, s0[0] + 1, s0[1] - 1, k); fill(t, s1[0], s1[1], k); fill(t + 1, s1[0], s1[1], d);
    fill(t + 2, Math.floor(mid) - 2, Math.ceil(mid) + 1, d);
    L.p(Math.floor(mid) - 1, t, '#6a9a7e');
  } else if (item === 'headset') { // light headset band over the top, small ear cups
    const band = '#b8bcc8', cup = '#6a6e82'; const se = hi.span(t + 3), l = se[0] - 1, r = se[1] + 1;
    fill(t, s0[0] + 1, s0[1] - 1, band); L.p(s1[0], t + 1, band); L.p(s1[1], t + 1, band);
    for (let k = 2; k <= 4; k++) { L.p(l, t + k, cup); L.p(r, t + k, cup); }
    L.p(l, t + 2, band); L.p(r, t + 2, band);
  } else if (item === 'flatcap') { // tweed flat cap, low and a little wider at the back
    const k = '#8a6a3a', d = '#6a5030', f = '#a8844e';
    fill(t - 1, s0[0] + 1, s0[1] - 1, k); fill(t, s1[0], s1[1], k); fill(t + 1, s1[0], s1[1], d);
    for (let c = s1[0] + 1; c < s1[1]; c += 3) L.p(c, t, f);
  }
}
// crossroad 2: around the neck, over the collar
function drawLookNeck(L, item) {
  if (item === 'collar') L.rows(0, 5, ['...wWWWWw...', '....w..w....'], { w: '#b8c8d8', W: '#e4eef6' });                 // shirt collar turned up
  else if (item === 'lanyard') L.rows(0, 5, ['....aaaa....', '...a....a...', '...a....a...'], { a: '#b0552a' });        // event lanyard
  else if (item === 'scarf') L.rows(0, 5, ['...gGgGgGg..', '..ggggggg...', '........G...', '........g...'], { g: '#4f7f63', G: '#6f9f83' });   // knit scarf, one end down the back
  else if (item === 'neckphones') L.rows(0, 5, ['..kmmmmmmk..', '..k......k..'], { m: '#9a9eb0', k: '#2a2a36' });   // headphones round the neck
}
// crossroad 3: in the hand (phone, microphone) or on the door at the driver's side (clipboard, notebook); the tiebreak
// wristband goes on that wrist (on the door arm when the hand is still free)
function drawLookHand(L, item, wrist, cast, sleeve, build) {
  const A = CREW_BUILD[build][0] - 1, sk = cast.skin, band = wrist ? LOOK_COL[wrist] : null;
  const arm = (r0, r1) => { for (let r = r0; r <= r1; r++) { L.p(A, r, sleeve); L.p(A + 1, r, sleeve); } };
  if (item === 'phone') {
    for (let r = 3; r <= 6; r++) L.p(A, r, sleeve); L.p(A + 1, 3, sleeve); L.p(A + 1, 2, sk); L.p(A + 2, 2, sk); L.p(A + 2, 1, '#5a5e70'); L.p(A + 2, 0, '#9a9eb0'); L.p(A + 2, -1, '#9a9eb0');   // the phone's light back
    if (band) { L.p(A, 3, band); L.p(A + 1, 3, band); }
  } else if (item === 'mic') {
    arm(3, 7); L.p(A, 2, sk); L.p(A + 1, 2, sk); L.rows(A, -1, ['mm', 'mm', 'kk'], { m: '#9a9eb0', k: '#2a2a36' });
    if (band) { L.p(A, 3, band); L.p(A + 1, 3, band); }
  } else if (item === 'clipboard' || item === 'notebook' || band) {
    for (let c = -2; c <= A; c++) { L.p(c, 8, sleeve); L.p(c, 9, sleeve); }   // forearm over the side of the windscreen to the door
    if (item === 'clipboard') L.rows(-8, 7, ['.mmm.', 'bwwwb', 'bwkwb', 'bwwwb', 'bwkwb', 'bbbbb'], { m: '#9a9eb0', b: '#8a5a2a', w: '#f4f1e6', k: '#a8a8b4' });
    else if (item === 'notebook') L.rows(-7, 8, ['dggg', 'dggg', 'dwww', 'dggg', 'dggg'], { d: '#365a45', g: '#4f7f63', w: '#e8e2d0' });
    L.p(-4, 9, sk); L.p(-3, 9, sk); L.p(-3, 8, sk);
    if (band) { L.p(-2, 8, band); L.p(-2, 9, band); }
  }
}
// crossroad 4: the jacket replaces the base racing jacket; the hoodie's hood lies on the back
function drawLookJacketTop(L, item, sh) {
  if (item === 'hoodie') L.rows(0, 5, ['..h......h..', '..hhddddhh..', '...hhhhhh...'], { h: shadeHex(LOOK_JACKET.hoodie.m, sh || 0), d: shadeHex(LOOK_JACKET.hoodie.s, sh || 0) });
  else if (item === 'denim') L.p(8, 7, '#e8c860');   // one enamel pin
  else if (item === 'bomber') { L.p(4, 6, LOOK_JACKET.bomber.co); L.p(7, 6, LOOK_JACKET.bomber.co); }   // ribbed collar
}
// crossroad 5: a small patch on the left shoulder
function drawLookPatch(L, col, build) { const a = CREW_BUILD[build][0]; const c = LOOK_COL[col]; L.p(a + 1, 7, shadeHex(c, 0.25)); L.p(a + 2, 7, c); L.p(a + 1, 8, c); L.p(a + 2, 8, shadeHex(c, -0.2)); }
// look: -1 / +1 turns the head (and what is worn on it) towards the mirror side and shows a cheek
function crewFigure(cast, look, layers) {
  const body = crewLayer(), head = crewLayer();
  layers.body(body); drawHead(head, cast, false); layers.head(head);
  const out = crewLayer();
  body.px.forEach((c, k) => { const [x, y] = k.split(',').map(Number); out.p(x, y, c); });
  head.px.forEach((c, k) => { const [x, y] = k.split(',').map(Number); out.p(x + (look || 0), y, c); });
  if (look) { const hi = headInfo(cast); for (const r of [hi.top + 3, hi.top + 4]) { const sp = hi.span(r); const x = (look < 0 ? sp[0] : sp[1]) + look; if (r < 6) out.p(x, r, cast.skin); } }
  const over = crewLayer(); drawHead(over, cast, true); over.px.forEach((c, k) => { const [x, y] = k.split(',').map(Number); out.p(x, y, c); });
  if (layers.top) layers.top(out);
  // lift: the whole figure one row up, the lowest jacket row repeated
  const c = mkCanvas(CREW_W, CREW_H); const cx = c.getContext('2d');
  out.px.forEach((col, k) => { const [x, y] = k.split(',').map(Number); cx.fillStyle = col; cx.fillRect(x + CREW_OX, y - 1 + CREW_OY, 1, 1); if (y === 9) cx.fillRect(x + CREW_OX, 9 + CREW_OY, 1, 1); });
  return c;
}
const CREW_CACHE = new Map();
function crewCanvas(key, make) { let c = CREW_CACHE.get(key); if (c) return c; if (CREW_CACHE.size > 160) CREW_CACHE.clear(); c = make(); CREW_CACHE.set(key, c); return c; }
function driverFigure(S, P, look) {
  const cast = P.driver, b = cast.build; const k = S.look || {};
  const J = LOOK_JACKET[k.jacket]; const sleeve = J ? shadeHex(J.m, P.shade) : CREW_STYLE.base.m;
  const key = ['D', S.seed, cast.id, k.head, k.neck, k.hand, k.jacket, k.patch, k.wrist, look].join('|');
  return crewCanvas(key, () => crewFigure(cast, look, {
    body(L) { if (J) drawJacket(L, J, b, null, null, P.shade); else drawJacket(L, CREW_STYLE.base, b, null, 'twin', 0); },
    head(L) { if (k.head) drawLookHead(L, k.head, cast); },
    top(L) {
      if (k.jacket) drawLookJacketTop(L, k.jacket, P.shade);
      if (k.neck) drawLookNeck(L, k.neck);
      if (k.patch) drawLookPatch(L, k.patch, b);
      if (k.hand || k.wrist) drawLookHand(L, k.hand, k.wrist, cast, sleeve, b);
    },
  }));
}
function coDriverFigure(P, dept, wave) {
  const cast = P.co, b = cast.build; const st = CREW_STYLE[dept]; let item = P.head[dept]; if (item === 'headphones') item = 'hood';
  const neck = ['hood', 'bandana', 'scarf', 'lanyard', 'silkscarf'].includes(item);
  return crewCanvas(['C', cast.id, dept, item, P.stripes, wave].join('|'), () => crewFigure(cast, 0, {
    body(L) { drawJacket(L, st, b, null, P.stripes, 0); },
    head(L) { if (!neck) drawHeadItem(L, item, cast, dept, dept); },
    top(L) {
      if (neck) drawHeadItem(L, item, cast, dept, dept);
      if (dept === 'PE') drawProp(L, 'pins', cast, st.m, b);
      for (let r = -wave; r <= 6; r++) { L.p(9, r, st.m); L.p(10, r, st.m); }   // waving arm, as the co-driver always did
      L.p(9, -1 - wave, cast.skin); L.p(10, -1 - wave, cast.skin); L.p(9, -2 - wave, cast.skin); L.p(10, -2 - wave, cast.skin);
    },
  }));
}
// drawPlayer hook: driver and co-driver for the convertible; other vehicles keep their traced drivers (and the simple
// co-driver figure, should one ever ride along)
function drawCrew(g, ctx, V, vstyle, R, fi, x0, y0, sc, t, S) {
  if (vstyle !== 'car') {
    if (V.codriver && R.codriver) { const cd = R.codriver; const dc = D[V.codriver].color; const hx = x0 + Math.round(cd.x * sc) - 3, hy = y0 + Math.round(cd.y * sc) - 3; g.R(hx + 1, hy, 5, 4, HAIR[2]); g.R(hx, hy + 4, 7, 3, dc); const w = Math.floor(t * 3) % 2; g.R(hx + 7, hy - 3 - w, 2, 6, dc); g.R(hx + 7, hy - 5 - w, 2, 2, SKIN[0]); }
    return;
  }
  const dx = frameDx(R.frames[fi], 2, 'Q', 9); const nm = R.names[fi]; const look = nm === 'lookL' ? -1 : nm === 'lookR' ? 1 : 0;
  S = S || crewState(V); const P = crewPick(S.seed);
  if (S.cast) P.driver = CREW_CAST.find(c => c.id === S.cast) || P.driver;   // test hook only
  if (S.coCast) P.co = CREW_CAST.find(c => c.id === S.coCast) || P.co;
  ctx.drawImage(driverFigure(S, P, look), x0 + 10 + dx - CREW_OX, y0 - CREW_OY);
  if (V.codriver) ctx.drawImage(coDriverFigure(P, V.codriver, Math.floor(t * 3) % 2), x0 + 27 + dx - CREW_OX, y0 - CREW_OY);
}
