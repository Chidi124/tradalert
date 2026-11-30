import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, CircleCheck, MapPin, ShieldCheck } from "lucide-react";

import communityImage from "@/assets/community-dialogue.png.asset.json";
import { Button } from "@/components/ui/button";
import { TraditionWatchShell } from "@/components/tradition-watch-shell";
import { reviewStatusLabel } from "@/lib/report-domain";
import { publicCasesQueryOptions } from "@/lib/reports.query";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicCasesQueryOptions),
  head: () => ({
    meta: [
      { title: "Tradition Watch | Documenting Harmful Practices" },
      { name: "description", content: "Document harmful practices, amplify community voices, and support dignity and justice across Nigeria." },
      { property: "og:title", content: "Tradition Watch | Documenting Harmful Practices" },
      { property: "og:description", content: "A careful, community-led record with privacy and dignity at its centre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => (
    <TraditionWatchShell>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl text-foreground">The public record is unavailable right now.</h1>
        <p className="mt-3 text-muted-foreground">Please try again in a moment.</p>
      </section>
    </TraditionWatchShell>
  ),
  notFoundComponent: () => <div className="min-h-screen bg-background" />,
  component: HomePage,
});

function HomePage() {
  const { data: publicCases } = useSuspenseQuery(publicCasesQueryOptions);
  const latestCases = publicCases.slice(0, 2);

  return (
    <TraditionWatchShell>
      <section className="relative isolate overflow-hidden bg-brand text-brand-foreground">
        <img
          src={communityImage.url}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-brand/80" aria-hidden="true" />
        <div className="mx-auto grid min-h-[27rem] w-full max-w-7xl content-center gap-10 px-4 py-10 sm:px-6 sm:py-14 md:min-h-[32rem] md:grid-cols-[minmax(0,1.2fr)_minmax(15rem,0.8fr)] md:items-center lg:px-8">
          <div className="max-w-3xl">
            <p className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase text-gold">
              <span className="size-2 rounded-full bg-gold" aria-hidden="true" />
              Community record · Nigeria
            </p>
            <h1 className="max-w-3xl font-display text-4xl font-medium leading-[1.08] sm:text-5xl">
              Breaking the Silence on Harmful Traditional Practices
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-brand-foreground/90 sm:text-lg">
              Every community has a story. Help document practices that harm women and girls, share community knowledge, and support safer, more equitable communities.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild className="bg-gold text-gold-foreground hover:bg-gold/90">
                <Link to="/report">
                  Report a practice <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-brand-foreground/50 bg-background text-foreground hover:bg-secondary">
                <Link to="/explore">Explore public cases</Link>
              </Button>
              <Button asChild variant="ghost" className="justify-start text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground sm:justify-center">
                <Link to="/report-status">Check a report <ArrowDown aria-hidden="true" /></Link>
              </Button>
            </div>
          </div>

          <div className="hidden max-w-sm border-l border-brand-foreground/40 pl-5 md:block md:justify-self-end">
            <p className="font-display text-2xl leading-snug">
              “Your report can help strengthen advocacy and protect dignity.”
            </p>
            <p className="mt-4 text-sm text-brand-foreground/80">
              Tradition Watch · Documenting. Listening. Promoting justice.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-[0.8fr_1.2fr] md:py-18 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase text-primary">A careful record</p>
          <h2 className="mt-3 max-w-md font-display text-3xl leading-tight text-foreground sm:text-4xl">
            Community knowledge can help change what happens next.
          </h2>
          <p className="mt-4 max-w-md text-base leading-7 text-muted-foreground">
            Traditions can preserve identity and belonging. When a practice causes harm, documenting its impact can support community-led change.
          </p>
          <Link
            to="/report"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Begin a report <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid content-start gap-5">
          <div className="flex items-start gap-4 border-b border-border pb-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-leaf-soft text-leaf">
              <MapPin aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h3 className="font-semibold text-foreground">Place matters</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Choose a state, local government area and community. A household address or exact coordinates are not required.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 border-b border-border pb-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/50 text-gold-foreground">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h3 className="font-semibold text-foreground">Privacy before publication</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                New reports are private and unreviewed. Only a moderator-approved public summary can appear in the case explorer.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <CircleCheck aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h3 className="font-semibold text-foreground">A reference you can keep</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Anonymous contributors receive a private reference for checking the report’s review status later.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-secondary/50">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-primary">Public record</p>
              <h2 className="mt-2 font-display text-3xl text-foreground">Recent cases</h2>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/explore">Explore all cases <ArrowRight aria-hidden="true" /></Link>
            </Button>
          </div>

          {latestCases.length > 0 ? (
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {latestCases.map((item) => (
                <article key={item.reference_code} className="border border-border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground">{item.reference_code}</p>
                  <h3 className="mt-2 font-display text-xl text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.summary}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{item.state_name}{item.lga_name ? ` · ${item.lga_name}` : ""}</span>
                    <span aria-hidden="true">·</span>
                    <span>{reviewStatusLabel(item.review_status)}</span>
                  </div>
                  <Link
                    to="/cases/$reference"
                    params={{ reference: item.reference_code }}
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Read public summary <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-6 max-w-2xl border-l-2 border-gold pl-4 text-sm leading-6 text-muted-foreground">
              No cases have been approved for public viewing yet. Reports remain private until they are reviewed.
            </p>
          )}
        </div>
      </section>
    </TraditionWatchShell>
  );
}