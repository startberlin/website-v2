// The /join departments: one per passage of the START Run gate
// (src/components/start-run/DepartmentGate.astro) and one panel each in the
// page's "What you will learn" section.

export interface GateDepartment {
	/** Matches the department ids in member-journey.ts and the gate's generated assets. */
	id: 'events' | 'growth' | 'operations-digital' | 'people' | 'partnerships';
	name: string;
	/** Pixel label under the passage (at most 8 characters). */
	short: string;
	/** What a member learns in the department, shown in "What you will learn". */
	learn: string[];
}

export const gateDepartments: GateDepartment[] = [
	{
		id: 'events',
		name: 'Events',
		short: 'EVENTS',
		learn: ['Running a room', 'Project lead', 'Speaker care', 'Calm under pressure'],
	},
	{
		id: 'growth',
		name: 'Growth',
		short: 'GROWTH',
		learn: ['Storytelling', 'Design', 'Video', 'Reading the numbers'],
	},
	{
		id: 'operations-digital',
		name: 'Operations & Digital',
		short: 'OPS&DIG',
		learn: ['Building with AI', 'Web development', 'Process design', 'Ownership'],
	},
	{
		id: 'people',
		name: 'People',
		short: 'PEOPLE',
		learn: ['Interviewing', 'Coaching', 'Hosting', 'Listening'],
	},
	{
		id: 'partnerships',
		name: 'Partnerships',
		short: 'PARTNERS',
		learn: ['Pitching', 'Negotiation', 'Building trust', 'Thinking long-term'],
	},
];
