// ==================================================================
// START Run v4 — core: sceneries, vehicle classes, traced sprites, textures
// Concept: Szeneriekatalog v1.2, Phase 10 (one vehicle per scenery, 1-2 special tracks,
// shorter and richer stages, no preselection, in-world signs, traced references).
// ==================================================================
const alt = j => (j % 2 ? 1 : -1);
const FAM = { F1: 'Kiez-Altbau', F2: 'Water', F3: 'Green & open', F4: 'East modern', F5: 'Campus & science', F6: 'Startup & conversion', F7: 'City West & edge', F8: 'Festivals & culture' };
const WATER_SIDES = new Set(['water', 'lake', 'moat']), GREEN_SIDES = new Set(['park', 'forest', 'field', 'gardens', 'villas', 'hill', 'linden']);
const URBAN_SIDES = new Set(['altbau', 'altP', 'shops', 'city', 'pna', 'platte', 'kma', 'oldtown', 'industry', 'brewwall', 'glass', 'campus', 'hall', 'market']);
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth5 = u => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };   // C2-continuous ramp for track geometry the vehicle follows
const ROAD_SURF = new Set(['asphalt', 'cobble']);

// ---- vehicle -> track class ------------------------------------------------
// road: asphalt street · tram: rails in the street · via: U-Bahn on the viaduct deck · water: canal/river
// path: bike/park path · rope: cable car · roof: rooftop parking deck · runway: airfield
const VCLASS = { car: 'road', sports: 'road', float: 'road', boat: 'water', ferry: 'water', tram: 'tram', ubahn: 'via', bike: 'path', cargo: 'path', scooter: 'path', board: 'path', gondola: 'rope' };
function trackClassOf(sd) { if (sd.surf === 'roof') return 'roof'; if (sd.surf === 'runway') return 'runway'; return VCLASS[sd.veh] || 'road'; }
// a special track: vehicle is not the cabrio, or the surface is not a road (phase 10.2)
function isSpecialSet(id) { const s = SETS[id]; return !!s && (s.veh !== 'car' || !ROAD_SURF.has(s.surf)); }
// player sprite per vehicle (traced, 25 px per metre of width)
const VSPR = { car: 'cabrioRear', sports: 'sportsRear', float: 'floatRear', truck: 'soundTruckRear', boat: 'boatRear', ferry: 'ferryRear', tram: 'tramRear', ubahn: 'ubahnRearK', bike: 'bikeRear', cargo: 'cargoRear', scooter: 'scooterRear', board: 'boardRear', gondola: 'gondolaRear' };
// camera height above the vehicle's own plane (metres)
const VCH = { car: 2.7, sports: 2.5, float: 2.9, truck: 2.9, boat: 2.6, ferry: 2.8, tram: 2.6, ubahn: 2.7, bike: 2.3, cargo: 2.3, scooter: 2.3, board: 2.2, gondola: 3.4 };
const VMULT = { car: 1, sports: 1.3, boat: 0.72, ferry: 0.68, tram: 0.85, ubahn: 0.92, bike: 0.6, cargo: 0.55, scooter: 0.62, board: 0.62, gondola: 0.75, float: 0.5, truck: 0.5 };
// how the vehicle signals a lane change
const VSIG = { car: 'blink', sports: 'blink', float: 'blink', truck: 'blink', boat: 'look', ferry: 'look', tram: 'rail', ubahn: 'rail', bike: 'hand', cargo: 'hand', scooter: 'hand', board: 'look', gondola: 'rail' };

// ---- world scale -------------------------------------------------------------
const SEG = 200, ROADW = 1000, MU = 208;          // world units: a segment is ~0.96 m, 208 units per metre
const DRAW = 210;                                  // draw distance in segments
const VC = 90 / 3.6 * MU / SEG;                    // cruise speed in segments per second: website v1.5 (user) the car cruises at 90 km/h, about 5 % slower (v5.3: 95, v5.2: 105, v5: 119)
const CAMD_CRUISE = 0.92, CAMD_STOP = 1.6;         // focal length: wide while driving, a gentle telephoto at the stop line
const LWP = 4.5 * MU;                              // lane / track spacing under the portal (one sign board per lane)
const SPREAD = 0.7;
const JOIN = 72;
const chU = veh => (VCH[veh] || 2.7) * MU;
const playerZ = (camd, ch) => camd * ch * HW / HH;

// class geometry (units): half width of the travelled surface, home lane, height of the land beside it (metres, relative)
const CLS = {
  road: { hw: ROADW, home: 0.5 * ROADW, land: 0, side: 1.85 * ROADW, lanes: true },
  tram: { hw: ROADW, home: 0.5 * ROADW, land: 0, side: 1.85 * ROADW, lanes: false },
  via: { hw: 4.3 * MU, home: 1.85 * MU, land: -6.2, side: 2.9 * ROADW, lanes: false },
  water: { hw: 11 * MU, home: 3.2 * MU, land: 1.7, side: 11 * MU + 9 * MU, lanes: true },
  path: { hw: 2.6 * MU, home: 1.1 * MU, land: 0, side: 2.3 * ROADW, lanes: true },
  rope: { hw: 1.4 * MU, home: 0, land: -16, side: 3.2 * ROADW, lanes: false },
  roof: { hw: 1.35 * ROADW, home: 0.6 * ROADW, land: -21, side: 3.4 * ROADW, lanes: true },
  runway: { hw: 1.6 * ROADW, home: 0.5 * ROADW, land: 0, side: 3.2 * ROADW, lanes: true },
};
// sign style per class (phase 10.1: forks in the world, clearly visible)
const SIGNSTYLE = {
  road: { bg: '#123c8c', fg: '#ffffff', edge: '#ffffff', name: '#ffffff', num: '#123c8c', numBg: '#ffffff', picto: '#f0e442', post: '#8a92a4', head: '#0a2a66' },
  tram: { bg: '#14141c', fg: '#ffcf3a', edge: '#5a5a66', name: '#ffcf3a', num: '#14141c', numBg: '#ffcf3a', picto: '#ffffff', post: '#5a6a5a', head: '#f0c020' },
  via: { bg: '#14141c', fg: '#ffcf3a', edge: '#f0c020', name: '#ffcf3a', num: '#14141c', numBg: '#f0c020', picto: '#ffffff', post: '#6a7a72', head: '#f0c020' },
  water: { bg: '#f4f4f0', fg: '#123c8c', edge: '#123c8c', name: '#123c8c', num: '#ffffff', numBg: '#123c8c', picto: '#d9234a', post: '#6a4a2a', head: '#123c8c' },
  path: { bg: '#ffffff', fg: '#c8102e', edge: '#c8102e', name: '#c8102e', num: '#ffffff', numBg: '#2e9a4a', picto: '#2e9a4a', post: '#9aa0a8', head: '#2e9a4a' },
  rope: { bg: '#2a2a3a', fg: '#ffffff', edge: '#e8735a', name: '#ffffff', num: '#2a2a3a', numBg: '#e8735a', picto: '#e8735a', post: '#c8ccd8', head: '#e8735a' },
  roof: { bg: '#f0c020', fg: '#14141c', edge: '#14141c', name: '#14141c', num: '#f0c020', numBg: '#14141c', picto: '#14141c', post: '#5a5a62', head: '#14141c' },
  runway: { bg: '#14141c', fg: '#f0d020', edge: '#f0d020', name: '#f0d020', num: '#14141c', numBg: '#f0d020', picto: '#f0d020', post: '#5a5a62', head: '#f0d020' },
};

// ---- sceneries (v3 data + v4 classes) ------------------------------------------
const TINTS = {   // time of day -> colour multiplier for daylight art, lit windows share, brightness for v3 art
  day: { m: [1, 1, 1], lit: 0, b: 1.3 }, noon: { m: [1.04, 1.04, 1.02], lit: 0, b: 1.38 }, dawn: { m: [0.95, 0.86, 0.9], lit: 0.12, b: 1.14 },
  golden: { m: [1.0, 0.84, 0.68], lit: 0.18, b: 1.1 }, dusk: { m: [0.7, 0.6, 0.76], lit: 0.4, b: 1 }, blue: { m: [0.5, 0.56, 0.82], lit: 0.5, b: 1 }, night: { m: [0.38, 0.38, 0.56], lit: 0.55, b: 1 },
};
const SETS = {};
SCN.forEach(s => {
  const p = s.pal, dark = ['night', 'blue', 'dusk'].includes(s.time), day = ['day', 'noon', 'dawn'].includes(s.time);
  const land = p.ground, green = /^#[0-9a-f]{6}$/.test(land) && (parseInt(land.slice(3, 5), 16) > parseInt(land.slice(1, 3), 16) + 6) ? land : mix(land, '#3a6a3a', 0.6);
  const water = day ? ['#3a78c0', '#3270b4'] : s.time === 'golden' ? ['#2a4a8a', '#30528f'] : ['#0b2a6e', '#0d3080'];
  const road = p.road; const tm = TINTS[s.time] ? s.time : 'night';
  const gr = { land: [land, shade(land, -0.06)], green: [green, shade(green, -0.07)], water, sparkle: day ? '#bfe0ff' : '#5a9ae0', road: [road, shade(road, 0.05)], walk: [mix(road, '#ffffff', 0.16), mix(road, '#ffffff', 0.22)], lane: '#e8e8f0', curbA: p.accent, curbB: day ? '#f4f4f8' : shade(road, -0.3),
    haze: mix(p.sky2, land, 0.45), mosaic: !GREEN_SIDES.has((RS[s.id] || {}).L) };
  const sd = Object.assign({}, s, { rs: RS[s.id] || { L: 'city', R: 'city', a: [], b: [], f: [], sp: [], sk: [['tv', 300]] }, gr, desc: s.anchor, area: s.place, tint: tm, finale: s.role === 'finale' || s.role === 'finale_alt' });
  sd.cls = trackClassOf(sd); sd.special = sd.veh !== 'car' || !ROAD_SURF.has(sd.surf);
  sd.vstyle = s.id === 'rave' ? 'truck' : s.veh;
  SETS[s.id] = sd;
});
// v5: sceneries without enough photo material are no longer driven (their data, assets and catalogue entry stay)
const V5_OFF = new Set(typeof V5SCN !== 'undefined' ? Object.keys(V5SCN).filter(k => V5SCN[k].dec === 'remove') : []);
const SET_IDS = SCN.filter(s => !s.role && !V5_OFF.has(s.id)).map(s => s.id);       // the sceneries reachable through answers
const POOLS = ['EV', 'GR', 'OD', 'PE', 'PA', 'NEU'];
const SET_ICON = {
  F1(g, x, y, c) { g.R(x + 1, y + 1, 9, 8, '#8a6a4a'); for (let i = 0; i < 3; i++) g.P(x + 2 + i * 3, y + 3, C.warm); g.R(x + 1, y, 9, 1, c); },
  F2(g, x, y, c) { g.R(x, y + 6, 11, 3, '#3a7ad0'); g.R(x + 3, y + 2, 5, 4, C.white); g.R(x + 5, y, 1, 2, c); },
  F3(g, x, y, c) { g.circ(x + 5, y + 3, 3, '#2f8a4a', true); g.R(x + 4, y + 6, 2, 3, '#6a4430'); g.P(x + 8, y + 1, c); },
  F4(g, x, y, c) { g.R(x + 2, y, 7, 9, '#7a7a8a'); for (let i = 0; i < 3; i++) g.R(x + 3, y + 1 + i * 3, 5, 1, c); },
  F5(g, x, y, c) { g.R(x + 1, y + 4, 9, 5, '#c8ccd8'); g.circ(x + 5, y + 3, 2, '#f4f6fa', true); g.P(x + 9, y + 1, c); },
  F6(g, x, y, c) { g.R(x + 1, y + 3, 9, 6, '#8c3a2a'); g.R(x + 2, y, 7, 3, '#7ab0d0'); g.P(x + 5, y + 5, c); },
  F7(g, x, y, c) { g.R(x + 4, y, 3, 9, '#b8a890'); g.R(x + 1, y + 6, 9, 3, '#8a8078'); g.P(x + 5, y + 1, c); },
  F8(g, x, y, c) { g.R(x, y + 5, 11, 4, '#e8735a'); for (let i = 0; i < 4; i++) g.P(x + 1 + i * 3, y + 1 + (i % 2), [c, C.yellow, C.cyan, '#3ad17f'][i]); },
};
function setIcon(g, id, x, y) { const s = SETS[id]; (SET_ICON[s.fam] || SET_ICON.F1)(g, x, y, s.pal.accent); }

// ---- traced reference sprites (REFD, run-length encoded) ---------------------
const REFRAW = {};
function refRaw(key) {
  if (REFRAW[key]) return REFRAW[key];
  if (!/_v5$/.test(key) && REFD[key + '_v5']) return (REFRAW[key] = refRaw(key + '_v5'));   // v5: re-traced from photos (group D) - the old entry stays in the library
  const e = REFD[key]; if (!e) return null;
  const pal = {}; for (let i = 0; i + 6 < e.p.length + 1; i += 7) pal[e.p[i]] = '#' + e.p.slice(i + 1, i + 7);
  const dec = s => { let out = '', num = ''; for (const ch of s) { if (ch >= '0' && ch <= '9') num += ch; else { out += ch.repeat(num ? +num : 1); num = ''; } } return out; };
  const f0 = e.f[0].split('|').map(dec); const frames = e.f.map((f, fi) => fi === 0 ? f0 : f.split('|').map((r, y) => r === '' ? f0[y] : dec(r)));
  let palN = null; if (e.pn) { palN = {}; for (let i = 0; i + 6 < e.pn.length + 1; i += 7) palN[e.pn[i]] = '#' + e.pn.slice(i + 1, i + 7); }
  return (REFRAW[key] = { w: e.w, h: e.h, m: e.m || 0.25, pal, palN, win: e.win || '', place: e.place || null, v5: e.v5 || null, frames, names: e.n || [], codriver: e.codriver, trackX: e.trackX, yOff: e.yOffset_m || 0 });
}
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// decode a traced sprite into canvases; opt: { tint: [r,g,b], lit: share of lit windows, win: 'kg' palette letters that are windows, pal: {letter: hex} overrides, flip, crop: [x0, x1] }
function refCanvas(key, opt) {
  opt = opt || {}; const R = refRaw(key); if (!R) return null;
  const pal = Object.assign({}, R.pal, opt.pal || {}); const t = opt.tint || [1, 1, 1];
  const cols = {}; for (const k in pal) { const c = hexRGB(pal[k]); cols[k] = [Math.min(255, c[0] * t[0]), Math.min(255, c[1] * t[1]), Math.min(255, c[2] * t[2])]; }
  if (opt.palRaw) for (const k in opt.palRaw) cols[k] = hexRGB(opt.palRaw[k]);   // v5 night palettes: traced colours, not tinted
  const warm = [[255, 207, 122], [255, 230, 176], [255, 186, 90]];
  const x0 = opt.crop ? opt.crop[0] : 0, x1 = opt.crop ? opt.crop[1] : R.w, w = x1 - x0;
  return R.frames.map((rows, fi) => {
    const c = mkCanvas(w, R.h); const ctx = c.getContext('2d'); const id = ctx.createImageData(w, R.h); const d = id.data;
    for (let y = 0; y < R.h; y++) { const row = rows[y]; for (let x = x0; x < x1; x++) { const ch = row[x]; if (ch === '.' || ch === undefined) continue; let col = cols[ch]; if (!col) continue;
      if (opt.lit && opt.win && opt.win.includes(ch)) { const hv = hashStr(key + ((x >> 2) + (opt.seed || 0)) + ':' + (y >> 3)) % 100; if (hv < opt.lit * 100) col = warm[hv % 3]; }
      const xx = opt.flip ? (x1 - 1 - x) : (x - x0); const o = (y * w + xx) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; } }
    ctx.putImageData(id, 0, 0); return c;
  });
}
// sprite cache for the renderer: key 'R:<ref>[:tint][:flip]' -> {c, w, h, m}
function refSprite(key, tint, flip, lm) {
  const ck = 'R:' + key + ':' + (tint || '') + (flip ? ':f' : '') + (lm ? ':lm' : ''); if (SPR[ck]) return SPR[ck];
  const R = refRaw(key); if (!R) return getSprite('missing');
  const T = TINTS[tint] || TINTS.day; const win = R.win || (/altbau|platte|kma|frankfurter|gedaechtnis|kulturbrauerei|nollendorf|arminius|roofStair/.test(key) ? 'kgpG' : '');
  // v5: sprites traced with their own night palette (floodlit landmarks, lit lanterns) use it after dark instead of a generic tint
  if (R.palN && tint && T.lit > 0.3) { const c = refCanvas(key, { tint: T.m, palRaw: R.palN, lit: T.lit, win, flip }); return (SPR[ck] = { c, w: R.w, h: R.h, m: R.m, raw: R }); }
  // landmarks are floodlit after dark: a warmer, lighter tint than ordinary buildings
  const m = lm && T.lit > 0.3 ? T.m.map((v, i) => lerp(v, [1.0, 0.9, 0.74][i], 0.55)) : T.m;
  const c = refCanvas(key, { tint: tint ? m : null, lit: tint ? T.lit : 0, win, flip });
  return (SPR[ck] = { c, w: R.w, h: R.h, m: R.m, raw: R });
}
// v3 hand-drawn sprites, baked once per time of day (v3 art is night-oriented and was brightened for day)
function litSprite(key, tint) {
  const ck = 'L:' + key + ':' + tint; if (SPR[ck]) return SPR[ck];
  const s = getSprite(key); const b = (TINTS[tint] || TINTS.night).b; if (b === 1) return (SPR[ck] = s);
  const cs = s.c.map(src => { const c = mkCanvas(s.w, s.h); const x = c.getContext('2d'); x.filter = `brightness(${b})`; x.drawImage(src, 0, 0); return c; });
  return (SPR[ck] = { c: cs, w: s.w, h: s.h });
}

// ---- wall textures (facades along the street, end faces, quays, viaducts, tree lines) -----
// Facades are cut from the traced Altbau / WBS 70 / Karl-Marx-Allee sprites (the side strip is removed; the
// side face is rendered as a real end face in 3D). Variants: recoloured stucco, shop fronts, storey height.
const TEX = {};
const FACADE_BASE = {
  altA: { key: 'altbauA_R', side: 15, win: 'kg', light: ['a', 'b', 'f'], mid: ['c'], depth: 13, roof: 'r' },
  altB: { key: 'altbauB_R', side: 15, win: 'kg', light: ['a', 'b', 'f'], mid: ['c'], depth: 13, roof: 'r' },
  altC: { key: 'altbauC_R', side: 15, win: 'k', light: ['a', 'b', 'f'], mid: ['c'], depth: 13, roof: 'r' },
  pl1: { key: 'platteWBS70_1_R', side: 21, win: 'kgp', light: ['a', 'b', 'f'], mid: ['c'], depth: 12, roof: null },
  pl2: { key: 'platteWBS70_2_R', side: 21, win: 'kgp', light: ['a', 'b', 'f'], mid: ['c'], depth: 12, roof: null },
  kma: { key: 'kmaFacade_R', side: 8, win: 'kg', light: ['a', 'b'], mid: ['c'], depth: 14, roof: null },
};
const STUCCO = [null, ['#f2e6c8', '#e2d2ae', '#c4b088'], ['#e8d0c8', '#d6b8ac', '#b8968a'], ['#d8e0e4', '#c2ccd2', '#9eaab2'], ['#f0dca0', '#e0c47c', '#c0a058'], ['#dcd4c4', '#c8bea8', '#a89c84'], ['#c8d4b8', '#b4c0a2', '#92a080'], ['#e8c0a0', '#d8a884', '#b88a68']];
const SHOPS = [['#c4583a', '#ffe6b0'], ['#2a6a4a', '#d0f0d0'], ['#3a3a8a', '#9adfff'], ['#8a2a4a', '#ffc0d8'], ['#2a2a2a', '#f0e442'], ['#6a4a2a', '#ffcf7a']];
function facadeTex(base, variant, tint, sg) {
  const F = FACADE_BASE[base]; const kL = F.key.replace(/_R$/, '_L'); const left = sg < 0 && kL !== F.key && REFD[kL];   // v5: the left side of the street uses the mirrored traces (_L)
  const key = left ? kL : F.key; const ck = base + ':' + variant + ':' + tint + (left ? ':L' : ''); if (TEX[ck]) return TEX[ck];
  const R = refRaw(key); const T = TINTS[tint] || TINTS.day;
  const st = STUCCO[variant % STUCCO.length]; const pal = {};
  if (st && base.startsWith('alt')) { F.light.forEach((k, i) => { if (R.pal[k]) pal[k] = st[Math.min(i, 1)]; }); F.mid.forEach(k => { if (R.pal[k]) pal[k] = st[2]; }); }
  if (st && base.startsWith('pl')) { if (R.pal.b) pal.b = st[0]; if (R.pal.c) pal.c = st[2]; }
  const c = refCanvas(key, { tint: T.m, lit: T.lit, win: F.win, pal, crop: left ? [0, R.w - F.side] : [F.side, R.w], seed: variant * 7 })[0];
  // ground floor use: shop front colours and awnings (Altbau only)
  if (base.startsWith('alt') && variant % 3 !== 2) { const g = makeG(c.getContext('2d')); const sh = SHOPS[(variant * 5 + base.length) % SHOPS.length]; const gy = R.h - 15;
    for (let x = 3; x < c.width - 8; x += 19) { if (hashStr(ck + x) % 3 === 0) continue; g.R(x, gy, 12, 2, sh[0]); g.R(x + 1, gy + 2, 10, 1, shade(sh[0], -0.3)); if (T.lit > 0.3) g.R(x + 1, gy + 4, 10, 6, rgba(sh[1], 0.55)); } }
  return (TEX[ck] = { c, w: c.width, h: c.height, m: 0.25, depth: F.depth, base, roof: F.roof, pal: R.pal, key });
}
// end face (Brandwand / gable) for a facade family, at 4 px per metre
function endTex(base, tint, h) {
  const ck = 'end:' + base + ':' + tint + ':' + h; if (TEX[ck]) return TEX[ck];
  const F = FACADE_BASE[base] || FACADE_BASE.altA; const R = refRaw(F.key); const T = TINTS[tint] || TINTS.day;
  const wpx = Math.round(F.depth * 4); const c = mkCanvas(wpx, h); const g = makeG(c.getContext('2d'));
  const tc = col => { const v = hexRGB(col); return '#' + v.map((x, i) => Math.round(Math.min(255, x * T.m[i] * 0.74)).toString(16).padStart(2, '0')).join(''); };
  const wall = tc(R.pal.d || '#8a8374'), wall2 = tc(R.pal.c || '#b9b2a2'), roof = tc(R.pal.r || R.pal.R || '#5d4f4a');
  const rows = R.frames[0]; let top = 0; while (top < rows.length && rows[top].slice(0, F.side).split('').every(ch => ch === '.')) top++;
  const roofH = base.startsWith('alt') ? 14 : 0; const bodyTop = top + roofH;
  g.R(0, bodyTop, wpx, h - bodyTop, wall);
  for (let y = bodyTop + 3; y < h; y += 7) for (let x = (y * 3) % 9; x < wpx; x += 13) g.R(x, y, 4, 1, wall2);      // weathered render
  if (roofH) for (let y = 0; y < roofH; y++) { const inset = Math.round((roofH - y) * 0.9); g.R(inset, top + y, wpx - inset * 2, 1, y < 2 ? shade(roof, 0.15) : roof); }
  else { g.R(0, bodyTop, wpx, 2, shade(wall, 0.12)); }
  if (base.startsWith('pl')) for (let y = bodyTop + 4; y < h; y += 11) g.R(0, y, wpx, 1, shade(wall, -0.15));   // panel joints
  if (base === 'kma') for (let y = bodyTop + 6; y < h - 18; y += 12) for (let x = 6; x < wpx - 6; x += 12) g.R(x, y, 4, 6, tc('#2e3440'));
  return (TEX[ck] = { c, w: wpx, h, m: 0.25 });
}
// procedural facades for families without a traced reference (all own designs)
function procTex(kind, tint, v) {
  const ck = 'p:' + kind + ':' + tint + ':' + (v || 0); if (TEX[ck]) return TEX[ck];
  const T = TINTS[tint] || TINTS.day; const tcol = col => { const x = hexRGB(col); return '#' + x.map((q, i) => Math.round(Math.min(255, q * T.m[i])).toString(16).padStart(2, '0')).join(''); };
  const lit = (x, y) => T.lit > 0 && (hashStr(ck + (x >> 2) + ':' + (y >> 3)) % 100) < T.lit * 100;
  const warm = '#ffcf7a', dark = tcol('#2a3038');
  let w = 96, h = 64, c, g; const mk = (ww, hh) => { w = ww; h = hh; c = mkCanvas(w, h); g = makeG(c.getContext('2d')); };
  if (kind === 'brick' || kind === 'ybrick') {           // Gründerzeit brick industry / brewery (round-arched windows)
    mk(96, 64); const b = tcol(kind === 'ybrick' ? '#c8a050' : '#9a4a30'), bd = shade(b, -0.22);
    g.R(0, 0, w, h, b); for (let y = 2; y < h; y += 3) g.R(0, y, w, 1, bd); g.R(0, 0, w, 3, shade(b, -0.35));
    for (let x = 6; x < w - 6; x += 12) for (let y = 10; y < h - 8; y += 20) { g.R(x, y + 2, 7, 11, lit(x, y) ? warm : dark); g.R(x + 1, y + 1, 5, 1, lit(x, y) ? warm : dark); g.R(x - 1, y, 9, 1, shade(b, 0.18)); }
    for (let x = 0; x < w; x += 24) g.R(x, 0, 3, h, shade(b, -0.12));
  } else if (kind === 'glass') {                          // Mediaspree glass office
    mk(120, 120); const f = tcol('#5a7a9a'), m = tcol('#c8d0dc');
    g.R(0, 0, w, h, f); for (let y = 0; y < h; y += 8) { g.R(0, y, w, 1, m); for (let x = 0; x < w; x += 6) { g.R(x, y, 1, 8, m); if (lit(x, y)) g.R(x + 1, y + 1, 5, 7, '#ffe6b0'); else if ((x + y) % 18 === 0) g.R(x + 1, y + 1, 2, 7, tcol('#9adfff')); } }
  } else if (kind === 'campus') {                         // research / campus building, white bands
    mk(120, 64); const wb = tcol('#e8e8ec'), gl = tcol('#3a4a5a');
    g.R(0, 0, w, h, wb); for (let y = 6; y < h - 4; y += 12) { g.R(0, y, w, 6, gl); for (let x = 0; x < w; x += 8) { g.R(x, y, 1, 6, wb); if (lit(x, y)) g.R(x + 1, y + 1, 6, 4, '#ffe6b0'); } }
    g.R(0, h - 12, w, 12, tcol('#9aa0a8')); g.R(0, 0, w, 2, tcol('#6a6a72'));
  } else if (kind === 'oldtown') {                        // Spandau / Köpenick small town houses with gables
    mk(40, 48); const cols = ['#e8d0a8', '#d8b8a0', '#c8d0c0', '#f0e0b8']; const wc = tcol(cols[(v || 0) % 4]);
    for (let y = 16; y < h; y++) g.R(0, y, w, 1, wc); for (let r = 0; r < 18; r++) g.R(20 - r, r, r * 2 + 1, 1, tcol('#8a3a2a'));
    for (let x = 5; x < w - 4; x += 10) for (let y = 22; y < h - 10; y += 12) g.R(x, y, 5, 7, lit(x, y) ? warm : dark); g.R(16, h - 12, 8, 12, tcol('#5a3a20'));
  } else if (kind === 'quay') {                           // granite quay wall with a mooring ring
    mk(48, 8); const s = tcol('#7a7468'), sd = shade(s, -0.25); g.R(0, 0, w, h, s); g.R(0, 0, w, 1, shade(s, 0.3)); for (let x = 0; x < w; x += 8) g.R(x + ((x / 8) % 2) * 4, 3, 1, 5, sd); g.R(0, 4, w, 1, sd); g.R(22, 2, 3, 3, tcol('#4a4a4a'));
  } else if (kind === 'trees') {                          // tree line (mid-distance green wall with an irregular crown)
    mk(96, 56); const a = tcol(v === 1 ? '#2a5a3a' : '#3a6a3a'), b2 = shade(a, -0.2), hi = shade(a, 0.15);
    for (let x = 0; x < w; x++) { const top = 10 + Math.round(6 * Math.sin(x * 0.21) + 4 * Math.sin(x * 0.57 + 1) + (hashStr('tr' + x) % 3)); g.R(x, top, 1, h - top, (x % 7 < 3) ? a : b2); if ((x * 5) % 11 === 0) g.P(x, top + 1, hi); }
    for (let x = 4; x < w; x += 9) g.R(x, h - 14, 2, 14, tcol('#4a3a2a'));
  } else if (kind === 'pines') {
    mk(96, 72); const a = tcol('#1f4a32'), b2 = shade(a, -0.25);
    for (let x = 0; x < w; x++) { const ph = x % 12; const top = 6 + Math.abs(ph - 6) * 2 + (hashStr('pn' + x) % 4); g.R(x, top, 1, 34 - top / 2, ph < 6 ? a : b2); g.R(x, 40, 1, h - 40, ph === 6 ? tcol('#7a4a2a') : shade(b2, -0.2)); }
  } else if (kind === 'hedge') {
    mk(32, 8); const a = tcol('#3a7a3a'); g.R(0, 1, w, 7, a); for (let x = 0; x < w; x += 3) g.P(x, 0, shade(a, 0.2)); for (let x = 1; x < w; x += 4) g.P(x, 4, shade(a, -0.2));
  } else if (kind === 'fence') {                          // railing (U-Bahn deck, bridges) traced post rhythm: post every 1.5 m
    mk(24, 6); const p = tcol('#6a7a72'), l = shade(p, 0.25); g.R(0, 0, w, 1, l); g.R(0, 3, w, 1, p); for (let x = 0; x < w; x += 6) g.R(x, 0, 1, 6, p);
  } else if (kind === 'villa') {
    mk(64, 48); const wc = tcol('#e8e0d0'); g.R(6, 18, 52, 30, wc); for (let r = 0; r < 16; r++) g.R(32 - r * 2, 2 + r, r * 4 + 1, 1, tcol('#7a3a2a'));
    for (let x = 12; x < 54; x += 10) for (let y = 24; y < 42; y += 10) g.R(x, y, 5, 6, lit(x, y) ? warm : dark);
  } else if (kind === 'lauben') {                          // allotment huts behind the hedge
    mk(64, 20); for (let i = 0; i < 4; i++) { const x = i * 16 + 2; const col = tcol(['#c8a060', '#a0c0d0', '#d08a6a', '#e0d090'][i]); g.R(x, 8, 11, 12, col); for (let r = 0; r < 6; r++) g.R(x + 5 - r, 2 + r, r * 2 + 1, 1, tcol('#8a3a2a')); g.R(x + 3, 12, 3, 4, lit(x, 12) ? warm : dark); }
  } else if (kind === 'hallfront') {                       // generic market / factory hall with a saw-tooth roof
    mk(96, 48); const b = tcol('#a85a3a'); g.R(0, 12, w, h - 12, b); for (let x = 0; x < w; x += 16) for (let r = 0; r < 12; r++) g.R(x + r, 12 - r, 16 - r, 1, tcol('#5a5a62'));
    for (let x = 4; x < w; x += 12) g.R(x, 20, 8, 14, lit(x, 20) ? warm : tcol('#6a8aa0')); g.R(40, 34, 16, 14, tcol('#2a2a2a'));
  }
  return (TEX[ck] = { c, w, h, m: 0.25 });
}
// wall textures cut from traced landmark sprites (viaduct spans, arcades, market hall, parapets)
function refTex(key, tint, crop, frame) {
  const ck = 'rt:' + key + ':' + tint + ':' + (crop || '') + ':' + (frame || 0); if (TEX[ck]) return TEX[ck];
  const R = refRaw(key); const T = TINTS[tint] || TINTS.day;
  const cs = R.palN && T.lit > 0.3 ? refCanvas(key, { tint: T.m, palRaw: R.palN, lit: T.lit, win: R.win || 'kg', crop }) : refCanvas(key, { tint: T.m, lit: T.lit, win: R.win || 'kg', crop }); const c = cs[Math.min(cs.length - 1, frame || 0)];
  return (TEX[ck] = { c, w: c.width, h: c.height, m: R.m, key });
}
// skyline silhouettes from the traced *Sky sprites, recoloured to the haze of the scenery
function skySil(key, near, far) {
  const ck = 'sk:' + key + ':' + near + far; if (SPR[ck]) return SPR[ck];
  const R = refRaw(key); if (!R) return null; const pal = {}; const keys = Object.keys(R.pal);
  keys.forEach(k => { const v = hexRGB(R.pal[k]); const lum = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255; pal[k] = mix(near, far, clamp(lum * 0.7, 0, 0.6)); });
  const c = refCanvas(key, { pal })[0]; return (SPR[ck] = { c: [c], w: R.w, h: R.h });
}

