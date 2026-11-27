import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TraditionWatchShell } from "@/components/tradition-watch-shell";
import { PRACTICE_STATUS_OPTIONS, reviewStatusLabel } from "@/lib/report-domain";
import { publicCasesQueryOptions } from "@/lib/reports.query";

export const Route = createFileRoute("/cases/$reference")({
  loader: async ({ context, params }) => {
    const cases = await context.queryClient.ensureQueryData(publicCasesQueryOptions);
    const caseRecord = cases.find((item) => item.reference_code === params.reference);
    if (!caseRecord) throw notFound();
    return { caseRecord };
  },
  head: ({ loaderData }) => {
    const title = loaderData?.caseRecord.title
      ? `${loaderData.caseRecord.title} | Tradition Watch`
      : "Public case | Tradition Watch";
    const description = loaderData?.caseRecord.summary ?? "A moderator-approved public summary from Tradition Watch.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: () => (
    <TraditionWatchShell>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl text-foreground">This case could not be loaded.</h1>
        <p className="mt-3 text-muted-foreground">Please return to the public case explorer and try again.</p>
        <Button asChild variant="outline" className="mt-5"><Link to="/explore">Explore cases</Link></Button>
      </section>
    </TraditionWatchShell>
  ),
  notFoundComponent: () => (
    <TraditionWatchShell>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl text-foreground">This case is not available publicly.</h1>
        <p className="mt-3 text-muted-foreground">It may still be under review or its summary may have been removed.</p>
        <Button asChild variant="outline" className="mt-5"><Link to="/explore">Explore public cases</Link></Button>
      </section>
    </TraditionWatchShell>
  ),
  component: PublicCasePage,
});

function PublicCasePage() {
  const { reference } = Route.useParams();
  const { data: cases } = useSuspenseQuery(publicCasesQueryOptions);
  const caseRecord = cases.find((item) => item.reference_code === reference);
  if (!caseRecord) return null;

  const practiceStatus = PRACTICE_STATUS_OPTIONS.find((option) => option.value === caseRecord.practice_status)?.label ?? "Uncertain";
  const submittedDate = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(caseRecord.created_at));

  return (
    <TraditionWatchShell>
      <article className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link to="/explore" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to public cases
        </Link>
        <header className="mt-7 border-b border-border pb-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">{caseRecord.reference_code}</span>
            <Badge variant="secondary" className="rounded-sm bg-leaf-soft text-leaf">{reviewStatusLabel(caseRecord.review_status)}</Badge>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-foreground sm:text-5xl">{caseRecord.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2"><MapPin aria-hidden="true" className="size-4" />{caseRecord.state_name}{caseRecord.lga_name ? ` · ${caseRecord.lga_name}` : ""}{caseRecord.community_name ? ` · ${caseRecord.community_name}` : ""}</span>
            <span>Reported {submittedDate}</span>
          </div>
        </header>

        <section className="grid gap-7 py-8 md:grid-cols-[minmax(0,1fr)_15rem]">
          <div>
            <h2 className="font-display text-2xl text-foreground">Public summary</h2>
            <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-foreground">{caseRecord.summary}</p>
            <h2 className="mt-8 font-display text-xl text-foreground">Categories</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {caseRecord.categories.map((category) => (
                <li key={category} className="border border-border px-3 py-2 text-sm text-muted-foreground">{category}</li>
              ))}
            </ul>
          </div>

          <aside className="h-fit border-l-2 border-gold pl-4">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Current practice status</p>
            <p className="mt-2 text-sm font-semibold text-foreground">{practiceStatus}</p>
            <p className="mt-5 text-xs font-semibold uppercase text-muted-foreground">Community</p>
            <p className="mt-2 text-sm text-foreground">{caseRecord.community_name || "Not disclosed"}</p>
            <p className="mt-5 text-xs leading-5 text-muted-foreground">
              This is an approved public summary. It does not include reporter or survivor identities.
            </p>
          </aside>
        </section>

        <div className="border-t border-border pt-5">
          <Button asChild variant="outline"><Link to="/explore">Return to case explorer</Link></Button>
        </div>
      </article>
    </TraditionWatchShell>
  );
}