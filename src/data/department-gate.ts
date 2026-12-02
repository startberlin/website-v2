import type { IconName } from '../lib/icons';

// The /join departments, one per passage of the START Run gate
// (src/components/start-run/DepartmentGate.astro). The descriptions are the
// department texts from the official department document; keep them verbatim.

export interface GateDepartment {
	/** Matches the department ids in member-journey.ts and the gate's generated assets. */
	id: 'events' | 'growth' | 'operations-digital' | 'people' | 'partnerships';
	name: string;
	/** Pixel label under the passage (at most 8 characters). */
	short: string;
	description: string;
	/** Exactly three things the department does. */
	work: readonly [GateWork, GateWork, GateWork];
	learn: string[];
}

export interface GateWork {
	icon: IconName;
	title: string;
	text: string;
}

export const gateDepartments: GateDepartment[] = [
	{
		id: 'events',
		name: 'Events',
		short: 'EVENTS',
		description: 'We are the engine room of START Berlin, planning and running founder talks, startup and VC visits, workshops, panels and larger events such as RTSS. You take the lead on bold ideas and turn them into experiences that connect students with founders and investors.',
		work: [
			{ icon: 'microphone', title: 'Founder talks and panels', text: 'Speakers, stage and the questions afterwards' },
			{ icon: 'bus', title: 'Startup and VC visits', text: 'Into offices members rarely get to see' },
			{ icon: 'stage', title: 'Road to START Summit', text: 'The biggest evening of the year' },
		],
		learn: ['Running a room', 'Project lead', 'Speaker care', 'Calm under pressure'],
	},
	{
		id: 'growth',
		name: 'Growth',
		short: 'GROWTH',
		description: "We shape START Berlin's public presence through content for our social and marketing channels, our newsletter and a consistent brand. Our work attracts new members and partners and shares what START Berlin stands for.",
		work: [
			{ icon: 'camera', title: 'Content', text: 'Photos, reels and recaps from every event' },
			{ icon: 'palette', title: 'Brand', text: 'One look across every channel' },
			{ icon: 'newsletter', title: 'Newsletter', text: 'What happened and what comes next' },
		],
		learn: ['Storytelling', 'Design', 'Video', 'Reading the numbers'],
	},
	{
		id: 'operations-digital',
		name: 'Operations & Digital',
		short: 'OPS&DIG',
		description: 'We build the tools and processes that keep START Berlin running, from our website and internal systems to automations and the application process. You take ownership of projects, build pragmatically using generative AI tools and turn ideas into something the whole team relies on.',
		work: [
			{ icon: 'code', title: 'Website', text: 'This site, built and run by members' },
			{ icon: 'database', title: 'Databases', text: 'Members, startups and VCs in one place' },
			{ icon: 'spark', title: 'Automations', text: 'Built with AI tools, used every day' },
		],
		learn: ['Building with AI', 'Web development', 'Process design', 'Ownership'],
	},
	{
		id: 'people',
		name: 'People',
		short: 'PEOPLE',
		description: 'We build and support the START Berlin community, recruiting new members and guiding them from interview to onboarding. Through internal events, team activities and check-ins, we make sure every member stays connected and can thrive.',
		work: [
			{ icon: 'chat', title: 'Recruiting', text: 'From first interview to the offer' },
			{ icon: 'people', title: 'Onboarding', text: 'From day one to feeling at home' },
			{ icon: 'globe', title: 'Community', text: 'Happenings every two weeks, and check-ins' },
		],
		learn: ['Interviewing', 'Coaching', 'Hosting', 'Listening'],
	},
	{
		id: 'partnerships',
		name: 'Partnerships',
		short: 'PARTNERS',
		description: 'We own the whole partner journey, finding the right investors, startups and companies and turning shared goals into events, programmes and lasting relationships. You learn to pitch, negotiate and build trust with founders, investors and industry leaders.',
		work: [
			{ icon: 'handshake', title: 'Partners', text: 'Startups, funds, universities and companies' },
			{ icon: 'job-board', title: 'Job board', text: 'Roles from partner startups for members' },
			{ icon: 'plane', title: 'Member benefits', text: 'Trips, dinners and merch' },
		],
		learn: ['Pitching', 'Negotiation', 'Building trust', 'Thinking long-term'],
	},
];
