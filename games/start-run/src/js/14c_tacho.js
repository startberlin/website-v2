// ------------------------------------------------------------------
// Speedometer (replaces the digital km/h box; drawn by renderDrive's HUD, hidden on the title screen)
// ------------------------------------------------------------------
// 39 px dial at (217, 113), 0 km/h at 7:30, clockwise 270 degrees to 230 km/h; white major ticks every 20,
// numbers every 40 in 3x4 dial digits, red zone 200-230, orange needle with a white tip, cyan readout in the bottom gap.
// The face is drawn once into an offscreen canvas; the needle and the readout are drawn per frame.
const TACHO = { cx: 217, cy: 113, R: 19, vmax: 230, face: null };
const TACHO_DIGITS = { '0': ['111', '101', '101', '111'], '1': ['01', '11', '01', '01'], '2': ['110', '001', '010', '111'], '4': ['101', '101', '111', '001'], '6': ['100', '111', '101', '111'], '8': ['111', '111', '101', '111'] };
// Python-style rounding (half to even), so the dial matches the approved sketch pixel for pixel
function pyRound(v) { const f = Math.floor(v), d = v - f; if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1; return Math.round(v); }
function tachoAng(s) { return (225 - s / TACHO.vmax * 270) * Math.PI / 180; }
function tachoIn(x, y, r) { return x * x + y * y <= r * r + r * 0.5; }
function tachoFace() {
  if (TACHO.face) return TACHO.face;
  const R = TACHO.R, n = 2 * R + 1; const c = mkCanvas(n, n); const g = makeG(c.getContext('2d')); const cx = R, cy = R;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    if (!tachoIn(x, y, R)) continue;
    let col = '#06060c';
    if (!tachoIn(x, y, R - 1)) col = '#141422';
    else if (!tachoIn(x, y, R - 2)) col = (x + y) < -4 ? '#b4b8c8' : (x + y) < 5 ? '#6a6e84' : '#3c3e54';
    g.P(cx + x, cy + y, col);
  }
  const rt = R - 2.8; const pr = (s, rr) => [pyRound(cx + rr * Math.cos(tachoAng(s))), pyRound(cy - rr * Math.sin(tachoAng(s)))];
  for (let s = 200; s <= 230; s += 2) { const p = pr(s, rt); g.P(p[0], p[1], '#b0183a'); }
  for (let s = 0; s <= 230; s += 10) {
    const col = s >= 200 ? '#ff4d6d' : s % 20 === 0 ? '#f4f1e8' : '#5a5e74';
    let p = pr(s, rt); g.P(p[0], p[1], col);
    if (s % 40 === 0) { p = pr(s, rt - 1.1); g.P(p[0], p[1], col); }
  }
  [[0, '0', 11.0], [40, '40', 11.2], [80, '80', 10.6], [120, '120', 11.6], [160, '160', 10.8], [200, '200', 9.2]].forEach(([s, t, rl]) => {
    const x = cx + rl * Math.cos(tachoAng(s)), y = cy - rl * Math.sin(tachoAng(s));
    const w = t.split('').reduce((a, ch) => a + TACHO_DIGITS[ch][0].length + 1, 0) - 1; const col = s >= 200 ? '#ff6a80' : '#d0d0d8';
    let px = pyRound(x - w / 2); const py = pyRound(y - 2);
    for (const ch of t) { const gl = TACHO_DIGITS[ch]; for (let j = 0; j < 4; j++) for (let i = 0; i < gl[j].length; i++) if (gl[j][i] === '1') g.P(px + i, py + j, col); px += gl[0].length + 1; }
  });
  return (TACHO.face = c);
}
// needle and readout ease towards the real speed (time constant TACHO.tau, frame-rate independent, snapping within 1 km/h),
// so a sudden speed change (e.g. skipping to the finale) sweeps instead of jumping; still frames (renderScene, reduced
// motion) show the real speed and leave the live state alone
TACHO.tau = 0.2; TACHO.shown = null; TACHO.lastT = null;
function tachoKmh(V) {
  const real = V.v * SEG / MU * 3.6;
  if (V.frozen) return real;
  const dt = TACHO.lastT == null ? Infinity : V.t - TACHO.lastT; TACHO.lastT = V.t;
  if (TACHO.shown == null || !(dt >= 0) || dt > 0.25) TACHO.shown = real;
  else TACHO.shown += (real - TACHO.shown) * (1 - Math.exp(-dt / TACHO.tau));
  if (Math.abs(real - TACHO.shown) < 1) TACHO.shown = real;
  return TACHO.shown;
}
function drawTacho(g, ctx, V) {
  const { cx, cy, R } = TACHO; const kmh = Math.round(tachoKmh(V));
  ctx.drawImage(tachoFace(), cx - R, cy - R);
  const s = String(kmh); g.txt(cx - Math.floor(tw(s) / 2), cy + 8, s, C.cyan);
  const a = tachoAng(Math.min(Math.max(kmh, 0), TACHO.vmax)), L = R - 5;
  for (let i = 0; i <= 40; i++) { const rr = 1.2 + (L - 1.2) * i / 40; g.P(pyRound(cx + rr * Math.cos(a)), pyRound(cy - rr * Math.sin(a)), rr > L - 1.4 ? '#fff4e0' : '#ff8a1a'); }
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.P(cx + dx, cy + dy, '#3a3a52');
  g.P(cx, cy, '#c8ccd8');
}
