import { describe, expect, it } from "vitest";

import { adminReviewSubmissionSchema } from "@/lib/report-domain";

const approvedReview = {
  report_id: "2eb1966c-5316-4d12-8d0d-0a7357607e1e",
  review_status: "community_supported",
  publication_approved: true,
  public_title: "Community-supported case summary",
  public_summary: "A carefully prepared summary that contains no identifying details.",
  public_community: "",
  moderation_note: "Reviewed for publication.",
};

describe("admin report publication rules", () => {
  it("requires a public title and summary before publication approval", () => {
    expect(adminReviewSubmissionSchema.safeParse({
      ...approvedReview,
      public_title: "",
    }).success).toBe(false);
    expect(adminReviewSubmissionSchema.safeParse({
      ...approvedReview,
      public_summary: "",
    }).success).toBe(false);
  });

  it("allows publication approval with a publishable review status and curated fields", () => {
    expect(adminReviewSubmissionSchema.safeParse(approvedReview).success).toBe(true);
  });

  it("does not allow an unreviewed report to be published", () => {
    expect(adminReviewSubmissionSchema.safeParse({
      ...approvedReview,
      review_status: "unreviewed",
    }).success).toBe(false);
  });
});