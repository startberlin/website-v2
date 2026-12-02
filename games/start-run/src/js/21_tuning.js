// ------------------------------------------------------------------
// v5.4 temporary tuning sliders (both builds): cruise speed and scene length relative to the tuned defaults.
// Stored per viewer (localStorage); a new value applies from the next scene, "Restart run" applies it at once.
// ------------------------------------------------------------------
const TUNE_LIM = { speed: [60, 140], length: [50, 150] };
function tuneLoad() { try { const t = JSON.parse(localStorage.getItem('k4.tune') || 'null'); if (t) { if (isFinite(t.speed)) TUNE.speed = clamp(+t.speed, 0.6, 1.4); if (isFinite(t.length)) TUNE.length = clamp(+t.length, 0.5, 1.5); } } catch (e) { /* storage unavailable */ } }
function tuneSave() { try { localStorage.setItem('k4.tune', JSON.stringify(TUNE)); } catch (e) { /* storage unavailable */ } }
function tuneOut(k) {
  if (k === 'speed') return `${Math.round(TUNE.speed * 100)} % · ${Math.round(VC * TUNE.speed * SEG / MU * 3.6)} km/h`;
  const s = Math.round(SCENE_T * TUNE.length); return `${Math.round(TUNE.length * 100)} % · about ${s}–${s + 4} s per scene`;
}
function tuneHTML() {
  const row = (k, lab) => `<div class="tune-row"><label for="tune_${k}">${lab}</label><input type="range" id="tune_${k}" min="${TUNE_LIM[k][0]}" max="${TUNE_LIM[k][1]}" step="5" value="${Math.round(TUNE[k] * 100)}"><output id="tuneOut_${k}" for="tune_${k}">${tuneOut(k)}</output></div>`;
  return row('speed', 'Cruise speed') + row('length', 'Scene length') +
    '<p class="tune-note">Relative to the current setting: 95 km/h, about 17–21 s per scene. Scene length is time, so another speed changes how far you drive per scene, not how long. New values apply from the next scene.</p>' +
    '<div class="tune-acts"><button type="button" class="tune-b" data-tune="reset">Reset to 100 %</button><button type="button" class="tune-b" data-tune="restart">Restart run</button></div>';
}
function tuneWire(root, onRestart) {
  const out = k => { root.querySelector('#tuneOut_' + k).textContent = tuneOut(k); };
  ['speed', 'length'].forEach(k => { const el = root.querySelector('#tune_' + k); el.addEventListener('input', () => { TUNE[k] = +el.value / 100; tuneSave(); out(k); if (G && G.phase === 'start') dirSync(); }); });
  root.querySelector('[data-tune="reset"]').addEventListener('click', () => { TUNE.speed = 1; TUNE.length = 1; tuneSave(); ['speed', 'length'].forEach(k => { root.querySelector('#tune_' + k).value = 100; out(k); }); if (G && G.phase === 'start') dirSync(); });
  root.querySelector('[data-tune="restart"]').addEventListener('click', () => { if (onRestart) onRestart(); restartRandom(); startRun(); });
}
if (!EMBED) tuneLoad();   // embedded: no tuning UI, the tuned defaults (speed 1, length 1) always apply
function togglePause() { if (!settings.motion) return; UI.paused = !UI.paused; UI.dirty = true; render(); announce(UI.paused ? 'Paused.' : 'Resumed.'); }

