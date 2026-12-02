// test hooks for the v1.5 visuals (window.__K4): crew.state fixes the driver's outfit state for renderScene(), crewPick(seed)
// shows a run's driver, co-driver and item choices, CREW_CAST lists the drivers
Object.assign(K4, { crew: CREW_TEST, crewPick, CREW_CAST });
// signLog: set on = true, paint, read rows (reference vs geometric size of every sign face, and whether it was snapped to 2:1)
Object.assign(K4, { signLog: SIGN_LOG });
