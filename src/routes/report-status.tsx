import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Search, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TraditionWatchShell } from "@/components/tradition-watch-shell";
import { reviewStatusLabel } from "@/lib/report-domain";
import { getCommunityReportStatus } from "@/lib/reports.functions";

type ReportStatusResult = {
  referenceCode: string;
  status: string;
  createdAt: string;
};

export const Route = createFileRoute("/report-status")({
  head: () => ({
    meta: [
      { title: "Check Report Status | Tradition Watch" },
      { name: "description", content: "Use your private Tradition Watch reference to check a report’s review status." },
      { property: "og:title", content: "Check Report Status | Tradition Watch" },
      { property: "og:description", content: "Check a report’s review status using its private reference number." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportStatusPage,
});

function ReportStatusPage() {
  const [referenceCode, setReferenceCode] = useState("");
  const [result, setResult] = useState<ReportStatusResult | null>(null);
  const [message, setMessage] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const checkStatus = useServerFn(getCommunityReportStatus);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setResult(null);
    setIsChecking(true);
    try {
      const response = await checkStatus({ data: { referenceCode: referenceCode.trim() } });
      if (response) setResult(response);
      else setMessage("No report was found with that reference. Check the full code and try again.");
    } catch {
      setMessage("No report was found with that reference. Check the full code and try again.");
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <TraditionWatchShell>
      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> Back home
        </Link>
        <div className="mt-6 max-w-2xl">
          <p className="text-xs font-semibold uppercase text-primary">Private report reference</p>
          <h1 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">Check report status</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Enter the reference you received after submitting a report. Only its status and submission date are shown here.
          </p>
        </div>

        <form className="mt-8 grid gap-4 border-y border-border py-6 sm:grid-cols-[1fr_auto] sm:items-end" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="reference-code">Report reference</Label>
            <Input
              id="reference-code"
              value={referenceCode}
              onChange={(event) => setReferenceCode(event.target.value.toUpperCase())}
              placeholder="TW-…"
              autoComplete="off"
              required
              maxLength={35}
              aria-describedby="reference-note"
            />
            <p id="reference-note" className="text-xs leading-5 text-muted-foreground">
              Keep this code private; it is the key to your status lookup.
            </p>
          </div>
          <Button type="submit" disabled={isChecking || !referenceCode.trim()}>
            <Search aria-hidden="true" /> {isChecking ? "Checking…" : "Check status"}
          </Button>
        </form>

        {message ? <p role="alert" className="mt-5 text-sm font-medium text-destructive">{message}</p> : null}
        {result ? (
          <section className="mt-6 border-l-4 border-leaf bg-leaf-soft p-5 sm:p-6" aria-live="polite">
            <div className="flex items-start gap-3">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-leaf" />
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">{result.referenceCode}</p>
                <h2 className="mt-2 font-display text-2xl text-foreground">{reviewStatusLabel(result.status)}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Submitted {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(result.createdAt))}. Your report details remain private.
                </p>
              </div>
            </div>
          </section>
        ) : null}
      </section>
    </TraditionWatchShell>
  );
}