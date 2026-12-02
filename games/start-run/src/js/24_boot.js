// boot: test hooks, main loop, first game (shared by the full build and the player build)
let lastTs = 0; const TEST = { manual: false };
// test hook: advance the director deterministically (frames of dt seconds) and paint
function step(dt, n) { for (let i = 0; i < (n || 1); i++) dirUpdate(dt); paint(); plateVisibility(); return { vz: DIR.vz, v: DIR.v, vehX: DIR.vehX, camX: DIR.camX, di: DIR.di }; }
function loop(ts) {
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0; lastTs = ts;
  const anim = settings.motion && !UI.paused && !TEST.manual;
  if (anim) { if (settings.view === 'drive') dirUpdate(dt * settings.speed); else UI.mapT += dt; }
  if (anim || UI.dirty) { paint(); UI.dirty = false; plateVisibility(); }
  requestAnimationFrame(loop);
}
window.__K4 = { get G() { return G; }, TEST, mergeRegions, obstacleSpan, UI, spriteOf, applyExitCurve, regionsAt, curveCap, SIG_T, step, paint, dirUpdate, settings, pickLane, isSpecialSet, laneC, branchC, CLS, REFD, CREDITS, latTarget, brakeV, BRK, isAnimated, playerZ, chU, regionsAt, stageVeh, dirSync, restore, simulate, sceneKeys, renderScene, choose, balanceOf, COMPACT, FULL, DIR, UI, startRun, setView, reveal, teleport, usageScan, V5SCN, v5Pick, v5Keys, refRaw, TOR, W, H, renderDrive, renderMap, buildTrack, sceneMeta, SETS, SCN, pickDests, initBags, driveView, VEHCFG, VSHR, FORK, DUEL, TIMING, TUNE, skipToConclusion, canSkipToConclusion };
if (PLAYER) playerBoot(); else { newGame(settings.seed); requestAnimationFrame(loop); }
