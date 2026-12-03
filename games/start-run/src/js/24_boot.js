// boot: test hooks, main loop, first game (shared by the full build and the player build)
let lastTs = 0; const TEST = { manual: false };
// test hook: advance the director deterministically (frames of dt seconds) and paint
function step(dt, n) { for (let i = 0; i < (n || 1); i++) dirUpdate(dt); paint(); plateVisibility(); return { vz: DIR.vz, v: DIR.v, vehX: DIR.vehX, camX: DIR.camX, di: DIR.di }; }
function loop(ts) {
  RUN.raf = 0; if (RUN.dead || RUN.halted) return;   // only the embed sets these (pause / destroy)
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0; lastTs = ts;
  const anim = settings.motion && !UI.paused && !TEST.manual;
  if (anim) { if (settings.view === 'drive') dirUpdate(dt * settings.speed); else UI.mapT += dt; }
  if (anim || UI.dirty) { paint(); UI.dirty = false; plateVisibility(); }
  RUN.raf = requestAnimationFrame(loop);
}
const K4 = { get G() { return G; }, TEST, mergeRegions, obstacleSpan, UI, spriteOf, applyExitCurve, regionsAt, curveCap, SIG_T, step, paint, dirUpdate, settings, pickLane, isSpecialSet, laneC, branchC, CLS, REFD, CREDITS, latTarget, brakeV, BRK, isAnimated, playerZ, chU, regionsAt, stageVeh, dirSync, restore, simulate, sceneKeys, renderScene, choose, balanceOf, COMPACT, FULL, DIR, UI, startRun, setView, reveal, teleport, usageScan, V5SCN, v5Pick, v5Keys, refRaw, olyRingsCanvas, TOR, W, H, renderDrive, renderMap, buildTrack, sceneMeta, SETS, SCN, pickDests, initBags, driveView, VEHCFG, VSHR, FORK, DUEL, TIMING, TUNE, skipToConclusion, canSkipToConclusion };
window.__K4 = K4;
if (PLAYER) playerBoot(); else { newGame(settings.seed); RUN.raf = requestAnimationFrame(loop); }
// embedded: the handle createStartRun() returns to the site
const START_RUN_API = EMBED ? {
  // halts the main loop (the canvas keeps its last frame); keys other than Esc are ignored meanwhile
  pause() { if (RUN.dead || RUN.halted) return; RUN.halted = true; if (RUN.raf) cancelAnimationFrame(RUN.raf); RUN.raf = 0; },
  resume() { if (RUN.dead || !RUN.halted) return; RUN.halted = false; lastTs = 0; UI.dirty = true; RUN.raf = requestAnimationFrame(loop); },
  get paused() { return RUN.halted; },
  restart() { if (RUN.dead) return; closeSheet(true); restartRandom(); },
  fit() { if (!RUN.dead) playerFit(); },
  destroy() {
    if (RUN.dead) return; RUN.dead = true;
    EMBED_AC.abort(); if (RUN.raf) cancelAnimationFrame(RUN.raf); RUN.raf = 0; clearTimeout(toastT);
    if (window.__K4 === K4) delete window.__K4;
    if (typeof placeControls === 'function') placeControls(false);   // the site's controls go back before the markup is cleared
    EMBED.root.replaceChildren(); EMBED.root.classList.remove('start-run', 'port');
  },
} : undefined;
