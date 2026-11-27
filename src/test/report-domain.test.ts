import { describe, expect, it } from "vitest";

import {
  lgasForState,
  reportSubmissionSchema,
  type ReportSubmission,
} from "@/lib/report-domain";

const validReport: ReportSubmission = {
  state_name: "Lagos",
  lga_name: "Agege",
  community_name: "Oko Oba",
  specific_location: "",
  community_scope: "some_groups",
  practice_name: "Local practice",
  description: "A community practice is being reported with a careful description of what occurs and who may be affected.",
  what_happens: "",
  affected_people: "Women and girls",
  enforced_by: "",
  voluntary_status: "uncertain",
  refusal_consequences: "",
  frequency: "Occasional",
  practice_status: "ongoing",
  categories: ["Harmful widowhood practices"],
  other_category: "",
  impacts: ["Social exclusion or stigmatisation"],
  impact_explanation: "",
  reporter_mode: "anonymous",
  reporter_pseudonym: "",
  good_faith_consent: true,
  privacy_consent: true,
};

describe("Tradition Watch report rules", () => {
  it("requires a state, LGA, community, and practice description", () => {
    expect(reportSubmissionSchema.safeParse({ ...validReport, community_name: "" }).success).toBe(false);
    expect(reportSubmissionSchema.safeParse({ ...validReport, description: "Too short" }).success).toBe(false);
  });

  it("requires at least one category and one impact", () => {
    expect(reportSubmissionSchema.safeParse({ ...validReport, categories: [] }).success).toBe(false);
    expect(reportSubmissionSchema.safeParse({ ...validReport, impacts: [] }).success).toBe(false);
  });

  it("requires both good-faith and privacy confirmations", () => {
    expect(reportSubmissionSchema.safeParse({ ...validReport, good_faith_consent: false }).success).toBe(false);
    expect(reportSubmissionSchema.safeParse({ ...validReport, privacy_consent: false }).success).toBe(false);
  });

  it("offers LGA suggestions based on the selected state", () => {
    expect(lgasForState("Lagos")).toContain("Agege");
    expect(lgasForState("Unknown state")).toEqual([]);
  });
});