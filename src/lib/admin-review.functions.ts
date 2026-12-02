import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Tables } from "@/integrations/supabase/types";
import {
  adminReviewSubmissionSchema,
  PUBLISHABLE_REVIEW_STATUSES,
} from "@/lib/report-domain";

export type AdminReviewReport = Pick<
  Tables<"reports">,
  | "id"
  | "reference_code"
  | "country"
  | "state_name"
  | "lga_name"
  | "community_name"
  | "specific_location"
  | "community_scope"
  | "practice_name"
  | "description"
  | "what_happens"
  | "affected_people"
  | "enforced_by"
  | "voluntary_status"
  | "refusal_consequences"
  | "frequency"
  | "practice_status"
  | "categories"
  | "other_category"
  | "impacts"
  | "impact_explanation"
  | "reporter_mode"
  | "reporter_pseudonym"
  | "review_status"
  | "moderation_note"
  | "public_title"
  | "public_summary"
  | "public_community"
  | "publication_approved"
  | "created_at"
  | "updated_at"
>;

const queueInputSchema = z.object({
  offset: z.number().int().min(0).max(100000),
});

const pageSize = 50;
const reportFields =
  "id,reference_code,country,state_name,lga_name,community_name,specific_location,community_scope,practice_name,description,what_happens,affected_people,enforced_by,voluntary_status,refusal_consequences,frequency,practice_status,categories,other_category,impacts,impact_explanation,reporter_mode,reporter_pseudonym,review_status,moderation_note,public_title,public_summary,public_community,publication_approved,created_at,updated_at";

async function callerIsAdmin(supabase: Parameters<Parameters<typeof requireSupabaseAuth>[0]>[0] extends never ? never : never, _userId: string) {
  return false;
}

export const getAdminReviewQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => queueInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    if (roleError) throw new Error("Administrator access could not be checked.");
    if (!isAdmin) return { authorized: false as const, reports: [], total: 0, hasMore: false };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: reports, error, count } = await supabaseAdmin
      .from("reports")
      .select(reportFields, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(data.offset, data.offset + pageSize - 1)
      .returns<AdminReviewReport[]>();

    if (error) throw new Error("The review queue could not be loaded.");

    const rows = reports ?? [];
    const total = count ?? rows.length;
    return {
      authorized: true as const,
      reports: rows,
      total,
      hasMore: data.offset + rows.length < total,
    };
  });

export const saveAdminReportReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => adminReviewSubmissionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    if (roleError) throw new Error("Administrator access could not be checked.");
    if (!isAdmin) return { authorized: false as const, saved: false as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await supabaseAdmin
      .from("reports")
      .update({
        review_status: data.review_status,
        moderation_note: data.moderation_note?.trim() || null,
        public_title: data.public_title?.trim() || null,
        public_summary: data.public_summary?.trim() || null,
        public_community: data.public_community?.trim() || null,
        publication_approved: data.publication_approved,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.report_id)
      .select("id,updated_at")
      .maybeSingle();

    if (error || !updated) throw new Error("This report could not be updated.");

    return { authorized: true as const, saved: true as const, updatedAt: updated.updated_at };
  });