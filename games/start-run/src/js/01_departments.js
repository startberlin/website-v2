// ------------------------------------------------------------------
// Departments, palette
// ------------------------------------------------------------------
const DEPTS = [
  { id: 'EV', name: 'Events', color: '#d55e00', gate: 'EVENTS', blurb: 'Founder talks, company visits, the Road to START Summit: making things happen on the day.' },
  { id: 'GR', name: 'Growth', color: '#cc79a7', gate: 'GROWTH', blurb: 'Stories, reels, the newsletter and the recruiting campaign: making START visible.' },
  { id: 'OD', name: 'Operations & Digital', color: '#f0e442', gate: 'OPS&DIG', blurb: 'Website v2, the job board, tools and processes: the engine room that keeps things running.' },
  { id: 'PE', name: 'People', color: '#009e73', gate: 'PEOPLE', blurb: 'Onboarding, buddies, community happenings, the Hut Weekend: making everyone feel at home.' },
  { id: 'PA', name: 'Partnerships', color: '#e69f00', gate: 'PARTNERS', blurb: 'Sponsors, partner startups and alumni: building the relationships that make it all possible.' },
];
const D = Object.fromEntries(DEPTS.map(d => [d.id, d]));
const IDS = DEPTS.map(d => d.id);
const C = {
  navy: '#00002c', navy2: '#0b0b45', navy3: '#1a1a5e', navy4: '#2a2a7a', navy5: '#3b3b96',
  cyan: '#02c3de', cyanD: '#0a7f90', white: '#ffffff', paper: '#f4f1e8', paper2: '#e3dfd2', ink: '#14142b',
  wood: '#8b5a2b', wood2: '#6b4423', wood3: '#b07a3c', grey: '#9a9ab4', grey2: '#5c5c80', grey3: '#c8c8dc',
  red: '#ff4d6d', green: '#3ad17f', yellow: '#ffd84a', warm: '#ffcf7a', warm2: '#ffe6b0', steel: '#3b3b6e', steel2: '#5c5c90',
  sign: '#123c8c', black: '#07071c'
};

