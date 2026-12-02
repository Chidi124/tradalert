import { z } from "zod";
import { nigeriaLgas } from "@/data/nigeria-locations";

export const REPORT_CATEGORIES = [
  "Harmful widowhood practices",
  "Forced or compulsory widowhood rites",
  "Widow inheritance and levirate marriage",
  "Restrictions on widows remarrying",
  "Forced marriage",
  "Child marriage",
  "Female genital mutilation",
  "Discriminatory inheritance and property disinheritance",
  "Denial of women's property and land rights",
  "Harmful purification rituals",
  "Sexual violence justified by tradition",
  "Harmful traditional practices affecting girls",
  "Domestic violence enabled or excused by cultural norms",
  "Restrictions on women's freedom of movement",
  "Other harmful traditional practices",
] as const;

export const IMPACT_OPTIONS = [
  "Physical violence or bodily harm",
  "Sexual violence",
  "Psychological or emotional abuse",
  "Economic deprivation",
  "Loss of property or inheritance",
  "Forced marriage",
  "Social exclusion or stigmatisation",
  "Denial of personal autonomy",
  "Threats and intimidation",
  "Health complications",
  "Death or risk of death",
  "Other consequences",
] as const;

export const PRACTICE_STATUS_OPTIONS = [
  { value: "ongoing", label: "Currently ongoing" },
  { value: "occasional", label: "Occasionally practised" },
  { value: "discontinued", label: "Reportedly discontinued" },
  { value: "declining", label: "Declining but still present" },
  { value: "uncertain", label: "Uncertain" },
] as const;

export const REPORT_REVIEW_STATUSES = [
  "unreviewed",
  "under_review",
  "community_supported",
  "independently_verified",
  "disputed",
  "historical",
  "insufficient_information",
  "rejected",
] as const;

export const PUBLISHABLE_REVIEW_STATUSES = [
  "community_supported",
  "independently_verified",
  "disputed",
  "historical",
] as const;

export type ReportReviewStatus = (typeof REPORT_REVIEW_STATUSES)[number];

export const COMMUNITY_SCOPE_OPTIONS = [
  { value: "across_community", label: "Common across the community" },
  { value: "some_groups", label: "Limited to some families or groups" },
  { value: "unsure", label: "I am not sure" },
] as const;

export const REVIEW_STATUS_LABELS: Record<string, string> = {
  unreviewed: "Unreviewed",
  under_review: "Under review",
  community_supported: "Community supported",
  independently_verified: "Independently verified",
  disputed: "Disputed",
  historical: "Historical",
  insufficient_information: "More information needed",
  rejected: "Not published",
};

const publishableReviewStatusSet = new Set<string>(PUBLISHABLE_REVIEW_STATUSES);

export const adminReviewSubmissionSchema = z.object({
  report_id: z.string().uuid("Choose a valid report."),
  review_status: z.enum(REPORT_REVIEW_STATUSES),
  publication_approved: z.boolean(),
  moderation_note: z.string().trim().max(2000).optional(),
  public_title: z.string().trim().max(160).optional(),
  public_summary: z.string().trim().max(4000).optional(),
  public_community: z.string().trim().max(120).optional(),
}).superRefine((value, context) => {
  if (!value.publication_approved) return;

  if (!value.public_title) {
    context.addIssue({
      code: "custom",
      path: ["public_title"],
      message: "Add a public title before approving publication.",
    });
  }
  if (!value.public_summary) {
    context.addIssue({
      code: "custom",
      path: ["public_summary"],
      message: "Add a public summary before approving publication.",
    });
  }
  if (!publishableReviewStatusSet.has(value.review_status)) {
    context.addIssue({
      code: "custom",
      path: ["review_status"],
      message: "Choose a review status that can be published.",
    });
  }
});

export const NIGERIAN_STATES = Object.keys(nigeriaLgas).sort((a, b) => a.localeCompare(b));

export function lgasForState(stateName: string): string[] {
  const lgas = nigeriaLgas[stateName as keyof typeof nigeriaLgas];
  return lgas ? [...lgas].sort((a, b) => a.localeCompare(b)) : [];
}

const locationFields = z.object({
  state_name: z.string().trim().min(2, "Choose a state.").max(80),
  lga_name: z.string().trim().min(2, "Enter a local government area.").max(100),
  community_name: z.string().trim().min(2, "Enter a community or town.").max(120),
  specific_location: z.string().trim().max(150).optional(),
  community_scope: z.enum(["across_community", "some_groups", "unsure"]),
});

const descriptionFields = z.object({
  practice_name: z.string().trim().max(120).optional(),
  description: z.string().trim().min(30, "Please add a little more detail.").max(5000),
  what_happens: z.string().trim().max(2500).optional(),
  affected_people: z.string().trim().max(800).optional(),
  enforced_by: z.string().trim().max(800).optional(),
  voluntary_status: z.enum(["compulsory", "voluntary", "uncertain"]).optional(),
  refusal_consequences: z.string().trim().max(1500).optional(),
  frequency: z.string().trim().max(100).optional(),
  practice_status: z.enum(["ongoing", "occasional", "discontinued", "declining", "uncertain"]),
});

const impactFields = z.object({
  categories: z.array(z.enum(REPORT_CATEGORIES)).min(1, "Choose at least one category."),
  other_category: z.string().trim().max(120).optional(),
  impacts: z.array(z.enum(IMPACT_OPTIONS)).min(1, "Choose at least one impact."),
  impact_explanation: z.string().trim().max(1500).optional(),
});

const reporterFields = z.object({
    reporter_mode: z.enum(["anonymous", "pseudonym"]),
    reporter_pseudonym: z.string().trim().max(60).optional(),
    good_faith_consent: z.literal(true, { error: "Confirm that you are submitting in good faith." }),
    privacy_consent: z.literal(true, { error: "Confirm that you understand the privacy notice." }),
  });

const reporterStepSchema = reporterFields.superRefine((value, context) => {
    if (value.reporter_mode === "pseudonym" && !value.reporter_pseudonym) {
      context.addIssue({
        code: "custom",
        path: ["reporter_pseudonym"],
        message: "Add a pseudonym or choose anonymous reporting.",
      });
    }
  });

export const reportStepSchemas = [locationFields, descriptionFields, impactFields, reporterStepSchema] as const;

export const reportSubmissionSchema = locationFields
  .extend(descriptionFields.shape)
  .extend(impactFields.shape)
  .extend(reporterFields.shape)
  .superRefine((value, context) => {
    if (
      value.categories.includes("Other harmful traditional practices") &&
      !value.other_category?.trim()
    ) {
      context.addIssue({
        code: "custom",
        path: ["other_category"],
        message: "Name the other practice category.",
      });
    }
    if (value.reporter_mode === "pseudonym" && !value.reporter_pseudonym?.trim()) {
      context.addIssue({
        code: "custom",
        path: ["reporter_pseudonym"],
        message: "Add a pseudonym or choose anonymous reporting.",
      });
    }
  });

export type ReportSubmission = z.infer<typeof reportSubmissionSchema>;

export function reviewStatusLabel(status: string): string {
  return REVIEW_STATUS_LABELS[status] ?? "Under review";
}