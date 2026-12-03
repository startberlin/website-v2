#!/usr/bin/env python3
"""Website end-to-end test of START Run on /join and /member-journey (Python Playwright, Chromium + WebKit).

    python e2e.py --status closed|open [--base http://127.0.0.1:4341] [--browsers chromium,webkit] [--vps all|390x844,...]
                  [--pages join,member-journey] [--out <dir>] [--extras] [--nojs]

--status names the application state the running site was built with (src/data/applications.ts); the test checks that
the pages really show it. Per browser x viewport x page it checks: announcement bar and header "Apply Now"; the launcher
(or the /join hero Apply link while open); the game chunk and the pixel font are not requested before opening; opening
(dialog, focus inside, background inert, scroll lock, no overflow, first frame time); phones in portrait: the rotate
screen without the game, paused, then landscape resumes; closing by Close, Esc and browser Back (focus returns to the
trigger, scroll position kept); Skip game / Skip to application; a keyboard-only run to the result (1-4, arrows, Enter)
including the tiebreak when it comes; skip to conclusion at crossroad 4 (keyboard); result characters and bubbles (full
text: no clamp, ellipsis or clipping, clear of the picture corners; every result action reachable); the result CTA per
status; the detail sheet and the Esc order; Drive again; all overlay controls >= 44 px; console errors and failed
requests. Layout: the start screen has no start button (the picture is the start button, "Start START Run", started by
Enter, a click and, under --extras, Space), shows the picture full size without the answer column and with Skip in the
top bar; when the run starts the picture animates to the left and Skip moves to the top of the answer column; the result
has no Skip. Close is one icon-only cross ("Close START Run") at the right end of the top bar, visible and not covered
in every state. --extras adds reduced motion (no animation), forced colours and 200 %
text on the overlay bar; --nojs the no-JS fallback. Screenshots go to <out>/shots, the report to <out>/report.json.

The game is stepped deterministically through window.__K4 (TEST.manual + 1/60 s frames, see k4lib.DRIVER_JS); all
input goes through the real keyboard / mouse.
"""
import argparse
import json
import pathlib
import re
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import DRIVER_JS, VIEWPORTS, launch, parse_vp, qa, vp_name, write_json  # noqa: E402

APPLY_URL = 'https://forms.start-berlin.com/apply'
NEXT_ROUND = 'April 2027'
ANNOUNCE = {
    'closed': ('Applications for the Winter Semester are now closed. Summer Semester applications open in April 2027.', '#newsletter'),
    'open': (f'Applications for the {NEXT_ROUND} round are open. Find out how to apply.', '/join'),
}
GAME_RE = re.compile(r'virtual:start-run|start-run-embed|/start-run[^/]*\.(m?js)')
FONT_RE = re.compile(r'press-start-2p', re.I)
SEEDED_RANDOM = """(() => { let a = 20261202; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
// headless browsers cannot resize a fullscreen window (needed for the rotate test): record fullscreen requests instead
window.__qaFullscreen = 0; Element.prototype.requestFullscreen = function () { window.__qaFullscreen++; return Promise.resolve(); };
// the Astro dev toolbar (dev server only) would cover the game in screenshots
document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'astro-dev-toolbar { display: none !important; }'; document.head.append(s); });"""

STATE_JS = """() => {
  const o = document.querySelector('[data-start-run-overlay]'); const a = document.activeElement;
  const kids = [...document.body.children].filter(e => e !== o && e instanceof HTMLElement && e.tagName !== 'SCRIPT');
  const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const cv = document.querySelector('.start-run #scene');
  return { open: !!o && !o.hidden, rotate: !!o && o.hasAttribute('data-rotate'), result: !!o && o.hasAttribute('data-result'),
    focusInOverlay: !!o && o.contains(a), active: a ? (a.tagName + (a.id ? '#' + a.id : '') + (a.className && typeof a.className === 'string' ? '.' + a.className.split(' ').join('.') : '')).slice(0, 80) : null,
    inertAll: kids.every(e => e.inert), inertNone: kids.every(e => !e.inert),
    htmlOverflow: document.documentElement.style.overflow, bodyOverflow: document.body.style.overflow,
    scrollY: Math.round(scrollY), docOverflowX: document.documentElement.scrollWidth - innerWidth,
    overlayOverflowX: o ? o.scrollWidth - o.clientWidth : 0, canvasVisible: vis(cv), k4: !!window.__K4,
    rotateVisible: vis(document.querySelector('[data-start-run-rotate]')), stageVisible: vis(document.querySelector('[data-start-run-stage]')),
    histState: history.state, url: location.href };
}"""

# every visible control in the overlay, with its size
TARGETS_JS = """() => [...document.querySelectorAll('[data-start-run-overlay] :is(button, a[href], [role=button])')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
  .map(e => { const r = e.getBoundingClientRect(); return { label: (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 50), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
    inView: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; })"""


# Close: one icon-only cross ("Close START Run"), always the last item of the top bar, inside the viewport, >= 44 px
# and the topmost element at its centre
CLOSE_JS = """() => { const all = document.querySelectorAll('[data-start-run-close]'), b = all[0]; if (!b || !b.getClientRects().length) return { ok: false, why: 'not rendered' };
  const r = b.getBoundingClientRect(); const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
  const inView = r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
  const hit = inView ? document.elementFromPoint(x, y) : null; const bar = b.parentElement;
  const name = b.getAttribute('aria-label'), text = b.textContent.trim();
  const inBar = !!bar && bar.classList.contains('bar') && bar.lastElementChild === b;
  const br = bar ? bar.getBoundingClientRect() : null; const rightEnd = !!br && br.right - r.right <= parseFloat(getComputedStyle(bar).paddingRight) + 1;
  return { ok: inView && getComputedStyle(b).visibility !== 'hidden' && !!hit && b.contains(hit), inView, hit: hit && (hit.tagName + '.' + hit.className).slice(0, 60),
    where: inBar ? 'bar' : bar ? (bar.id || bar.className) : null, inBar, rightEnd, count: all.length, name, text, tag: b.tagName,
    size: [r.width, r.height].map(Math.round), r: [r.left, r.top, r.right, r.bottom].map(Math.round) }; }"""

# result podium: every bubble shows its whole description (no clamp, no ellipsis, nothing hidden), nothing overlaps the
# picture's copyright note / Credits chip, and every result action can be reached in the (scrolling) answer column
PODIUM_JS = """() => { const rect = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const ov = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
  const pad = document.querySelector('.start-run #pad');
  const corners = ['.start-run #creditNote', '.start-run #creditsBtn'].map(s => document.querySelector(s)).filter(e => e && e.getClientRects().length).map(rect);
  const bubbles = [...document.querySelectorAll('.start-run #options .slot .bubble')].map(p => { const t = p.querySelector('.bubble-text') || p; const cs = getComputedStyle(t), ps = getComputedStyle(p);
    return { len: t.textContent.trim().length, sh: t.scrollHeight, ch: t.clientHeight, psh: p.scrollHeight, pch: p.clientHeight, sw: p.scrollWidth, cw: p.clientWidth,
      ellipsis: cs.textOverflow === 'ellipsis' || ps.textOverflow === 'ellipsis', clamp: (cs.webkitLineClamp && cs.webkitLineClamp !== 'none') || (ps.webkitLineClamp && ps.webkitLineClamp !== 'none'),
      overCorner: corners.some(c => ov(rect(p), c)) }; });
  const clipped = bubbles.filter(b => b.sh > b.ch + 1 || b.psh > b.pch + 1 || b.sw > b.cw + 1 || b.ellipsis || b.clamp || b.overCorner);
  const st0 = pad ? pad.scrollTop : 0; const reach = [];
  for (const a of document.querySelectorAll('.start-run #options :is(a, button)')) {
    a.scrollIntoView({ block: 'nearest' }); const r = a.getBoundingClientRect(); const h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    reach.push({ act: a.dataset.act || a.textContent.trim().slice(0, 20), ok: !!h && a.contains(h) });
  }
  if (pad) pad.scrollTop = st0;
  const cta = document.querySelector('.start-run #options .act--go'); let ctaTop = null;
  if (cta && pad) { const c = cta.getBoundingClientRect(), p = pad.getBoundingClientRect(); ctaTop = { top: Math.round(c.top - p.top), padH: Math.round(p.height), visible: c.top < p.bottom - 20 }; }
  return { bubbles, clipped, reach, unreachable: reach.filter(x => !x.ok), cta: ctaTop, padScrolls: !!pad && pad.scrollHeight > pad.clientHeight + 1 }; }"""

# picture, answer column and where the site's controls sit
LAYOUT_JS = """() => { const g = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
  const p = document.querySelector('.start-run #player'), c = document.querySelector('[data-start-run-controls]'), pad = document.querySelector('.start-run #pad'), fr = document.querySelector('.start-run #frame');
  const ss = document.querySelector('.start-run #screenStart');
  return { intro: !!p && p.classList.contains('intro'), land: !!p && p.classList.contains('land'), frame: g('.start-run #frame'), pad: g('.start-run #pad'), stage: g('[data-start-run-stage]'),
    ctlIn: c && c.parentElement ? (c.parentElement.id || c.parentElement.className) : null, ctlFirst: !!pad && pad.firstElementChild === c,
    startButtons: document.querySelectorAll('.start-run [data-act="start"]').length,
    screenStart: ss ? { visible: !ss.hidden && ss.getClientRects().length > 0, label: ss.getAttribute('aria-label'), tag: ss.tagName } : null,
    anims: fr ? fr.getAnimations().length : 0 }; }"""


def check_close(R, where):
    c = R.ev(CLOSE_JS)
    R.check(f'Close visible and not covered ({where})', c['ok'], c)
    R.check(f'Close is one icon-only button named "Close START Run" ({where})',
            c.get('count') == 1 and c.get('tag') == 'BUTTON' and c.get('name') == 'Close START Run' and not c.get('text'), c)
    R.check(f'Close at the right end of the top bar, >= 44 px ({where})',
            c.get('inBar') and c.get('rightEnd') and min(c.get('size') or [0]) >= 44, c)
    return c


def check_podium(R, where):
    p = R.ev(PODIUM_JS)
    R.check(f'{where}: podium bubbles show the full text (no clamp, ellipsis or clipping, clear of the picture corners)',
            len(p['bubbles']) == 2 and not p['clipped'], p)
    R.check(f'{where}: every result action reachable in the answer column', p['reach'] and not p['unreachable'], p)
    return p


def check_start_screen(R, where):
    """the start screen: no start button, the picture as its own named start button, full size, controls in the top bar"""
    L = R.ev(LAYOUT_JS)
    R.check(f'{where}: no start button in the embed', L['startButtons'] == 0, L)
    R.check(f'{where}: the picture is the start button ("Start START Run")', bool(L['screenStart']) and L['screenStart']['visible'] and L['screenStart']['tag'] == 'BUTTON' and L['screenStart']['label'] == 'Start START Run', L)
    R.check(f'{where}: no answer column on the start screen', L['intro'] and L['pad'] is None, L)
    if L['land'] and L['frame'] and L['stage']:
        fw, fh = L['frame'][2] - L['frame'][0], L['frame'][3] - L['frame'][1]
        sw, sh = L['stage'][2] - L['stage'][0], L['stage'][3] - L['stage'][1]
        # the player keeps 16 px side gutters and 8 px top/bottom padding
        full = fw >= sw - 2 * 16 - 6 or fh >= sh - 2 * 8 - 3
        R.check(f'{where}: picture full size on the start screen', full, {'frame': [fw, fh], 'stage': [sw, sh]})
    R.check(f'{where}: Skip in the top bar on the start screen', L['ctlIn'] == 'bar', L)
    check_close(R, where)
    return L


def check_run_layout(R, where, anims_at_start, expect_anim=True):
    """after the start: picture on the left, answer column on the right with the controls at its top"""
    L = R.ev(LAYOUT_JS)
    if L['land']:
        if expect_anim:
            R.check(f'{where}: the picture animates to its place when the run starts', anims_at_start > 0, anims_at_start)
        else:
            R.check(f'{where}: no picture animation (reduced motion)', anims_at_start == 0, anims_at_start)
        R.check(f'{where}: picture left, answer column right', not L['intro'] and L['pad'] is not None and L['frame'] is not None and L['frame'][2] <= L['pad'][0] + 1, L)
        R.check(f'{where}: Skip at the top of the answer column', L['ctlIn'] == 'pad' and L['ctlFirst'], L)
    else:
        R.check(f'{where}: portrait layout keeps Skip in the top bar', not L['intro'] and L['ctlIn'] == 'bar', L)
    R.check(f'{where}: start target gone during the run', not (L['screenStart'] or {}).get('visible'), L)
    check_close(R, where)
    return L


class Run:
    def __init__(self, ctx, pg, rec, shots, prefix):
        self.ctx, self.pg, self.rec, self.shots, self.prefix = ctx, pg, rec, shots, prefix
        self.small = []

    def check(self, name, ok, info=None):
        self.rec['checks'].append({'name': name, 'ok': bool(ok), 'info': info})
        if not ok:
            print(f'  FAIL [{self.prefix}] {name}', json.dumps(info, default=str)[:400] if info is not None else '')
        return ok

    def ev(self, js, arg=None):
        return self.pg.evaluate(js, arg) if arg is not None else self.pg.evaluate(js)

    def state(self):
        return self.ev(STATE_JS)

    def shot(self, name):
        try:
            self.ev('() => window.__K4 && __K4.paint()')
        except Exception:
            pass
        self.pg.wait_for_timeout(120)
        p = self.shots / f'{self.prefix}__{name}.png'
        self.pg.screenshot(path=str(p))
        self.rec['shots'].append(str(p))
        return p

    def targets(self, where):
        t = self.ev(TARGETS_JS)
        small = [x for x in t if x['h'] < 44 or x['w'] < 44]
        out = [x for x in t if not x['inView']]
        self.small += [dict(x, where=where) for x in small]
        self.check(f'controls >= 44 px ({where})', not small, small)
        return t, out


def open_overlay(R, trigger):
    pg = R.pg
    trigger.scroll_into_view_if_needed()
    pg.wait_for_timeout(150)
    y0 = R.ev('() => Math.round(scrollY)')
    R.ev("() => { window.__qaT0 = performance.now(); window.__qaFrame = null; const poll = () => { const c = document.querySelector('.start-run #scene');"
         " if (c) { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i] || d[i + 1] || d[i + 2]) { window.__qaFrame = performance.now() - window.__qaT0; return; } } catch (e) {} }"
         " if (performance.now() - window.__qaT0 < 60000) requestAnimationFrame(poll); }; requestAnimationFrame(poll); }")
    trigger.click()
    pg.wait_for_function('() => { const o = document.querySelector("[data-start-run-overlay]"); return o && !o.hidden; }', timeout=10000)
    return y0


def wait_game(R, portrait=False):
    R.pg.wait_for_function('() => !!window.__K4 && !!document.querySelector(".start-run #scene")', timeout=90000)
    if not portrait:
        R.pg.wait_for_function('() => window.__qaFrame != null', timeout=30000)
    R.ev(DRIVER_JS)


def close_checks(R, how, y0, trigger_desc, expect_focus=True):
    pg = R.pg
    pg.wait_for_function('() => { const o = document.querySelector("[data-start-run-overlay]"); return o && o.hidden; }', timeout=5000)
    pg.wait_for_timeout(700)
    s = R.state()
    R.check(f'{how}: overlay closed, game destroyed', not s['open'] and not s['k4'], s)
    R.check(f'{how}: background no longer inert', s['inertNone'], s)
    R.check(f'{how}: scroll lock released', s['htmlOverflow'] == '' and s['bodyOverflow'] == '', s)
    R.check(f'{how}: history entry gone', not (s['histState'] or {}).get('startRun'), s['histState'])
    if expect_focus:
        foc = R.ev('(sel) => { const t = document.querySelector(sel); return !!t && document.activeElement === t; }', trigger_desc)
        R.check(f'{how}: focus back on the trigger', foc, R.state()['active'])
        R.check(f'{how}: scroll position kept', abs(s['scrollY'] - y0) <= 3, [y0, s['scrollY']])
    return s


def keyboard_run(R, status, page, landscape_vp, skip_at=None, label='run'):
    """Keyboard-only run from the title to the result. skip_at=4: press Skip to conclusion at crossroad 4."""
    pg = R.pg
    ev = R.ev
    ev('() => { __K4.TEST.manual = true; }')
    ph = ev('() => __K4.G.phase')
    if ph != 'start':
        R.check(f'{label}: game starts on the title', False, ph)
    check_start_screen(R, f'{label} start screen')
    if label == 'run':
        pg.keyboard.press('Enter')
        how = 'Enter'
    else:
        pg.locator('.start-run #screenStart').click()
        how = 'a click on the picture'
    anims = ev(LAYOUT_JS)['anims']
    R.check(f'{label}: {how} starts the run', ev('() => __K4.G.phase') == 'fork')
    pg.wait_for_timeout(750)
    check_run_layout(R, f'{label} first crossroad', anims)
    keys_plan = ['1', 'ArrowLeft', '3', 'ArrowRight', '2', '4', '1', '2']
    k = 0
    seen_tiebreak = False
    while k < 9:
        r = qa(pg, 'until', 'stopOrFinale', 60 * 150, None)
        st = r['state']
        if st['kind'] == 'finale' or not r['ok']:
            break
        kind = st['curKind']
        n = st['n']
        skip_vis = ev('() => { const s = document.querySelector(".start-run #qSkip"); return !!s && !s.hidden && s.getClientRects().length > 0; }')
        crossroad = (st['k'] + 1) if kind == 'fork' else None
        if kind == 'fork':
            R.check(f'{label}: skip button only from crossroad 4 (crossroad {crossroad})', skip_vis == (crossroad >= 4), skip_vis)
        else:
            seen_tiebreak = True
            R.check(f'{label}: no skip button at the tiebreak', not skip_vis)
            R.shot(f'{label}_tiebreak')
        if crossroad == 1 and label == 'run':
            R.shot(f'{label}_c1_stop')
            R.targets('crossroad')
        if skip_at and crossroad == skip_at:
            R.shot(f'{label}_c{crossroad}_skip')
            R.targets('crossroad with skip')
            clip = ev("""() => { const b = document.querySelector('.start-run [data-act="skip"]').getBoundingClientRect(), q = document.querySelector('.start-run #q').getBoundingClientRect(),
              c = document.querySelector('.start-run #scene').getBoundingClientRect();
              return { btn: [b.left, b.right].map(Math.round), sign: [q.left, q.right].map(Math.round), canvasW: Math.round(c.width) }; }""")
            R.check(f'{label}: Skip to conclusion button fully inside the sign', clip['btn'][0] >= clip['sign'][0] - 1 and clip['btn'][1] <= clip['sign'][1] + 1, clip)
            btn = pg.locator('.start-run [data-act="skip"]')
            btn.focus()
            pg.keyboard.press('Enter')
            pg.wait_for_timeout(50)
            ok = ev('() => __K4.G.phase === "finale" && __K4.G.stages[__K4.G.cur].kind === "finale"')
            R.check(f'{label}: Skip to conclusion (keyboard) jumps to the finale', ok, ev('() => [__K4.G.phase, __K4.G.result]'))
            r2 = qa(pg, 'until', 'frames', 30, 30)
            R.shot(f'{label}_after_skip')
            break
        key = keys_plan[k % len(keys_plan)]
        before = ev('() => __K4.UI.pick')
        if key.startswith('Arrow'):
            pg.keyboard.press(key)
            exp_left = key == 'ArrowLeft'
            pick = ev('() => __K4.UI.pick')
            exp = (n - 2) if exp_left else (n - 1)
            R.check(f'{label}: {key} steers to an exit', pick == max(0, exp), [before, pick, n])
        else:
            lane = min(int(key), n) - 1
            pg.keyboard.press(str(lane + 1))
            R.check(f'{label}: key {lane + 1} picks exit {lane + 1}', ev('() => __K4.UI.pick') == lane)
        k += 1
    if not R.check(f'{label}: reached the finale', ev('() => __K4.G.phase') == 'finale'):
        return
    qa(pg, 'until', 'frac', 60 * 60, 0.5)
    R.check(f'{label}: result hidden on the approach', ev('() => __K4.G.revealed') is False)
    if label == 'run':
        R.shot(f'{label}_finale')
        pg.keyboard.press('Enter')
        R.check(f'{label}: Enter reveals the result early', ev('() => __K4.G.revealed') is True)
    qa(pg, 'until', 'halt', 60 * 90, None)
    qa(pg, 'until', 'frames', 40, 40)
    R.check(f'{label}: result revealed at the Tor', ev('() => __K4.G.revealed') is True)
    s = R.state()
    R.check(f'{label}: overlay marks the result (Skip hidden, Close only)', s['result'] and not ev('() => { const b = document.querySelector("[data-start-run-overlay] .bar__skip"); return !!b && b.getClientRects().length > 0; }'))
    res = ev("""() => { const sl = [...document.querySelectorAll('.start-run #options .slot')];
      return { slots: sl.length, chars: document.querySelectorAll('.start-run #options canvas.char').length,
        bubbles: [...document.querySelectorAll('.start-run #options .bubble')].map(b => b.textContent.trim().length),
        charLabels: [...document.querySelectorAll('.start-run #options canvas.char')].map(c => c.getAttribute('aria-label') || c.getAttribute('alt') || ''),
        acts: [...document.querySelectorAll('.start-run #options :is(a, button)')].map(a => ({ act: a.dataset.act || '', text: a.textContent.trim(), href: a.getAttribute('href'), target: a.getAttribute('target') })),
        bubbleClipped: [...document.querySelectorAll('.start-run #options .bubble')].some(b => b.scrollWidth > b.clientWidth + 1) }; }""")
    R.check(f'{label}: result podium shows two characters', res['chars'] == 2, res)
    R.check(f'{label}: two speech bubbles with text', len(res['bubbles']) == 2 and all(n > 20 for n in res['bubbles']), res['bubbles'])
    R.check(f'{label}: characters have accessible names', all(res['charLabels']), res['charLabels'])
    acts = res['acts']
    if status == 'open':
        ok = any(a['act'] == 'apply' and a['href'] == APPLY_URL for a in acts) and not any(a['act'] == 'cta' for a in acts)
    else:
        ok = any(a['act'] == 'cta' and a['href'] == '#newsletter' and a['text'].startswith(f'Get notified for {NEXT_ROUND}') for a in acts) and not any(a['act'] == 'apply' for a in acts)
    R.check(f'{label}: result CTA matches the application status ({status})', ok, acts)
    R.shot(f'{label}_result')
    R.targets('result')
    check_close(R, f'{label} result')
    check_podium(R, f'{label} result')
    R.check(f'{label} result: no skip row in the answer column or the bar',
            not ev('() => { const c = document.querySelector("[data-start-run-controls]"); return !!c && c.getClientRects().length > 0; }'))
    if label != 'run':
        return
    # detail sheet via keyboard, Esc order
    pg.locator('.start-run [data-act="detail"]').focus()
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(150)
    sh = ev("""() => { const s = document.querySelector('.start-run #sheet'); return { open: !!s && !s.hidden, chars: s ? s.querySelectorAll('canvas.char').length : 0,
      bubbles: s ? s.querySelectorAll('.bubble').length : 0, focus: document.activeElement && document.activeElement.dataset.act,
      overflowX: s ? s.scrollWidth - s.clientWidth : 0,
      ranked: s ? [...s.querySelectorAll('.ranked > li')].map(li => [li.querySelector('.rank-n').textContent, li.querySelector('.rank-name b').textContent, li.querySelector('.rank-name small').textContent]) : [],
      gate: s ? [...s.querySelectorAll('.lead .dept')].map(c => c.textContent.trim()) : [] }; }""")
    rk = sh.get('ranked') or []
    R.check(f'{label}: detail sheet ranks all five departments, gate first and co-driver second',
            [r[0] for r in rk] == ['1', '2', '3', '4', '5'] and len({r[1] for r in rk}) == 5 and [r[1] for r in rk[:2]] == sh['gate']
            and [r[2] for r in rk[:2]] == ['YOUR PATH', 'CO-DRIVER'], rk)
    R.check(f'{label}: detail sheet opens with focus on its close button', sh['open'] and sh['focus'] == 'close', sh)
    R.check(f'{label}: detail sheet shows all five characters with bubbles', sh['chars'] >= 5 and sh['bubbles'] >= 5, sh)
    R.check(f'{label}: detail sheet has no horizontal overflow', sh['overflowX'] <= 1, sh)
    R.shot(f'{label}_detail')
    R.targets('detail sheet')
    if R.ev(LAYOUT_JS)['land']:
        check_close(R, f'{label} detail sheet')
    ev('() => { const s = document.querySelector(".start-run #sheet"); if (s) s.scrollTop = s.scrollHeight; }')
    R.shot(f'{label}_detail_end')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(150)
    s = R.state()
    R.check(f'{label}: first Esc closes only the sheet', s['open'] and ev('() => document.querySelector(".start-run #sheet").hidden'), s)
    R.check(f'{label}: focus back on "Your result in detail"', ev('() => document.activeElement && document.activeElement.dataset.act') == 'detail')
    # Drive again (keyboard)
    pg.locator('.start-run [data-act="restart"]').focus()
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(100)
    s = R.state()
    R.check(f'{label}: Drive again returns to the title, overlay stays open', s['open'] and ev('() => __K4.G.phase') == 'start', s)
    R.check(f'{label}: after Drive again the bar offers Skip again (data-result cleared)', not s['result'], s)
    R.check(f'{label}: after Drive again focus stays in the dialog', s['focusInOverlay'], s['active'])
    pg.wait_for_timeout(750)
    L = R.ev(LAYOUT_JS)
    R.check(f'{label}: after Drive again the picture is full size again, controls back in the bar', L['intro'] and L['pad'] is None and L['ctlIn'] == 'bar', L)
    check_close(R, f'{label} after Drive again')


def test_page(br, bname, vp, page, status, args, shots, rep):
    phone_portrait = vp[0] < 600 and vp[1] > vp[0]
    landscape_vp = (vp[1], vp[0]) if phone_portrait else vp
    rec = {'browser': bname, 'viewport': vp_name(vp), 'page': page, 'status': status, 'checks': [], 'shots': [], 'requests': {}}
    ctx = br.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=phone_portrait or vp[0] < 900,
                         is_mobile=(bname == 'chromium' and (phone_portrait or vp[0] < 900)), device_scale_factor=1)
    ctx.add_init_script(SEEDED_RANDOM)
    errors, failed, blocked, reqs = [], [], [], []
    nav_external = []

    def route(r):
        u = r.request.url
        if u.startswith(args.base):
            return r.continue_()
        if u.startswith(APPLY_URL) and r.request.is_navigation_request():
            nav_external.append(u)
            return r.fulfill(status=200, content_type='text/html', body='<!doctype html><title>Apply stub</title><h1>Application form (QA stub)</h1>')
        blocked.append(u)
        return r.abort()
    ctx.route('**/*', route)
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    pg.on('requestfailed', lambda q: failed.append(f'{q.url} {q.failure}') if q.url.startswith(args.base) else None)
    pg.on('response', lambda r: failed.append(f'{r.status} {r.url}') if r.url.startswith(args.base) and r.status >= 400 else None)
    pg.on('request', lambda q: reqs.append([time.time(), q.url]))
    prefix = f'{status}__{page}__{bname}__{vp_name(vp)}'
    R = Run(ctx, pg, rec, shots, prefix)
    pg.goto(f'{args.base}/{page}', wait_until='load', timeout=120000)
    pg.wait_for_timeout(500)
    # ---- page, announcement, header ----
    ann = R.ev("() => { const a = document.querySelector('.announcement__link'); const i = document.querySelector('.announcement__item'); return a && { href: a.getAttribute('href'), label: a.getAttribute('aria-label'), item: i && i.textContent.trim() }; }")
    exp_text, exp_href = ANNOUNCE[status]
    R.check('announcement bar text and link match the status', ann and ann['label'] == exp_text and ann['item'] == exp_text and ann['href'] == exp_href, ann)
    hdr = R.ev("() => [...document.querySelectorAll('nav[aria-label=Main] a')].filter(a => /apply now/i.test(a.textContent)).map(a => a.getAttribute('href'))")
    R.check('header "Apply Now" links to /join', hdr and all(h == '/join' for h in hdr), hdr)
    ov = R.ev("() => { const o = document.querySelector('[data-start-run-overlay]'); return o && { open: o.dataset.applicationsOpen, apply: o.dataset.applyUrl, parentIsBody: o.parentElement === document.body, hidden: o.hidden }; }")
    R.check('overlay rendered once, hidden, moved to <body>, status matches', ov and ov['open'] == ('true' if status == 'open' else 'false') and ov['parentIsBody'] and ov['hidden'] and R.ev("() => document.querySelectorAll('[data-start-run-overlay]').length") == 1, ov)
    R.check('page has no horizontal overflow', R.state()['docOverflowX'] <= 0, R.state()['docOverflowX'])
    R.check('one h1 on the page', R.ev("() => document.querySelectorAll('h1').length") == 1)
    # ---- launcher ----
    L = R.ev("""() => { const vis = e => !!e && e.getClientRects().length > 0;
      const opens = [...document.querySelectorAll('[data-start-run-open]')].map(e => ({ tag: e.tagName, text: e.textContent.trim().replace(/\\s+/g, ' '), href: e.getAttribute('href'), visible: vis(e), inLauncher: !!e.closest('.launcher'), inHero: !!e.closest('.hero-action, [class*=hero]') || e.classList.contains('hero-action') }));
      const lf = document.querySelector('.launcher--feature'), lc = document.querySelector('.launcher--compact');
      const fb = [...document.querySelectorAll('.launcher .text-action')].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href') }));
      const sec = lc ? lc.closest('section') : lf ? lf.closest('section') : null;
      const tabs = document.querySelector('[data-department-tabs]');
      return { opens, feature: !!lf, compact: !!lc, fallback: fb, section: sec && sec.id, afterTabs: !!(lc && tabs && (tabs.compareDocumentPosition(lc) & Node.DOCUMENT_POSITION_FOLLOWING)),
        launcherOverflow: [...document.querySelectorAll('.launcher')].some(l => l.scrollWidth > l.clientWidth + 1) }; }""")
    rec['launcher'] = L
    if page == 'join':
        # The department gate's blue sign ("Find your department: START RUN") replaced the compact launcher card.
        sign = R.ev("() => { const b = document.querySelector('#departments [data-gate-sign]'); return b && { tag: b.tagName, name: b.getAttribute('aria-label'), visible: b.getClientRects().length > 0 }; }")
        R.check('/join: no compact launcher card', not L['compact'], L)
        R.check('/join: gate sign button visible in #departments', sign and sign['tag'] == 'BUTTON' and sign['visible'] and sign['name'] == 'Find your department: START RUN', sign)
        if status == 'closed':
            trig_sel = '[data-gate-sign]'
        else:
            R.check('/join open: hero "Apply now" is a link to the form that opens the game', any(o['tag'] == 'A' and o['href'] == APPLY_URL and o['visible'] and 'Apply now' in o['text'] for o in L['opens']), L)
            trig_sel = 'a[data-start-run-open]'
    else:
        R.check('/member-journey: feature launcher in its section', L['feature'] and L['section'] == 'member-journey-game', L)
        fb_ok = any(f['href'] == (APPLY_URL if status == 'open' else '#newsletter') for f in L['fallback'])
        R.check(f'/member-journey {status}: Play button visible and fallback link correct', any(o['visible'] and o['inLauncher'] for o in L['opens']) and fb_ok, L)
        trig_sel = '.launcher [data-start-run-open]'
    R.check('launcher has no overflow', not L['launcherOverflow'])
    trig = pg.locator(trig_sel).first
    trig.scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    R.shot('launcher')
    pre = [u for _, u in reqs]
    R.check('game chunk not requested before opening', not any(GAME_RE.search(u) for u in pre), [u for u in pre if GAME_RE.search(u)])
    rec['requests']['fontsBeforeOpen'] = [u for u in pre if FONT_RE.search(u)]
    # the launchers and the overlay bar use the site's pixel font token, so its latin subset may load with the page (noted in the report)
    R.check('before opening at most the latin pixel-font subset is requested', all('latin-400' in u and 'latin-ext' not in u for u in rec['requests']['fontsBeforeOpen']), rec['requests']['fontsBeforeOpen'])
    n_pre = len(reqs)
    # ---- open (first time) ----
    t_click = time.time()
    y0 = open_overlay(R, trig)
    if phone_portrait:
        pg.wait_for_timeout(300)
        s = R.state()
        R.check('phone portrait: rotate screen shown', s['rotate'] and s['rotateVisible'], s)
        R.check('phone portrait: no game visible', not s['stageVisible'] and not s['canvasVisible'], s)
        R.check('phone portrait: focus inside the dialog', s['focusInOverlay'], s['active'])
        R.check('open: background inert, scroll locked', s['inertAll'] and s['htmlOverflow'] == 'hidden' and s['bodyOverflow'] == 'hidden', s)
        R.check('open: no horizontal overflow', s['docOverflowX'] <= 0 and s['overlayOverflowX'] <= 0, s)
        R.shot('rotate')
        R.targets('rotate screen')
        c = check_close(R, 'rotate screen')
        R.check('rotate screen: Close in the top bar', c.get('where') == 'bar', c)
        rot = R.ev("() => [...document.querySelectorAll('[data-start-run-rotate] :is(a, button)')].map(e => ({ text: e.textContent.trim(), href: e.getAttribute('href') }))")
        if status == 'open':
            R.check('rotate (open): "Skip to application" links to the form', any(r['href'] == APPLY_URL for r in rot), rot)
        else:
            R.check('rotate (closed): "Skip the game" button', any('Skip the game' in r['text'] for r in rot), rot)
        pg.wait_for_timeout(1500)
        mounted = R.ev('() => !!window.__K4')
        rec['portraitMounted'] = mounted
        if mounted:
            t1 = R.ev('() => __K4.DIR.t')
            pg.wait_for_timeout(500)
            R.check('phone portrait: game (mounted) paused behind the rotate screen', R.ev('() => __K4.DIR.t') == t1)
        else:
            R.check('phone portrait: game not loaded or running behind the rotate screen', not R.ev("() => !!document.querySelector('.start-run #scene')"))
        R.ev("() => { window.__qaT0 = performance.now(); window.__qaFrame = null; const poll = () => { const c = document.querySelector('.start-run #scene');"
             " if (c) { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i] || d[i + 1] || d[i + 2]) { window.__qaFrame = performance.now() - window.__qaT0; return; } } catch (e) {} }"
             " if (performance.now() - window.__qaT0 < 60000) requestAnimationFrame(poll); }; requestAnimationFrame(poll); }")
        pg.set_viewport_size({'width': landscape_vp[0], 'height': landscape_vp[1]})
        try:
            pg.wait_for_function('() => !!window.__K4', timeout=60000)
        except Exception:
            pass
        pg.wait_for_timeout(700)
        s = R.state()
        R.check('turned to landscape: rotate screen gone, game visible', not s['rotate'] and not s['rotateVisible'] and s['canvasVisible'], s)
        t1 = R.ev('() => window.__K4 ? __K4.DIR.t : null')
        pg.wait_for_timeout(500)
        t2 = R.ev('() => window.__K4 ? __K4.DIR.t : null')
        R.check('turned to landscape: game resumes', t1 is not None and t2 is not None and t2 > t1, [t1, t2])
        R.check('turned to landscape: focus in the game', R.state()['focusInOverlay'])
        wait_game(R)
    else:
        wait_game(R)
    rec['firstFrameMs'] = R.ev('() => window.__qaFrame')
    rec['openWallMs'] = round((time.time() - t_click) * 1000)
    post = [u for _, u in reqs[n_pre:]]
    rec['requests']['game'] = [u for u in post if GAME_RE.search(u)]
    rec['requests']['fonts'] = [u for u in post if FONT_RE.search(u)]
    R.check('game chunk requested on open', bool(rec['requests']['game']), post[:20])
    R.check('pixel font served from /fonts/ (on the page or on open)', bool(rec['requests']['fonts'] or rec['requests']['fontsBeforeOpen']) and all('/fonts/' in u for u in rec['requests']['fonts'] + rec['requests']['fontsBeforeOpen']), rec['requests'])
    s = R.state()
    R.check('open: dialog visible, focus inside', s['open'] and s['focusInOverlay'], s)
    R.check('open: background inert', s['inertAll'], s)
    R.check('open: scroll locked', s['htmlOverflow'] == 'hidden' and s['bodyOverflow'] == 'hidden', s)
    R.check('open: no horizontal overflow (page and overlay)', s['docOverflowX'] <= 0 and s['overlayOverflowX'] <= 0, s)
    R.check('open: history entry pushed', (s['histState'] or {}).get('startRun') is True, s['histState'])
    R.check('open: fullscreen requested', R.ev('() => window.__qaFullscreen') >= 1)
    bar = R.ev("() => { const b = document.querySelector('[data-start-run-overlay] .bar'); const r = b.getBoundingClientRect(); return { h: r.height, sw: b.scrollWidth, cw: b.clientWidth, skip: [...b.querySelectorAll('.bar__skip')].map(e => ({ tag: e.tagName, text: e.textContent.trim(), href: e.getAttribute('href') })) }; }")
    R.check('bar: no overflow', bar['sw'] <= bar['cw'] + 1, bar)
    if status == 'open':
        R.check('bar (open): "Skip to application" link to the form', any(x['tag'] == 'A' and x['href'] == APPLY_URL and 'Skip to application' in x['text'] for x in bar['skip']), bar)
    else:
        R.check('bar (closed): "Skip game" button', any(x['tag'] == 'BUTTON' and 'Skip game' in x['text'] for x in bar['skip']), bar)
    player = R.ev("() => { const p = document.querySelector('.start-run #player'); if (!p) return null; const r = p.getBoundingClientRect(); const c = document.querySelector('.start-run #scene').getBoundingClientRect(); return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), canvas: [c.width, c.height].map(Math.round), vw: innerWidth, vh: innerHeight, land: p.classList.contains('land') }; }")
    rec['player'] = player
    R.check('game fits the viewport', player and player['r'][0] >= -1 and player['r'][2] <= player['vw'] + 1 and player['r'][3] <= player['vh'] + 1 and player['canvas'][0] >= 160, player)
    R.shot('start')
    R.targets('start screen')
    # ---- keyboard run with result, detail, Esc order, drive again ----
    keyboard_run(R, status, page, landscape_vp)
    # ---- skip to conclusion at crossroad 4 (keyboard), from the title after Drive again ----
    keyboard_run(R, status, page, landscape_vp, skip_at=4, label='skip4')
    # ---- result CTA ----
    if status == 'closed':
        pg.locator('.start-run [data-act="cta"]').click()
        try:
            pg.wait_for_function('() => { const o = document.querySelector("[data-start-run-overlay]"); return o && o.hidden; }', timeout=5000)
            pg.wait_for_timeout(1200)
            nl = R.ev("() => { const n = document.getElementById('newsletter'); const r = n.getBoundingClientRect(); return { top: Math.round(r.top), inView: r.top < innerHeight && r.bottom > 0, atBottom: scrollY + innerHeight >= document.documentElement.scrollHeight - 2, focus: document.activeElement === n, k4: !!window.__K4 }; }")
            R.check('closed CTA "Get notified" closes the game, scrolls to and focuses #newsletter', (abs(nl['top']) <= 120 or (nl['atBottom'] and nl['inView'])) and nl['focus'] and not nl['k4'], nl)
            R.shot('after_cta_newsletter')
        except Exception as e:
            R.check('closed CTA closes the game', False, str(e))
    else:
        apply = pg.locator('.start-run [data-act="apply"]')
        info = {'href': apply.get_attribute('href'), 'target': apply.get_attribute('target')}
        try:
            with ctx.expect_page(timeout=8000) as newp:
                apply.click()
            np_ = newp.value
            np_.wait_for_load_state()
            info['newTab'] = np_.url
            np_.close()
        except Exception as e:
            info['newTabError'] = str(e)[:200]
            pg.wait_for_timeout(1000)
            info['url'] = pg.url
        R.check('open CTA "Apply now" leads to the application form', info.get('newTab', info.get('url', '')).startswith(APPLY_URL), info)
        rec['applyCta'] = info
        if pg.url.startswith(APPLY_URL):
            pg.go_back()
    # ---- close paths: Close, Esc, Back ----
    for how in ['Close button', 'Esc', 'browser Back']:
        if R.state()['open']:
            R.pg.locator('[data-start-run-close]').click()
            pg.wait_for_timeout(700)
        trig = pg.locator(trig_sel).first
        y0 = open_overlay(R, trig)
        wait_game(R)
        pg.wait_for_timeout(200)
        if how == 'Close button':
            pg.locator('[data-start-run-close]').click()
        elif how == 'Esc':
            pg.keyboard.press('Escape')
        else:
            pg.go_back()
        close_checks(R, how, y0, trig_sel)
        R.check(f'{how}: still on the page', pg.url.split('#')[0].rstrip('/').endswith('/' + page), pg.url)
    # ---- skip from the bar ----
    trig = pg.locator(trig_sel).first
    y0 = open_overlay(R, trig)
    wait_game(R)
    if status == 'closed':
        pg.locator('[data-start-run-overlay] .bar__skip').click()
        pg.wait_for_function('() => { const o = document.querySelector("[data-start-run-overlay]"); return o && o.hidden; }', timeout=5000)
        pg.wait_for_timeout(1200)
        d = R.ev("() => { const n = document.getElementById('departments'); const r = n.getBoundingClientRect(); return { top: Math.round(r.top), focus: document.activeElement === n }; }")
        R.check('Skip game closes and moves to #departments (focused)', abs(d['top']) <= 160 and d['focus'], d)
        R.shot('after_skip_game')
    else:
        nav_external.clear()
        pg.locator('[data-start-run-overlay] .bar__skip').click()
        try:
            pg.wait_for_url(APPLY_URL + '*', timeout=8000)
        except Exception:
            pass
        R.check('Skip to application navigates to the form', pg.url.startswith(APPLY_URL), [pg.url, nav_external])
        pg.go_back()
        pg.wait_for_load_state()
        pg.wait_for_timeout(500)
        R.check('back from the form: page shows without the overlay', not R.state()['open'])
    # ---- rotate screen skip (phones) ----
    if phone_portrait:
        pg.set_viewport_size({'width': vp[0], 'height': vp[1]})
        pg.wait_for_timeout(300)
        trig = pg.locator(trig_sel).first
        open_overlay(R, trig)
        pg.wait_for_timeout(600)
        if status == 'closed':
            pg.locator('[data-start-run-rotate] [data-start-run-skip]').click()
            pg.wait_for_timeout(1200)
            d = R.ev("() => { const n = document.getElementById('departments'); return { open: !document.querySelector('[data-start-run-overlay]').hidden, top: Math.round(n.getBoundingClientRect().top), focus: document.activeElement === n }; }")
            R.check('rotate "Skip the game" closes and moves to #departments', not d['open'] and abs(d['top']) <= 160 and d['focus'], d)
        else:
            pg.locator('[data-start-run-rotate] a').click()
            try:
                pg.wait_for_url(APPLY_URL + '*', timeout=8000)
            except Exception:
                pass
            R.check('rotate "Skip to application" navigates to the form', pg.url.startswith(APPLY_URL), pg.url)
            pg.go_back()
    rec['errors'] = errors
    rec['failedRequests'] = failed
    rec['blockedExternal'] = sorted(set(blocked))
    rec['small'] = R.small
    R.check('no console errors / page errors', not errors, errors[:10])
    R.check('no failed same-origin requests', not failed, failed[:10])
    ctx.close()
    return rec


def test_extras(br, bname, status, args, shots):
    """reduced motion, forced colours (chromium), 200 % text on the overlay bar"""
    recs = []
    for kind, vp in [('reduced-motion', (1280, 800)), ('forced-colors', (1280, 800)), ('text-200', (1280, 800)), ('text-200', (844, 390)), ('text-200', (390, 844))]:
        if kind == 'forced-colors' and bname != 'chromium':
            continue
        rec = {'browser': bname, 'viewport': vp_name(vp), 'page': 'join', 'status': status, 'extra': kind, 'checks': [], 'shots': []}
        kw = {}
        if kind == 'reduced-motion':
            kw['reduced_motion'] = 'reduce'
        if kind == 'forced-colors':
            kw['forced_colors'] = 'active'
        ctx = br.new_context(viewport={'width': vp[0], 'height': vp[1]}, **kw)
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(args.base) else r.abort())
        pg = ctx.new_page()
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        R = Run(ctx, pg, rec, shots, f'{status}__extra-{kind}__{bname}__{vp_name(vp)}')
        pg.goto(f'{args.base}/join', wait_until='load', timeout=120000)
        if kind == 'text-200':
            pg.evaluate("() => { document.documentElement.style.fontSize = '200%'; }")
        trig = pg.locator('[data-start-run-open]').first
        open_overlay(R, trig)
        portrait = vp[0] < 600 and vp[1] > vp[0]
        if not portrait:
            wait_game(R)
        pg.wait_for_timeout(500)
        if kind == 'reduced-motion':
            an = R.ev("() => getComputedStyle(document.querySelector('[data-start-run-overlay]')).animationName")
            R.check('reduced motion: no overlay fade animation', an in ('none', ''), an)
            R.check('reduced motion: game runs with motion off', R.ev('() => __K4.settings.motion') is False)
            pg.keyboard.press('Space')
            anims = R.ev(LAYOUT_JS)['anims']
            R.check('reduced motion: Space starts the run', R.ev('() => __K4.G.phase') == 'fork', R.ev('() => __K4.G.phase'))
            check_run_layout(R, 'reduced motion first crossroad', anims, expect_anim=False)
            pg.wait_for_timeout(200)
            pg.keyboard.press('2')
            pg.wait_for_timeout(200)
            R.check('reduced motion: keys still play (exit taken at once)', R.ev('() => __K4.G.log.length') == 1, R.ev('() => [__K4.G.phase, __K4.G.log.length]'))
        if kind == 'forced-colors':
            bd = R.ev("() => [...document.querySelectorAll('[data-start-run-overlay] :is(.bar__button, .bar__close-box), .start-run .act, .start-run .lane')].filter(e => e.getClientRects().length).map(e => { const cs = getComputedStyle(e); return [e.textContent.trim().slice(0, 20), cs.borderTopStyle, cs.borderTopWidth]; })")
            R.check('forced colours: overlay and game buttons keep a visible border', bd and all(b[1] != 'none' and b[2] != '0px' for b in bd), bd)
        if kind == 'text-200':
            b = R.ev("""() => { const bar = document.querySelector('[data-start-run-overlay] .bar'); const items = [...bar.querySelectorAll('.bar__title, .bar__button, .bar__close')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), r: [r.left, r.top, r.right, r.bottom].map(Math.round) }; });
              const ov = (a, b) => a.r[0] < b.r[2] - 1 && b.r[0] < a.r[2] - 1 && a.r[1] < b.r[3] - 1 && b.r[1] < a.r[3] - 1;
              let overlap = []; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (ov(items[i], items[j])) overlap.push([items[i].t, items[j].t]);
              return { items, overlap, sw: bar.scrollWidth, cw: bar.clientWidth, outside: items.filter(x => x.r[0] < 0 || x.r[2] > innerWidth), fs: getComputedStyle(bar.querySelector('.bar__button')).fontSize, barH: Math.round(bar.getBoundingClientRect().height), vh: innerHeight }; }""")
            R.check('200 % text: bar items do not overlap', not b['overlap'], b)
            R.check('200 % text: bar items stay inside the viewport', not b['outside'] and b['sw'] <= b['cw'] + 1, b)
            rec['bar'] = b
        R.shot('overlay')
        check_close(R, f'{kind} start')
        if kind == 'text-200' and not portrait:
            # the run: controls in the answer column with large text, nothing overlapping, Close reachable
            pg.keyboard.press('Enter')
            pg.wait_for_timeout(800)
            L = R.ev(LAYOUT_JS)
            if L['land']:
                o = R.ev("""() => { const c = document.querySelector('[data-start-run-controls]'), f = document.querySelector('.start-run .opts');
                  const r = c.getBoundingClientRect(), q = f.getBoundingClientRect(); return { ctl: [r.left, r.top, r.right, r.bottom].map(Math.round), opts: [q.left, q.top, q.right, q.bottom].map(Math.round),
                  overX: c.scrollWidth - c.clientWidth }; }""")
                R.check('200 % text run: controls row above the answers, no overflow', o['ctl'][3] <= o['opts'][1] + 1 and o['overX'] <= 1, o)
            check_close(R, f'{kind} run')
            R.shot('overlay_run')
        R.check('no console errors', not errors, errors[:5])
        ctx.close()
        recs.append(rec)
    return recs


def test_nojs(br, bname, status, args, shots):
    recs = []
    for page in ['join', 'member-journey']:
        for vp in [(390, 844), (1280, 800)]:
            rec = {'browser': bname, 'viewport': vp_name(vp), 'page': page, 'status': status, 'extra': 'no-js', 'checks': [], 'shots': []}
            ctx = br.new_context(viewport={'width': vp[0], 'height': vp[1]}, java_script_enabled=False)
            ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(args.base) else r.abort())
            pg = ctx.new_page()
            R = Run(ctx, pg, rec, shots, f'{status}__nojs-{page}__{bname}__{vp_name(vp)}')
            pg.goto(f'{args.base}/{page}', wait_until='load', timeout=120000)
            # JS is off: evaluate still works in Playwright (it runs in an isolated world), page scripts do not
            d = pg.evaluate("""() => { const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
              return { visibleOpeners: [...document.querySelectorAll('[data-start-run-open]')].filter(vis).map(e => ({ tag: e.tagName, href: e.getAttribute('href'), text: e.textContent.trim() })),
                fallback: [...document.querySelectorAll('.launcher .text-action')].filter(vis).map(a => ({ href: a.getAttribute('href'), text: a.textContent.trim() })),
                overlayVisible: [...document.querySelectorAll('[data-start-run-overlay]')].some(vis), launcher: !!document.querySelector('.launcher') }; }""")
            rec['data'] = d
            broken = [o for o in d['visibleOpeners'] if o['tag'] == 'BUTTON']
            R.check('no-JS: no visible Play button (it would do nothing)', not broken, d)
            R.check('no-JS: overlay not visible', not d['overlayVisible'], d)
            if page == 'join':
                panels = pg.evaluate("() => [...document.querySelectorAll('[data-gate-panel]')].filter(p => p.getClientRects().length > 0).length")
                R.check('no-JS /join: all five department panels visible', panels == 5, panels)
                if status == 'open':
                    R.check('no-JS /join open: "Apply now" is a plain link to the form', any(o['tag'] == 'A' and o['href'] == APPLY_URL for o in d['visibleOpeners']), d)
            else:
                exp = APPLY_URL if status == 'open' else '#newsletter'
                R.check(f'no-JS: launcher text and fallback link ({exp}) visible', d['launcher'] and any(f['href'] == exp for f in d['fallback']), d)
            sel = '.launcher' if d['launcher'] else '#departments' if page == 'join' else 'a[data-start-run-open]'
            pg.locator(sel).first.scroll_into_view_if_needed()
            R.shot('fallback')
            ctx.close()
            recs.append(rec)
    return recs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--status', required=True, choices=['closed', 'open'])
    ap.add_argument('--base', default='http://127.0.0.1:4341')
    ap.add_argument('--browsers', default='chromium,webkit')
    ap.add_argument('--vps', default='all')
    ap.add_argument('--pages', default='join,member-journey')
    ap.add_argument('--out', default='e2e-out')
    ap.add_argument('--extras', action='store_true')
    ap.add_argument('--nojs', action='store_true')
    ap.add_argument('--no-main', action='store_true', help='only --extras / --nojs')
    ap.add_argument('--embed-file', default=None, help='bundle.mjs --embed output: report its raw and gzip size')
    a = ap.parse_args()
    vps = VIEWPORTS if a.vps == 'all' else [parse_vp(v) for v in a.vps.split(',')]
    out = pathlib.Path(a.out)
    shots = out / 'shots'
    shots.mkdir(parents=True, exist_ok=True)
    rep = {'status': a.status, 'base': a.base, 'runs': []}
    if a.embed_file:
        import gzip
        raw = pathlib.Path(a.embed_file).read_bytes()
        rep['chunk'] = {'file': a.embed_file, 'bytes': len(raw), 'gzip': len(gzip.compress(raw, 9))}
        print('game chunk', rep['chunk'])
    with sync_playwright() as p:
        for b in a.browsers.split(','):
            br = launch(p, b)
            if not a.no_main:
                for vp in vps:
                    for page in a.pages.split(','):
                        t0 = time.time()
                        try:
                            r = test_page(br, b, vp, page, a.status, a, shots, rep)
                        except Exception as e:
                            r = {'browser': b, 'viewport': vp_name(vp), 'page': page, 'status': a.status, 'checks': [{'name': 'runner finished', 'ok': False, 'info': repr(e)[:600]}], 'shots': []}
                            print(f'  FAIL [{a.status} {page} {b} {vp_name(vp)}] runner crashed: {repr(e)[:300]}')
                        r['seconds'] = round(time.time() - t0, 1)
                        rep['runs'].append(r)
                        nf = sum(1 for c in r['checks'] if not c['ok'])
                        print(f"{b} {vp_name(vp)} {page}: {len(r['checks'])} checks, {nf} failed, {r['seconds']} s, first frame {r.get('firstFrameMs')} ms")
                        write_json(out / 'report.json', rep)
            if a.extras:
                try:
                    extra_runs = test_extras(br, b, a.status, a, shots)
                except Exception as e:
                    extra_runs = [{'browser': b, 'viewport': '-', 'page': 'join', 'status': a.status, 'extra': 'extras', 'checks': [{'name': 'extras runner finished', 'ok': False, 'info': repr(e)[:600]}], 'shots': []}]
                    print('  FAIL extras crashed', repr(e)[:300])
                for r in extra_runs:
                    rep['runs'].append(r)
                    print(f"{b} extra {r['extra']} {r['viewport']}: {sum(1 for c in r['checks'] if not c['ok'])} failed")
            if a.nojs:
                for r in test_nojs(br, b, a.status, a, shots):
                    rep['runs'].append(r)
                    print(f"{b} no-js {r['page']} {r['viewport']}: {sum(1 for c in r['checks'] if not c['ok'])} failed")
            br.close()
    tot = sum(len(r['checks']) for r in rep['runs'])
    fails = [{'run': f"{r['browser']} {r['viewport']} {r['page']} {r.get('extra', '')}".strip(), 'check': c['name'], 'info': c['info']} for r in rep['runs'] for c in r['checks'] if not c['ok']]
    rep['summary'] = {'checks': tot, 'failed': len(fails)}
    rep['failures'] = fails
    write_json(out / 'report.json', rep)
    print(json.dumps(rep['summary']))
    names = {}
    for f in fails:
        names.setdefault(f['check'], []).append(f['run'])
    for n, runs in names.items():
        print(f'FAILED {len(runs)}x: {n} :: {runs[:6]}')


if __name__ == '__main__':
    main()
