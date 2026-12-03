// test hooks for the v1.5 visuals (window.__K4): crew.state fixes what the driver wears and the car shows for renderScene()
// ({ seed, cast, coCast, look: { head, neck, hand, jacket, patch, wrist }, sticker, livery, flag, ant }), crewPick(seed)
// shows a run's driver, co-driver and item choices, CREW_CAST lists the drivers, LOOK_SLOT maps answers to items
Object.assign(K4, { crew: CREW_TEST, crewPick, CREW_CAST, LOOK_SLOT, crewState, PLAYER_AT, STICKER, LIVERY, FLAG_ICON });
// signLog: set on = true, paint, read rows (reference vs geometric size of every sign face, and whether it was snapped to 2:1)
Object.assign(K4, { signLog: SIGN_LOG });
// early lane moves (an exit picked before the road splits): earlyX(track, lane) -> { side, x } or null; groundItem tells
// which items count as obstacles at ground level (with obstacleSpan)
Object.assign(K4, { earlyX, groundItem, VEH_HW });
