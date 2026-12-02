// ------------------------------------------------------------------
// Rendering (HTML)
// ------------------------------------------------------------------
const $ = s => DOC.querySelector(s);
const sceneCanvas = $('#scene'); const sctx = sceneCanvas.getContext('2d'); sctx.imageSmoothingEnabled = false;
function paint() { if (settings.view === 'map') renderMap(sctx, mapModel()); else renderDrive(sctx, driveView()); }
function announce(t) { const el = $('#live'); el.textContent = ''; setTimeout(() => { el.textContent = t; }, 30); }
function chip(id) { const d = D[id]; return `<span class="dept" style="background:${d.color}">${d.name}</span>`; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function wstr(w) { return Object.entries(w).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(' · '); }
function plateVisibility() { const pl = $('#nameplate'); if (!pl) return; const st = DIR.st, tr = DIR.tr; let hide = false; if (settings.view === 'drive' && tr && (st.kind === 'fork' || st.kind === 'duel') && st.chosen == null && DIR.vz / SEG > tr.sAnn - 25) hide = true; if (settings.view === 'drive' && st.kind === 'finale') hide = true; pl.classList.toggle('dim', hide); }
function updatePlate() {
  const pl = $('#nameplate'); if (!pl) return;
  if (settings.view === 'map') { pl.textContent = 'PIXEL MAP · BERLIN'; return; }
  const st = DIR.st; const s = SETS[st.set]; pl.textContent = `${s.name} · ${s.area}`.toUpperCase();
}
function pictoSVG(v, col) { const rows = PICTO[v] || PICTO.car; let r = ''; rows.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch === 'X') r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; })); return `<svg class="picto" viewBox="0 0 7 ${rows.length}" width="21" height="${rows.length * 3}" fill="${col || 'currentColor'}" aria-hidden="true" shape-rendering="crispEdges">${r}</svg>`; }
function laneBtn(i, n, a, dest) {
  const arr = ARROW_CH[arrowKind(i, n)]; const sd = SETS[dest]; const vn = sd.veh !== 'car' ? ` · by ${VEH[sd.veh].n.toLowerCase()}` : '';
  return `<li><button class="lane${UI.pick === i ? ' picked' : ''}" type="button" data-i="${i}" aria-pressed="${UI.pick === i}" aria-keyshortcuts="${i + 1}"><span class="top"><span class="key">${i + 1}</span><span class="arr" aria-hidden="true">${arr}</span><span class="lab">${esc(a.lab)}</span></span><span class="txt">${esc(a.t)}</span><span class="dest">${pictoSVG(sd.veh)}<span>to ${esc(sd.name)}${vn}</span></span><span class="w">${wstr(a.w)} · ${sd.cat} ${sd.pool}/${sd.fam}</span></button></li>`;
}
function render(focus) {
  UI.dirty = true;
  const st = G.stages[G.cur]; const F = forkList().length;
  if (G.phase === 'finale' && !isAnimated()) G.revealed = true;
  if (PLAYER) { renderPlayer(focus); return; }
  $('#app').classList.toggle('debug', settings.showWeights);
  $('#btnBack').disabled = history.length === 0;
  $('#btnView').setAttribute('aria-pressed', String(settings.view === 'map'));
  const pb = $('#btnPause'); pb.disabled = !settings.motion; pb.textContent = UI.paused ? 'Resume' : 'Pause';
  $('#pausedBadge').hidden = !(UI.paused && settings.motion);
  $('#cabHint').textContent = settings.view === 'map' ? 'Map view: the route through Berlin as a pixel map. Pick an exit below.' : (settings.motion ? 'It drives itself and stops at each exit. Pick a lane; you can change it until the portal.' : 'Animation is off: each fork is shown as a still frame.');
  const opts = $('#options'); let html = ''; opts.className = 'lanes'; opts.style.removeProperty('--n');
  const kick = $('#signKick'), lanesEl = $('#signLanes'), title = $('#signTitle'), text = $('#signText');
  if (G.phase === 'start') {
    $('#progress').textContent = 'GARAGE';
    kick.textContent = 'GARAGE · KREUZBERG'; lanesEl.textContent = `${F} FORKS · ${F === 5 ? '2-3' : '3-4'} MIN`;
    title.textContent = 'Ready for a night drive?';
    text.textContent = `${F === 5 ? 'Five' : 'Eight'} forks through Berlin by night, then ${torFin() ? 'the five passages of the Brandenburger Tor' : 'five neon gates'}, one for each START department. It drives itself and stops at every exit; take the exit that sounds most like you. You can change your mind until you pass under the sign.`;
    opts.className = 'lanes single two';
    html = `<li><button class="lane lane--primary" type="button" data-act="start" aria-keyshortcuts="1">▶ Start the engine</button></li><li><a class="lane lane--link" href="${esc(APPLY_URL)}" target="_blank" rel="noopener">Skip the game and go straight to the application ↗</a></li>`;
  } else if (st.kind === 'fork' || st.kind === 'duel') {
    const sg = stageSign(st);
    $('#progress').textContent = st.kind === 'fork' ? `FORK ${st.k + 1} / ${F}` : 'BONUS FORK';
    kick.textContent = st.kind === 'fork' ? `FORK ${st.k + 1} OF ${F} · ${sg.sign}` : 'BONUS FORK · LAST JUNCTION'; lanesEl.textContent = `${st.n} EXITS`;
    title.textContent = sg.title; text.textContent = sg.text;
    opts.style.setProperty('--n', st.n);
    html = stageAnswers(st).map((a, i) => laneBtn(i, st.n, a, st.dests[i])).join('');
  } else if (st.kind === 'finale') {
    const { r1, r2 } = G.result;
    $('#progress').textContent = G.revealed ? 'GOAL' : 'THE GATES';
    if (!G.revealed) {
      kick.textContent = 'UNTER DEN LINDEN · THE GATES'; lanesEl.textContent = '5 GATES';
      title.textContent = torFin() ? 'The Brandenburger Tor ahead' : 'Five neon gates ahead'; text.textContent = `Your answers have added up. The car is heading for the ${torFin() ? 'passage' : 'gate'} that could fit you best, and someone just hopped into the passenger seat.`;
      opts.className = 'lanes single';
      html = `<li><button class="lane lane--primary" type="button" data-act="reveal" aria-keyshortcuts="1">Skip to the result</button></li>`;
    } else {
      kick.textContent = 'GOAL · UNTER DEN LINDEN'; lanesEl.textContent = '';
      title.textContent = `Your gate: ${D[r1].name}`; text.textContent = `You drove through the ${D[r1].name} gate: a team that could be a match for you. Riding shotgun: ${D[r2].name}.`;
      opts.className = 'lanes single';
      html = resultHTML();
    }
  }
  opts.innerHTML = html;
  opts.querySelectorAll('button[data-i]').forEach(b => { b.addEventListener('click', () => pickLane(+b.dataset.i)); });
  opts.querySelectorAll('[data-act="start"]').forEach(b => b.addEventListener('click', () => startRun()));
  opts.querySelectorAll('[data-act="reveal"]').forEach(b => b.addEventListener('click', reveal));
  opts.querySelectorAll('[data-act="restart"]').forEach(b => b.addEventListener('click', restartRandom));
  opts.querySelectorAll('[data-act="all"]').forEach(b => b.addEventListener('click', () => { UI.showAll = !UI.showAll; $('#allDepts').hidden = !UI.showAll; b.setAttribute('aria-expanded', String(UI.showAll)); }));
  sceneCanvas.setAttribute('aria-label', sceneLabel());
  updatePlate(); renderRoute(); renderBars(); if (godOpen) renderPanel();
  if (focus) { const tEl = $('#signTitle'); try { tEl.focus({ preventScroll: true }); } catch (e) { tEl.focus(); } }
}
// a choice (key, button, arrow steering, click) starts a lane change and the slow approach; it can be changed until the portal
function pickLane(i, focusBtn) {
  const st = G.stages[G.cur]; if (!st || st.chosen != null || (st.kind !== 'fork' && st.kind !== 'duel') || i < 0 || i >= st.n) return;
  if (!isAnimated()) { choose(i); return; }
  if (UI.pick === i) { if (focusBtn) { const b = DOC.querySelector(`.lane[data-i="${i}"]`); if (b) b.focus(); } return; }
  const first = UI.pick == null; UI.pick = i; UI.dirty = true;
  DOC.querySelectorAll('.lane[data-i]').forEach(b => { const on = +b.dataset.i === i; b.classList.toggle('picked', on); b.setAttribute('aria-pressed', String(on)); });
  if (focusBtn) { const b = DOC.querySelector(`.lane[data-i="${i}"]`); if (b) b.focus(); }
  const a = stageAnswers(st)[i]; const d = SETS[st.dests[i]];
  announce(`${first ? 'Exit' : 'Changed to exit'} ${i + 1}: ${a.lab.toLowerCase()}, to ${d.name}. ${VSIG[DIR.vstyle] === 'rail' ? 'Setting the route.' : 'Signalling and changing lanes.'} You can change your mind until the portal.`);
}
function restartRandom() { newGame((settings.seed * 1000 + Math.floor(Math.random() * 1e6)) >>> 0); }
function sceneLabel() {
  if (settings.view === 'map') {
    const st = G.stages[G.cur];
    if (G.phase === 'start') return 'Pixel map of Berlin by night: the river Spree, parks, the TV tower and, on the right, five gates in the department colours. Your car waits at home on the left.';
    if (st.kind === 'finale') return `Pixel map of Berlin: your route of ${G.stages.length - 1} forks ends at the ${D[G.result.r1].name} gate. Your co-driver is ${D[G.result.r2].name}.`;
    return `Pixel map of Berlin: your route so far, with the current fork highlighted and ${st.n} numbered paths leading on to the gates on the right.`;
  }
  const st = DIR.st; const s = SETS[st.set];
  if (st.kind === 'start') return 'Title screen: your navy and cyan convertible idles on the Oberbaum Bridge at night, Berlin\'s skyline with the TV tower glowing under a striped synthwave sun.';
  if (st.kind === 'finale' && torFin()) return `${s.name}: the Brandenburger Tor at night, floodlit. Its five passages are lit in the colours of Events, Growth, Operations & Digital, People and Partnerships, each with its name on a band above the passage. Your car drives through the ${D[IDS[st.chosen]].name} passage;` + ` a co-driver in a ${D[st.co].name} hoodie waves from the passenger seat.`;
  if (st.kind === 'finale') return `${s.name}: five neon gates in the colours of Events, Growth, Operations & Digital, People and Partnerships, each labelled with its name. Your car drives through the ${D[IDS[st.chosen]].name} gate; a co-driver in a ${D[st.co].name} hoodie waves from the passenger seat.`;
  const TIMEWORD = { dawn: 'at dawn', day: 'by day', noon: 'at noon', golden: 'at golden hour', dusk: 'at dusk', blue: 'at blue hour', night: 'at night' };
  if (st.kind === 'street') return `Driving through ${s.name} (${s.place}), ${TIMEWORD[s.time]} in ${s.season}. ${s.anchor}. START members in department-coloured hoodies wave from the pavement.`;
  return `Driving through ${s.name} (${s.place}), ${TIMEWORD[s.time]} in ${s.season}. Landmark: ${s.anchor}. START members in department-coloured hoodies and locals line the street. Ahead, an overhead sign with ${st.n} exits: ${stageAnswers(st).map((a, i) => `${i + 1} ${a.lab} to ${SETS[st.dests[i]].name}`).join(', ')}.`;
}
function resultHTML() {
  const { r1, r2 } = G.result; const d1 = D[r1], d2 = D[r2];
  return `<li><div class="result" id="result">
    <div class="podium"><div class="slot" style="background:${d1.color}"><small>YOUR GATE · RANK 1</small><b>${d1.name}</b><span>Could be a match for you</span></div><div class="slot" style="background:${d2.color}"><small>CO-DRIVER · RANK 2</small><b>${d2.name}</b><span>Your partner department</span></div></div>
    <p class="lead">You drove through the ${chip(r1)} gate, with ${chip(r2)} riding shotgun: the team you would share the most work with.</p>
    <p class="placeholder">[Description variant for ${d1.name} with ${d2.name} as rank 2: one of the 20 texts supplied by the Heads.]</p>
    <ul class="tasks">
      <li><small>Your job · ${d1.name}</small><span class="placeholder">[Standard task 1 of ${d1.name}]</span></li>
      <li><small>Your job · ${d1.name}</small><span class="placeholder">[Standard task 2 of ${d1.name}]</span></li>
      <li style="border-left-color:${d2.color}"><small>With your co-driver · ${d2.name}</small><span class="placeholder">[Interface task 1 of ${d1.name} × ${d2.name}]</span></li>
      <li style="border-left-color:${d2.color}"><small>With your co-driver · ${d2.name}</small><span class="placeholder">[Interface task 2 of ${d1.name} × ${d2.name}]</span></li>
    </ul>
    <div><h4>Why this gate</h4><ul class="why">${whyList(r1, r2)}</ul></div>
    <p class="note" style="font-size:13px">A suggestion, not a verdict: these teams could be a match for you, and every gate leads into START. When you apply, you can choose any department. Applications for Batch #11 are open until 26 Oct 2026.</p>
    <div class="row-actions"><a class="btn" href="${esc(APPLY_URL)}" target="_blank" rel="noopener">Apply now ↗</a><button class="btn btn--outline" type="button" data-act="all" aria-expanded="${UI.showAll}" aria-controls="allDepts">See all departments</button><button class="btn btn--outline" type="button" data-act="restart">Start over</button></div>
    <div class="alldepts" id="allDepts" ${UI.showAll ? '' : 'hidden'}>${DEPTS.map(d => `<div style="border-left-color:${d.color}"><b>${d.name}</b>${d.id === r1 ? ' · your gate' : d.id === r2 ? ' · your co-driver' : ''}<br><span class="placeholder">${d.blurb}</span></div>`).join('')}</div>
  </div></li>`;
}
function whyList(r1, r2) {
  const items = G.log.map(l => ({ l, sc: (l.w[r1] || 0) * 2 + (l.w[r2] || 0) })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc || a.l.stage - b.l.stage).slice(0, 3);
  if (!items.length) return '<li>Your answers were spread evenly, so the tiebreak decided.</li>';
  return items.map(({ l }) => { const who = [r1, r2].filter(k => l.w[k] > 0).map(k => D[k].name).join(' and '); return `<li><b>${esc(l.sign)} → ${esc(l.lab)}</b><br>${esc(l.t)} <span class="note">Counted for ${who}.</span></li>`; }).join('');
}
function renderRoute() {
  $('#minimap').innerHTML = pyramidSVG(260, 140, true);
  const F = forkList().length; let html = '';
  if (G.phase === 'start') html = `<li class="now"><span class="n">0</span><span>Garage<small>Oberbaum Bridge, engine idling</small></span></li>`;
  G.stages.forEach((st, i) => {
    const now = i === G.cur; const s = SETS[st.set];
    if (st.kind === 'finale') { html += `<li class="${now ? 'now' : ''}"><span class="n">★</span><span>${s.name}<small>${G.revealed ? `Gate: ${D[G.result.r1].name} · co-driver: ${D[G.result.r2].name}` : (torFin() ? 'Brandenburger Tor ahead' : 'Five neon gates ahead')}</small></span></li>`; return; }
    if (st.kind === 'street') { html += `<li class=""><span class="n">→</span><span>${s.name}<small>${esc(s.place)}</small></span></li>`; return; }
    const label = st.kind === 'fork' ? `${st.k + 1}` : 'B'; const sg = stageSign(st);
    const ch = st.chosen != null ? `${sg.sign} → exit ${st.chosen + 1} · ${stageAnswers(st)[st.chosen].lab} → ${SETS[st.dests[st.chosen]].name}` : `${sg.sign} · ${st.n} exits ahead`;
    html += `<li class="${now ? 'now' : ''}"><span class="n">${label}</span><span>${s.name}<small>${esc(ch)}</small></span></li>`;
  });
  $('#routeList').innerHTML = html;
}
function renderBars(target, scores) {
  const el = target || $('#bars'); const s = scores || G.scores; const max = Math.max(6, ...IDS.map(i => Math.abs(s[i])));
  el.innerHTML = IDS.map(id => { const v = s[id]; const pct = Math.abs(v) / max * 50; return `<div class="bar"><span>${D[id].name}</span><span class="track"><span class="fill ${v < 0 ? 'neg' : ''}" style="width:${pct}%;background:${D[id].color}"></span></span><span class="num">${v > 0 ? '+' : ''}${v}</span></div>`; }).join('');
}
// route pyramid (staging) -------------------------------------------------
function pyramidSVG(w, h, mini) {
  const forks = forkList(); const levels = forks.map(f => FORK[f].answers.length);
  G.stages.filter(s => s.kind === 'duel').forEach(() => levels.push(2));
  const R = [new Set([0])]; levels.forEach((n, k) => { const nx = new Set(); R[k].forEach(d => { for (let i = 0; i < n; i++) nx.add(d + i - (n - 1) / 2); }); R.push(nx); });
  const L = levels.length; const maxD = Math.max(1, ...[...R[L]].map(Math.abs));
  const top = 12, bot = h - (mini ? 12 : 26); const yOf = k => top + (bot - top) * k / L; const xOf = d => w / 2 + d * (w / 2 - 14) / maxD;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Route pyramid: every fork fans out into more possible positions; the cyan line is your route. Where you end up on it does not decide the result.">`;
  s += `<polygon points="${xOf(0)},${yOf(0) - 4} ${xOf(-maxD) - 6},${yOf(L) + 4} ${xOf(maxD) + 6},${yOf(L) + 4}" fill="rgba(26,26,94,.35)" stroke="#2a2a7a"/>`;
  R.forEach((set, k) => set.forEach(d => { s += `<circle cx="${xOf(d).toFixed(1)}" cy="${yOf(k).toFixed(1)}" r="${mini ? 1 : 1.4}" fill="#3b3b96"/>`; }));
  if (!mini) for (let k = 0; k < L; k++) s += `<text x="4" y="${yOf(k) + 3}" font-size="8" fill="rgba(255,255,255,.5)" font-family="system-ui,sans-serif">${k < forks.length ? 'F' + (k + 1) : 'B'}</text>`;
  const pts = []; let drift = 0; let di = 0; let curPt = null; let ghost = [];
  G.stages.forEach((st, i) => {
    if (st.kind === 'finale' || st.kind === 'street') return;
    const lv = st.kind === 'fork' ? st.k : forks.length + (di++);
    pts.push([xOf(drift), yOf(lv)]);
    if (i === G.cur && st.chosen == null) { curPt = [xOf(drift), yOf(lv)]; for (let l = 0; l < st.n; l++) ghost.push([xOf(drift + l - (st.n - 1) / 2), yOf(lv + 1), l]); }
    if (st.chosen != null) { drift += st.chosen - (st.n - 1) / 2; if (!G.stages[i + 1] || G.stages[i + 1].kind === 'finale' || G.stages[i + 1].kind === 'street') pts.push([xOf(drift), yOf(lv + 1)]); }
  });
  if (G.phase === 'start') curPt = [xOf(0), yOf(0)];
  ghost.forEach(([x, y, l]) => { s += `<line x1="${curPt[0]}" y1="${curPt[1]}" x2="${x}" y2="${y}" stroke="${UI.pick === l ? '#02c3de' : '#5c5c90'}" stroke-dasharray="2 2"/><circle cx="${x}" cy="${y}" r="${mini ? 4 : 5}" fill="#00002c" stroke="${UI.pick === l ? '#02c3de' : '#8a8ab4'}"/><text x="${x}" y="${y + 2.6}" text-anchor="middle" font-size="${mini ? 6 : 7}" fill="#fff" font-family="system-ui,sans-serif">${l + 1}</text>`; });
  if (pts.length > 1) s += `<polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#02c3de" stroke-width="2"/>`;
  pts.forEach(p => { s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#ffd84a" stroke="#00002c"/>`; });
  if (curPt) s += `<circle cx="${curPt[0]}" cy="${curPt[1]}" r="5" fill="none" stroke="#ff4d6d" stroke-width="2"/>`;
  if (G.phase === 'finale' && pts.length) { const e = pts[pts.length - 1]; if (!mini) s += `<text x="${e[0]}" y="${h - 8}" text-anchor="middle" font-size="9" fill="rgba(255,255,255,.75)" font-family="system-ui,sans-serif">end of the road: position ${drift > 0 ? '+' : ''}${drift} (staging only)</text>`; }
  return s + '</svg>';
}

