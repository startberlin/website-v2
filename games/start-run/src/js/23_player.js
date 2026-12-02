
// ------------------------------------------------------------------
// Player build (a_head_player.html): the game, the question on a road sign directly on top of it,
// the answers / actions to the right. No header, map, pause, back, god mode, route or explanations.
// Landscape phone first; portrait stacks sign, game and buttons.
// ------------------------------------------------------------------
const PUI = { sheet: false, tune: false };
function playerBusy() { return PUI.sheet; }
// application round note under the result: the website passes it as an embed option; standalone builds keep the v1.4 text
// embedded: only the site's note (never the outdated standalone sentence); standalone: the original v1.4 note
function batchNote() { if (EMBED) return typeof EOPT.batchNote === 'string' ? EOPT.batchNote : ''; return 'Applications for Batch #11 are open until 26 Oct 2026.'; }
function playerEscape() { if (PUI.tune) { tuneToggle(false); return true; } if (!PUI.sheet) return false; closeSheet(); return true; }
// v5.4 temporary tuning panel over the sign and the top of the game
function tuneToggle(open) {
  const p = $('#tunePanel'), b = $('#tuneBtn'); if (!p || !b) return; const o = open != null ? !!open : p.hidden; p.hidden = !o; b.setAttribute('aria-expanded', String(o)); PUI.tune = o;
  if (o) { p.innerHTML = '<div class="tune-head"><b>Tuning (temporary)</b><button type="button" class="tune-b" data-tune="close">Close</button></div>' + tuneHTML(); tuneWire(p, () => tuneToggle(false)); p.querySelector('[data-tune="close"]').addEventListener('click', () => { tuneToggle(false); b.focus(); }); }
  else p.innerHTML = '';
}
{ const tb = $('#tuneBtn'); if (tb) tb.addEventListener('click', () => tuneToggle()); }
{ const sq = $('#qSkip'), sb = sq && sq.querySelector('[data-act="skip"]'); if (sb) sb.addEventListener('click', () => skipToConclusion()); }
// embedded start screen: the picture is the start button (no "Ignite your journey" beside it)
{ const ss = $('#screenStart'); if (ss) ss.addEventListener('click', () => { if (G.phase === 'start') startRun(); }); }
// embedded: the site's own controls (options.controls, e.g. Skip game + Close) sit at the top of the answer column while
// that column is beside the game; on the full-size start screen and in the portrait layout they stay where the site keeps them
const PCTL = EMBED && EOPT.controls && EOPT.controls.nodeType === 1 && EOPT.controls.parentNode
  ? { el: EOPT.controls, home: EOPT.controls.parentNode, next: EOPT.controls.nextSibling } : null;
// returns whether it moved them
function placeControls(inPad) {
  if (!PCTL) return false; const el = PCTL.el, pad = $('#pad');
  const there = inPad ? !!pad && el.parentNode === pad && pad.firstChild === el : el.parentNode === PCTL.home;
  if (there) return false;
  const a = document.activeElement, had = !!a && el.contains(a);   // moving a node drops its focus: keep it
  if (inPad && pad) pad.insertBefore(el, pad.firstChild);
  else PCTL.home.insertBefore(el, PCTL.next && PCTL.next.parentNode === PCTL.home ? PCTL.next : null);
  if (had && a.isConnected) { try { a.focus({ preventScroll: true }); } catch (e) { a.focus(); } }
  return true;
}
// start screen <-> run: the picture glides between full size and its place beside the answers (none with reduced motion)
function pIntroMove(r0, toRun) {
  const frame = $('#frame'), pad = $('#pad'); const r1 = frame.getBoundingClientRect();
  if (!r0.width || !r1.width || typeof frame.animate !== 'function') return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const s = r0.width / r1.width, dx = r0.left - r1.left, dy = r0.top - r1.top;
  if (Math.abs(s - 1) < 0.005 && Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
  const ease = { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' };
  frame.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transformOrigin: '0 0', transform: 'none' }], ease);
  if (toRun) pad.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], Object.assign({ delay: 140, fill: 'backwards' }, ease));
}
function pLaneBtn(i, n, a, dest) {
  const arr = ARROW_CH[arrowKind(i, n)]; const sd = SETS[dest]; const vn = sd.veh !== 'car' ? ` · by ${VEH[sd.veh].n.toLowerCase()}` : '';
  return `<li><button class="lane${UI.pick === i ? ' picked' : ''}" type="button" data-i="${i}" aria-pressed="${UI.pick === i}" aria-keyshortcuts="${i + 1}">` +
    `<span class="top"><span class="key">${i + 1}</span><span class="arr" aria-hidden="true">${arr}</span><span class="lab">${esc(a.lab)}</span></span>` +
    `<span class="txt">${esc(a.t)}</span><span class="dest">${pictoSVG(sd.veh)}<span>to ${esc(sd.name)}${vn}</span></span></button></li>`;
}
// the result's primary action. Embedded: options.resultCta if given, else "Apply now" only while applications are open, else nothing
function pResultCta() {
  if (!EMBED) return `<li><a class="act act--go" href="${esc(APPLY_URL)}" target="_blank" rel="noopener">Apply now ↗</a></li>`;
  const c = EOPT.resultCta;
  if (c && c.label && c.href) return `<li><a class="act act--go" href="${esc(c.href)}" data-act="cta">${esc(c.label)}</a></li>`;
  if (EOPT.applicationsOpen && APPLY_URL) return `<li><a class="act act--go" href="${esc(APPLY_URL)}" target="_blank" rel="noopener" data-act="apply">Apply now ↗</a></li>`;
  return '';
}
function renderPlayer(focus) {
  const st = G.stages[G.cur]; const F = forkList().length;
  const wasIntro = $('#player').classList.contains('intro'), introFrom = PUI.fitted ? $('#frame').getBoundingClientRect() : null;
  let kick = '', title = '', text = '', html = '', kind = 'acts';
  if (G.phase === 'start') {
    kick = 'START RUN · YOUR STUDENT ENTREPRENEUR JOURNEY'; title = 'Berlin never sleeps. Neither does founder spirit. Find your START personality.';
    text = '';
    // embedded: no button here; the picture is the start button and the answer column only appears with the first crossroad
    html = EMBED ? '' : `<li><button class="act act--go" type="button" data-act="start" aria-keyshortcuts="1">▶ Ignite your journey</button></li>` +
      (EMBED ? '' : `<li><a class="act act--line" href="${esc(APPLY_URL)}" target="_blank" rel="noopener">Proceed with application ↗</a></li>`) +   // embedded: the site's bar offers the skip
      // embedded: phones in portrait get the site's rotate screen and tablets play upright, so no hint
      (EMBED ? '' : `<li class="hint">Turn your phone sideways for the full picture.</li>`);
  } else if (st.kind === 'fork' || st.kind === 'duel') {
    const sg = stageSign(st);
    kick = st.kind === 'fork' ? `CROSSROAD ${st.k + 1} / ${F} · ${sg.sign}` : 'TIEBREAK · LAST JUNCTION'; title = sg.title; text = sg.text;
    kind = 'lanes'; html = stageAnswers(st).map((a, i) => pLaneBtn(i, st.n, a, st.dests[i])).join('');
  } else if (st.kind === 'finale') {
    const { r1, r2 } = G.result; const d1 = D[r1], d2 = D[r2];
    if (!G.revealed) {
      kick = 'UNTER DEN LINDEN · THE GATES'; title = torFin() ? 'The Brandenburger Tor ahead' : 'Five neon gates ahead';
      text = `Your answers have added up. The car is heading for the ${torFin() ? 'passage' : 'gate'} that could fit you best, and someone just hopped into the passenger seat.`;
      html = `<li><button class="act act--line" type="button" data-act="reveal" aria-keyshortcuts="1">Skip to the result</button></li>`;
    } else {
      kick = 'GOAL · ' + (torFin() ? 'BRANDENBURGER TOR' : 'THE GATES'); title = `Your gate: ${d1.name}`;
      text = `${d1.name} could be a match for you. Your co-driver, ${d2.name}, is the team you would likely share the most work with.`;
      html = `<li class="podium"><div class="slot" style="background:${d1.color}"><small>YOUR PATH</small><b>${esc(d1.name)}</b></div><div class="slot" style="background:${d2.color}"><small>CO-DRIVER</small><b>${esc(d2.name)}</b></div></li>` +
        pResultCta() +
        `<li><button class="act act--line" type="button" data-act="detail" aria-haspopup="dialog" aria-controls="sheet">Your result in detail</button></li>` +
        `<li><button class="act act--line" type="button" data-act="restart">Drive again</button></li>`;
      if (EMBED && PUI.reported !== G.result) { PUI.reported = G.result; embedCall('onResult', { gate: r1, coDriver: r2, gateName: d1.name, coDriverName: d2.name }); }
    }
  }
  $('#qKick').textContent = kick; $('#qTitle').textContent = title; $('#qText').textContent = text;
  { const sk = $('#qSkip'); if (sk) { const on = canSkipToConclusion(); sk.hidden = !on; if (on) { const n = st.k; $('#qSkipNote').textContent = `${n} crossroads answered: enough for a result`; } } }
  const opts = $('#options'); opts.className = 'opts ' + kind; opts.innerHTML = html;
  decoratePodium(opts);   // department characters: 23b_personas.js
  creditCorners();   // copyright note and Credits button on the result screen: 23c_credits.js
  opts.querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => pickLane(+b.dataset.i)));
  opts.querySelectorAll('[data-act="start"]').forEach(b => b.addEventListener('click', () => startRun()));
  opts.querySelectorAll('[data-act="reveal"]').forEach(b => b.addEventListener('click', reveal));
  opts.querySelectorAll('[data-act="restart"]').forEach(b => b.addEventListener('click', () => { closeSheet(true); restartRandom(); }));
  opts.querySelectorAll('[data-act="detail"]').forEach(b => b.addEventListener('click', openSheet));
  opts.querySelectorAll('[data-act="apply"]').forEach(b => b.addEventListener('click', () => embedCall('onExit', 'apply', { href: b.href })));
  opts.querySelectorAll('[data-act="cta"]').forEach(b => b.addEventListener('click', () => embedCall('onExit', 'cta', { href: b.href })));
  $('#pad').scrollTop = 0;
  if (PUI.sheet && !(G.phase === 'finale' && G.revealed)) closeSheet(true);
  sceneCanvas.setAttribute('aria-label', sceneLabel());
  playerFit();
  { const intro = $('#player').classList.contains('intro'); if (introFrom && intro !== wasIntro) pIntroMove(introFrom, !intro); }
  if (focus) { const t = $('#qTitle'); try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } }
}
// detail sheet, ranked list: gate, co-driver, then ranks 3-5 by ranking() (scores already include any tiebreak answers)
const RANK_TAG = ['YOUR PATH', 'CO-DRIVER', 'RANK 3', 'RANK 4', 'RANK 5'];
function resultOrder() { const { r1, r2 } = G.result; return [r1, r2, ...ranking(G.scores, G.order, G.strong).filter(id => id !== r1 && id !== r2)]; }
// the facet phrase of a logged answer for department id: its own phrase for a +1 department, else the answer's main facet
function facetOf(l, id) {
  if (l.kind === 'duel') { const d = Object.keys(l.w)[0]; return DUEL[d] ? DUEL[d].f : l.f || l.lab.toLowerCase(); }
  const a = FORK[l.fid] && FORK[l.fid].answers.find(x => x.lab === l.lab); if (!a) return l.f || l.lab.toLowerCase();
  return (a.p && a.p[id]) || a.f;
}
// one or two sentences per department, built from its place in the result and the player's answers that counted for it;
// if none did, from what its strongest exits in this run were about
function deptLine(id, rank) {
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const picks = G.log.filter(l => (l.w[id] || 0) > 0).sort((a, b) => b.w[id] - a.w[id] || a.stage - b.stage);
  const f = [...new Set(picks.map(l => facetOf(l, id)))].slice(0, 2); const strong = picks.some(l => l.w[id] >= 2);
  if (!f.length) {
    const alt = G.log.filter(l => l.kind === 'fork' && FORK[l.fid]).map(l => FORK[l.fid].answers.find(a => (a.w[id] || 0) >= 2)).filter(Boolean).map(a => a.f).slice(0, 2);
    const s1 = 'None of your answers counted for this team this time.';
    return alt.length ? `${s1} In this run it would have been about ${alt.join(' or ')}.` : s1;
  }
  if (rank === 0) return f.length > 1 ? `Your choices pointed here most, from ${f[0]} to ${f[1]}. It could be the closest match for you.` : `Your choices pointed here most, above all ${f[0]}. It could be the closest match for you.`;
  if (rank === 1) return `Some of your choices fit here too, like ${f.join(' and ')}. As your co-driver, this is the team you would likely share the most work with.`;
  return strong ? `One of your choices, ${f[0]}, is this team's kind of work. Others pointed elsewhere.` : `${cap(f[0])} was partly this team's work.`;
}
function openSheet() {
  if (!G.result) return; const { r1, r2 } = G.result; const d1 = D[r1], d2 = D[r2]; const sh = $('#sheet');
  sh.innerHTML = `<div class="sh-head"><h2 id="sheetTitle">YOUR RESULT</h2><button class="act act--line" type="button" data-act="close">Back to the gate</button></div>
    <p class="lead">Your answers point to ${chip(r1)}, which could be a match for you, with ${chip(r2)} as your co-driver: the team you would likely share the most work with.</p>
    <p class="placeholder">[Description variant for ${esc(d1.name)} with ${esc(d2.name)} as rank 2: one of the 20 texts supplied by the Heads.]</p>
    <ul class="tasks">
      <li><small>Your job · ${esc(d1.name)}</small><span class="placeholder">[Standard task 1 of ${esc(d1.name)}]</span></li>
      <li><small>Your job · ${esc(d1.name)}</small><span class="placeholder">[Standard task 2 of ${esc(d1.name)}]</span></li>
      <li style="border-left-color:${d2.color}"><small>With your co-driver · ${esc(d2.name)}</small><span class="placeholder">[Interface task 1 of ${esc(d1.name)} × ${esc(d2.name)}]</span></li>
      <li style="border-left-color:${d2.color}"><small>With your co-driver · ${esc(d2.name)}</small><span class="placeholder">[Interface task 2 of ${esc(d1.name)} × ${esc(d2.name)}]</span></li>
    </ul>
    <div><h3>Why this gate</h3><ul class="why">${whyList(r1, r2)}</ul></div>
    <div><h3>All departments, ranked by your answers</h3><ol class="ranked" role="list">${resultOrder().map((id, i) => `<li class="rank-row" style="--dc:${D[id].color}"><span class="rank-fig"><span class="rank-n" aria-hidden="true">${i + 1}</span><span class="char-slot" data-dept="${id}"></span></span><span class="rank-text"><span class="rank-name"><b>${esc(D[id].name)}</b><small>${RANK_TAG[i]}</small></span><span class="bubble"><span class="bubble-text">${esc(deptLine(id, i))}</span></span></span></li>`).join('')}</ol></div>
    <p class="note">A suggestion, not a verdict: these teams could be a match for you, and every gate leads into START. When you apply, you can choose any department.${batchNote() ? ' ' + esc(batchNote()) : ''}</p>`;
  decorateSheet(sh);   // department characters: 23b_personas.js
  sh.querySelector('[data-act="close"]').addEventListener('click', () => closeSheet());
  sh.hidden = false; sh.scrollTop = 0; PUI.sheet = true; PUI.back = null; $('#pad').inert = $('#player').classList.contains('port');
  const b = sh.querySelector('[data-act="close"]'); try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
}
function closeSheet(silent) {
  const sh = $('#sheet'); if (!PUI.sheet && sh.hidden) return; sh.hidden = true; sh.innerHTML = ''; PUI.sheet = false; $('#pad').inert = false;
  const back = PUI.back || '[data-act="detail"]'; PUI.back = null;   // the credits sheet returns to its corner button
  if (!silent) { const b = DOC.querySelector(back); if (b) b.focus(); }
}
// fit: the largest 16:9 game that leaves room for the sign above it and the buttons beside it (landscape) or below it (portrait)
function playerFit() {
  const root = $('#player'); if (!root) return;
  // the layout viewport, not innerWidth: on phones innerWidth grows when anything overflows (the page zooms out), which would feed back into the fit
  // embedded: the mount element is the viewport, and the page's html/body stay untouched
  const de = document.documentElement, host = EMBED && EMBED.root;
  if (host && !host.getClientRects().length) return;   // hidden (the site's rotate notice): fit again once shown
  const vw = host ? (host.clientWidth || 1e5) : Math.min(de.clientWidth || 1e5, window.innerWidth || 1e5), vh = host ? (host.clientHeight || 1e5) : Math.min(de.clientHeight || 1e5, window.innerHeight || 1e5); const land = vw >= vh * 1.15;
  // embedded start screen: the picture alone, as large as the stage allows; it is its own start button
  const intro = !!EMBED && !!G && G.phase === 'start';
  // moving the site's controls changes the site's bar and so this root's size: measure again (once)
  if (placeControls(land && !intro) && !PUI.refit) { PUI.refit = true; try { return playerFit(); } finally { PUI.refit = false; } }
  root.classList.toggle('land', land); root.classList.toggle('port', !land);
  if (host) host.classList.toggle('port', !land); else { document.body.classList.toggle('port', !land); document.documentElement.classList.toggle('port', !land); }
  if (PUI.sheet) $('#pad').inert = !land;
  // available box = the app's own box (body inside the page's safe-area padding) minus its gutters
  const cs = getComputedStyle(root); const px = k => parseFloat(cs[k]) || 0;
  const W = Math.min(root.clientWidth, vw) - px('paddingLeft') - px('paddingRight'), H = (land ? Math.min(root.clientHeight, vh) : vh) - px('paddingTop') - px('paddingBottom');
  root.classList.toggle('short', land && H < 320);   // very low screens: the progress line goes, the game's own title card still shows it
  const frame = $('#frame'), q = $('#q'), scr = $('#screen'), pad = $('#pad'); const B = 4, GAP = 10, GMAX = 1280, PMAX = 420;
  root.classList.toggle('intro', intro);
  { const ss = $('#screenStart'); if (ss) ss.hidden = !intro; }
  pad.classList.remove('t1', 't2'); pad.style.height = ''; pad.style.width = '';
  const setW = gw => { frame.style.width = (gw + B) + 'px'; root.style.setProperty('--gw', gw + 'px'); scr.style.width = gw + 'px'; scr.style.height = Math.round(gw * 9 / 16) + 'px'; };
  PUI.fitted = true;
  if (land && intro) {
    let gw = W - B;
    for (let i = 0; i < 4; i++) { setW(Math.floor(gw)); const g2 = Math.min(W - B, (H - q.offsetHeight - B) * 16 / 9); if (Math.abs(g2 - gw) < 1) break; gw = g2; }
    setW(Math.max(160, Math.floor(gw)));
  } else if (land) {
    const over = () => pad.scrollHeight > pad.clientHeight;
    const lay = pMin => {
      pad.classList.remove('t1', 't2'); const wMax = Math.min(GMAX, W - pMin - GAP - B); let gw = wMax;
      for (let i = 0; i < 4; i++) { setW(Math.floor(gw)); const g2 = Math.min(wMax, (H - q.offsetHeight - B) * 16 / 9); if (Math.abs(g2 - gw) < 1) break; gw = g2; }
      gw = Math.max(160, Math.floor(gw)); setW(gw);
      const fh = frame.offsetHeight; pad.style.width = Math.floor(Math.min(PMAX, W - gw - B - GAP)) + 'px'; pad.style.height = fh + 'px';
      if (over()) pad.classList.add('t1');
      if (over()) pad.classList.add('t2');
      return fh;
    };
    // four long answers next to a short game: first the buttons may use the full height, then they get more width; only then does the column scroll
    let p = clamp(W * 0.27, 200, 360), fh = lay(p);
    const tall = () => { if (over()) pad.style.height = Math.max(fh, H) + 'px'; };
    tall();
    while (over() && p < W * 0.44) { p += 24; fh = lay(p); tall(); }
  } else {
    const gw = Math.max(160, Math.floor(Math.min(W - B, 900))); setW(gw); pad.style.width = (gw + B) + 'px';
  }
}
window.addEventListener('resize', playerFit, LISTEN);
if (window.visualViewport) window.visualViewport.addEventListener('resize', playerFit, LISTEN);
window.addEventListener('orientationchange', () => setTimeout(playerFit, 150), LISTEN);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(playerFit);
// embedded: the pixel font only starts loading now, so fit again once it is there (playerFit is a no-op after destroy)
if (EMBED && document.fonts && document.fonts.load) document.fonts.load('12px "Press Start 2P"').then(() => playerFit(), () => {});
// boot with the viewer's live-update hook: a republish keeps the run (stage, answers, scores); the car resumes from the current stop
function playerBoot() {
  const hot = !EMBED && window.claude && window.claude.hot;
  const start = data => {
    newGame(settings.seed);
    const g = data && data.g; if (g) { try { Object.assign(G, JSON.parse(g)); UI.pick = null; dirSync('hold'); render(); } catch (e) { newGame(settings.seed); } }
    RUN.raf = requestAnimationFrame(loop);
  };
  try { if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ g: JSON.stringify(G) })); } catch (e) { /* no live updates */ }
  try { if (hot && typeof hot.ready === 'function') { hot.ready(start); return; } } catch (e) { /* fall through */ }
  start((hot && hot.data) || {});
}
