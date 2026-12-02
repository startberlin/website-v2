// ------------------------------------------------------------------
// God mode
// ------------------------------------------------------------------
let godOpen = false, godTab = 'scenes'; const thumbCache = {}; let inspectKey = 'fork:talk';
function openGod(tab) { godOpen = true; if (tab) godTab = tab; $('#god').classList.add('open'); $('#btnGod').setAttribute('aria-pressed', 'true'); $('#btnGod').setAttribute('aria-expanded', 'true'); $('#scoreCard').hidden = false; renderPanel(); setTimeout(() => { const t = document.querySelector('.tab[aria-selected="true"]'); if (t) t.focus(); }, 50); }
function closeGod() { godOpen = false; $('#god').classList.remove('open'); $('#btnGod').setAttribute('aria-pressed', 'false'); $('#btnGod').setAttribute('aria-expanded', 'false'); $('#btnGod').focus(); }
function sceneKeys() { return ['start', 'map', ...SCN.map(s => 'scn:' + s.id), ...FULL.map(f => 'fork:' + f), 'duel', ...IDS.map(d => 'gate:' + d)]; }
function sceneMeta(key) {
  const [k, id] = key.split(':');
  if (k === 'start') return { name: 'Title / garage', group: 'Screens', dots: [] };
  if (k === 'map') return { name: 'Map view', group: 'Screens', dots: [] };
  if (k === 'scn') { const s = SETS[id]; return { name: `${s.cat} ${s.name}${V5_OFF.has(id) ? ' (not driven in v5)' : ''}`, group: 'Sceneries (catalogue)', dots: POOLS.includes(s.pool) && s.pool !== 'NEU' ? [s.pool] : [], s }; }
  if (k === 'fork') { const f = FORK[id]; return { name: `${f.full ? '(full) ' : ''}${f.sign}`, group: 'Fork signs', dots: f.answers.map(a => Object.keys(a.w).find(x => a.w[x] >= 2)) }; }
  if (k === 'duel') return { name: 'Bonus fork (tie-break)', group: 'Fork signs', dots: ['EV', 'PE'] };
  if (k === 'gate') return { name: 'Gate: ' + D[id].name, group: 'Finale gates', dots: [id, IDS[(IDS.indexOf(id) + 3) % 5]] };
  return { name: key, group: '', dots: [] };
}
const SAMPLE_DESTS = ['fete_weser', 'alex', 'adlershof', 'kanal'];
function sampleStage(key) {
  const [k, id] = key.split(':');
  if (k === 'start') return { st: START_STAGE, camZ: 8 * SEG };
  if (k === 'scn') { const s = SETS[id]; if (s.role === 'finale' || s.role === 'finale_alt') return { st: { kind: 'finale', n: 5, set: id, chosen: 2, co: 'PE', uid: 'thumb-' + id }, fin: true }; return { st: { kind: 'fork', k: 0, fid: COMPACT[0], lanes: [0, 1, 2, 3], n: 4, set: id, dests: SAMPLE_DESTS, chosen: null, uid: 'thumb-' + id }, scn: true }; }
  if (k === 'fork') { const f = FORK[id]; const i = FULL.indexOf(id); return { st: { kind: 'fork', k: i, fid: id, lanes: f.answers.map((_, j) => j), n: f.answers.length, set: SET_IDS[(i * 5 + 3) % SET_IDS.length], dests: SET_IDS.slice(i * 4, i * 4 + f.answers.length), chosen: null, uid: 'thumbf-' + id }, hold: true }; }
  if (k === 'duel') return { st: { kind: 'duel', pair: ['EV', 'PE'], n: 2, set: 'gleisdreieck_duel', dests: ['holzmarkt', 'spaeti'], chosen: null, uid: 'thumb-duel' }, hold: true };
  if (k === 'gate') { const i = IDS.indexOf(id); return { st: { kind: 'finale', n: 5, set: settings.finale, chosen: i, co: IDS[(i + 3) % 5], uid: 'thumb-g' + id + settings.finale }, fin: true }; }
  return null;
}
function sampleMapModel() {
  const sets = ['oberbaum', 'fete_weser', 'alex', 'adlershof'];
  const sts = COMPACT.map((fid, k) => ({ kind: 'fork', k, fid, n: FORK[fid].answers.length, lanes: [0, 1, 2, 3], set: sets[k] || 'kanal', dests: SAMPLE_DESTS, chosen: k < 3 ? [1, 3, 0][k] : null }));
  return { t: 0, stages: sts.slice(0, 4), cur: 3, F: 5, hl: 2, result: null, frozen: true, head: 'BERLIN', sub: 'FORK 4/5 SUMMIT' };
}
function renderScene(key, canvas, opts) {
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; opts = opts || {};
  if (key === 'map') { renderMap(ctx, sampleMapModel()); return; }
  const s = sampleStage(key); const st = s.st; const tr = buildTrack(st, opts.prev || 'car');
  let sf = 8, camd = CAMD_CRUISE, vehX, pick = opts.pick != null ? opts.pick : null, v = 20;
  if (s.scn && !opts.at) { sf = SEAM + tr.Vc * (opts.tsec != null ? opts.tsec : 2.4); }
  if (s.hold || opts.at === 'stop') { sf = tr.sStop; camd = CAMD_STOP; v = 0; }
  if (opts.at === 'ann') sf = tr.sAnn + 6;
  if (opts.sf != null) sf = opts.sf;
  if (opts.v != null) v = opts.v;   // test hook: speed for the speedometer
  if (s.fin) { applyExitCurve(tr, st.chosen); sf = opts.sf != null ? opts.sf : tr.sGate - 30; v = 10; }
  if (opts.next) { const ntr = buildTrack(opts.next, tr.vstyle); tr.next = { tr: ntr, J: tr.sJoin, X: branchC(tr, opts.chosen || 0, tr.sJoin), home: ntr.homeAt(0) }; st.chosen = opts.chosen || 0; applyExitCurve(tr, st.chosen); }
  vehX = s.fin ? laneC(tr, st.chosen, Math.max(sf, tr.sSplit)) : (pick != null && sf > tr.sStop ? laneC(tr, pick, sf) : tr.homeAt(sf));
  if (opts.vehX != null) vehX = opts.vehX;
  const vstyle = opts.vstyle || tr.vstyle; const ch = chU(vstyle);
  const camX = opts.camX != null ? opts.camX : ((st.kind === 'fork' || st.kind === 'duel') && sf >= tr.sStop - 2 ? vehX - Math.sign(vehX) * Math.min(Math.abs(vehX) * 0.88, 0.42 * ROADW) : vehX);
  renderDrive(ctx, { st, tr, camZ: sf * SEG - playerZ(camd, ch), camX, camd, ch, vehX, t: opts.t != null ? opts.t : 1.3, v, pick, chosen: st.chosen, codriver: s.fin ? st.co : null, title: 0, attract: st.kind === 'start', frozen: true, fire: !!s.fin, fireCols: s.fin ? [D[IDS[st.chosen]].color, D[st.co].color, C.cyan] : null, skyX: 30, vstyle, blink: opts.blink || 0, look: opts.look || 0, signal: opts.signal || 0, lean: opts.lean || 0, brake: !!opts.brake, swap: opts.swap, prevStyle: opts.prevStyle, waiting: false, ant: opts.ant || 0 });
}
function thumbCanvas(key, big) {
  if (!thumbCache[key]) { const c = mkCanvas(W, H); renderScene(key, c); thumbCache[key] = c; }
  const c = mkCanvas(W, H); c.getContext('2d').drawImage(thumbCache[key], 0, 0); c.className = big ? 'big' : ''; c.setAttribute('role', 'img'); c.setAttribute('aria-label', sceneMeta(key).name); return c;
}
function renderPanel() {
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === godTab || (godTab === 'inspect' && t.dataset.tab === 'scenes'))));
  const p = $('#panel'); p.innerHTML = '';
  if (godTab === 'scenes') scenesPanel(p);
  if (godTab === 'inspect') inspectPanel(p);
  if (godTab === 'state') statePanel(p);
  if (godTab === 'log') logPanel(p);
  if (godTab === 'sim') simPanel(p);
  if (godTab === 'settings') settingsPanel(p);
  if (godTab === 'credits') creditsPanel(p);
}
// reference images the v4 sprites were traced from (ref/vehicles_credits.json, ref/landmarks_credits.json)
function creditsPanel(p) {
  const used = CREDITS.filter(c => c[4] && !/^reference only/.test(c[4]));
  p.innerHTML = `<h3>Credits: reference images</h3><p class="note">Vehicles, street furniture and landmarks in v4 were traced at pixel scale from ${CREDITS.length} images on Wikimedia Commons (${used.length} of them traced directly, the rest used for proportions and colour) and scaled with researched real dimensions. Title, author, licence and link of every image are listed below. BVG design elements (seat pattern) are used with permission. The Olympic rings were removed from the traced Olympic gate (protected symbol). No operator logos or brands are shown.</p>
  <div class="tblwrap"><table class="tbl"><tr><th>Image</th><th>Author</th><th>Licence</th><th>Used for</th></tr>${CREDITS.map(c => `<tr><td><a href="${esc(c[3])}" target="_blank" rel="noopener">${esc(c[0])}</a></td><td>${esc(c[1])}</td><td>${esc(c[2])}</td><td>${esc(c[4] || 'reference only')}</td></tr>`).join('')}</table></div>`;
}
const GF = { pool: '', fam: '', veh: '' };
function scenesPanel(p) {
  const keys = sceneKeys(); const groups = {};
  keys.forEach(k => { const m = sceneMeta(k); (groups[m.group] = groups[m.group] || []).push(k); });
  const opt = (v, list, lab) => `<option value="">${lab}: all</option>` + list.map(x => `<option value="${x}" ${GF[v] === x ? 'selected' : ''}>${x}${v === 'fam' ? ' ' + FAM[x] : ''}</option>`).join('');
  p.insertAdjacentHTML('beforeend', `<p class="note">${SCN.length} sceneries from the catalogue (anchor, skyline, beat, fill, set pieces, sides, people, time/season, vehicle and surface), plus screens, every fork sign and the finale gates. ${V5_OFF.size} of them are kept in the catalogue but no longer driven in v5 (too little photo material); you can still drive them from here. Click a scenery to inspect it and drive there.</p>`);
  Object.entries(groups).forEach(([gname, ks]) => {
    p.insertAdjacentHTML('beforeend', `<h3>${gname}</h3>`);
    if (gname.startsWith('Sceneries')) { p.insertAdjacentHTML('beforeend', `<div class="row-actions"><label class="field">Pool<select data-f="pool">${opt('pool', ['FRAME', ...POOLS], 'Pool')}</select></label><label class="field">Family<select data-f="fam">${opt('fam', Object.keys(FAM), 'Family')}</select></label><label class="field">Vehicle<select data-f="veh">${opt('veh', Object.keys(VEH), 'Vehicle')}</select></label></div>`); p.querySelectorAll('select[data-f]').forEach(sel => sel.addEventListener('change', () => { GF[sel.dataset.f] = sel.value; renderPanel(); })); }
    const grid = document.createElement('div'); grid.className = 'thumbs';
    ks.forEach(k => { const m = sceneMeta(k); if (m.s && ((GF.pool && m.s.pool !== GF.pool) || (GF.fam && m.s.fam !== GF.fam) || (GF.veh && m.s.veh !== GF.veh))) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'thumb'; b.appendChild(thumbCanvas(k)); b.insertAdjacentHTML('beforeend', `<div class="t"><span>${esc(m.name)}</span><span class="dots">${m.s ? `<span class="note">${m.s.fam}${m.s.veh !== 'car' ? ' · ' + m.s.veh : ''}</span>` : ''}${m.dots.map(d => `<i style="background:${D[d].color}" title="${D[d].name}"></i>`).join('')}</span></div>`); b.addEventListener('click', () => { inspectKey = k; godTab = 'inspect'; renderPanel(); $('#panel').scrollTop = 0; }); grid.appendChild(b); });
    p.appendChild(grid);
  });
}
function inspectPanel(p) {
  const key = inspectKey; const [k, id] = key.split(':'); const wrap = document.createElement('div'); wrap.className = 'inspector';
  wrap.innerHTML = `<div class="row-actions"><button class="btn btn--outline" type="button" id="backScenes">← All scenes</button><button class="btn" type="button" id="teleport">${k === 'scn' ? 'Drive here' : 'Play from here'}</button></div>`;
  wrap.appendChild(thumbCanvas(key, true));
  let info = '';
  if (k === 'start') info = `<dl class="kv"><dt>Scene</dt><dd>Title screen: the car idles on the Oberbaum Bridge (S01, always the run start).</dd></dl>`;
  if (k === 'map') info = `<dl class="kv"><dt>Scene</dt><dd>Pixel world map. Default with reduced motion; toggle with "Map view". Each driven scenery is a node with its family icon and name; the numbered dotted paths are the exits.</dd></dl>`;
  if (k === 'scn') { const s = SETS[id]; const F = (a, b) => b ? `<dt>${a}</dt><dd>${esc(b)}</dd>` : ''; info = `<dl class="kv">${F('Catalogue', s.cat + ' · ' + s.id)}${F('Sign', s.name)}${F('Pool', s.pool + (s.role ? ' (' + s.role + ')' : ''))}${F('Family', s.fam + ' ' + FAM[s.fam])}${F('Place', s.place)}${F('Time / season', s.time + ' / ' + s.season)}${F('Event', s.event)}${F('Anchor', s.anchor)}${F('Skyline', s.skyline)}${F('Beat', s.beat)}${F('Fill', s.fill)}${F('Set piece', s.setp)}${F('Sides', s.sides)}${F('People', s.people)}${F('Vehicle', (s.vstyle || s.veh) + ' · ' + s.cls + ' track' + (s.special ? ' (special track)' : '') + ' — the whole stage incl. its fork; the vehicle changes only at the seam')}${F('Surface', s.surf)}<dt>Palette</dt><dd>${Object.entries(s.pal).map(([n, c]) => `<i class="swatch" style="background:${c}" title="${n} ${c}"></i>`).join(' ')}</dd><dt>Implementation</dt><dd>sides ${s.rs.L}/${s.rs.R}; anchor ${(s.rs.a || []).map(x => x[0]).join(', ') || '-'}; set pieces ${(s.rs.sp || []).map(x => x[0]).join(', ') || '-'}</dd></dl>`; }
  if (k === 'fork') { const f = FORK[id]; info = `<dl class="kv"><dt>Sign</dt><dd><b>${f.sign}</b> · ${f.title}</dd><dt>Situation</dt><dd>${esc(f.text)}</dd><dt>In runs</dt><dd>${COMPACT.includes(id) ? `compact (fork ${COMPACT.indexOf(id) + 1}) and ` : ''}full (fork ${FULL.indexOf(id) + 1})</dd><dt>Destinations</dt><dd>Assigned per run: each lane draws a scenery from the pool of its +2 department (no repeats, different family preferred, seeded shuffle bag; NEU then any unused as fallback).</dd></dl><h3>Answers and weights</h3><ul class="wl">${f.answers.map(a => `<li><span><b>${a.lab}</b> · ${esc(a.t)} <span class="note">→ pool ${primaryDept(a.w)}</span></span><code>${wstr(a.w)}</code></li>`).join('')}</ul>`; }
  if (k === 'duel') info = `<dl class="kv"><dt>When</dt><dd>After the last fork, if rank 1/2 (or 2/3) are tied with equal strong answers. Hosted in S04 Gleisdreieck (a second bonus fork is hosted in the street chosen at the first). Lanes get sceneries the same way.</dd></dl><ul class="wl">${IDS.map(d => `<li><span><b>${DUEL[d].lab}</b> · ${esc(DUEL[d].t)}</span><code>${d} +2</code></li>`).join('')}</ul>`;
  if (k === 'gate') { const i = IDS.indexOf(id); info = `<dl class="kv"><dt>Gate</dt><dd>${chip(id)} (gate ${i + 1} of 5) in ${SETS[settings.finale].name}</dd><dt>Shown when</dt><dd>${D[id].name} is rank 1; the co-driver is rank 2.</dd></dl>`; }
  wrap.insertAdjacentHTML('beforeend', info); p.appendChild(wrap);
  $('#backScenes').addEventListener('click', () => { godTab = 'scenes'; renderPanel(); });
  $('#teleport').addEventListener('click', () => teleport(key));
}
function teleport(key) {
  const [k, id] = key.split(':');
  if (k === 'start') { newGame(G.seed); toast('Back in the garage'); }
  else if (k === 'map') { setView('map'); toast('Map view on'); }
  else if (k === 'scn') { const s = SETS[id]; if (s.role === 'finale' || s.role === 'finale_alt') { settings.finale = id; teleport('gate:EV'); return; } startRun(id); toast(`Driving through ${s.name}`); }
  else if (k === 'fork') {
    if (!forkList().includes(id)) { settings.mode = 'full'; toast('Switched to the full run'); }
    snapshot(); const kk = forkList().indexOf(id); G.bags = initBags(G.seed); G.stages = [];
    Object.assign(G, { phase: 'fork', stages: [makeFork(kk, 'oberbaum')], cur: 0, log: [], scores: zeroScores(), strong: zeroScores(), duels: 0, result: null, revealed: false });
    UI.hl = null; dirSync('cruise'); render(); toast(`Fork ${kk + 1}: ${FORK[id].sign} (scores reset)`);
  } else if (k === 'duel') {
    snapshot(); const s = zeroScores(); IDS.forEach(i => s[i] = 3); s.EV = 6; s.PE = 6; const strong = zeroScores(); strong.EV = 2; strong.PE = 2;
    G.stages = []; Object.assign(G, { phase: 'fork', scores: s, strong, log: [], duels: 1, result: null, revealed: false }); G.stages = [makeDuel({ kind: 'top', a: 'EV', b: 'PE' }, 'gleisdreieck_duel')]; G.cur = 0;
    UI.hl = null; dirSync('cruise'); render(); toast('Bonus fork: Events vs People');
  } else if (k === 'gate') {
    snapshot(); const i = IDS.indexOf(id); const co = IDS[(i + 3) % 5]; const s = zeroScores(); IDS.forEach(x => s[x] = 3); s[id] = 10; s[co] = 7;
    Object.assign(G, { phase: 'finale', scores: s, strong: zeroScores(), log: [], duels: 0, result: { r1: id, r2: co, how: 'teleport' }, revealed: !isAnimated() }); G.stages = [makeFinale(id, co)]; G.cur = 0;
    dirSync('cruise'); render(); toast(`Finale: ${D[id].name} gate`);
  }
  if (window.innerWidth < 900) closeGod();
}
function statePanel(p) {
  p.innerHTML = `<h3>Score state → gate + co-driver</h3><p class="note">Drag the five scores and see which gate the car would drive through (rank 1) and who rides along (rank 2). Ties use the strong-answer count of the current run, then a bonus fork, then the seeded order.</p><div class="sliders" id="sliders"></div><div class="readout" id="readout"></div><canvas id="stateCanvas" class="big" width="240" height="135" style="width:100%;aspect-ratio:16/9;image-rendering:pixelated;border-radius:6px;border:1px solid var(--bg-3)"></canvas><div class="row-actions"><button class="btn" type="button" id="applyState">Apply to game</button><button class="btn btn--outline" type="button" id="finishState">Drive to the gates now</button><button class="btn btn--outline" type="button" id="loadState">Load current</button></div><h3>Live scores</h3><div class="bars" id="liveBars"></div>`;
  const sl = $('#sliders'); const st = Object.assign({}, G.scores);
  IDS.forEach(id => sl.insertAdjacentHTML('beforeend', `<label class="sl"><span><i class="swatch" style="background:${D[id].color}"></i> ${D[id].name}</span><input type="range" min="-6" max="14" step="1" value="${clamp(st[id], -6, 14)}" id="sl_${id}"><output id="out_${id}">${st[id]}</output></label>`));
  const upd = () => {
    IDS.forEach(id => { st[id] = +$('#sl_' + id).value; $('#out_' + id).value = st[id]; });
    const rk = ranking(st, G.order, G.strong); const tie = tieInfo(st, G.order, G.strong);
    $('#readout').innerHTML = `<div>Ranking: ${rk.map((id, i) => `${i + 1}. ${chip(id)} ${st[id]}`).join(' ')}</div><div>Gate: <b>${D[rk[0]].name}</b> · co-driver: <b>${D[rk[1]].name}</b></div><div>${tie ? `Tie (${tie.kind === 'top' ? 'rank 1' : 'rank 2'}) between ${D[tie.a].name} and ${D[tie.b].name} with equal strong answers → a bonus fork would be served (max 2), then seeded order.` : (st[rk[0]] === st[rk[1]] || st[rk[1]] === st[rk[2]] ? 'Equal scores, split by the number of strong (+2) answers this run.' : 'Clear ranking, no tie-break needed.')}</div>`;
    const c = $('#stateCanvas'); const i = IDS.indexOf(rk[0]); const fst = { kind: 'finale', n: 5, set: settings.finale, chosen: i, co: rk[1], uid: 'state' }; const tr = buildTrack(fst); applyExitCurve(tr, i);
    const sfx = tr.sGate - 30, vx = laneC(tr, i, sfx), ch = chU('car'); renderDrive(c.getContext('2d'), { st: fst, tr, camZ: sfx * SEG - playerZ(CAMD_CRUISE, ch), camX: vx, camd: CAMD_CRUISE, ch, vehX: vx, t: 1.3, v: 0, codriver: rk[1], title: 0, frozen: true, fire: true, fireCols: [D[rk[0]].color, D[rk[1]].color], skyX: 30, vstyle: 'car' });
  };
  sl.addEventListener('input', upd); upd(); renderBars($('#liveBars'));
  $('#applyState').addEventListener('click', () => { snapshot(); G.scores = Object.assign({}, st); render(); toast('Scores applied to the run'); });
  $('#finishState').addEventListener('click', () => { snapshot(); G.scores = Object.assign({}, st); if (G.phase === 'start') { G.stages = []; } else { const c = G.stages[G.cur]; if (c && c.chosen == null && c.kind !== 'finale') G.stages.pop(); } G.result = null; endgame(null); G.cur = G.stages.length - 1; if (G.phase !== 'finale') G.phase = 'fork'; UI.hl = null; dirSync('cruise'); render(); toast(G.phase === 'finale' ? 'Heading for the gates' : 'Tie: bonus fork first'); if (window.innerWidth < 900) closeGod(); });
  $('#loadState').addEventListener('click', () => { IDS.forEach(id => { $('#sl_' + id).value = G.scores[id]; }); upd(); });
}
function logPanel(p) {
  const rk = ranking(G.scores, G.order, G.strong);
  p.innerHTML = `<h3>Route pyramid (staging) vs score state</h3>
    <div class="split"><div class="graph">${pyramidSVG(280, 260, false)}</div><div><div class="bars" id="logBars"></div><div class="readout" style="margin-top:10px"><div>If the run ended now: gate <b>${D[rk[0]].name}</b>, co-driver <b>${D[rk[1]].name}</b>.</div><div>Strong (+2) answers: ${IDS.map(i => `${i} ${G.strong[i] || 0}`).join(' · ')}</div></div></div></div>
    <p class="note">The pyramid is OutRun-style staging: each fork fans the road out (lane − middle), so the end position depends only on which lanes you took. Lane order is shuffled per run, so a lane position never stands for a department, and the end position is never read. The gate is computed only from the score vector on the right (rank 1 → gate, rank 2 → co-driver).</p>
    <h3>Answer log</h3><ul class="log">${G.log.length ? G.log.map(l => `<li>${l.kind === 'duel' ? 'bonus' : 'fork'} ${l.stage + 1} · ${esc(l.sign)} · lane ${l.lane + 1}/${l.n} ${esc(l.lab)} · ${wstr(l.w)} · → ${SETS[l.to].name}</li>`).join('') : '<li>No answers yet.</li>'}</ul>
    <h3>Seeded order for last-resort ties</h3><p class="note">${G.order.map(i => D[i].name).join(' › ')} (seed ${G.seed}). Lane orders this run: ${forkList().map(f => `${FORK[f].sign} [${G.laneOrders[f].map(i => FORK[f].answers[i].lab).join(', ')}]`).join(' · ')}</p>`;
  renderBars($('#logBars'));
}
function simPanel(p) {
  p.innerHTML = `<h3>Random runs</h3><p class="note">Plays complete runs with uniformly random exits (and random picks at bonus forks) through the same engine.</p><div class="row-actions"><label class="field">Runs <input type="number" id="simN" value="1000" min="50" max="50000" step="50"></label><label class="field">Length <select id="simMode"><option value="compact" ${settings.mode === 'compact' ? 'selected' : ''}>compact (5 forks)</option><option value="full" ${settings.mode === 'full' ? 'selected' : ''}>full (8 forks)</option></select></label><button class="btn" type="button" id="simRun" style="align-self:end">Run simulation</button></div><div id="simOut"></div>`;
  $('#simRun').addEventListener('click', () => { $('#simOut').innerHTML = simHTML(simulate(+$('#simN').value || 1000, $('#simMode').value)); });
}
function simulate(N, mode, seed, finale) {
  const forks = forkList(mode); const r = rng(seed || ((Date.now() ^ 0x9e3779b9) >>> 0)); finale = finale || settings.finale; const visits = {}; let repeats = 0, maxScn = 0;
  const wins = zeroScores(), pairs = {}, buckets = { left: zeroScores(), centre: zeroScores(), right: zeroScores() }, bucketN = { left: 0, centre: 0, right: 0 };
  const spHist = {}, spT = {}; let spBad = 0, spOverT = 0, lastForkAll = 0, lastForkSp = 0;
  const lanePrim = [0, 1, 2, 3].map(() => zeroScores()); const setVisits = {}; let duelRuns = 0, duelsTotal = 0, strongDecided = 0, orderDecided = 0, forksTotal = 0;
  for (let n = 0; n < N; n++) {
    const order = shuffle(IDS, r); let s = zeroScores(), strong = zeroScores(); let drift = 0;
    const bags = initBags(n * 7919 + 13), shown = new Set(); let cur = 'oberbaum'; const T = seedT(n * 7919 + 13); let cnt = 0;
    const show = id => { if (shown.has(id)) repeats++; shown.add(id); visits[id] = (visits[id] || 0) + 1; }; show('oberbaum'); show(finale);
    for (const [fk, fid] of forks.entries()) {
      const f = FORK[fid]; const idx = f.answers.map((_, i) => i); const lanes = settings.shuffleLanes ? shuffle(idx, r) : idx; const lane = Math.floor(r() * lanes.length); const a = f.answers[lanes[lane]];
      const dests = pickDests(lanes.map(i => primaryDept(f.answers[i].w)), { bags, shown: new Set([...shown, cur]), curFam: SETS[cur].fam, finale, sp: { count: cnt, T, force: fk === forks.length - 1 && cnt === 0 } }); cur = dests[lane]; show(cur); if (isSpecialSet(cur)) cnt++;
      if (fk === forks.length - 1) dests.forEach(d => { lastForkAll++; if (isSpecialSet(d)) lastForkSp++; });
      s = applyW(s, a.w); strong = strongOf(strong, a.w); drift += lane - (lanes.length - 1) / 2; forksTotal++;
      lanes.forEach((ai, l) => { const w = f.answers[ai].w; const pd = Object.keys(w).find(x => w[x] >= 2); lanePrim[l][pd]++; });
    }
    let dd = 0; while (true) { const tie = tieInfo(s, order, strong); if (!tie || dd >= 2) break; const pick = r() < 0.5 ? tie.a : tie.b; if (dd === 0) { show('gleisdreieck_duel'); cur = 'gleisdreieck_duel'; } const dds = pickDests([tie.a, tie.b], { bags, shown: new Set([...shown, cur]), curFam: SETS[cur].fam, finale, sp: { count: cnt, T, force: false } }); cur = dds[pick === tie.a ? 0 : 1]; show(cur); if (isSpecialSet(cur)) cnt++; s = applyW(s, { [pick]: 2 }); strong = strongOf(strong, { [pick]: 2 }); dd++; drift += r() < 0.5 ? -0.5 : 0.5; }
    maxScn = Math.max(maxScn, shown.size); spHist[cnt] = (spHist[cnt] || 0) + 1; if (cnt < 1 || cnt > 2) spBad++; if (cnt > T) spOverT++; spT[T] = (spT[T] || 0) + 1;
    if (dd) { duelRuns++; duelsTotal += dd; }
    const rk = ranking(s, order, strong);
    if (tieInfo(s, order, strong)) orderDecided++; else if (!dd && (s[rk[0]] === s[rk[1]] || s[rk[1]] === s[rk[2]])) strongDecided++;
    wins[rk[0]]++; pairs[rk[0] + rk[1]] = (pairs[rk[0] + rk[1]] || 0) + 1;
    const b = drift < -0.75 ? 'left' : drift > 0.75 ? 'right' : 'centre'; buckets[b][rk[0]]++; bucketN[b]++;
  }
  const combos = IDS.flatMap(a => IDS.filter(b => b !== a).map(b => a + b)); const reached = combos.filter(c => pairs[c] > 0).length;
  let maxDev = 0, maxZ = 0; Object.keys(buckets).forEach(b => { if (bucketN[b] > 50) IDS.forEach(i => { const dev = Math.abs(buckets[b][i] / bucketN[b] - 0.2); maxDev = Math.max(maxDev, dev); maxZ = Math.max(maxZ, dev / Math.sqrt(0.16 / bucketN[b])); }); });
  return { N, mode, forks, wins, pairs, reached, combos: combos.length, duelRuns, duelsTotal, strongDecided, orderDecided, buckets, bucketN, maxDev, maxZ, lanePrim, setVisits, forksTotal, balance: balanceOf(forks), visits, repeats, maxScn, reachable: SCN.filter(x => visits[x.id] > 0).length, finale, spHist, spBad, spOverT, spT, lastForkAll, lastForkSp, specialsReached: SET_IDS.filter(id => isSpecialSet(id) && visits[id] > 0).length, specialsTotal: SET_IDS.filter(isSpecialSet).length };
}
function simHTML(R) {
  const N = R.N; const maxW = Math.max(...IDS.map(i => R.wins[i]));
  let h = `<div class="readout"><div>Rank-1 spread: ${IDS.map(i => `${i} ${(R.wins[i] / N * 100).toFixed(1)}%`).join(' · ')} <span class="${IDS.every(i => R.wins[i] / N > 0.15 && R.wins[i] / N < 0.25) ? 'ok' : 'bad'}">${IDS.every(i => R.wins[i] / N > 0.15 && R.wins[i] / N < 0.25) ? '✓ all within 15–25%' : '✗ outside 15–25%'}</span></div>
    <div>Rank1 × rank2 combos reached: <b>${R.reached} / ${R.combos}</b> <span class="${R.reached === R.combos ? 'ok' : 'bad'}">${R.reached === R.combos ? '✓' : '✗'}</span></div>
    <div>Runs needing a bonus fork (tie-break): <b>${(R.duelRuns / N * 100).toFixed(1)}%</b> (${(R.duelsTotal / N).toFixed(2)} bonus forks per run) · ties split by strong answers: ${(R.strongDecided / N * 100).toFixed(1)}% · seeded-order fallback: ${(R.orderDecided / N * 100).toFixed(1)}%</div>
    <div>Staging independence: max deviation of rank-1 share from 20% within any end position of the pyramid: <b>${(R.maxDev * 100).toFixed(1)} pts</b> (${R.maxZ.toFixed(1)} σ) <span class="${R.maxZ < 4 ? 'ok' : 'bad'}">${R.maxZ < 4 ? '✓ end position does not predict the gate' : '✗ check'}</span></div>
    <div>Weight balance (${R.forks.length} forks): <span class="${R.balance.ok ? 'ok' : 'bad'}">${R.balance.ok ? '✓' : '✗'}</span> ${IDS.map(i => `${i} ${R.balance.per[i].prim}×(+2) Σ+${R.balance.per[i].pos} Σ${R.balance.per[i].neg}`).join(' · ')}</div></div>`;
  h += `<h3>Rank 1 by department</h3><div class="simbars">${IDS.map(i => `<div class="simbar"><span>${D[i].name}</span><span class="track"><span class="fill" style="width:${R.wins[i] / maxW * 100}%;background:${D[i].color}"></span></span><span class="n">${(R.wins[i] / N * 100).toFixed(1)}%</span></div>`).join('')}</div>`;
  h += `<h3>Rank 1 › rank 2 (% of runs)</h3><div class="matrix"><div class="h">1 \\ 2</div>${IDS.map(i => `<div class="h">${i}</div>`).join('')}${IDS.map(a => `<div class="h">${a}</div>` + IDS.map(b => a === b ? '<div>—</div>' : `<div>${((R.pairs[a + b] || 0) / N * 100).toFixed(1)}</div>`).join('')).join('')}</div>`;
  h += `<h3>End position (pyramid) vs gate</h3><div class="tblwrap"><table class="tbl"><tr><th>End position</th><th class="n">runs</th>${IDS.map(i => `<th class="n">${i}</th>`).join('')}</tr>${Object.keys(R.buckets).map(b => `<tr><td>${b}</td><td class="n">${R.bucketN[b]}</td>${IDS.map(i => `<td class="n">${R.bucketN[b] ? (R.buckets[b][i] / R.bucketN[b] * 100).toFixed(0) : '–'}%</td>`).join('')}</tr>`).join('')}</table></div>`;
  h += `<h3>Lane position vs department (primary +2)</h3><div class="tblwrap"><table class="tbl"><tr><th>Lane</th>${IDS.map(i => `<th class="n">${i}</th>`).join('')}</tr>${R.lanePrim.map((row, l) => { const tot = IDS.reduce((a, i) => a + row[i], 0); return tot ? `<tr><td>${l + 1}</td>${IDS.map(i => `<td class="n">${(row[i] / tot * 100).toFixed(0)}%</td>`).join('')}</tr>` : ''; }).join('')}</table></div>`;
  const vmax = Math.max(...SET_IDS.map(id => R.visits[id] || 0));
  h += `<h3>Sceneries driven</h3><div class="readout"><div>Repeated sceneries within a run: <b>${R.repeats}</b> in ${N} runs <span class="${R.repeats === 0 ? 'ok' : 'bad'}">${R.repeats === 0 ? '✓ no repeats' : '✗'}</span> · most sceneries in one run: ${R.maxScn}</div><div>Reachable: <b>${R.reachable} / ${SCN.length}</b> with finale ${SETS[R.finale].name} (the other finale is reachable through Settings) · all ${SET_IDS.length} answer sceneries reached: <span class="${SET_IDS.every(id => R.visits[id] > 0) ? 'ok' : 'bad'}">${SET_IDS.every(id => R.visits[id] > 0) ? '✓' : '✗'}</span></div></div>`;
  h += `<div class="readout"><div>Special tracks per run (vehicle not the cabrio, or surface not a road): ${Object.keys(R.spHist).sort().map(k => `${k}: ${(R.spHist[k] / N * 100).toFixed(1)}%`).join(' · ')} <span class="${R.spBad === 0 ? 'ok' : 'bad'}">${R.spBad === 0 ? '✓ every run has 1 or 2' : '✗ ' + R.spBad + ' runs outside 1–2'}</span> · runs above their seeded target T: ${R.spOverT} · special sceneries reached: ${R.specialsReached} / ${R.specialsTotal}</div></div>`;
  h += `<div class="simbars">${[...SET_IDS].sort((a, b) => (R.visits[b] || 0) - (R.visits[a] || 0)).map(id => `<div class="simbar"><span>${SETS[id].cat} ${SETS[id].name}</span><span class="track"><span class="fill" style="width:${(R.visits[id] || 0) / vmax * 100}%;background:${SETS[id].pal.accent}"></span></span><span class="n">${((R.visits[id] || 0) / N * 100).toFixed(1)}%</span></div>`).join('')}</div><p class="note">Share of runs that drive through each scenery. Oberbaum (start) and the finale are in every run; Gleisdreieck only when a bonus fork is needed.</p>`;
  return h;
}
function settingsPanel(p) {
  const bc = balanceOf(COMPACT), bf = balanceOf(FULL);
  p.innerHTML = `<h3>Run</h3>
  <label class="field">Length<select id="setMode"><option value="compact" ${settings.mode === 'compact' ? 'selected' : ''}>Compact: Apply Now page (5 forks, 1–2 min)</option><option value="full" ${settings.mode === 'full' ? 'selected' : ''}>Full: Member Journey (8 forks, 3–5 min)</option></select></label>
  <label class="field">Seed for the next run <input type="number" id="setSeed" value="${settings.seed}"></label>
  <label class="check"><input type="checkbox" id="setShuffle" ${settings.shuffleLanes ? 'checked' : ''}> Shuffle lane order per run (seeded)</label>
  <div class="row-actions"><button class="btn" type="button" id="setApply">Apply and start a new run</button></div>
  <label class="field">Finale<select id="setFin"><option value="linden_finale" ${settings.finale === 'linden_finale' ? 'selected' : ''}>S03 Unter den Linden (default)</option><option value="feld_finale" ${settings.finale === 'feld_finale' ? 'selected' : ''}>S02 Tempelhofer Feld (blocks S29 as a stage)</option></select></label>
  <h3>Display (applies immediately)</h3>
  <div class="radios" role="radiogroup" aria-label="View"><label class="check"><input type="radio" name="setView" value="drive" ${settings.view === 'drive' ? 'checked' : ''}> Drive view</label><label class="check"><input type="radio" name="setView" value="map" ${settings.view === 'map' ? 'checked' : ''}> Map view</label></div>
  <label class="field">Drive speed<select id="setSpeed">${[0.5, 1, 1.5, 2].map(v => `<option value="${v}" ${v === settings.speed ? 'selected' : ''}>${v}×</option>`).join('')}</select></label>
  <label class="check"><input type="checkbox" id="setW" ${settings.showWeights ? 'checked' : ''}> Show weights on the exit buttons</label>
  <label class="check"><input type="checkbox" id="setM" ${settings.motion ? 'checked' : ''}> Animation on (off = still frames, like reduced motion)</label>
  <p class="note">System preference: ${REDUCED ? 'reduced motion (map view and still frames by default)' : 'motion allowed'}.</p>
  <h3>Weight balance</h3><div class="tblwrap"><table class="tbl"><tr><th>Dept</th><th class="n">compact +2</th><th class="n">compact Σ+</th><th class="n">compact Σ−</th><th class="n">full +2</th><th class="n">full Σ+</th><th class="n">full Σ−</th></tr>${IDS.map(i => `<tr><td><i class="swatch" style="background:${D[i].color}"></i> ${D[i].name}</td><td class="n">${bc.per[i].prim}</td><td class="n">${bc.per[i].pos}</td><td class="n">${bc.per[i].neg}</td><td class="n">${bf.per[i].prim}</td><td class="n">${bf.per[i].pos}</td><td class="n">${bf.per[i].neg}</td></tr>`).join('')}</table></div>
  <p class="note">Compact: <span class="${bc.ok ? 'ok' : 'bad'}">${bc.ok ? '✓ balanced' : '✗ unbalanced'}</span> · Full: <span class="${bf.ok ? 'ok' : 'bad'}">${bf.ok ? '✓ balanced' : '✗ unbalanced'}</span></p>
  <h3>Model</h3><p class="note">Scores are a vector over the five departments. Each exit adds its weights: +2 for the department it is really about, sometimes +1 for a second one, and −1 for a department the answer leaves waiting (this spreads the scores and roughly halves the tie rate). The road geometry (forks, lanes, the pyramid, the street you drive next) is staging only and is never read. After the last fork: rank 1 → gate, rank 2 → co-driver. Equal scores are split by the count of strong (+2) answers; if still equal at rank 1 or 2, a bonus fork with exactly the two tied departments is served (max two), then the seeded order decides.</p>
  <h3>Version</h3><p class="note"><b>v5</b> · after catalogue v2.0 (research, SCAMPER, build): the finale drives through the five passages of the Brandenburger Tor, one per department, at their real positions and widths (columns, passage walls, coffered ceilings, quadriga, Torhäuser, Pariser Platz with lawn beds, fountains and Schupmann candelabra; each passage is lit in its department colour with its name above it, and the car stops inside its passage); scenes blend into each other (ground colours over 70 segments, rows thin out and begin ragged, sky and skyline change early, the next scenery fades in instead of popping up); every traced asset of the research groups is placed in its scenery (landmarks one early, one in the braking zone and one in view while you choose, local lamps, trees, details, building fronts, quay walls, crossing structures, skylines); no sign or gate hangs lower than 1 m above eye height; particles never cover sign lettering; 21 sprites re-traced from photos; the Kleingarten scenery is no longer driven (no photo material; its data stays).</p><p class="note"><b>v4.1</b> · the vehicle keeps its speed once an exit is chosen and only eases off as much as a late lane change needs; the carriageway widens to one lane per exit around the announcement, so lane changes happen at speed on straight lanes and the choice locks as soon as the vehicle is in its exit lane; roadside scenery moves outward with the widening and nothing stands on any lane or between lanes the vehicle can use; signs are drawn once at full detail and only scale with distance; German place names break between their parts (LANDWEHR-KANAL) with short forms where one line fits (ALEX, KOTTI); shorter stages, branches of about 1.7 s, the vehicle changes right at the seam gate; a run takes about 50–55 s in the compact mode and about 75 s in the full mode for a player who decides within a few seconds; checked with 1,100 simulated runs across player behaviours and frame rates.</p><p class="note"><b>v4</b> · after catalogue v1.2 (phase 10): one vehicle per scenery for the whole stage incl. its fork (no transform gates; the vehicle changes at the seam: bridge, station, jetty, ramp); the track changes with it (U-Bahn on the Kotti viaduct deck with the city below, boats on canals, tram rails, bike paths, cable car, roof deck, runway); 1–2 special tracks per run (seeded target); stages of ~7 s with continuous street walls, gaps, three depth layers, lit fronts and darker end faces; a set piece every ~2.4 s; in-world signs only (advance sign, portal / signal bridge / signpost / dolphins with number, arrow, name and pictogram, countdown posts); no preselection, braking to a stop line, waiting without limit, lane changes with indicator, shoulder check and limited lateral acceleration, change of mind until the portal; traced vehicles, furniture and landmarks with credits; short finale with the gates in view. Weights, questions, balance and tie rules unchanged.<br>v3 · 51 sceneries from the catalogue v1.1 (own anchor, skyline, beat, fill, set pieces, sides, people, time of day and season, palette); destinations drawn per run from the department pools without repeats; cruise at 75 % with EXIT AHEAD panel at T−14 s, braking from T−11 s, a large sign from T−9 s and 3/2/1 posts; transform gates into boat, ferry, tram, U-Bahn, bike, cargo bike, e-scooter, longboard, sports car, gondola and parade float; rule-abiding lane changes (indicator, shoulder check, eased move); default finale Unter den Linden, Tempelhofer Feld selectable. Weights, questions, balance and tie rules unchanged.<br>v2 · Berlin street furniture and skylines, seamless transitions. v1 · 10 streets, pseudo-3D, forks, god mode.</p>
  <h3>Keyboard</h3><p class="note"><kbd>1</kbd>–<kbd>4</kbd> take an exit · <kbd>←</kbd><kbd>→</kbd> steer, <kbd>Enter</kbd> take it · <kbd>Space</kbd>/<kbd>Esc</kbd> pause · <kbd>Backspace</kbd> back · <kbd>G</kbd> god mode · <kbd>Esc</kbd> closes god mode</p>`;
  $('#setApply').addEventListener('click', () => { settings.mode = $('#setMode').value; settings.seed = +$('#setSeed').value || 11; settings.shuffleLanes = $('#setShuffle').checked; settings.finale = $('#setFin').value; Object.keys(thumbCache).forEach(k => { if (k.startsWith('gate')) delete thumbCache[k]; }); newGame(settings.seed); toast('New run with these settings'); });
  p.querySelectorAll('input[name="setView"]').forEach(r => r.addEventListener('change', () => setView(r.value)));
  $('#setSpeed').addEventListener('change', e => { settings.speed = +e.target.value; toast(`Drive speed ${settings.speed}×`); });
  $('#setW').addEventListener('change', e => { settings.showWeights = e.target.checked; render(); });
  $('#setM').addEventListener('change', e => { settings.motion = e.target.checked; UI.paused = false; dirSync('hold'); render(); });
}
function setView(v) { settings.view = v; try { localStorage.setItem('k4.view', v); } catch (e) { /* ignore */ } UI.paused = false; dirSync('hold'); render(); }
let toastT; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800); }
