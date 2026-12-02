// Application round status, shared by /join, Member Journey and START Run.
// Flip `applicationsOpen` when a round opens or closes.

export const applicationsOpen: boolean = false;

export const nextApplicationRound = { label: 'April 2027', month: '2027-04' };

export const applicationUrl = 'https://forms.start-berlin.com/apply';

/** One line about the current round, shown inside START Run. */
export const batchNote = applicationsOpen
	? `Applications for the ${nextApplicationRound.label} round are open.`
	: `Applications are closed. The next round opens in ${nextApplicationRound.label}.`;
