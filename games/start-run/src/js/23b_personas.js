// ------------------------------------------------------------------
// Department characters on the result (website v1.5 visuals, sketches 09 and 10)
// ------------------------------------------------------------------
// One 32 x 44 px figure per department, drawn with the game's palette, shown crisply scaled in the player's result UI:
// the podium (your path, co-driver) and the "All departments" list of the detail sheet, each with a speech bubble
// holding the department's short description (DEPTS[].blurb). The bubbles are real text; the canvases are images
// with an accessible name. No religious items or symbols.
function pxCanvas(w, h) {
  const d = new Array(w * h).fill(null);
  const cv = {
    w, h, d,
    p(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (c && x >= 0 && x < w && y >= 0 && y < h) d[y * w + x] = c; },
    r(x, y, ww, hh, c) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) cv.p(i, j, c); },
    ell(cx, cy, rx, ry, c, cond) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b <= 1 && (!cond || cond(x, y))) cv.p(x, y, c); } },
    put(o, ox, oy) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[y * o.w + x]) cv.p(x + ox, y + oy, o.d[y * o.w + x]); },
    canvas() { const c = mkCanvas(w, h); const x = c.getContext('2d'); d.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(i % w, Math.floor(i / w), 1, 1); } }); return c; },
  };
  return cv;
}
// bare 24 x 24 head (hair, face, neck) in front view
const PERSONA_HAIR = { braids: '#1a1210', bob: '#101018', curly: '#b4522a', ponytail: '#4a2e18', bald: '#2b1b10' };
function personaHead(id, S, face) {
  const cv = pxCanvas(24, 24); const Ss = shade(S, -0.22); const INK = '#1a1020'; const HAIRC = PERSONA_HAIR[id];
  if (id === 'ponytail') { cv.r(16, 7, 3, 10, '#3a2412'); cv.r(17, 15, 2, 3, '#3a2412'); }
  if (id === 'braids') for (let x = 5; x < 19; x++) for (let y = 5; y < ([5, 6, 7, 16, 17, 18].includes(x) ? 21 : 9); y++) cv.p(x, y, (x + Math.floor(y / 2)) % 2 ? HAIRC : '#4a3428');
  if (id === 'bob') { cv.ell(12, 10, 7, 7.5, HAIRC); cv.r(5, 10, 14, 6, HAIRC); }
  if (id === 'curly') { cv.ell(12, 8.5, 7.5, 6.5, HAIRC); [[7, 5], [10, 3], [14, 4], [16, 7], [6, 9], [17, 11], [9, 6]].forEach(([x, y]) => cv.p(x, y, '#d8783e')); }
  cv.r(10, 16, 4, 3, Ss);   // neck
  const [frx, fry, fcy] = face || [5, 6, 11.5];
  cv.ell(12, fcy, frx, fry, S); cv.ell(12, fcy, frx, fry, Ss, (x, y) => x >= 16 || y >= 16);
  const el = Math.floor(12 - frx), er = 23 - el; cv.p(el, 11, Ss); cv.p(el, 12, Ss); cv.p(er, 11, Ss); cv.p(er, 12, Ss);
  cv.p(9, 11, INK); cv.p(14, 11, INK); cv.p(12, 13, Ss); cv.p(11, 15, '#8a3a3a'); cv.p(12, 15, '#8a3a3a');
  [8, 9, 14, 15].forEach(x => cv.p(x, 9, HAIRC));
  if (id === 'braids') { cv.ell(12, 6.5, 6, 3, HAIRC, (x, y) => y <= 7); cv.p(12, 6, '#4a3428'); cv.p(12, 7, '#4a3428'); cv.p(6, 18, '#e0b040'); cv.p(17, 18, '#e0b040'); }
  if (id === 'curly') { cv.ell(12, 6.3, 6.3, 3, HAIRC, (x, y) => y <= 7); [8, 12, 15].forEach(x => cv.p(x, 7, '#d8783e')); cv.p(9, 13, '#e0a888'); cv.p(15, 13, '#e0a888'); }
  if (id === 'ponytail') { cv.ell(12, 6.6, 5.4, 2.8, HAIRC, (x, y) => y <= 7); cv.p(7, 8, HAIRC); cv.p(16, 8, HAIRC); cv.p(10, 5, '#6a4428'); cv.p(10, 6, '#6a4428'); cv.p(12, 16, Ss); }
  if (id === 'bob') {
    cv.ell(12, 6.5, 6.5, 3.5, HAIRC, (x, y) => y <= 8); cv.r(6, 7, 2, 9, HAIRC); cv.r(16, 7, 2, 9, HAIRC); cv.r(7, 7, 10, 2, HAIRC); cv.p(10, 5, '#3a3a52'); cv.p(11, 5, '#3a3a52');
    const G2 = '#d8b860'; for (const x of [8, 9, 10, 13, 14, 15]) { cv.p(x, 10, G2); cv.p(x, 12, G2); } [8, 10, 13, 15, 11, 12].forEach(x => cv.p(x, 11, G2)); cv.p(9, 11, INK); cv.p(14, 11, INK);   // glasses
  }
  if (id === 'bald') { cv.p(10, 6, '#e8b888'); cv.p(11, 6, '#e8b888'); const B = '#2b1b10'; cv.ell(12, 14.5, 5, 3.8, B, (x, y) => y >= 13); cv.r(10, 14, 4, 1, B); for (let x = 10; x < 14; x++) cv.p(x, 15, '#6a3030'); }
  return cv;
}
const PERSONA_SPEC = {
  EV: { head: 'braids', skin: '#5a3820', outfit: 'crew jacket over an orange tee, headset, clipboard, neon club wristband' },
  GR: { head: 'bob', skin: '#f1c9a5', outfit: 'pink bomber, cream beanie, camera, tote bag' },
  OD: { head: 'curly', skin: '#f7dcc4', outfit: 'yellow hoodie, laptop with stickers, a bottle of mate' },
  PE: { head: 'ponytail', skin: '#d9a079', face: [4.4, 6.4, 11.4], outfit: 'denim jacket with pins, green bandana, name tag, waving' },
  PA: { head: 'bald', skin: '#b07a52', face: [5.6, 5.8, 11.6], outfit: 'amber blazer over a white tee, lanyard, phone' },
};
const PERSONA_CACHE = {};
function personaSprite(dept) {
  if (PERSONA_CACHE[dept]) return PERSONA_CACHE[dept];
  const sp = PERSONA_SPEC[dept]; const cv = pxCanvas(32, 44); const S = sp.skin; const c = D[dept].color, cs = shade(c, -0.3), cl = shade(c, 0.35);
  const [J, Js, P] = { EV: ['#26262e', '#16161c', '#2a3a5a'], GR: [c, cs, '#2a2a3a'], OD: [c, cs, '#3a3a52'], PE: ['#4a6aa8', '#34508a', '#1e2a44'], PA: [c, cs, '#2a3a5a'] }[dept];
  // legs and sneakers
  cv.r(11, 30, 4, 10, P); cv.r(17, 30, 4, 10, P); cv.r(11, 30, 10, 2, P);
  for (const x of [14, 20]) cv.r(x, 31, 1, 9, shade(P, -0.3));
  for (const x0 of [10, 17]) { cv.r(x0, 40, 5, 2, '#f4f1e8'); cv.r(x0, 42, 5, 1, '#9aa0b0'); cv.p(x0 + (x0 === 10 ? 1 : 3), 40, c); }
  // torso and arms
  cv.r(10, 16, 12, 15, J); cv.r(9, 17, 14, 13, J); cv.r(9, 17, 1, 13, Js); cv.r(22, 17, 1, 13, Js);
  cv.r(6, 17, 3, 12, J); cv.r(6, 17, 1, 12, Js); cv.r(6, 29, 3, 2, S);
  if (dept === 'PE') { cv.r(23, 17, 3, 3, J); cv.r(24, 9, 3, 9, J); cv.r(26, 9, 1, 9, Js); cv.r(24, 5, 3, 4, S); cv.p(23, 6, S); cv.p(27, 6, S); cv.p(25, 4, S); cv.p(24, 3, S); cv.p(26, 4, S); }
  else if (dept === 'PA') { cv.r(23, 17, 3, 5, J); cv.r(25, 17, 1, 5, Js); for (let i = 0; i < 8; i++) cv.r(24 - Math.floor(i * 3 / 8), 21 - i, 2, 2, J); cv.r(21, 12, 2, 2, S); cv.r(21, 8, 2, 4, '#1a1a22'); cv.p(22, 9, '#5ad0f0'); }
  else { cv.r(23, 17, 3, 12, J); cv.r(25, 17, 1, 12, Js); cv.r(23, 29, 3, 2, S); }
  if (dept === 'EV') {
    cv.r(7, 17, 1, 12, c); cv.r(24, 17, 1, 12, c); cv.r(13, 16, 6, 14, c); cv.r(14, 18, 4, 1, '#f4f1e8'); cv.r(14, 20, 4, 1, '#f4f1e8');
    cv.r(23, 28, 3, 1, '#3ad17f'); cv.r(2, 22, 6, 9, '#8a5a2a'); cv.r(3, 23, 4, 7, '#f4f1e8'); cv.r(4, 21, 2, 2, '#c8ccd8'); cv.r(3, 25, 3, 1, '#7a7e96'); cv.r(3, 27, 3, 1, '#7a7e96'); cv.r(6, 26, 2, 2, S);
  }
  if (dept === 'GR') {
    cv.r(14, 16, 4, 14, '#f4f1e8'); cv.r(10, 29, 12, 1, cs); cv.r(6, 28, 3, 1, cs); cv.r(23, 28, 3, 1, cs);
    for (let i = 0; i < 8; i++) cv.p(21 - i, 16 + i, '#1a1a22');
    cv.r(12, 22, 6, 4, '#1a1a22'); cv.r(14, 23, 2, 2, '#5a6a8a'); cv.p(17, 22, '#e0234a');
    cv.r(23, 23, 6, 7, '#e8dcc0'); cv.r(24, 17, 1, 6, '#e8dcc0'); cv.r(24, 25, 3, 2, c);
  }
  if (dept === 'OD') {
    cv.r(11, 15, 10, 3, cs); cv.r(13, 16, 6, 1, '#8a8420'); [[14, 18], [14, 19], [17, 18], [17, 19]].forEach(([x, y]) => cv.p(x, y, '#f4f1e8')); cv.r(12, 24, 8, 4, cs);
    cv.r(1, 20, 6, 10, '#a8aebc'); cv.r(1, 20, 6, 1, '#6a6e82'); [[2, 22, '#02c3de'], [4, 23, '#cc79a7'], [3, 26, '#009e73'], [5, 27, '#d55e00'], [2, 28, '#f0e442']].forEach(([x, y, k]) => cv.p(x, y, k));
    cv.r(26, 23, 2, 7, '#e8a020'); cv.r(26, 25, 2, 2, '#2a4aa0'); cv.p(26, 22, '#e8a020'); cv.p(26, 21, '#1a1a22');
  }
  if (dept === 'PE') {
    [[11, 19, c], [19, 21, '#f0e442'], [12, 25, '#cc79a7'], [20, 26, '#e0234a'], [10, 23, '#02c3de']].forEach(([x, y, k]) => cv.p(x, y, k));
    cv.r(14, 16, 4, 14, '#f4f1e8'); cv.r(13, 21, 6, 3, '#f4f1e8'); cv.r(13, 21, 6, 1, c); cv.p(14, 23, '#1a1a22'); cv.p(15, 23, '#1a1a22'); cv.p(17, 23, '#1a1a22');
    cv.r(10, 17, 1, 13, '#6a8ac8'); cv.r(21, 17, 1, 13, '#6a8ac8');
  }
  if (dept === 'PA') {
    cv.r(14, 16, 4, 14, '#f4f1e8'); for (let i = 0; i < 5; i++) { cv.p(13 - (i > 2 ? 1 : 0), 16 + i, cs); cv.p(18 + (i > 2 ? 1 : 0), 16 + i, cs); }
    cv.p(20, 20, '#f4f1e8'); cv.r(15, 16, 1, 7, '#1a1a6a'); cv.r(16, 16, 1, 7, '#1a1a6a'); cv.r(14, 23, 4, 3, '#f4f1e8'); cv.r(14, 23, 4, 1, '#1a1a6a');
  }
  cv.put(personaHead(sp.head, S, sp.face), 4, -1);
  if (dept === 'EV') {
    cv.ell(16, 8, 7, 5.5, '#8a8e9a', (x, y) => { const a = (x + 0.5 - 16) / 7, b = (y + 0.5 - 8) / 5.5; return y <= 5 && a * a + b * b >= 0.7; });
    cv.r(8, 8, 3, 4, '#1a1a22'); cv.r(8, 9, 2, 2, c); cv.p(11, 12, '#8a8e9a'); cv.p(12, 13, '#8a8e9a'); cv.p(13, 14, '#8a8e9a'); cv.p(14, 14, c);
  }
  if (dept === 'GR') { cv.ell(16, 7, 7, 4, '#e8dcc0', (x, y) => y <= 6); cv.r(9, 5, 14, 2, '#c8bca0'); cv.p(16, 2, '#cc79a7'); }
  if (dept === 'PE') { cv.r(13, 15, 6, 2, c); cv.p(15, 17, c); cv.p(16, 17, c); cv.p(14, 15, cl); cv.p(17, 16, cl); }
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
// detail sheet, "All departments": character + bubble for each of the five
function decorateSheet(sh) {
  const list = sh.querySelector('.alldepts'); if (list) list.classList.add('alldepts--chars');
  sh.querySelectorAll('.alldepts > div').forEach((card, i) => {
    const d = DEPTS[i]; if (!d || card.querySelector('canvas.char')) return;
    const txt = document.createElement('div'); txt.className = 'dept-text'; while (card.firstChild) txt.append(card.firstChild);
    const blurb = txt.querySelector('span'); if (blurb) { blurb.className = 'bubble'; const br = blurb.previousSibling; if (br && br.nodeName === 'BR') br.remove(); }
    card.classList.add('dept--char'); card.append(personaEl(d.id), txt);
  });
}
