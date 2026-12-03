# START Run QA tools

Independent checks that the integrated game still behaves and looks like the original kit (player v1.4), apart from the intended changes. They are Python Playwright + Pillow scripts and do not touch the game source.

They drive the game through its own test hook `window.__K4`. `k4lib.py` injects a small driver (`window.__QA`) that sets `__K4.TEST.manual = true` and steps the director in frames of exactly 1/60 s. This makes every frame and every number deterministic, independent of machine speed.

## Setup

```sh
/opt/homebrew/anaconda3/bin/python -m pip install playwright pillow numpy   # once, if missing
/opt/homebrew/anaconda3/bin/python -m playwright install chromium webkit      # once
```

Build the candidate from this checkout:

```sh
/opt/homebrew/opt/node@22/bin/node scripts/start-run/bundle.mjs --offline -o <scratch>/cand-offline.html
/opt/homebrew/opt/node@22/bin/node scripts/start-run/bundle.mjs --embed -o <scratch>/cand-embed.mjs
```

The baseline is always the untouched kit build `START-Run_player-v1.4_kit/dist/start-run-player-offline.html`. `k4lib.KIT_OFFLINE` finds it from a worktree as well.

## Tools

Run them with `/opt/homebrew/anaconda3/bin/python scripts/start-run/qa/<tool>.py …`. Each tool prints a summary, and `--out` writes the full JSON.

| Tool | What it does |
|---|---|
| `capture.py <build.html> <outdir> [--what scenes,run,ui] [--runs 11:cycle,…]` | Deterministic captures of one standalone build. **Scenes:** every `renderScene` key, with sceneries at tsec 4 and at the stop line, crossroad signs, the tiebreak, the title and the 5 gates. **Runs:** a seeded run at fixed frame counts, from the title through every stage entry, every crossroad stop line and lane change, the last scenery and the finale at 25/50/75/90 % of the gate distance, to the gate, the halt and the result. `seed:pattern:skipK` calls `skipToConclusion()` at crossroad K (candidate only). **UI:** the player screens at 844×390 and 390×844 (DPR 2, touch). `manifest.json` stores the game state of every frame and the player-vehicle box. |
| `compare.py <base_dir> <cand_dir> <out_dir> [--masks masks.json]` | Pixel diff of two capture dirs. It counts differing pixels in total, inside masks and outside masks, plus the bounding box outside. It also draws before / after / diff contact sheets: magenta means outside the masks, yellow inside. |
| `masks.json` | Regions allowed to change: tachometer (bottom right), title band (attract screen), title card (top right, frames named `*_tc`) and the player vehicle. The vehicle box is exact per run frame (the frame repainted with the vehicle moved off screen). For scenes it is approximate: the union of the pixels that change with lean, look, brake and indicators. The box is padded so a taller driver (+2 px) stays inside it. |
| `parity.py <cand.html> [-n 500] [--patterns first,last,cycle,alt,rand] [--drive 20] [--modes compact,full] [--orig kit.html\|none]` | Behaviour checks on fixed seeds and answer patterns. Since the December 2026 scenarios, answers, scores, results and destinations intentionally differ from the kit. Every logic run (`startRun`/`choose`, compact and full) is therefore replayed against an independent copy of the scenario weights in the script: crossroad order, labels offered, scores, strong answers, when a tiebreak must come and which two departments it offers, and gate and co-driver by an independent ranking. Against the kit it compares only what the scenarios leave unchanged: the seeded department order and the number of exits per crossroad. N driven runs per pattern go frame by frame through the director and must match the logic run. It also checks the skip to conclusion against the independent ranking, at crossroads 3 (must be refused), 4 and 5, and drives skipped runs to the Tor. |
| `balance.mjs` (Node) | Exhaustive balance of the crossroad set: every answer combination of the compact (1,024) and full (36,864) run, with the bonus crossroad's two exits at 1/2 each and the seeded order averaged over all 120 orders. Prints the weight balance, the share of runs with a bonus crossroad, the reachable gate and co-driver pairs and the rank-1 share per department. `check.mjs` asserts the same limits. |
| `timing.py <cand.html> [-n 30] [--when stop\|ann]` | Stage durations of driven runs, on both builds and as a ratio: the scene transitions (stop line to lock, lock to the next scenery, both), the last scenery, the finale approach (finale start to the gate), finale start to the halt, everything before and the total, plus the car's cruise speed in km/h. `--orig` takes any earlier build for a before/after comparison (website v1.5 timing: 88 km/h, transitions about 13 % quicker than at 95 km/h). |
| `indicator.py <build.html> [-n 40] [--whens stop,ann,early] [--skips 3,4]` | The turn signal against the real lateral motion, frame by frame through every crossroad, tiebreak and the Brandenburger Tor approach (all five passages, with and without tiebreak, after a skip to the conclusion; exits picked at the stop line, at the announcement and early). Fails on any frame where the indicator points away from the lane being driven to (`wrongSide`), the vehicle slides against it (`wrongMove`) or it is still on in the lane (`idleBlink`); `overshoot` is information only. |
| `embed_smoke.py <embed.mjs> [--browsers chromium,webkit] [--vps …]` | Mounts the embed module in a blank host page at `http://qa.test/`, served by routing; `/fonts/*` comes from `games/start-run/fonts`. It covers the handle (pause, resume, restart, destroy, remount), the keyboard (1–4, arrows, Enter, and Esc with and without the sheet), keys being ignored while paused, hidden or typing, the options (`onResult`, `onExit`, `applicationsOpen`, `resultCta`, `batchNote`), console errors, the host's html/body and element styles, and that every CSS rule is scoped to `.start-run`. |
| `sheets.py grid\|shrink` | Small images for committed evidence: a labelled grid of game frames, or a downscaled contact sheet. |

Answer patterns pick the exit for the k-th decision of a run: `first`, `last`, `cycle` (k mod n), `alt` ((seed+k) mod n) and `rand` (seeded mulberry32 per seed).

## Typical session

```sh
PY=/opt/homebrew/anaconda3/bin/python; Q=scripts/start-run/qa; S=<scratch>
$PY $Q/capture.py START-Run_player-v1.4_kit/dist/start-run-player-offline.html $S/base
$PY $Q/capture.py $S/cand-offline.html $S/cand
$PY $Q/compare.py $S/base $S/cand $S/cmp
$PY $Q/parity.py $S/cand-offline.html --out $S/parity.json
/opt/homebrew/opt/node@22/bin/node $Q/balance.mjs
$PY $Q/timing.py $S/cand-offline.html --out $S/timing.json
$PY $Q/embed_smoke.py $S/cand-embed.mjs --out $S/embed/report.json
```

(Run each line as its own command. The variables are only shorthand here.)

## Website end-to-end test (`e2e.py`)

This tests /join and /member-journey on a running dev server, across 9 viewports in Chromium and WebKit:
- **Viewports:** 320×640, 390×844, 844×390, 768×1024, 1024×768, 1180×820, 1280×800, 1440×900 and 1920×1080.
- **Inputs:** all input goes through the real keyboard and mouse; the game in between is stepped with `DRIVER_JS`.

What it checks:
- **Page and launcher.** The announcement bar text, the header "Apply Now" link, and the launcher or the hero Apply link.
- **Loading.** The game chunk and the pixel font are not requested before opening.
- **Opening.** The overlay opens as a dialog with focus inside, an inert background, scroll lock, no overflow and a history entry. It also records the time to the first frame.
- **Phones in portrait.** The rotate screen shows without the game; turning to landscape resumes.
- **Keyboard-only play.** A full run (1–4, arrows, Enter, including a tiebreak when one comes), and Skip to conclusion at crossroad 4.
- **Result.** Characters and bubbles, the CTA for the current status, the detail sheet and the Esc order, and Drive again.
- **Closing.** Close, Esc and browser Back, with focus and scroll restored.
- **Skips.** Skip game / Skip to application, from the bar and from the rotate screen. The form URL is stubbed and never loaded.
- **Sizes and errors.** All overlay controls are at least 44 px, with no console errors and no failed requests.
- **Extras:** reduced motion, forced colours (Chromium only) and 200 % text on the overlay bar (`--extras`), plus the no-JS fallback (`--nojs`).

```sh
# start the dev server for this checkout on port 4341 (it backgrounds itself; stop it with `astro.mjs dev stop --root <repo>`)
/opt/homebrew/opt/node@22/bin/node node_modules/astro/bin/astro.mjs dev --root <repo> --port 4341 --host 127.0.0.1
# applications closed (the committed state)
/opt/homebrew/anaconda3/bin/python scripts/start-run/qa/e2e.py --status closed --extras --nojs --out <scratch>/e2e-closed
# applications open: set `applicationsOpen = true` in src/data/applications.ts locally (never commit it), wait for the reload, then
/opt/homebrew/anaconda3/bin/python scripts/start-run/qa/e2e.py --status open --extras --nojs --out <scratch>/e2e-open
# then restore it: git checkout -- src/data/applications.ts
# contact sheets per status / page / state
/opt/homebrew/anaconda3/bin/python scripts/start-run/qa/sheets.py shots <scratch>/e2e-closed/shots <scratch>/e2e-sheets
```

Options:
- `--browsers chromium,webkit`
- `--vps 390x844,1280x800` (default: all 9)
- `--pages join,member-journey`
- `--embed-file <bundle --embed output>`: also report the chunk's raw and gzip size

Screenshots are named `<status>__<page>__<browser>__<viewport>__<state>.png`. On phones the viewport name stays the portrait size, but every state after `rotate` is taken in landscape.

Things to know:
- **Seeded randomness.** `Math.random` is seeded in the page, so "Drive again" gives the same runs every time.
- **Fullscreen.** `requestFullscreen` is recorded, not executed: a headless browser cannot resize a fullscreen window.
- **Dev toolbar.** The Astro dev toolbar is hidden in screenshots.
