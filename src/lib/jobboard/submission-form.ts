import { z } from "zod";
import { jobContentSchema, submissionInputSchema } from "./contracts";

export const defaultSalaryFields = {
	salaryMin: null,
	salaryMax: null,
	salaryCurrency: "EUR",
	salaryPeriod: "year",
} as const;

export const submissionFormSchema = submissionInputSchema.omit({ requestId: true }).extend({
	job: z.preprocess((job: z.input<typeof jobContentSchema>) => ({
		...job,
		...(job?.salaryStatus === "unpaid" || job?.salaryStatus === "not_disclosed" ? defaultSalaryFields : {}),
		internshipDurationMonths: job?.employmentType === "internship" ? job.internshipDurationMonths : null,
	}), jobContentSchema),
	permissionToPublish: z.boolean().pipe(z.literal(true, {
		error: "Confirm that you are authorised to submit this listing.",
	})),
	websiteConfirmation: z.string().max(200).default(""),
});
