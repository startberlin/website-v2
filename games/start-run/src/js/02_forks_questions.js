// ------------------------------------------------------------------
// The forks (questions). Each answer: lab = sign label (max 8 chars), t = full text, w = weights, to = next scenery.
// v3: answers have no fixed destination any more; each lane gets a scenery from the pool of its +2 department (phase 8).
// Balance: compact (5 forks x 4 lanes): every department is +2 four times, +1 twice (total +10) and -1 four times.
// Full adds 3 forks (3+4+3 lanes): +2 twice, +1 once and -1 twice more each (total +15 / -6). Verified in code below.
// The -1 goes to a department the answer leaves waiting; it spreads the scores so fewer runs end in a tie.
// ------------------------------------------------------------------
const FORKS = [
  { id: 'talk', sign: 'FOUNDER TALK', title: 'Founder talk tonight', text: 'A founder talk starts in two hours and 150 people have signed up. Your phone buzzes: four people need a hand. Which exit do you take?',
    answers: [
      { lab: 'STAGE', t: 'To the venue: lights, sound and a run of show timed to the minute.', w: { EV: 2, OD: 1, GR: -1 } },
      { lab: 'REELS', t: 'To the camera: film the talk and cut three reels before midnight.', w: { GR: 2, EV: -1 } },
      { lab: 'SPEAKER', t: 'To the hotel: pick up the founder and brief her on who is in the room.', w: { PA: 2, PE: 1, OD: -1 } },
      { lab: 'DOOR', t: 'To the door: welcome every first-timer and introduce them to someone.', w: { PE: 2, PA: -1 } }] },
  { id: 'v2', sign: 'WEBSITE V2', title: 'Launch night', text: 'Website v2 goes live at 2 am. The apply page still has one bug, and the pizza is getting cold.',
    answers: [
      { lab: 'BUG FIX', t: 'Open the laptop and hunt down the bug on the apply page.', w: { OD: 2, PE: -1 } },
      { lab: 'LAUNCH', t: 'Write the launch post and schedule the newsletter.', w: { GR: 2, OD: -1 } },
      { lab: 'PIZZA', t: 'Keep the team fed, awake and laughing until two.', w: { PE: 2, EV: 1, GR: -1 } },
      { lab: 'THANKS', t: 'Call the partners whose logos go on the new site.', w: { PA: 2, GR: 1, EV: -1 } }] },
  { id: 'onboard', sign: 'ONBOARDING', title: 'Onboarding Day, 15 Nov', text: 'Thirty new members arrive tomorrow morning. The room is empty, the accounts don\'t exist yet, and nobody knows anybody.',
    answers: [
      { lab: 'AGENDA', t: 'Set up the room, test the mics and time the agenda.', w: { EV: 2, PE: -1 } },
      { lab: 'ACCOUNTS', t: 'Create thirty accounts and tidy up the Notion.', w: { OD: 2, PE: 1, PA: -1 } },
      { lab: 'BUDDIES', t: 'Pair every newcomer with a buddy and write the welcome guide.', w: { PE: 2, OD: -1 } },
      { lab: 'VENUE', t: 'Ask a partner for the bigger room and the free coffee.', w: { PA: 2, EV: 1, GR: -1 } }] },
  { id: 'jobs', full: true, sign: 'JOB BOARD', title: 'Job board launch', text: 'The job board goes live today with fifty roles from partner startups. Three partners are still missing.',
    answers: [
      { lab: 'IMPORT', t: 'Fix the import so all fifty roles show up.', w: { OD: 2, GR: -1 } },
      { lab: 'CALLS', t: 'Call the three partners whose roles are missing.', w: { PA: 2, EV: -1 } },
      { lab: 'PREVIEW', t: 'Design the preview card and the newsletter feature.', w: { GR: 2, PA: 1, OD: -1 } },
      { lab: 'MATCH', t: 'Match the first roles to members who asked for exactly that.', w: { PE: 2, PA: -1 } }] },
  { id: 'hut', full: true, sign: 'HUT WEEKEND', title: 'START Hut Weekend, 11-13 Dec', text: 'Forty people, one cabin in the forest, one small kitchen. The bus leaves on Friday at five.',
    answers: [
      { lab: 'PROGRAM', t: 'Plan the weekend: workshops, games and the campfire.', w: { EV: 2, OD: -1 } },
      { lab: 'VLOG', t: 'Film the weekend for the recruiting video.', w: { GR: 2, PE: -1 } },
      { lab: 'ROOMS', t: 'Sort rooms and carpools so nobody ends up alone.', w: { PE: 2, OD: 1, GR: -1 } }] },
  { id: 'summit', sign: 'SUMMIT', title: 'Road to START Summit', text: 'Ten teams pitch tonight. Two sponsors sit in the front row and the stream starts in twenty minutes.',
    answers: [
      { lab: 'JURY', t: 'Seat the jury and look after the two sponsors.', w: { PA: 2, OD: -1 } },
      { lab: 'STREAM', t: 'Run the livestream and the live voting tool.', w: { OD: 2, GR: 1, PE: -1 } },
      { lab: 'SHOW', t: 'Run the show: timing, mics, the countdown.', w: { EV: 2, PA: -1 } },
      { lab: 'STORY', t: 'Tell the story: photos, quotes and the winner post.', w: { GR: 2, PA: 1, EV: -1 } }] },
  { id: 'visit', full: true, sign: 'COMPANY VISIT', title: 'Company visit on Friday', text: 'A scale-up invites twenty members for a look behind the scenes. The date is set. Nothing else is.',
    answers: [
      { lab: 'TOUR', t: 'Plan the route, the tour and the Q&A.', w: { EV: 2, GR: 1, PA: -1 } },
      { lab: 'SIGN-UP', t: 'Build the sign-up form and the waitlist.', w: { OD: 2, EV: 1, PE: -1 } },
      { lab: 'HOST', t: 'Be the contact for the company and agree on the next visit.', w: { PA: 2, PE: 1, EV: -1 } }] },
  { id: 'planb', sign: 'PLAN B', title: 'The speaker cancelled', text: '11 pm. Tomorrow\'s keynote speaker just cancelled, and the event is sold out.',
    answers: [
      { lab: 'PANEL', t: 'Rebuild the evening around an alumni panel.', w: { EV: 2, PA: 1, GR: -1 } },
      { lab: 'RE-POST', t: 'Rewrite the announcement so nobody feels let down.', w: { GR: 2, PE: -1 } },
      { lab: 'AUTOMATE', t: 'Update the event page, the tickets and the reminder mails in one go.', w: { OD: 2, EV: -1 } },
      { lab: 'CHECK-IN', t: 'Call the team and check how everyone is holding up.', w: { PE: 2, OD: 1, PA: -1 } }] },
];
const FORK = Object.fromEntries(FORKS.map(f => [f.id, f]));
const COMPACT = ['talk', 'v2', 'onboard', 'summit', 'planb'];
const FULL = ['talk', 'v2', 'onboard', 'jobs', 'hut', 'summit', 'visit', 'planb'];
// Tie-break ("bonus fork"): one lane per tied department, +2 for it.
const DUEL = {
  EV: { lab: 'STAGE', t: 'The stage for tonight is half built and the crew is waiting for you.' },
  GR: { lab: 'POST DUE', t: 'The Summit post is due in ten minutes and the photos are still on the camera.' },
  OD: { lab: 'FORM', t: 'The application form just went down. Thirty people are mid-application.' },
  PE: { lab: 'NEWBIE', t: 'A newcomer is standing alone at the door of the community evening.' },
  PA: { lab: 'PARTNER', t: 'A partner is on the phone and wants to talk about next year.' },
};
function balanceOf(list) {
  const out = Object.fromEntries(IDS.map(i => [i, { prim: 0, pos: 0, neg: 0 }]));
  list.forEach(fid => FORK[fid].answers.forEach(a => { for (const k in a.w) { const v = a.w[k]; if (v >= 2) out[k].prim++; if (v > 0) out[k].pos += v; else out[k].neg += v; } }));
  const ok = IDS.every(i => out[i].prim === out[IDS[0]].prim && out[i].pos === out[IDS[0]].pos && out[i].neg === out[IDS[0]].neg);
  return { per: out, ok };
}

