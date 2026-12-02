# START Run verification, 2026-12-02 (phase 1)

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
