// ------------------------------------------------------------------
// Department characters on the result (website v1.5 visuals, sketches 09, 10 and 14)
// ------------------------------------------------------------------
// One 32 x 44 px figure per department, drawn with the game's palette, shown crisply scaled in the player's result UI:
// the podium (your path, co-driver), with a speech bubble holding the department's short description (DEPTS[].blurb),
// and the ranked list of the detail sheet, whose bubbles are built from the run (deptLine). The bubbles are real text; the canvases are images
// with an accessible name. No religious items or symbols.
// The five are students in their mid-twenties: the head is about a fifth of the height (crown y1, chin y9), long legs
// with the waist at y22, a narrow face with brows, jaw and chin, adult hair and casual layered clothes.
function pxCanvas(w, h) {
  const d = new Array(w * h).fill(null);
  const cv = {
    w, h, d,
    p(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (c && x >= 0 && x < w && y >= 0 && y < h) d[y * w + x] = c; },
    e(x, y) { if (x >= 0 && x < w && y >= 0 && y < h) d[y * w + x] = null; },
    r(x, y, ww, hh, c) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) cv.p(i, j, c); },
    ell(cx, cy, rx, ry, c, cond) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b <= 1 && (!cond || cond(x, y))) cv.p(x, y, c); } },
    canvas() { const c = mkCanvas(w, h); const x = c.getContext('2d'); d.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(i % w, Math.floor(i / w), 1, 1); } }); return c; },
  };
  return cv;
}
// head in front view, drawn straight onto the figure: face x13..18 / y3..8, chin x14..17 / y9, neck y10
const PERSONA_HAIR = { braids: ['#1a1210', '#4a3428'], bob: ['#101018', '#3a3a52'], curly: ['#b4522a', '#d8783e'], ponytail: ['#4a2e18', '#6a4428'], bald: ['#2b1b10', '#2b1b10'] };
function personaHead(cv, id, S, lip) {
  const Ss = shade(S, -0.22), INK = '#1a1020', [H, Hh] = PERSONA_HAIR[id], BR = id === 'curly' ? '#8a3a1a' : id === 'bald' ? '#2b1b10' : shade(H, -0.15);
  // hair behind and beside the face
  if (id === 'braids') for (let y = 3; y <= 17; y++) for (const x of [11, 12, 19, 20]) { if (y < 5 && (x === 11 || x === 20)) continue; cv.p(x, y, (x + (y >> 1)) % 2 ? H : Hh); }
  if (id === 'curly') { cv.ell(16, 5, 5.4, 5.2, H); cv.r(11, 6, 2, 6, H); cv.r(19, 6, 2, 6, H); [[13, 1], [17, 1], [11, 4], [20, 5], [12, 8], [19, 9], [11, 11], [20, 11]].forEach(([x, y]) => cv.p(x, y, Hh)); }
  if (id === 'bob') { cv.r(12, 2, 8, 8, H); cv.r(14, 1, 4, 1, H); }
  if (id === 'ponytail') { cv.r(19, 4, 2, 7, '#3a2412'); cv.p(20, 11, '#3a2412'); cv.p(19, 5, H); }
  // neck, ears, face; light from the left, so the right cheek and the jaw are in shade
  cv.r(14, 9, 4, 2, Ss);
  if (id === 'ponytail' || id === 'bald') { cv.r(12, 5, 1, 2, S); cv.r(19, 5, 1, 2, Ss); }
  cv.r(14, 2, 4, 1, S); cv.r(13, 3, 6, 6, S); cv.r(14, 9, 4, 1, S);
  cv.r(18, 3, 1, 6, Ss); cv.p(17, 9, Ss); cv.p(13, 8, Ss);
  cv.p(13, 4, BR); cv.p(14, 4, BR); cv.p(17, 4, BR); cv.p(18, 4, BR);   // brows
  cv.p(14, 5, INK); cv.p(17, 5, INK);                                // eyes
  cv.p(16, 7, Ss);                                                   // nose
  cv.p(15, 8, lip); cv.p(16, 8, lip);                                // mouth
  // hair in front
  if (id === 'curly') for (let y = 0; y < 12; y++) for (let x = 10; x < 22; x++) if (cv.d[y * cv.w + x] === H && (x * 3 + y * 5) % 7 === 0) cv.p(x, y, Hh);   // curl texture
  if (id === 'braids') { cv.p(14, 6, shade(S, 0.14)); cv.p(17, 6, shade(S, 0.1)); cv.p(15, 3, shade(S, 0.14)); }   // highlights on cheekbones and forehead
  if (id === 'braids') { cv.r(14, 1, 4, 1, H); cv.r(13, 2, 6, 1, H); cv.p(12, 2, H); cv.p(19, 2, H); cv.p(15, 1, Hh); cv.p(16, 2, Hh); for (const x of [11, 12, 19, 20]) cv.p(x, 17, '#e0b040'); }
  if (id === 'curly') { cv.r(13, 2, 6, 1, H); cv.p(13, 3, H); cv.p(14, 3, Hh); cv.p(18, 3, H); cv.p(16, 2, Hh); [[12, 0], [19, 0], [10, 3], [21, 3], [10, 8], [21, 8]].forEach(([x, y]) => cv.e(x, y)); [[15, 0], [12, 3], [19, 4], [11, 7], [20, 8], [12, 11], [19, 11]].forEach(([x, y]) => cv.p(x, y, Hh)); cv.p(13, 6, '#c8805a'); cv.p(18, 6, '#c8805a'); cv.p(14, 7, '#c8805a'); }
  if (id === 'bob') {
    cv.r(13, 2, 6, 1, H); cv.r(13, 3, 3, 1, H); cv.p(16, 3, H); cv.p(15, 1, Hh);   // side-swept fringe
    const F = '#8a5a6a'; [[14, 4], [17, 4], [13, 5], [15, 5], [16, 5], [18, 5], [14, 6], [17, 6]].forEach(([x, y]) => cv.p(x, y, F));   // thin glasses (over the brows)
  }
  if (id === 'ponytail') { cv.r(14, 1, 4, 1, H); cv.r(13, 2, 6, 1, H); cv.r(12, 2, 1, 3, H); cv.r(19, 2, 1, 3, H); cv.r(15, 3, 4, 1, H); cv.p(14, 2, Hh); }
  if (id === 'bald') {
    cv.p(14, 2, shade(S, 0.18)); cv.p(15, 2, shade(S, 0.18));
    const B = PERSONA_HAIR.bald[0]; [[13, 6], [18, 6], [13, 7], [18, 7], [15, 7], [16, 7], [13, 8], [14, 8], [17, 8], [18, 8]].forEach(([x, y]) => cv.p(x, y, B)); cv.r(14, 9, 4, 1, B);
  }
}
const PERSONA_SPEC = {
  EV: { head: 'braids', skin: '#5a3820', lip: '#7e3a2c', outfit: 'crew jacket over an orange tee, headset, clipboard, neon club wristband' },
  GR: { head: 'bob', skin: '#f1c9a5', lip: '#c47468', outfit: 'pink bomber, cream beanie, camera, tote bag' },
  OD: { head: 'curly', skin: '#f7dcc4', lip: '#cc8478', outfit: 'yellow hoodie, laptop with stickers, a bottle of mate' },
  PE: { head: 'ponytail', skin: '#d9a079', lip: '#a85a4a', outfit: 'denim jacket with pins, green bandana, name tag, waving' },
  PA: { head: 'bald', skin: '#b07a52', lip: '#8a4a3a', outfit: 'amber blazer over a white tee, lanyard, phone' },
};
const PERSONA_CACHE = {};
function personaSprite(dept) {
  if (PERSONA_CACHE[dept]) return PERSONA_CACHE[dept];
  const sp = PERSONA_SPEC[dept]; const cv = pxCanvas(32, 44); const S = sp.skin, Ss = shade(S, -0.22); const c = D[dept].color, cs = shade(c, -0.3), cl = shade(c, 0.35);
  const W = '#f4f1e8', K = '#1a1a22';
  const [J, Js, T, P] = { EV: ['#26262e', '#16161c', c, '#2a3a5a'], GR: [c, cs, W, '#2a2a3a'], OD: [c, cs, c, '#3a3a52'], PE: ['#4a6aa8', '#34508a', W, '#1e2a44'], PA: [c, cs, W, '#2a3a5a'] }[dept];
  const Ps = shade(P, -0.3), hem = { EV: 23, GR: 22, OD: 23, PE: 22, PA: 24 }[dept];
  // trousers with a belt line at the waist, long legs, sneakers
  cv.r(11, 22, 10, 4, P); cv.r(11, 26, 4, 15, P); cv.r(17, 26, 4, 15, P);
  cv.r(11, 22, 10, 1, Ps); cv.p(16, 23, Ps); cv.p(15, 25, Ps); cv.p(16, 25, Ps);
  for (const x of [14, 20]) cv.r(x, 26, 1, 15, Ps);
  for (const x0 of [10, 17]) { cv.r(x0, 41, 5, 2, W); cv.r(x0, 43, 5, 1, '#9aa0b0'); cv.p(x0 + (x0 === 10 ? 1 : 3), 41, c); }
  // torso: an open jacket or top over a tee, the jacket's front panels reaching the hem
  cv.r(11, 11, 10, 11, J); cv.r(11, 22, 3, hem - 21, J); cv.r(18, 22, 3, hem - 21, J); cv.r(20, 11, 1, hem - 10, Js);
  if (dept === 'OD') { cv.r(11, 22, 10, 2, cs); }
  else { cv.r(14, 11, 4, 11, T); cv.p(15, 11, Ss); cv.p(16, 11, Ss); }
  // arms hanging to mid-thigh (the right one of PE and PA is raised further down)
  const arm = (x, y1) => { cv.r(x, 11, 2, 1, J); cv.r(x, 12, 2, y1 - 11, J); cv.r(x === 9 ? 9 : 22, 12, 1, y1 - 11, Js); };
  if (dept === 'EV') { arm(9, 21); cv.r(9, 22, 2, 2, S); } else { arm(9, 24); cv.r(9, 25, 2, 2, S); cv.p(9, 26, Ss); }
  if (dept !== 'PE' && dept !== 'PA') { arm(21, 24); cv.r(21, 25, 2, 2, S); cv.p(22, 26, Ss); }
  if (dept === 'EV') {
    cv.r(9, 13, 1, 9, c); cv.r(22, 13, 1, 11, c); cv.r(15, 14, 2, 2, W);   // sleeve stripes, a small print on the tee
    cv.r(21, 24, 2, 1, '#3ad17f');                                          // club wristband
    cv.r(4, 18, 5, 9, '#8a5a2a'); cv.r(5, 19, 3, 7, W); cv.r(6, 17, 1, 2, '#c8ccd8'); cv.r(5, 21, 2, 1, '#7a7e96'); cv.r(5, 23, 3, 1, '#7a7e96');   // clipboard
    cv.r(9, 22, 2, 2, S);
  }
  if (dept === 'GR') {
    cv.r(11, 22, 10, 1, cs); cv.r(9, 24, 2, 1, cs); cv.r(21, 24, 2, 1, cs);   // ribbed hem and cuffs
    for (let i = 0; i < 7; i++) cv.p(20 - i, 11 + i, K);
    cv.r(12, 17, 4, 3, K); cv.r(13, 18, 2, 1, '#5a6a8a'); cv.p(15, 17, '#e0234a');   // camera
    cv.r(21, 11, 1, 8, '#e8dcc0'); cv.r(23, 18, 5, 8, '#e8dcc0'); cv.r(27, 18, 1, 8, '#c8bca0'); cv.r(24, 21, 2, 2, c); cv.r(22, 18, 1, 1, '#e8dcc0');   // tote
  }
  if (dept === 'OD') {
    cv.r(12, 10, 8, 2, cs); cv.r(14, 10, 4, 1, Ss); cv.r(14, 12, 1, 4, W); cv.r(17, 12, 1, 4, W);   // hood down, drawstrings
    cv.r(13, 18, 6, 3, shade(c, -0.12)); cv.r(13, 18, 6, 1, cs);                                   // kangaroo pocket
    cv.r(9, 24, 2, 1, cs); cv.r(21, 24, 2, 1, cs);
    cv.r(4, 15, 5, 10, '#a8aebc'); cv.r(4, 15, 1, 10, '#6a6e82'); [[5, 17, '#02c3de'], [7, 18, '#cc79a7'], [6, 21, '#009e73'], [7, 23, '#d55e00'], [5, 23, '#f0e442']].forEach(([x, y, k]) => cv.p(x, y, k));   // laptop
    cv.r(23, 19, 2, 8, '#e8a020'); cv.r(23, 21, 2, 2, '#2a4aa0'); cv.p(23, 18, '#e8a020'); cv.p(23, 17, K); cv.r(21, 24, 2, 2, S);   // mate
  }
  if (dept === 'PE') {
    cv.r(12, 13, 1, 9, '#6a8ac8'); cv.r(19, 13, 1, 9, '#6a8ac8'); cv.p(13, 11, Js); cv.p(18, 11, Js);   // stitching, collar
    [[12, 12, '#02c3de'], [19, 14, '#f0e442'], [18, 19, '#cc79a7'], [12, 19, '#e0234a']].forEach(([x, y, k]) => cv.p(x, y, k));   // pins
    cv.r(13, 15, 4, 3, W); cv.r(13, 15, 4, 1, c); cv.p(14, 17, K); cv.p(15, 17, K);   // name tag
    cv.r(21, 11, 2, 3, J); cv.r(22, 6, 2, 7, J); cv.r(23, 6, 1, 7, Js); cv.r(22, 5, 2, 1, '#6a8ac8'); cv.r(22, 2, 2, 3, S); cv.p(21, 3, S); cv.p(22, 1, S); cv.p(23, 1, S);   // waving
  }
  if (dept === 'PA') {
    for (let i = 0; i < 5; i++) { cv.p(13 + (i > 2 ? 1 : 0), 11 + i, cs); cv.p(18 - (i > 2 ? 1 : 0), 11 + i, cs); }   // lapels
    cv.r(15, 11, 1, 7, '#1a1a6a'); cv.r(16, 11, 1, 7, '#1a1a6a'); cv.r(14, 18, 4, 3, W); cv.r(14, 18, 4, 1, '#1a1a6a');   // lanyard
    cv.p(19, 13, W);   // pocket square
    cv.r(21, 11, 2, 7, J); cv.r(22, 12, 1, 6, Js); for (let i = 0; i < 8; i++) cv.r(21 - Math.floor(i * 2 / 7), 17 - i, 2, 2, J);   // arm raised to the phone
  }
  personaHead(cv, sp.head, S, sp.lip);
  if (dept === 'EV') {
    cv.r(14, 0, 4, 1, '#8a8e9a'); cv.p(13, 1, '#8a8e9a'); cv.p(12, 2, '#8a8e9a'); cv.p(12, 3, '#8a8e9a');   // headset band
    cv.r(11, 4, 2, 3, K); cv.p(11, 5, c); cv.p(13, 7, '#8a8e9a'); cv.p(14, 8, c);   // ear cup and mic
  }
  if (dept === 'GR') { cv.r(14, 0, 4, 1, '#e8dcc0'); cv.r(13, 1, 6, 1, '#e8dcc0'); cv.r(13, 2, 6, 1, '#c8bca0'); cv.p(14, 0, '#c8bca0'); cv.p(16, 1, W); }   // beanie
  if (dept === 'PE') { cv.r(14, 10, 4, 1, c); cv.p(15, 11, c); cv.p(16, 11, c); cv.p(14, 10, cl); cv.p(16, 12, cs); }   // bandana
  if (dept === 'PA') { cv.r(19, 8, 2, 2, S); cv.r(19, 4, 2, 4, K); cv.p(19, 5, '#5ad0f0'); }   // hand and phone at the ear
  return (PERSONA_CACHE[dept] = cv.canvas());
}
function personaEl(dept) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 44; c.getContext('2d').drawImage(personaSprite(dept), 0, 0);
  c.className = 'char'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${D[dept].name} character: ${PERSONA_SPEC[dept].outfit}`); return c;
}
function bubbleEl(text) { const p = document.createElement('p'); p.className = 'bubble'; const s = document.createElement('span'); s.className = 'bubble-text'; s.textContent = text; p.append(s); return p; }
// result podium: each slot gets its department's character and a speech bubble with the short description
function decoratePodium(root) {
  if (!G || !G.result) return;
  root.querySelectorAll('.podium .slot').forEach((slot, i) => {
    const id = i === 0 ? G.result.r1 : G.result.r2; if (!D[id] || slot.querySelector('canvas.char')) return;
    slot.classList.add('slot--char'); slot.style.background = ''; slot.style.setProperty('--dc', D[id].color);
    slot.append(personaEl(id), bubbleEl(D[id].blurb));
  });
}
// detail sheet, ranked list (23_player.js): each row's character slot gets its department's figure
function decorateSheet(sh) {
  sh.querySelectorAll('.char-slot[data-dept]').forEach(slot => { const id = slot.dataset.dept; if (D[id]) slot.replaceWith(personaEl(id)); });
}
