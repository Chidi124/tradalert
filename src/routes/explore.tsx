import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { zodValidator } from "@tanstack/zod-adapter";
import { ArrowRight, Search } from "lucide-react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TraditionWatchShell } from "@/components/tradition-watch-shell";
import {
  IMPACT_OPTIONS,
  NIGERIAN_STATES,
  PRACTICE_STATUS_OPTIONS,
  REPORT_CATEGORIES,
  REVIEW_STATUS_LABELS,
  reviewStatusLabel,
} from "@/lib/report-domain";
import { publicCasesQueryOptions } from "@/lib/reports.query";

const exploreSearchSchema = z.object({
  q: z.string().optional(),
  state: z.string().optional(),
  category: z.string().optional(),
  status: z.string().optional(),
  practice: z.string().optional(),
});

const publicStatusOptions = Object.entries(REVIEW_STATUS_LABELS)
  .filter(([value]) => ["community_supported", "independently_verified", "disputed", "historical"].includes(value))
  .map(([value, label]) => ({ value, label }));

export const Route = createFileRoute("/explore")({
  validateSearch: zodValidator(exploreSearchSchema),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicCasesQueryOptions),
  head: () => ({
    meta: [
      { title: "Explore Public Cases | Tradition Watch" },
      { name: "description", content: "Search moderator-approved public case summaries by state, category and verification status." },
      { property: "og:title", content: "Explore Public Cases | Tradition Watch" },
      { property: "og:description", content: "Browse public summaries only after review and approval." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => (
    <TraditionWatchShell>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl text-foreground">The public case list is unavailable right now.</h1>
        <p className="mt-3 text-muted-foreground">Please try again in a moment.</p>
      </section>
    </TraditionWatchShell>
  ),
  notFoundComponent: () => <div className="min-h-screen bg-background" />,
  component: ExplorePage,
});

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={(next) => onChange(next === "all" ? "" : next)}>
        <SelectTrigger id={id}><SelectValue placeholder={`All ${label.toLowerCase()}s`} /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All {label.toLowerCase()}s</SelectItem>
          {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function ExplorePage() {
  const { data: cases } = useSuspenseQuery(publicCasesQueryOptions);
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/explore" });

  function updateSearch(key: "q" | "state" | "category" | "status" | "practice", value: string) {
    const nextValue = value || undefined;
    void navigate({
      search: (previous) => ({
        q: key === "q" ? nextValue : previous.q,
        state: key === "state" ? nextValue : previous.state,
        category: key === "category" ? nextValue : previous.category,
        status: key === "status" ? nextValue : previous.status,
        practice: key === "practice" ? nextValue : previous.practice,
      }),
      replace: true,
    });
  }

  function clearFilters() {
    void navigate({
      search: { q: undefined, state: undefined, category: undefined, status: undefined, practice: undefined },
      replace: true,
    });
  }

  const query = search.q?.trim().toLocaleLowerCase() ?? "";
  const matchingCases = cases.filter((item) => {
    const searchText = [item.title, item.summary, item.state_name, item.lga_name, item.community_name, ...item.categories]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    const matchesQuery = !query || searchText.includes(query);
    const matchesState = !search.state || item.state_name === search.state;
    const matchesCategory = !search.category || item.categories.includes(search.category);
    const matchesStatus = !search.status || item.review_status === search.status;
    const matchesPractice = !search.practice || item.practice_status === search.practice;
    return matchesQuery && matchesState && matchesCategory && matchesStatus && matchesPractice;
  });
  const hasFilters = Boolean(query || search.state || search.category || search.status || search.practice);

  return (
    <TraditionWatchShell>
      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase text-primary">Public case explorer</p>
          <h1 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">Explore cases</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Only moderator-approved summaries appear here. Reporter identities and unreviewed details are never included.
          </p>
        </div>

        <section className="mt-8 border-y border-border py-5" aria-label="Case filters">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="grid gap-2 lg:col-span-2">
              <label htmlFor="case-search" className="text-xs font-semibold text-muted-foreground">Search public summaries</label>
              <div className="relative">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="case-search"
                  type="search"
                  value={search.q ?? ""}
                  onChange={(event) => updateSearch("q", event.target.value)}
                  placeholder="Practice, place or keyword"
                  className="pl-9"
                />
              </div>
            </div>
            <FilterSelect
              id="filter-state"
              label="State"
              value={search.state ?? ""}
              options={NIGERIAN_STATES.map((stateName) => ({ value: stateName, label: stateName }))}
              onChange={(value) => updateSearch("state", value)}
            />
            <FilterSelect
              id="filter-category"
              label="Category"
              value={search.category ?? ""}
              options={REPORT_CATEGORIES.map((category) => ({ value: category, label: category }))}
              onChange={(value) => updateSearch("category", value)}
            />
            <FilterSelect
              id="filter-status"
              label="Verification"
              value={search.status ?? ""}
              options={publicStatusOptions}
              onChange={(value) => updateSearch("status", value)}
            />
            <FilterSelect
              id="filter-practice"
              label="Practice status"
              value={search.practice ?? ""}
              options={PRACTICE_STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
              onChange={(value) => updateSearch("practice", value)}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {matchingCases.length} {matchingCases.length === 1 ? "public case" : "public cases"}
            </p>
            {hasFilters ? <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>Clear filters</Button> : null}
          </div>
        </section>

        {matchingCases.length > 0 ? (
          <div className="divide-y divide-border">
            {matchingCases.map((item) => (
              <article key={item.reference_code} className="grid gap-4 py-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">{item.reference_code}</span>
                    <Badge variant="secondary" className="rounded-sm bg-leaf-soft text-leaf">{reviewStatusLabel(item.review_status)}</Badge>
                  </div>
                  <h2 className="mt-2 font-display text-2xl text-foreground">{item.title}</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{item.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.categories.map((category) => (
                      <span key={category} className="border border-border px-2 py-1 text-xs text-muted-foreground">{category}</span>
                    ))}
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground">
                    {item.state_name}{item.lga_name ? ` · ${item.lga_name}` : ""}{item.community_name ? ` · ${item.community_name}` : ""}
                  </p>
                </div>
                <Button asChild variant="outline" className="self-start">
                  <Link to="/cases/$reference" params={{ reference: item.reference_code }}>
                    View case <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        ) : (
          <div className="border-l-2 border-gold py-8 pl-5">
            <h2 className="font-display text-2xl text-foreground">
              {cases.length === 0 && !hasFilters ? "No public cases are available yet." : "No cases match these filters."}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {cases.length === 0 && !hasFilters
                ? "Reports stay private until a moderator approves a public summary."
                : "Try another state, category or search term."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {hasFilters ? <Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button> : null}
              <Button asChild><Link to="/report">Report a practice <ArrowRight aria-hidden="true" /></Link></Button>
            </div>
          </div>
        )}
      </section>
    </TraditionWatchShell>
  );
}