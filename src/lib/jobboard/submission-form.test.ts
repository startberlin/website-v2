import assert from "node:assert/strict";
import test from "node:test";
import { submissionInputSchema } from "./contracts";
import { submissionFormSchema } from "./submission-form";
import { exampleJob } from "./test-fixtures";

const { company, content } = exampleJob();
const form = {
	company: { name: company.name, website: company.website, description: company.description },
	contact: { name: "Example employer", email: "employer@example.org" },
	job: content,
	permissionToPublish: true,
};

for (const salaryStatus of ["not_disclosed", "unpaid"] as const) {
	test(`hidden salary fields cannot block submission when compensation is ${salaryStatus}`, () => {
		const stale = { ...content, salaryStatus, salaryCurrency: "", salaryPeriod: "week" };
		const { websiteConfirmation, ...submission } = submissionFormSchema.parse({ ...form, job: stale });
		assert.deepEqual(submission.job, {
			...content, salaryStatus, salaryMin: null, salaryMax: null, salaryCurrency: "EUR", salaryPeriod: "year",
		});
		assert.equal(websiteConfirmation, "");
		assert.ok(submissionInputSchema.safeParse({ ...submission, requestId: crypto.randomUUID() }).success);
	});
}

test("disclosed compensation keeps its currency and period and validates the visible currency field", () => {
	const job = { ...content, salaryCurrency: "CHF", salaryPeriod: "hour" };
	assert.deepEqual(submissionFormSchema.parse({ ...form, job }).job, job);
	const result = submissionFormSchema.safeParse({ ...form, job: { ...job, salaryCurrency: "" } });
	assert.equal(result.success, false);
	assert.deepEqual(result.error.issues.map(issue => issue.path), [["job", "salaryCurrency"]]);
});

test("the form requires consent and omits an inactive internship duration from the listing", () => {
	const job = { ...content, employmentType: "full_time" };
	assert.equal(submissionFormSchema.parse({ ...form, job }).job.internshipDurationMonths, null);
	assert.equal(submissionFormSchema.safeParse({ ...form, job, permissionToPublish: false }).success, false);
});
