// ------------------------------------------------------------------
// Wiring
// ------------------------------------------------------------------
if (!PLAYER) {
{ const tb = $('#tuneBox'); if (tb) { tb.innerHTML = tuneHTML(); tuneWire(tb); } }
$('#btnGod').addEventListener('click', () => godOpen ? closeGod() : openGod());
$('#btnGodClose').addEventListener('click', closeGod);
$('#btnBack').addEventListener('click', restore);
$('#btnRestart').addEventListener('click', restartRandom);
$('#btnPause').addEventListener('click', togglePause);
$('#btnView').addEventListener('click', () => { setView(settings.view === 'map' ? 'drive' : 'map'); announce(settings.view === 'map' ? 'Map view.' : 'Drive view.'); });
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { godTab = t.dataset.tab; renderPanel(); }));
}
sceneCanvas.addEventListener('click', e => {
  const rect = sceneCanvas.getBoundingClientRect(); const x = (e.clientX - rect.left) / rect.width * W, y = (e.clientY - rect.top) / rect.height * H;
  if (G.phase === 'start') { startRun(); return; }
  const st = G.stages[G.cur]; if (!st || st.chosen != null || st.kind === 'finale') return;
  if (settings.view === 'map') { const { pos, step } = mapLayout(G.stages, forkList().length); const p = pos[G.cur]; let best = -1, bd = 14; for (let l = 0; l < st.n; l++) { const o = l - (st.n - 1) / 2; const ex = p.x + step * 0.82, ey = clamp(p.y + o * 9, 10, 124); const d = Math.hypot(ex - x, ey - y); if (d < bd) { bd = d; best = l; } } if (best >= 0) choose(best); }
  else pickLane(clamp(Math.floor(x / W * st.n), 0, st.n - 1));
}, LISTEN);
// embedded: keys only count while the mount is shown and focus is in it (or nowhere)
function embedKeys() {
  const r = EMBED.root; if (!r.isConnected || !r.getClientRects().length) return false;
  const a = document.activeElement; return !a || a === document.body || r.contains(a);
}
function onKey(e) {
  if (EMBED && !embedKeys()) return;
  const tag = (e.target && e.target.tagName) || ''; const inForm = /INPUT|SELECT|TEXTAREA/.test(tag);
  // embedded: Esc closes the result sheet first and stops there, otherwise it is left to the site (closes the overlay)
  if (e.key === 'Escape') { if (PLAYER) { if (playerEscape()) { e.preventDefault(); if (EMBED) e.stopPropagation(); } return; } if (godOpen) closeGod(); else togglePause(); e.preventDefault(); return; }
  if (RUN.halted) return;
  if (inForm || e.altKey || e.ctrlKey || e.metaKey) return;
  if (PLAYER && playerBusy()) return;   // the result sheet is open
  if (!PLAYER && (e.key === ' ' || e.key === 'Spacebar')) { if (tag === 'BUTTON' || tag === 'A') return; togglePause(); e.preventDefault(); return; }
  if (!PLAYER && (e.key === 'g' || e.key === 'G')) { godOpen ? closeGod() : openGod(); e.preventDefault(); return; }
  if (!PLAYER && e.key === 'Backspace') { restore(); e.preventDefault(); return; }
  if (godOpen && e.target.closest && e.target.closest('#god')) return;
  // player: Space starts as well (buttons and links keep their own Space)
  if (G.phase === 'start') { if (e.key === '1' || ((e.key === 'Enter' || (PLAYER && (e.key === ' ' || e.key === 'Spacebar'))) && tag !== 'BUTTON' && tag !== 'A')) { startRun(); e.preventDefault(); } return; }
  const st = G.stages[G.cur];
  if (G.phase === 'finale') { if (!G.revealed && (e.key === '1' || e.key === 'Enter') && tag !== 'BUTTON') { reveal(); e.preventDefault(); } return; }
  if (!st || st.chosen != null) return;
  if (/^[1-9]$/.test(e.key) && +e.key <= st.n) { pickLane(+e.key - 1); e.preventDefault(); return; }
  // arrow steering: from the right lane, left steers into the next exit to the left; right takes the rightmost exit
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const l = e.key === 'ArrowLeft'; const cur = UI.pick == null ? (l ? st.n - 1 : st.n - 2) : UI.pick; pickLane(clamp(cur + (l ? -1 : 1), 0, st.n - 1), tag === 'BUTTON'); e.preventDefault(); return; }
}
// embedded: capture on window so the game sees Esc before the site's own handlers
if (EMBED) window.addEventListener('keydown', onKey, { capture: true, signal: EMBED_AC.signal }); else document.addEventListener('keydown', onKey);
