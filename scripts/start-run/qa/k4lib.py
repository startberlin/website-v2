"""Shared helpers for the START Run QA tools (Python Playwright + PIL).

Every tool drives the game through its own test hook `window.__K4` and a small
injected driver (`window.__QA`, see DRIVER_JS). With `__K4.TEST.manual = true`
the game's animation loop stops advancing the director, so the driver steps it
in fixed frames of 1/60 s: every frame and every number is deterministic.
"""
import base64
import io
import json
import pathlib
import re

from PIL import Image

QA_DIR = pathlib.Path(__file__).resolve().parent
REPO = QA_DIR.parents[2]
KIT_OFFLINE = REPO / 'START-Run_player-v1.4_kit' / 'dist' / 'start-run-player-offline.html'
if not KIT_OFFLINE.exists():   # inside a worktree the kit sits in the main checkout
    for up in REPO.parents:
        cand = up / 'START-Run_player-v1.4_kit' / 'dist' / 'start-run-player-offline.html'
        if cand.exists():
            KIT_OFFLINE = cand
            break
FONTS_DIR = REPO / 'games' / 'start-run' / 'fonts'

# phase 2 matrix (website E2E)
VIEWPORTS = [(320, 640), (390, 844), (844, 390), (768, 1024), (1024, 768), (1180, 820), (1280, 800), (1440, 900), (1920, 1080)]
BROWSERS = ['chromium', 'webkit']
W, H = 240, 135
DT = 1 / 60


def vp_name(vp):
    return f'{vp[0]}x{vp[1]}'


def parse_vp(s):
    a, b = s.lower().split('x')
    return int(a), int(b)


def data_url_image(url):
    return Image.open(io.BytesIO(base64.b64decode(url.split(',', 1)[1]))).convert('RGBA')


def write_json(path, obj):
    pathlib.Path(path).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(path).write_text(json.dumps(obj, indent=1, ensure_ascii=False) + '\n')


# The injected driver. Patterns pick the exit for the k-th decision of a run.
DRIVER_JS = r"""
(() => {
  const K = window.__K4; const SEG = 200, MU = 208, DT = 1 / 60;
  if (!K) throw new Error('no __K4');
  const Q = {};
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Q.lanePicker = (pattern, seed) => {
    const r = mulberry((seed * 9973 + 7) >>> 0); let k = 0;
    return n => { const i = k++; const x = r();
      if (pattern === 'first') return 0;
      if (pattern === 'last') return n - 1;
      if (pattern === 'cycle') return i % n;
      if (pattern === 'alt') return (seed + i) % n;
      if (pattern === 'rand') return Math.floor(x * n) % n;
      throw new Error('pattern ' + pattern); };
  };
  Q.hideToast = () => { const t = document.getElementById('toast'); if (t) t.classList.remove('show'); };
  // fresh run state for a seed, frozen at t = 0 on the title screen
  Q.reset = seed => {
    K.TEST.manual = true;
    if (seed != null) { K.G.seed = seed; try { K.teleport('start'); } catch (e) { /* closeGod() has no #god in the player build */ } }
    K.DIR.t = 0; K.DIR.skyX = 0; K.DIR.log.length = 0; K.DIR.lockV = undefined; Q.hideToast(); K.paint(); return Q.state();
  };
  Q.start = () => { K.startRun(); K.DIR.t = 0; K.DIR.skyX = 0; K.DIR.log.length = 0; K.paint(); return Q.state(); };
  Q.state = () => {
    const G = K.G, D = K.DIR, st = D.st || {}, tr = D.tr || {}; const cs = G.stages[G.cur] || {};
    return { phase: G.phase, cur: G.cur, di: D.di, kind: st.kind || null, set: st.set || null, vstyle: D.vstyle, sf: +(D.vz / SEG).toFixed(3), v: +D.v.toFixed(4),
      kmh: Math.round(D.v * SEG / MU * 3.6), t: +D.t.toFixed(4), title: +Math.max(0, D.title).toFixed(3), waiting: !!D.waiting, passed: !!D.passed, pick: K.UI.pick,
      sGate: tr.sGate || null, sGate0: tr.sGate0 || null, sJoin: tr.sJoin < 1e8 ? tr.sJoin : null, sStop: tr.sStop < 1e8 ? tr.sStop : null, sAnn: tr.sAnn < 1e8 ? tr.sAnn : null,
      L: tr.L || null, curKind: cs.kind || null, n: cs.n || null, k: cs.k != null ? cs.k : null, revealed: G.revealed, result: G.result, nStages: G.stages.length, vehX: +D.vehX.toFixed(2), camX: +D.camX.toFixed(2) };
  };
  Q.frame = () => { K.paint(); return document.getElementById('scene').toDataURL(); };
  // bounding box of the pixels that differ between two RGBA buffers (null if none)
  const diffBox = (a, b, box) => { for (let y = 0; y < K.H; y++) for (let x = 0; x < K.W; x++) { const i = (y * K.W + x) * 4;
      if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) { if (!box) box = [x, y, x + 1, y + 1]; else { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1); } } }
    return box; };
  // the current run frame plus the exact footprint of the player vehicle (the frame painted again with the vehicle moved far off screen)
  Q.frameBox = () => {
    const c = document.getElementById('scene'), x = c.getContext('2d'); K.paint(); const url = c.toDataURL(); const a = x.getImageData(0, 0, K.W, K.H).data.slice();
    const vx = K.DIR.vehX; K.DIR.vehX = 1e7; K.paint(); const b = x.getImageData(0, 0, K.W, K.H).data; K.DIR.vehX = vx; K.paint();
    return { url, box: diffBox(a, b, null) };
  };
  // a renderScene picture plus an approximate vehicle box: the union of what changes when only the vehicle pose changes
  // (lean, look, brake lights, indicators); camera and scenery stay put for these options
  Q.sceneShot = (key, opts) => {
    const mk = o => { const c = document.createElement('canvas'); c.width = K.W; c.height = K.H; K.renderScene(key, c, Object.assign({}, opts, o)); return c; };
    const c0 = mk({}); const a = c0.getContext('2d').getImageData(0, 0, K.W, K.H).data; let box = null;
    for (const o of [{ lean: -1 }, { lean: 1 }, { look: -1 }, { look: 1 }, { brake: true }, { blink: -1 }, { blink: 1 }, { signal: -1 }]) box = diffBox(a, mk(o).getContext('2d').getImageData(0, 0, K.W, K.H).data, box);
    return { url: c0.toDataURL(), box };
  };
  Q.atStop = () => { const G = K.G, D = K.DIR; const st = G.stages[G.cur]; return !!st && D.di === G.cur && (st.kind === 'fork' || st.kind === 'duel') && st.chosen == null && K.UI.pick == null && D.waiting; };
  // step until a condition holds (or maxFrames); returns frames stepped and the state
  Q.until = (cond, maxFrames, arg) => {
    const D = K.DIR; const di0 = D.di; let f = 0;
    const test = () => {
      const st = D.st || {}, tr = D.tr || {}, sf = D.vz / SEG;
      if (cond === 'frames') return f >= arg;
      if (cond === 'stop') return Q.atStop();
      if (cond === 'stopOrFinale') return Q.atStop() || st.kind === 'finale';
      if (cond === 'stage') return D.di !== di0;
      if (cond === 'finale') return st.kind === 'finale';
      if (cond === 'frac') return st.kind === 'finale' && sf >= arg * tr.sGate;
      if (cond === 'jfrac') return tr.sJoin < 1e8 && sf >= arg * tr.sJoin;
      if (cond === 'gate') return st.kind === 'finale' && D.passed;
      if (cond === 'halt') return st.kind === 'finale' && D.passed && D.v === 0;
      throw new Error('cond ' + cond);
    };
    while (!test() && f < maxFrames) { K.dirUpdate(DT); f++; }
    return { frames: f, ok: test(), state: Q.state() };
  };
  Q.pick = lane => { K.pickLane(lane); return Q.state(); };
  const stageInfo = st => ({ kind: st.kind, set: st.set, veh: (K.SCN.find(s => s.id === st.set) || {}).vstyle || (K.SCN.find(s => s.id === st.set) || {}).veh || null,
    chosen: st.chosen, dests: st.dests || null, fid: st.fid || null, pair: st.pair || null, last: !!st.last });
  Q.summary = () => { const G = K.G; return { seed: G.seed, gate: G.result && G.result.r1, co: G.result && G.result.r2, how: G.result && G.result.how, duels: G.duels,
    scores: G.scores, strong: G.strong, order: G.order, stages: G.stages.map(stageInfo), answers: G.log.map(l => ({ fid: l.fid, lane: l.lane, lab: l.lab, to: l.to })) }; };
  // logic-only run: choose() at every crossroad / tiebreak without driving
  Q.logicRun = (seed, pattern) => {
    Q.reset(seed); K.startRun(); const pick = Q.lanePicker(pattern, seed);
    for (let i = 0; i < 40; i++) { const G = K.G; const st = G.stages[G.cur]; if (!st || st.kind === 'finale') break; if (st.chosen != null) break; K.choose(pick(st.n)); }
    return Q.summary();
  };
  Q.logicBatch = (seeds, pattern) => seeds.map(s => Q.logicRun(s, pattern));
  // skip to conclusion at crossroad `at` (0-based) after answering the crossroads before it (logic only)
  Q.skipLogic = (seed, pattern, at) => {
    Q.reset(seed); K.startRun(); const pick = Q.lanePicker(pattern, seed);
    for (let i = 0; i < 40; i++) { const G = K.G; const st = G.stages[G.cur]; if (!st || st.kind !== 'fork' || st.k >= at) break; K.choose(pick(st.n)); }
    const G = K.G; const st = G.stages[G.cur];
    const before = { k: st && st.k, kind: st && st.kind, can: !!(K.canSkipToConclusion && K.canSkipToConclusion()), scores: Object.assign({}, G.scores), strong: Object.assign({}, G.strong), order: G.order.slice(), nStages: G.stages.length };
    const ok = K.skipToConclusion ? K.skipToConclusion() : null;
    const last = G.stages[G.stages.length - 1];
    return { seed, before, ok, phase: G.phase, gate: G.result && G.result.r1, co: G.result && G.result.r2, how: G.result && G.result.how, duels: G.duels, lastKind: last && last.kind, cur: G.cur, nStages: G.stages.length, kinds: G.stages.map(s => s.kind), canAfter: !!(K.canSkipToConclusion && K.canSkipToConclusion()) };
  };
  // full driven run: exits are picked at the stop line (when='stop') or right at the exit announcement (when='ann');
  // skipAt = k: on reaching crossroad k (0-based) call skipToConclusion() instead of picking
  Q.driveRun = (seed, pattern, when, skipAt) => {
    Q.reset(seed); Q.start(); const pick = Q.lanePicker(pattern, seed); const D = K.DIR; let f = 0, skipped = null; const MAXF = 60 * 900;
    while (f < MAXF) {
      const G = K.G; const st = G.stages[G.cur];
      if (st && D.di === G.cur && (st.kind === 'fork' || st.kind === 'duel') && st.chosen == null && K.UI.pick == null) {
        const tr = D.tr; const ready = when === 'ann' ? (tr.sAnn < 1e8 && D.vz / SEG >= tr.sAnn) : D.waiting;
        if (ready) {
          if (skipAt != null && st.kind === 'fork' && st.k === skipAt && K.skipToConclusion) { skipped = { k: st.k, ok: K.skipToConclusion(), scores: Object.assign({}, G.scores), strong: Object.assign({}, G.strong), order: G.order.slice() }; }
          else K.pickLane(pick(st.n));
        }
      }
      if (D.st && D.st.kind === 'finale' && D.passed && D.v === 0) break;
      K.dirUpdate(DT); f++;
    }
    const recs = D.log.concat([D.rec]).map(r => ({ kind: r.kind, set: r.set, veh: r.veh, t0: r.t0, tAnn: r.tAnn, tStop: r.tStop, tLock: r.tLock, tGate: r.tGate }));
    return Object.assign(Q.summary(), { frames: f, tEnd: D.t, finished: f < MAXF, recs, skipped, sGate: D.tr.sGate, sGate0: D.tr.sGate0 || null });
  };
  window.__QA = Q; return true;
})()
"""


def launch(p, browser='chromium', headless=True):
    return getattr(p, browser).launch(headless=headless)


def open_game(br, html_path, viewport=(1280, 800), touch=False, dpr=1, block_net=True):
    """A fresh context + page with the standalone build loaded and the driver injected."""
    kw = dict(viewport={'width': viewport[0], 'height': viewport[1]}, device_scale_factor=dpr)
    if touch:
        kw.update(has_touch=True, is_mobile=br.browser_type.name == 'chromium')
    ctx = br.new_context(**kw)
    pg = ctx.new_page()
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    if block_net:
        pg.route(re.compile(r'^https?://'), lambda r: r.abort())
    pg.goto(pathlib.Path(html_path).resolve().as_uri())
    pg.wait_for_function('window.__K4')
    pg.evaluate(DRIVER_JS)
    pg.qa_errors = errors
    return ctx, pg


def qa(pg, expr, *args):
    """Call window.__QA.<expr>(...args)."""
    return pg.evaluate(f'(a) => window.__QA.{expr}(...a)', list(args))
