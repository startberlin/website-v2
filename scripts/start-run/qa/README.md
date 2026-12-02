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
| `parity.py <cand.html> [-n 500] [--patterns first,last,cycle,alt,rand] [--drive 20]` | Behaviour parity on the same seeds and answer patterns. Logic runs go through `startRun`/`choose`, and N driven runs per pattern go frame by frame through the director. It compares gate, co-driver, how the tie was settled, the tiebreak count, every stage (scenery, vehicle, chosen exit), the destinations offered, answers, scores and order. It also checks the skip to conclusion against an independent ranking, at crossroads 3 (must be refused), 4 and 5, and drives skipped runs to the Tor. |
| `timing.py <cand.html> [-n 30] [--when stop\|ann]` | Stage durations of driven runs, on both builds and as a ratio: the last scenery, the finale approach (finale start to the gate), finale start to the halt, everything before (must be equal) and the total. |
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
$PY $Q/timing.py $S/cand-offline.html --out $S/timing.json
$PY $Q/embed_smoke.py $S/cand-embed.mjs --out $S/embed/report.json
```

(Run each line as its own command. The variables are only shorthand here.)

## Phase 2 (website E2E)

`k4lib.VIEWPORTS` holds the agreed matrix (320×640, 390×844, 844×390, 768×1024, 1024×768, 1180×820, 1280×800, 1440×900, 1920×1080), and `k4lib.BROWSERS` is chromium and webkit. Once the overlay mounts the game, `DRIVER_JS` can be injected into any page with `window.__K4`, so the deterministic driver works unchanged on the website.
