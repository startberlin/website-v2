// ------------------------------------------------------------------
// Departments, palette
// ------------------------------------------------------------------
const DEPTS = [
  { id: 'EV', name: 'Events', color: '#d55e00', gate: 'EVENTS', blurb: 'We are the engine room of START Berlin, planning and running founder talks, startup and VC visits, workshops, panels and larger events such as RTSS. You take the lead on bold ideas and turn them into experiences that connect students with founders and investors.' },
  { id: 'GR', name: 'Growth', color: '#cc79a7', gate: 'GROWTH', blurb: 'We shape START Berlin\'s public presence through content for our social and marketing channels, our newsletter and a consistent brand. Our work attracts new members and partners and shares what START Berlin stands for.' },
  { id: 'OD', name: 'Operations & Digital', color: '#f0e442', gate: 'OPS&DIG', blurb: 'We build the tools and processes that keep START Berlin running, from our website and internal systems to automations and the application process. You take ownership of projects, build pragmatically using generative AI tools and turn ideas into something the whole team uses and relies on.' },
  { id: 'PE', name: 'People', color: '#009e73', gate: 'PEOPLE', blurb: 'We build and support the START Berlin community, recruiting new members and guiding them from interview to onboarding. Through internal events, team activities and check-ins, we make sure every member stays connected and can thrive.' },
  { id: 'PA', name: 'Partnerships', color: '#e69f00', gate: 'PARTNERS', blurb: 'We own the whole partner journey, finding the right investors, startups and companies and turning shared goals into events, programmes and lasting relationships. You learn to pitch, negotiate and build trust with founders, investors and industry leaders.' },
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

