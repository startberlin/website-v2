// ------------------------------------------------------------------
// Settings & game state
// ------------------------------------------------------------------
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const PLAYER = EMBED ? true : !!document.getElementById('player');   // player build (a_head_player.html): only the game, the question strip and the buttons
const settings = { mode: 'compact', view: REDUCED && !PLAYER ? 'map' : 'drive', speed: 1, showWeights: false, motion: !REDUCED, shuffleLanes: true, seed: 11, finale: 'linden_finale' };
try { const v = localStorage.getItem('k4.view'); if (!PLAYER && !REDUCED && (v === 'map' || v === 'drive')) settings.view = v; } catch (e) { /* storage unavailable */ }
const UI = { paused: false, pick: null, hl: null, dirty: true, mapT: 0, showAll: false };
let G = null; const history = [];
function forkList(mode) { return (mode || settings.mode) === 'full' ? FULL : COMPACT; }
function isAnimated() { return settings.motion && settings.view === 'drive'; }
// --- scenery selection without repetition (concept phase 8) ---
function initBags(seed) { const r = rng((seed * 7 + 99) >>> 0); const bags = {}; POOLS.forEach(p => { bags[p] = shuffle(SCN.filter(s => s.pool === p && !s.role && !V5_OFF.has(s.id)).map(s => s.id), r); }); bags.calls = 0; bags.wildAt = Math.floor(r() * 4); bags.wildLane = Math.floor(r() * 4); return bags; }
// one 'wildcard' exit per run is drawn from the neutral pool (NEU) so that those sceneries are reachable too
function primaryDept(w) { return Object.keys(w).find(k => w[k] >= 2); }
// v4 special tracks: a seeded target T in {1,2}; while fewer than T special tracks were driven, exits may lead to special tracks,
// afterwards only to road sceneries; if none was driven by the last regular fork, all its exits lead to special tracks.
function seedT(seed) { return rng((seed * 977 + 31) >>> 0)() < 0.5 ? 1 : 2; }
function pickDests(depts, ctx) {
  const res = []; const fams = new Set(ctx.curFam ? [ctx.curFam] : []); const sp = ctx.sp;
  const spOk = id => !sp ? true : sp.force ? isSpecialSet(id) : sp.count < sp.T ? true : !isSpecialSet(id);
  let relax = false;
  const ok = id => !ctx.shown.has(id) && !res.includes(id) && !(ctx.finale === 'feld_finale' && id === 'feld_stage') && (relax || spOk(id));
  const call = ctx.bags.calls == null ? -1 : ctx.bags.calls++;
  for (const [li, d] of depts.entries()) {
    const wild = call === ctx.bags.wildAt && li === ctx.bags.wildLane % depts.length;
    let pool = (wild ? ctx.bags.NEU : ctx.bags[d]) || [], cand = pool.filter(ok);
    if (!cand.length && wild) { pool = ctx.bags[d] || []; cand = pool.filter(ok); }
    if (!cand.length) { pool = ctx.bags.NEU; cand = pool.filter(ok); }
    if (!cand.length) { pool = null; cand = SET_IDS.filter(ok); }
    if (!cand.length) { relax = true; pool = null; cand = SET_IDS.filter(ok); relax = false; }
    const pick = cand.find(id => !fams.has(SETS[id].fam)) || cand[0];
    res.push(pick); fams.add(SETS[pick].fam);
    if (pool) { pool.splice(pool.indexOf(pick), 1); pool.push(pick); }
  }
  return res;
}
function specialCount(extra) { const ids = new Set(G.stages.filter(x => x.kind !== 'finale').map(x => x.set)); if (extra) ids.add(extra); let c = 0; ids.forEach(id => { if (isSpecialSet(id)) c++; }); return c; }
function shownSet(extra) { const s = new Set(['oberbaum', settings.finale, ...G.stages.map(x => x.set)]); if (extra) s.add(extra); return s; }
function newGame(seed) {
  const r = rng(seed); const order = shuffle(IDS, r); const laneOrders = {};
  FORKS.forEach(f => { const idx = f.answers.map((_, i) => i); laneOrders[f.id] = settings.shuffleLanes ? shuffle(idx, r) : idx; });
  G = { seed, T: seedT(seed), order, laneOrders, bags: initBags(seed), scores: zeroScores(), strong: zeroScores(), phase: 'start', stages: [], cur: -1, log: [], duels: 0, result: null, revealed: false };
  history.length = 0; UI.hl = null; UI.pick = null; UI.showAll = false; dirSync(); render(); announce(`Your car is idling on the Oberbaum Bridge. ${EMBED ? 'Press Enter or select the game to start.' : `Press 1 or the ${PLAYER ? 'Ignite your journey' : 'Start the engine'} button.`}`);
}
function makeFork(k, set) { const fid = forkList()[k]; const f = FORK[fid]; const lanes = G.laneOrders[fid].slice(); const cnt = specialCount(set); const dests = pickDests(lanes.map(i => primaryDept(f.answers[i].w)), { bags: G.bags, shown: shownSet(set), curFam: SETS[set].fam, finale: settings.finale, sp: { count: cnt, T: G.T, force: k === forkList().length - 1 && cnt === 0 } }); return { kind: 'fork', k, fid, lanes, n: f.answers.length, set, dests, chosen: null, uid: 'f' + k + fid + G.seed }; }
function makeDuel(tie, set) { const r = rng(G.seed * 31 + G.duels * 7 + 3); const pair = r() < 0.5 ? [tie.a, tie.b] : [tie.b, tie.a]; const dests = pickDests(pair, { bags: G.bags, shown: shownSet(set), curFam: SETS[set].fam, finale: settings.finale, sp: { count: specialCount(set), T: G.T, force: false } }); return { kind: 'duel', pair, n: 2, set, dests, chosen: null, uid: 'd' + G.duels + pair.join('') + G.seed, tie: tie.kind }; }
function makeStreet(set, last) { const st = { kind: 'street', set, n: 1, chosen: 0, uid: 's' + set + G.seed }; if (last) st.last = true; return st; }   // last: the short excerpt before the finale
function makeFinale(r1, r2) { return { kind: 'finale', n: 5, set: settings.finale, chosen: IDS.indexOf(r1), co: r2, uid: 'fin' + r1 + r2 + settings.finale }; }
function stageAnswers(st) { if (st.kind === 'fork') { const f = FORK[st.fid]; return st.lanes.map(i => f.answers[i]); } if (st.kind === 'duel') return st.pair.map(d => Object.assign({ w: { [d]: 2 }, duel: d }, DUEL[d])); return []; }
function stageSign(st) {
  if (st.kind === 'fork') return FORK[st.fid];
  if (st.kind === 'duel') return { sign: 'TIEBREAK', title: 'Two calls at once', text: 'One last junction before the gates. Two calls come in at the same time, and you can only take one of them.' };
  if (st.kind === 'finale') return { sign: 'THE GATES', title: torFin() ? 'Brandenburger Tor' : 'Five neon gates', text: '' };
  if (st.kind === 'street') return { sign: SETS[st.set].name, title: SETS[st.set].name, text: '' };
  return { sign: 'START RUN', title: 'START Run', text: '' };
}
function snapshot() { history.push(JSON.stringify({ scores: G.scores, strong: G.strong, phase: G.phase, stages: G.stages, cur: G.cur, log: G.log, duels: G.duels, result: G.result, revealed: G.revealed, bags: G.bags })); }
function restore() { const s = history.pop(); if (!s) return; Object.assign(G, JSON.parse(s)); UI.hl = null; UI.pick = null; dirSync('hold'); render(true); announce('Back one step. ' + stageAnnounce()); }
function startRun(set) {
  snapshot(); G.stages = []; G.bags = initBags(G.seed); G.phase = 'fork'; G.stages = [makeFork(0, set || 'oberbaum')]; G.cur = 0; G.log = []; G.scores = zeroScores(); G.strong = zeroScores(); G.duels = 0; G.result = null; G.revealed = false;
  UI.hl = null; UI.pick = null; dirSync('cruise'); render(true); announce(stageAnnounce());
}
function choose(lane) {
  const st = G.stages[G.cur]; if (!st || st.kind === 'finale' || st.kind === 'street' || st.chosen != null || lane < 0 || lane >= st.n) return;
  snapshot();
  const a = stageAnswers(st)[lane]; const dest = st.dests[lane];
  G.scores = applyW(G.scores, a.w); G.strong = strongOf(G.strong, a.w); st.chosen = lane;
  G.log.push({ stage: G.cur, kind: st.kind, fid: st.fid || 'duel', sign: stageSign(st).sign, title: stageSign(st).title, lane, n: st.n, lab: a.lab, t: a.t, w: a.w, to: dest });
  const forks = forkList();
  if (st.kind === 'fork' && st.k + 1 < forks.length) G.stages.push(makeFork(st.k + 1, dest)); else endgame(dest);
  G.cur = G.stages.length - 1; UI.hl = null; UI.pick = null;
  if (!isAnimated()) dirSync('hold');
  render(true);
  announce(`Exit ${lane + 1} locked in under the portal: ${a.lab.toLowerCase()}, towards ${SETS[dest].name}. ` + stageAnnounce());
}
function endgame(dest) {
  const tie = tieInfo(G.scores, G.order, G.strong);
  if (tie && G.duels < 2) { if (G.duels === 0) { G.stages.push(makeStreet(dest)); G.duels++; G.stages.push(makeDuel(tie, 'gleisdreieck_duel')); } else { G.duels++; G.stages.push(makeDuel(tie, dest)); } G.phase = 'fork'; return; }
  const rk = ranking(G.scores, G.order, G.strong);
  G.result = { r1: rk[0], r2: rk[1], how: tieHow(G.scores, G.order, G.strong, G.duels) };
  if (dest) G.stages.push(makeStreet(dest, true));
  G.stages.push(makeFinale(rk[0], rk[1])); G.phase = 'finale'; G.revealed = !isAnimated();
}
// skip to the conclusion (website v1.5; its button awaits sign-off): from crossroad 4 of the run on, the result is taken from the
// answers locked so far (ties resolved by ranking(), no tiebreak) and the car jumps straight onto Unter den Linden.
// The unanswered crossroad stays in the stage list (chosen null) so the vehicle and the seam continue from the current scenery.
function canSkipToConclusion() { if (!G || G.phase !== 'fork') return false; const st = G.stages[G.cur]; return !!st && st.kind === 'fork' && st.k >= 3 && st.chosen == null; }
function skipToConclusion() {
  if (!canSkipToConclusion()) return false;
  snapshot();
  const rk = ranking(G.scores, G.order, G.strong);
  G.result = { r1: rk[0], r2: rk[1], how: 'skipped: answers so far' };
  G.stages.push(makeFinale(rk[0], rk[1])); G.cur = G.stages.length - 1; G.phase = 'finale'; G.revealed = !isAnimated();
  UI.hl = null; UI.pick = null; dirSync('cruise'); render(true);
  announce('Skipping to the Brandenburger Tor. ' + stageAnnounce());
  return true;
}
function tieHow(s, order, strong, duels) {
  if (tieInfo(s, order, strong)) return 'seeded order (still tied after two bonus forks)';
  const rk = ranking(s, order, strong);
  if (duels > 0) return 'bonus fork (tie-break)';
  if (s[rk[0]] === s[rk[1]] || s[rk[1]] === s[rk[2]]) return 'more strong (+2) answers';
  return 'clear lead';
}
function reveal() { if (G.phase !== 'finale' || G.revealed) return; G.revealed = true; render(true); const { r1, r2 } = G.result; announce(`You drove through the ${D[r1].name} gate. Your co-driver: ${D[r2].name}.`); }
function stageAnnounce() {
  const st = G.stages[G.cur]; if (!st) return '';
  if (st.kind === 'finale') return G.revealed ? `Goal. Gate: ${D[G.result.r1].name}. Co-driver: ${D[G.result.r2].name}.` : (torFin() ? 'The Brandenburger Tor ahead: five passages, one for each department.' : 'Five neon gates ahead.');
  const sg = stageSign(st); const k = st.kind === 'fork' ? `Crossroad ${st.k + 1} of ${forkList().length}` : 'Tiebreak crossroad';
  return `${k} in ${SETS[st.set].name}: ${sg.title}. ${sg.text} ${st.n} exits: ${st.dests.map((d, i) => `${i + 1} to ${SETS[d].name}`).join(', ')}.`;
}

