# START Run verification, 2026-12-02

## Phase 2: the merged integration (`leander/start-run` at `ee41a09`)

This phase covers the game with every visual change, plus the website overlay and launchers on /join and /member-journey.

The tests ran against a dev server for this worktree with two browsers:
- **Browsers:** Chromium and WebKit 26.
- **Viewports:** 320×640, 390×844, 844×390, 768×1024, 1024×768, 1180×820, 1280×800, 1440×900 and 1920×1080.
- **Application status:** closed (committed) and open. For the open run the flag was flipped locally and restored afterwards; `git diff src` is empty.

Rerun everything with the commands in [`scripts/start-run/qa/README.md`](../../../scripts/start-run/qa/README.md). The numbers are in [`checks.json`](checks.json) under `phase2`, and per-check totals are in [`e2e/e2e-summary.json`](e2e/e2e-summary.json).

### Results

| Area | Result |
|---|---|
| Game pixels vs. the original kit | Masks: speedometer, title band with badge, title card, and the player-vehicle box measured per frame (driver, co-driver, plate). The same 64 images differ outside the masks as in phase 1: copy, TIEBREAK, the shortened final stretch and the Feld finale. **The visual changes add no difference outside their masks.** See [in-mask diff](p2-diff-run-11-cycle-in-masks.jpg) and [outside-mask diff](p2-diff-run-11-cycle-outside-masks.jpg). The [seeded run](p2-game-run-11-cycle.jpg) shows the badge, speedometer, BERLIN plate and outfits. |
| Scoring parity | 2,500 of 2,500 logic runs and 100 of 100 driven runs identical to the original. |
| Skip to conclusion | 1,500 of 1,500 checks pass, and 20 of 20 driven skips reach the Tor. |
| Timing | Last scenery 17.2 s → 6.4 s; Unter den Linden approach −15.6 %; everything earlier is unchanged. |
| Embed module (blank host page) | 288 of 288 checks pass (Chromium + WebKit). |
| Website E2E (114 runs) | 8,019 of 8,192 checks pass. All 173 failures fall into the four issues below. |
| Performance | The game chunk is not requested before opening. Embed module: 1.34 MB raw, 294 KB gzip. First frame after Play (local dev): median 228 ms in Chromium, 304 ms in WebKit. |

### Issues found (the product code was not changed)

1. **Drive again keeps the result state of the overlay.** After "Drive again", `data-result` stays on the dialog. The top bar then shows only Close for the whole next run, so Skip game or Skip to application is gone. Focus also falls to `<body>`.
   - **Seen in:** all 80 runs (every page, viewport, browser and status).
   - **Screenshot:** [bug-drive-again-bar-close-only-1280x800.png](e2e/bug-drive-again-bar-close-only-1280x800.png).
   - **Cause:** `onResult` sets `overlay.dataset.result`, and only `close()` clears it.
2. **"Skip to conclusion" is clipped on the smallest phone in landscape (640×320).** The button sticks out of the sign on the left ("o conclusion"). At that point the game picture is only 160 px wide.
   - **Seen in:** Chromium + WebKit, both pages and both statuses.
   - **Screenshot:** [bug-skip-button-clipped-640x320.png](e2e/bug-skip-button-clipped-640x320.png).
3. **At 200 % text the overlay bar overlaps itself.** "START RUN" runs under Close on the phone-portrait rotate screen (390×844). While applications are open, it also runs under "Skip to application" at 844×390.
   - **Screenshot:** [bug-bar-overlap-text200-390x844.png](e2e/bug-bar-overlap-text200-390x844.png).
4. **Dev server only:** a few aborted Vite dependency and image requests in one run. This is not a product issue.

### Doubts and deviations from the approved sketches (for review, not failures)

- **Sketch 12, launchers.** The feature card shows a stylised badge with a play icon instead of a game frame, and the compact `/join` card has no thumbnail.
- **Sketch 10, result.**
  - The closed result has no "Applications are closed…" note above the CTA; the note appears only in the detail sheet.
  - The detail sheet keeps the game's own layout (placeholders, "Why this gate", departments in a fixed order) rather than the ranked 1–5 list.
  - At or below 1280×800 the podium shows the figures at 1× with bubbles clamped to two lines.
- **Sketches 02 and 11, phone landscape.**
  - Skip and Close sit in a full-width top bar, not at the top of the answer column.
  - At 844×390 the "Skip to conclusion" button takes its own row and shrinks the game picture.
- **Apply link inconsistency (applications open).** The result "Apply now ↗" opens the form in a new tab (`target=_blank`), while "Skip to application" navigates the same tab.
- **Pixel font on page load.** Its latin subset (12.5 KB) loads with the page, because the launchers and the overlay bar use `--font-pixel`. It does not wait for the game to open.
- **Tiebreak on the site.** The seeded website runs never reached a tiebreak. It is covered by the standalone frames (seed 11) and the parity runs.

### Images

- `e2e/<browser>__<status>__<page>__<state>.jpg`: one contact sheet per state, with all 9 viewports side by side.
  - **States:** launcher, start, crossroad 1, crossroad 4 with skip, result, detail sheet (top and end), rotate screen, after the newsletter CTA, after Skip game, the extras (reduced motion, forced colours, 200 % text) and no-JS.
  - **Phone viewports:** these are named by their portrait size, but every state after "rotate" is shown in landscape.
- `p2-*.jpg`: the game evidence for phase 2.

## Phase 1 (`9494951`)

This phase checks the independent QA harness and the baseline against the integration state `leander/start-run` at `9494951`. That state includes the docx texts, the CROSSROAD/TIEBREAK naming, the skip-to-conclusion logic (no button yet) and the shorter final stretch. The website overlay and the visual game changes are not merged yet.

The tools are in [`scripts/start-run/qa`](../../../scripts/start-run/qa/README.md), and the numbers are in [`checks.json`](checks.json). Full-size captures and per-image reports stay outside the repository; they are rebuilt with `capture.py` and `compare.py`.

## Method

- **Baseline:** the untouched kit build `START-Run_player-v1.4_kit/dist/start-run-player-offline.html`.
- **Candidate:** `bundle.mjs --offline` and `--embed`, built from this branch.
- **Deterministic stepping:** both builds run in Chromium with `__K4.TEST.manual = true`. The director is stepped in frames of exactly 1/60 s, so identical input gives identical pixels.
- **Masks** cover the regions allowed to change: the tachometer box, the title band on the attract screen, the stage title card, and the player vehicle. The vehicle box is measured per frame, not guessed. Everything outside the masks must match exactly or be explained.

## Results

| Check | Result |
|---|---|
| 117 scene renders (every scenery drive + stop line, crossroad signs, tiebreak, title, 5 gates) | 113 identical; the title differs only in its band. The tiebreak sign header changed (intended), and the Tempelhofer Feld finale changed (see below). |
| 125 seeded run frames (seeds 11 and 7, three answer patterns, incl. a tiebreak) | Every frame up to and including crossroad 5 and the tiebreak is identical outside the masks, apart from the tiebreak sign text. All 39 differing frames belong to the shortened last scenery, the shortened Unter den Linden approach, or time-dependent fireworks at the Tor. |
| 22 player screens at 844×390 and 390×844 | All differ through the new copy, as intended; layout and canvas are otherwise unchanged ([landscape](diff-ui-844x390-1.jpg), [portrait](diff-ui-390x844-1.jpg)). |
| Scoring parity, 500 seeds × 5 answer patterns | 2,500/2,500 identical in gate, co-driver, tie handling, tiebreaks, sceneries, vehicles, offered exits and scores; 100/100 identical when driven frame by frame. Rank-1 shares are 19.5–20.8 %, all 20 pairs are reached, and 27.6 % of runs have a tiebreak. |
| Skip to conclusion (1,500 checks) | Refused at crossroad 3. At crossroads 4 and 5, the result always equals an independent re-implementation of the ranking rule (163 of them were tied and settled by the rule). No tiebreak and no extra street are added, and 20/20 driven skips reach the Tor ([frames](candidate-skip-at-crossroad-4.jpg)). |
| Final-stretch timing (60 driven runs) | Last scenery 17.2 s → **6.4 s**; Unter den Linden approach 15.6 s → **13.2 s (−15.6 %)**; gate distance 287 → 244 segments (×0.85). Every stage before is unchanged (60/60), and the whole run is 13.2 s shorter. |
| Embed module in a blank host page, Chromium + WebKit × 1280×800, 844×390, 390×844 | 288/288 checks pass. They cover the keyboard, Esc order, pause/resume/restart/destroy/remount, the options and callbacks, scoped CSS, host html/body and styles untouched, the font from `/fonts/`, and console errors (none). |

## Observations to review

- **Tempelhofer Feld finale.** `TIMING.finScale` also shortens it (`scn_feld_finale`, about 3,000 px differ). The player build never drives that finale, so nobody sees it. It shows up only in `renderScene`.
- **Speed cut after a skip.** The skip cuts from the stop line (0 km/h) to the start of Unter den Linden at 81 km/h in a single frame. This is the existing `dirLoad('cruise')` behaviour. It may matter once the tachometer needle shows it.
- **Fireworks at the result.** The car reaches the Tor 13.2 s earlier, so the fireworks and camera phase at the gate differ by a few hundred scattered pixels. This is not a rendering change.

## Images

- [baseline-scenes.jpg](baseline-scenes.jpg) and [baseline-run-11-cycle.jpg](baseline-run-11-cycle.jpg): the reference captures of the original.
- [diff-run-11-cycle-1.jpg](diff-run-11-cycle-1.jpg), [-2](diff-run-11-cycle-2.jpg) and [-3](diff-run-11-cycle-3.jpg): before | after | diff for every differing frame of the seed-11 run.
- [diff-scenes.jpg](diff-scenes.jpg), [diff-ui-844x390-1.jpg](diff-ui-844x390-1.jpg), [-2](diff-ui-844x390-2.jpg), [diff-ui-390x844-1.jpg](diff-ui-390x844-1.jpg) and [-2](diff-ui-390x844-2.jpg).
- [candidate-skip-at-crossroad-4.jpg](candidate-skip-at-crossroad-4.jpg).

## Not covered yet

- The website overlay, launchers, rotate warning and page wiring (phase 2: 9 viewports, Chromium + WebKit, applications open and closed).
- The visual changes still on other branches: tachometer, number plate, title badge, drivers and outfits, driver lift, result characters.
- The skip button UI.
- A real iPhone.
