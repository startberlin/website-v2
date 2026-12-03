// ------------------------------------------------------------------
// The forks (questions). Each answer: lab = sign label (max 8 chars), t = full text, w = weights,
// f = a short facet phrase (gerund, lower case) the result sheet uses for the +2 department; p = the phrase per +1 department.
// sign = name on the gantry and the portal (max 13 chars), title = the crossroad's heading, text = the question.
// Answers have no fixed destination; each lane gets a scenery from the pool of its +2 department (phase 8).
// Balance: compact (5 forks x 4 lanes): every department is +2 four times, +1 twice (total +10) and -1 four times.
// Full adds 3 forks (4+3+3 lanes): +2 twice, +1 once and -1 twice more each (total +15 / -6). Verified by scripts/start-run/check.mjs.
// The -1 goes to a department the answer leaves waiting; it spreads the scores so fewer runs end in a tie.
// Scenarios: "START Run – neue Szenarien für die Kreuzungen" (1 Dec 2026). The order of this array keeps the lane counts of the
// v1.4 set (4,4,4,4,3,4,3,4), so the seeded lane shuffles draw the same random numbers as before.
// ------------------------------------------------------------------
const FORKS = [
  { id: 'campus', sign: 'CAMPUS WEEK', title: 'Campus week', text: 'START presents at seven universities this week. Which part do you take?',
    answers: [
      { lab: 'POSTERS', t: 'Design the poster and sticker series for every campus noticeboard.', w: { GR: 2, PE: -1 }, f: 'designing how START looks on campus' },
      { lab: 'STAY', t: 'Stay after the lecture and tell curious students what being at START is really like.', w: { PE: 2, GR: -1 }, f: 'telling students what START is really like' },
      { lab: 'QR CODES', t: 'Give each campus traceable QR codes to see which one brings applicants.', w: { OD: 2, GR: 1, EV: -1 }, f: 'measuring which campus brings applicants', p: { GR: 'testing which campus promotion works' } },
      { lab: 'CAREER', t: 'Win the career service over, so START is on their list every semester.', w: { PA: 2, PE: 1, GR: -1 }, f: 'winning a university career service over', p: { PE: 'reaching new students every semester' } }] },
  { id: 'after', sign: 'AFTER HOURS', title: 'After the founder talk', text: 'The founder talk is over. You have time for one more conversation.',
    answers: [
      { lab: 'INVESTOR', t: 'Catch the investor who said her fund wants to meet more students.', w: { PA: 2, PE: -1 }, f: 'following up with an investor who wants to meet students' },
      { lab: 'ENCORE', t: 'Ask the founder if she\'d come back for a smaller, hands-on session.', w: { EV: 2, PA: 1, OD: -1 }, f: 'turning a talk into a smaller, hands-on session', p: { PA: 'keeping a founder close to START' } },
      { lab: 'NEWCOMER', t: 'Walk over to the first-semester student who came alone and is reaching for his jacket.', w: { PE: 2, PA: -1 }, f: 'making sure a newcomer does not leave alone' },
      { lab: 'TOOLS', t: 'Ask the founder which tools keep her team in sync, and what we could copy.', w: { OD: 2, EV: -1 }, f: 'learning which tools keep a team in sync' }] },
  { id: 'terms', sign: 'TERM SHEETS', title: 'An offer from a fund', text: 'A venture fund offers to teach members how term sheets work. The rest is up to us.',
    answers: [
      { lab: 'DEAL', t: 'Negotiate a long-term deal: visibility for the fund, real value for members.', w: { PA: 2, GR: 1, OD: -1 }, f: 'negotiating a long-term deal with a fund', p: { GR: 'giving a partner visibility through START' } },
      { lab: 'FORMAT', t: 'Design the session: real cases, mixed tables, deep but easy to join.', w: { EV: 2, PE: 1, OD: -1 }, f: 'designing a session that is deep but easy to join', p: { PE: 'mixing members at the same table' } },
      { lab: 'GOALS', t: 'Find out where each member stands and what they want to learn from it.', w: { PE: 2, OD: -1, EV: -1 }, f: 'finding out what each member wants to learn' },
      { lab: 'PODCAST', t: 'Record a short series: members and investors talking about student startups.', w: { GR: 2, OD: 1 }, f: 'recording a podcast series with members and investors', p: { OD: 'setting up the recording of a series' } }] },
  { id: 'apps', full: true, sign: 'APPLICATIONS', title: 'Ten days to the deadline', text: 'Ten days until applications close, and we\'re behind last semester.',
    answers: [
      { lab: 'FUNNEL', t: 'Dig into the form data and find where people give up.', w: { OD: 2, GR: 1, EV: -1 }, f: 'finding in the data where applicants give up', p: { GR: 'seeing where the application message loses people' } },
      { lab: 'VOICES', t: 'Film five members on why they joined, in their own words.', w: { GR: 2, PE: 1, OD: -1 }, f: 'filming members on why they joined', p: { PE: 'letting members tell why they joined' } },
      { lab: 'COFFEE', t: 'Offer coffee chats so undecided applicants can ask a member anything.', w: { PE: 2, PA: -1 }, f: 'answering the questions of undecided applicants' },
      { lab: 'NETWORK', t: 'Ask partner startups and alumni to pass the call on to their working students.', w: { PA: 2, GR: -1 }, f: 'spreading the call through partner startups and alumni' }] },
  { id: 'contacts', full: true, sign: 'CONTACTS', title: 'Who knows whom?', text: 'Our contacts to startups and funds live in three spreadsheets, two group chats and one person\'s head.',
    answers: [
      { lab: 'CRM', t: 'Build one database that people actually keep up to date.', w: { OD: 2, PA: 1, PE: -1 }, f: 'building one contact database the team keeps up to date', p: { PA: 'keeping track of every partner contact' } },
      { lab: 'REVIVE', t: 'Call back the contacts that went quiet, with an invitation in hand.', w: { PA: 2, EV: 1, GR: -1 }, f: 'reviving contacts that went quiet', p: { EV: 'inviting old contacts back to an event' } },
      { lab: 'REUNION', t: 'Bring them all together for one evening and reconnect in person.', w: { EV: 2, OD: -1 }, f: 'bringing a whole network together for one evening' }] },
  { id: 'feedback', sign: 'FEEDBACK', title: 'The survey is in', text: 'Road to START Summit is over and the survey is in. Which weak spot do you take on?',
    answers: [
      { lab: 'CHECK-IN', t: 'Find a tool that gets guests checked in without a queue, and set it up for the team.', w: { OD: 2, EV: 1, GR: -1 }, f: 'setting up a check-in without a queue', p: { EV: 'getting guests in without a queue' } },
      { lab: 'REACH', t: 'Find out which formats and channels actually reached people.', w: { GR: 2, OD: 1, PA: -1 }, f: 'finding out which channels actually reach people', p: { OD: 'measuring what reached people' } },
      { lab: 'SPONSORS', t: 'Answer the two sponsors who asked what happens next.', w: { PA: 2, EV: -1 }, f: 'keeping sponsors on board after an event' },
      { lab: 'PACING', t: 'Rethink the agenda: more breaks between pitches, more time to meet people.', w: { EV: 2, PA: -1 }, f: 'rethinking the pacing of an event' }] },
  { id: 'handover', full: true, sign: 'HANDOVER', title: 'Passing it on', text: 'Your year is almost over. Your successor starts next week, and half of what you know isn\'t written down.',
    answers: [
      { lab: 'PLAYBOOK', t: 'Write the playbook for your event: timings, contacts, what went wrong.', w: { EV: 2, OD: 1, PE: -1 }, f: 'writing the playbook for an event', p: { OD: 'documenting how things are done' } },
      { lab: 'VOICE', t: 'Write down how START sounds and looks, so the next posts still feel like us.', w: { GR: 2, EV: -1 }, f: 'writing down how START sounds and looks' },
      { lab: 'PAIRS', t: 'Pair every successor with their predecessor for the first month, in every department.', w: { PE: 2, PA: -1 }, f: 'pairing every successor with their predecessor' }] },
  { id: 'yearon', sign: 'ONE YEAR ON', title: 'A year from now', text: 'It\'s your alumni evening. Someone asks what you\'re proudest of from your year at START.',
    answers: [
      { lab: 'SERIES', t: 'A format I started that partners now want to host.', w: { EV: 2, PA: 1, PE: -1 }, f: 'starting a format that partners want to host', p: { PA: 'giving partners a format they want to host' } },
      { lab: 'BRAND', t: 'That students recognise START on campus before they read the name.', w: { GR: 2, PE: -1 }, f: 'building a brand students recognise on campus' },
      { lab: 'TOOL', t: 'A tool I built that the whole team relies on every day.', w: { OD: 2, PA: -1 }, f: 'building a tool the whole team relies on' },
      { lab: 'BATCH', t: 'That my batch are strangers no more, but friends who push each other, at START and beyond.', w: { PE: 2, EV: 1, GR: -1 }, f: 'turning a batch of strangers into friends', p: { EV: 'bringing a batch together' } }] },
];
// Not used (kept for reference, see the scenario document): replacement answers FOYER, STORY, SANDBOX, MINGLE, PARTNER, OPEN DAY
// and the reserve crossroads FREE HAND and MENTOR. Swapping one in takes an exit from another department and needs the weights rebalanced.
const FORK = Object.fromEntries(FORKS.map(f => [f.id, f]));
const COMPACT = ['campus', 'after', 'terms', 'feedback', 'yearon'];
const FULL = ['campus', 'after', 'apps', 'terms', 'contacts', 'feedback', 'handover', 'yearon'];
// Tie-break ("bonus fork", "A free Saturday"): one lane per tied department, +2 for it.
const DUEL_SIGN = { sign: 'TIEBREAK', title: 'A free Saturday', text: 'Nothing is due this weekend. Two START things you could start on anyway.' };
const DUEL = {
  EV: { lab: 'SCOUT', t: 'Scout a venue for a format that doesn\'t exist yet.', f: 'scouting a venue for a format that does not exist yet' },
  GR: { lab: 'TEST', t: 'Film a test for a video format nobody has asked for yet.', f: 'trying out a video format nobody has asked for' },
  OD: { lab: 'AUTOMATE', t: 'Automate the one task everyone on the team complains about.', f: 'automating the task everyone complains about' },
  PE: { lab: 'CHECK-IN', t: 'Ask the quietest member of your team how they\'re really doing.', f: 'asking a quiet teammate how they are really doing' },
  PA: { lab: 'INTRO', t: 'Write to a founder you admire and ask what working together could look like.', f: 'reaching out to a founder you admire' },
};
function balanceOf(list) {
  const out = Object.fromEntries(IDS.map(i => [i, { prim: 0, pos: 0, neg: 0 }]));
  list.forEach(fid => FORK[fid].answers.forEach(a => { for (const k in a.w) { const v = a.w[k]; if (v >= 2) out[k].prim++; if (v > 0) out[k].pos += v; else out[k].neg += v; } }));
  const ok = IDS.every(i => out[i].prim === out[IDS[0]].prim && out[i].pos === out[IDS[0]].pos && out[i].neg === out[IDS[0]].neg);
  return { per: out, ok };
}

