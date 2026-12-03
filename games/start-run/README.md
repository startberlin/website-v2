# START Run · player v1.4 kit

Everything needed to run, port, adapt, embed or rebuild **START Run**, the department-matching night drive for START Berlin. This kit is built from the published **player build v1.4** (23 Oct 2026), which runs on the same engine as team build v5.4.

**The source files in `src/` rebuild the published file byte for byte.** Running `python3 tools/build.py --check` prints `OK` for both builds.

## Quick start

| I want to … | Do this |
|---|---|
| Play it | Open `dist/start-run-player-offline.html` in any browser. It needs no server and no network; everything, including the pixel font, is inside the file. |
| See the published file | `dist/start-run-player.html` is identical to the published v1.4 page. It loads the font from Google Fonts. |
| Test and tune | `dist/start-run-team.html` is the internal review build, with god mode (`G`), simulator, scene gallery and credits. |
| Change something and rebuild | Edit `src/`, then run `python3 tools/build.py` (add `--offline` or `--team` as needed). Python 3 only, no dependencies. |
| Re-export data, sprites and screenshots after a change | `pip install playwright pillow`, then `python3 tools/export_assets.py` and `python3 tools/build.py --offline && python3 tools/screenshots.py` |

## What's in the kit

| Folder | Content |
|---|---|
| `dist/` | Ready-to-use builds: player (as published), player offline (font inlined), team (review build with god mode) |
| `src/` | The source. `head_player.html` / `head_team.html` hold the CSS and DOM; `js/01…24_*.js` are the modules, concatenated in name order into one IIFE; `shell_*.html` is the document frame. |
| `tools/` | `build.py` (build and check), `export_assets.py` (data + sprites), `screenshots.py` (reference pictures) |
| `data/` | The game data as JSON (see below) |
| `assets/traced/` | All **304 traced sprites** as PNG frame strips, plus **45 `@night`** variants that carry their own night palette |
| `assets/procedural/` | All **255 code-drawn sprites** (generic street furniture, facades, people, signs), rendered by the game's own drawing code |
| `assets/*_manifest.json`, `assets/contact_*.png` | Sprite metadata and contact sheets for browsing |
| `screens/ui/` | The player screens on a landscape phone (844×390) and in portrait, at 2×: start, fork at the stop line, lane change, finale, result, result detail |
| `screens/scenes/` | **Every scenery as the game renders it** (240×135 shown at 4×), mid-stage and at the stop line, plus the Brandenburger Tor for each of the five gates |
| `fonts/` | Press Start 2P (latin and latin-ext WOFF2) with its SIL Open Font Licence, for self-hosting |
| `reference/` | The two published files (player v1.4, team v5.4), used by `build.py --check` |
| `docs/` | `START-Run_development-history.md` (full technical description in §5, all decisions, open points), `START-Run_game-texts.md` (every START/matching text), `CREDITS.md` (all 411 image sources) |

## How the game works

1. You start at the Oberbaumbrücke.
2. At each **fork**, an in-world sign poses a club situation. The 3–4 exits are the answers.
3. Each answer adds weights to the five departments (EV, GR, OD, PE, PA): +2 to the main department, sometimes +1 to a second one, usually −1 to one it leaves waiting.
4. The run has **5 forks by default** (8 in the full run), plus up to **2 bonus forks** if departments are tied.
5. You finish at the **Brandenburger Tor**. Its five passages are the five department gates. You drive through the passage of your rank-1 department; your rank-2 department rides along as **co-driver**.

The road stages progress only. **The score decides the gate, not where you drive.**

Each exit leads to a scenery from the pool of that answer's +2 department. Sceneries never repeat within a run, and every run has 1–2 "special tracks" with another vehicle or track type (U-Bahn viaduct, canal, cable car, rooftop, runway …).

The full technical description, with every constant and the reasoning behind it, is in `docs/START-Run_development-history.md` §5.

## Code map (`src/js/`)

| File | What it holds |
|---|---|
| `01_departments.js` | `DEPTS`: names, colours, gate labels, short blurbs; palette `C` |
| `01b_tasks.js` | `TASKS`: the task cards on the result sheet (own and shared with the co-driver), `taskCards()` |
| `02_forks_questions.js` | **The questions.** `FORKS` (sign, title, text, answers with `lab`, `t` and weights `w`), `COMPACT` (5 forks), `FULL` (8), `DUEL` (bonus-fork situations), `balanceOf()` |
| `03_pixel_api.js` | Pixel drawing API (`makeG`: rectangles, pixels, 3×5 font, sprites), characters |
| `04_engine_helpers_scoring.js` | Seeded RNG, shuffle, **scoring**: `ranking()`, `tieInfo()`, `applyW()` |
| `05`–`07` | Code-drawn sprites (`SDEF`); generic Berlin furniture and buildings; v3 catalogue pieces; `drawVehicle` |
| `08_ref_sprites_data.js` | `REFD`, the traced sprite library (run-length encoded), and `CREDITS` |
| `09_v5_scene_tables.js` | `V5SCN`: per-scene asset roles and keep/remove decisions; `V5SUB`: substitutions |
| `10_sceneries.js` | `SCN`: the 51 sceneries (pool, role, family, time, season, palette …); `RS`: render spec per scenery |
| `11_core.js` | Units, speeds (`VC`, `VMULT`), eye heights, track classes (`CLS`), sign styles, scenery sets |
| `12_track.js` | Stage builder: timing (`TIMING`, `TUNE`), fork geometry, road widening, clear corridor, walls, set pieces, signs, seams, sky |
| `13_world_map.js` | Pixel world map (team build's map view) |
| `14_renderer.js` | Pseudo-3D renderer: projection, ground planes, transitions, items, sign textures, player vehicle |
| `15_finale_tor.js` | The Brandenburger Tor finale (`TOR` measurements, passages, Pariser Platz) |
| `16_v5_dress.js` | Places every traced asset in its scene by role; `usageScan()` |
| `17_state_settings.js` | `settings` (`mode: 'compact'` or `'full'`), game state, `startRun`, `choose`, route and destination picking |
| `18_director.js` | Driving: braking profile, lane changes with indicator and shoulder check, lock, `curveCap`, safety |
| `19_ui_render.js` | Team-build HTML UI, `announce()` (screen reader) |
| `20_godmode.js` | God mode: scene gallery, state, log, simulator, settings, credits (team build) |
| `21_tuning.js` | The temporary speed and scene-length sliders |
| `22_wiring.js` | Keyboard and button wiring (keys 1–4, arrows, Enter, Esc …) |
| `23_player.js` | **Player build UI**: question sign, lane buttons, result podium and detail sheet, `playerFit()` layout |
| `24_boot.js` | Main loop, test hook `window.__K4`, start (`PLAYER = !!document.getElementById('player')`) |

## Changing the content

- **Questions, answers and weights:** edit `FORKS`, `COMPACT`, `FULL` and `DUEL` in `02_forks_questions.js`.
  - `lab` is the label on the in-game exit board. Keep it at **8 characters or fewer**.
  - Keep the weights balanced: every department gets the same number of +2, +1 and −1 across a run. `balanceOf()` checks this, and the team build shows the result in god mode under Settings.
  - After a change, open the team build and run **god mode → Simulate** (1,000+ runs, compact and full). Check that every department is rank 1 in roughly 20 % of runs and that all 20 rank-1/rank-2 pairs occur.
- **Departments:** names, colours and the labels on the Tor passages are in `01_departments.js`.
- **Task cards:** the 10 own tasks (`TASKS.own[dept]`) and 40 shared tasks (`TASKS.pair['GATE>CODRIVER']`, the gate leads) are in `01b_tasks.js`. One sentence each, at most 16 words; `scripts/start-run/check.mjs` checks that every result has its four cards.
- **Result texts:** the 20 description variants are still **placeholders**. Look for `Description variant for` in `23_player.js` (player) and `19_ui_render.js` (team).
- **Every other text:** button labels, screen-reader texts and so on are listed with their locations in `docs/START-Run_game-texts.md`.
- **Run length:** the player build always plays 5 forks. To use 8, set `mode: 'full'` in `settings` (`17_state_settings.js`). For a switch at runtime, for example `?run=full` for the Member Journey page, read the URL in `24_boot.js` before the first game starts.
- **Temporary tuning sliders:** delete the ⚙ button (`#tuneBtn`) in `head_player.html` and the slider panel is gone. To fix chosen values as defaults, change `TUNE = { speed: 1, length: 1 }` in `12_track.js` (for example `speed: 0.9`).

## Embedding in the website

**Simplest: an iframe.** The page is self-contained. It fills its own viewport and fits the game, sign and buttons to it; landscape phones come first.

```html
<iframe src="/games/start-run-player.html" title="START Run – find your department"
        style="display:block;width:100%;height:100svh;border:0" loading="lazy" allow="fullscreen"></iframe>
<a href="https://apply.start-berlin.com">Apply directly</a>  <!-- R05: applying must work without the game -->
```

**Native, for example an Astro component.** Take the markup inside `head_player.html` (the `#player` element and its children) and its CSS, and load the concatenated `js/` modules as one script. Watch for these points:

- **Element IDs.** The script expects `#player, #frame, #q, #tuneBtn, #qKick, #qTitle, #qText, #screen, #scene, #tunePanel, #sheet, #pad, #options, #live, #toast`.
- **Page-wide CSS.** The CSS sets `html, body { height: 100%; overflow: hidden }` and global `:root` tokens. Scope these to the component, or keep the iframe.
- **Global listeners.** Keyboard (`document`), `resize`, `visualViewport` and `orientationchange` (`window`) are attached globally. In-page, limit the keys to the game area.
- **Browser storage.** `localStorage` keys are `k4.tune` (sliders) and `k4.view`.
- **Links.** The external link is `https://apply.start-berlin.com`.
- **Font.** Self-host **Press Start 2P** from `fonts/`, as the repo forbids bundled web fonts (R11), or replace it with the site's pixel font. `build.py --offline` shows how to inline it.
- **Colour tokens.** Department colours (Okabe-Ito on navy) are in `01_departments.js`. Map them to the site tokens (R16).
- **Still to settle:** a pause control (R10; the player build has none, by design), browser-back behaviour, and the hand-off to the Member Journey (R07).

## Rebuilding the experience elsewhere (another engine or framework)

| You need | Where it is |
|---|---|
| Questions, weights, tie rule | `data/questions.json` (rules included) |
| Sceneries, pools, families, track classes, removed scenes | `data/sceneries.json` (`v5_decision: "remove"` = not driven) |
| Which traced asset goes where per scene | `data/scene_assets_v5.json` |
| Older per-scene render spec (sides, anchors, set pieces, skyline) | `data/render_spec_v3.json` |
| Timing, speeds, vehicle sizes, eye heights, lane-change times, track widths, sign sizes, Tor measurements | `data/constants.json` |
| Sprites | `assets/traced/*.png` and `assets/procedural/*.png`. Frames sit side by side; frame width is in the manifests. |
| Sprite scale | `metres_per_px` in `traced_manifest.json`. Conventions: player vehicles 25 px per metre of width; roadside 4 px/m (2 px/m for buildings over 40 m); "Hi" close-ups 8 px/m; skyline 0.18 px/m. |
| Which sprites v5 actually uses | `used_in_v5` in `traced_manifest.json`. 290 of 304 keys are placed; the rest are reserve or level-of-detail twins. Nothing is ever deleted. |
| How it should look | `screens/scenes/` (every scenery), `screens/ui/` (every player screen) |
| How it should behave | `docs/START-Run_development-history.md` §5: braking profile, no preselection, lock under the portal, scene length by time (≈17 s per scene; 90 km/h since website v1.5, 95 km/h before), clear corridor, sign clearance rules |

## Licences and credits (read before publishing)

- **Code.** Written for START Berlin in this project. No licence file is included; choose one before publishing the source.
- **Traced sprites.** Redrawn by hand from **411 Wikimedia Commons / Wikipedia images**, listed in `docs/CREDITS.md` and `data/credits.json`.
  - Most are **CC BY-SA** (278). Share-alike may apply to the derived sprites, so the **attribution has to be shown wherever the game is published.**
  - **The player build has no credits screen.** Only the team build shows them (god mode → Credits). Add a credits link or page before going public.
  - Entries that need a check:
    - 9 carry only the generic "Attribution";
    - 9 point to a working file (`see ref/landmarks_credits.json`) that no longer exists, so look them up via their Commons URL;
    - 13 have no named author.
- **Allowed by design.** The BVG "Urban Jungle" seat pattern is used with permission. No logos, operator names, Olympic rings or real murals are drawn; the content is kept apolitical.
- **Font.** Press Start 2P, SIL Open Font Licence 1.1 (`fonts/OFL-LICENSE.txt`), from the `@fontsource/press-start-2p` 5.3.0 package.

## Known open points

See `docs/START-Run_development-history.md` §9. In short:

- The two temporary sliders still need final values.
- The content is placeholder.
- The licence review is outstanding.
- The website integration items above are not done.
- The player build has not been checked on a real iPhone.
