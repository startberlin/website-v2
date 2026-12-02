// ------------------------------------------------------------------
// Task cards on the result sheet: two own tasks per department and two shared tasks for every gate and co-driver pair.
// TASKS.pair is keyed 'GATE>CODRIVER'; the gate department leads, the co-driver joins in. One sentence each, at most 16 words.
// ------------------------------------------------------------------
const TASKS = {
  own: {
    EV: ['Run a founder talk for 150 people, from mic check to last guest.', 'Design an event format no other student club in Berlin runs.'],
    GR: ['Grow a channel with content that brings in applicants, not just likes.', 'Shape a brand students recognise on campus before reading the name.'],
    OD: ['Automate onboarding so new members are ready in minutes, not days.', 'Make member, startup and VC databases accessible and usable in workflows.'],
    PE: ['Run interviews that find the people who will carry START next year.', 'Build a community where newcomers find friends within their first month.'],
    PA: ['Win a fund or startup as a long-term partner, from first pitch to signed deal.', 'Make the job board the first place partner startups post their roles.'],
  },
  pair: {
    'EV>GR': ['Stage the one moment of the night that everyone films.', 'Fill the room before the speaker is even announced.'],
    'EV>OD': ['Check in 200 guests without a single queue at the door.', 'Turn attendee feedback into data that shapes the next event.'],
    'EV>PE': ['Design a happening members bring their friends to.', 'Give first-time members a real role at the year\'s biggest event.'],
    'EV>PA': ['Co-host a startup visit that makes the partner ask for a second one.', 'Deliver everything the sponsor was promised, plus one thing they didn\'t expect.'],
    'GR>EV': ['Post the recap while the room is still talking about it.', 'Design the poster that fills the room.'],
    'GR>OD': ['Prove which posts bring applications, with tracking you set up together.', 'Build a content pipeline that publishes on time without last-minute chaos.'],
    'GR>PE': ['Launch a series in which members tell why they joined.', 'Write application posts that attract the people the interviews look for.'],
    'GR>PA': ['Build a partner deck that makes funds want to reach our members.', 'Announce partnerships in a way partners want to reshare.'],
    'OD>EV': ['Build a registration flow that holds up when RTSS opens.', 'Automate event reminders until no-shows drop.'],
    'OD>GR': ['Rebuild a website page that turns visitors into applicants.', 'Automate a newsletter signup that sounds like START, not like a robot.'],
    'OD>PE': ['Build the applicant tracker every interview round runs on.', 'Build a dashboard that shows how engaged each team is.'],
    'OD>PA': ['Build the CRM that replaces three spreadsheets and two group chats.', 'Make posting a job take a partner startup two minutes.'],
    'PE>EV': ['Plan an onboarding weekend the new batch remembers.', 'Find every member a role at the big event that fits them.'],
    'PE>GR': ['Make a welcome guide new members actually read.', 'Capture what a first semester at START really feels like.'],
    'PE>OD': ['Redesign onboarding with Ops and test it on the next batch.', 'Run a check-in survey that leads to changes, not just a spreadsheet.'],
    'PE>PA': ['Host an alumni evening that turns former members into partners.', 'Pair every newcomer with a mentor from a partner startup.'],
    'PA>EV': ['Turn a fund\'s offer into a workshop members queue for.', 'Introduce two partners at an event who end up working together.'],
    'PA>GR': ['Pitch partners with hard numbers on who START reaches.', 'Land a merch drop that a partner pays for.'],
    'PA>OD': ['Fill the CRM so any member can pick up a partner relationship.', 'Bring in a partner\'s tool that the whole team ends up using.'],
    'PA>PE': ['Get partners to fund a member trip abroad.', 'Win alumni at partner startups as voices for the next application round.'],
  },
};
// the four cards of a result: [{ own: true, text }, …] — own tasks of the gate first, then the shared tasks with the co-driver
function taskCards(r1, r2) {
  return [...TASKS.own[r1].map(text => ({ own: true, text })), ...(TASKS.pair[r1 + '>' + r2] || []).map(text => ({ own: false, text }))];
}

