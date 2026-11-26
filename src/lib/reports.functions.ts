import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { reportSubmissionSchema } from "@/lib/report-domain";

const referenceSchema = z.object({
  referenceCode: z.string().trim().regex(/^TW-[A-F0-9]{32}$/i, "Enter the full report reference."),
});

async function hashFingerprint(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const submitCommunityReport = createServerFn({ method: "POST" })
  .inputValidator((input) => reportSubmissionSchema.parse(input))
  .handler(async ({ data }) => {
    const origin = getRequestHeader("origin");
    const host = getRequestHeader("host");
    if (!origin || !host || new URL(origin).host !== host) {
      throw new Error("This report could not be submitted from this page.");
    }

    const clientAddress =
      getRequestHeader("cf-connecting-ip") ??
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
      `local:${host}`;
    const fingerprintHash = await hashFingerprint(clientAddress);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("submit_community_report", {
      p_report: data,
      p_fingerprint_hash: fingerprintHash,
    });

    if (error || !result || typeof result !== "object" || Array.isArray(result)) {
      throw new Error("Your report could not be saved. Please try again.");
    }

    const resultRecord = result as Record<string, unknown>;
    if (resultRecord["ok"] === false && resultRecord["error"] === "rate_limited") {
      return { ok: false as const, reason: "rate_limited" as const };
    }

    const referenceCode = resultRecord["reference_code"];
    if (resultRecord["ok"] !== true || typeof referenceCode !== "string") {
      throw new Error("Your report could not be saved. Please try again.");
    }

    return { ok: true as const, referenceCode };
  });

export const getCommunityReportStatus = createServerFn({ method: "POST" })
  .inputValidator((input) => referenceSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.rpc("get_report_status", {
      p_reference_code: data.referenceCode.toUpperCase(),
    });
    if (error) throw new Error("That report status could not be retrieved. Check the reference and try again.");
    const row = rows?.[0];
    return row ? { referenceCode: row.reference_code, status: row.review_status, createdAt: row.created_at } : null;
  });

export const listPublicCases = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The public case list is unavailable.");

  const publicClient = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const { data, error } = await publicClient.rpc("list_public_cases");
  if (error) throw new Error("The public case list is unavailable.");
  return data ?? [];
});