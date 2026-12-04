import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, LoaderCircle, LogOut, Search, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TraditionWatchShell } from "@/components/tradition-watch-shell";
import { supabase } from "@/integrations/supabase/client";
import {
  getAdminReviewQueue,
  saveAdminReportReview,
  type AdminReviewReport,
} from "@/lib/admin-review.functions";
import {
  adminReviewSubmissionSchema,
  REPORT_REVIEW_STATUSES,
  REPORT_CATEGORIES,
  IMPACT_OPTIONS,
  REVIEW_STATUS_LABELS,
  reviewStatusLabel,
  type ReportReviewStatus,
} from "@/lib/report-domain";

type AccessState = "checking" | "signed_out" | "loading" | "denied" | "ready" | "error";

type ReviewDraft = {
  review_status: ReportReviewStatus;
  publication_approved: boolean;
  moderation_note: string;
  public_title: string;
  public_summary: string;
  public_community: string;
};

const emptyDraft: ReviewDraft = {
  review_status: "unreviewed",
  publication_approved: false,
  moderation_note: "",
  public_title: "",
  public_summary: "",
  public_community: "",
};

function draftFromReport(report: AdminReviewReport): ReviewDraft {
  return {
    review_status: report.review_status as ReportReviewStatus,
    publication_approved: report.publication_approved,
    moderation_note: report.moderation_note ?? "",
    public_title: report.public_title ?? "",
    public_summary: report.public_summary ?? "",
    public_community: report.public_community ?? "",
  };
}

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Private Report Review | Tradition Watch" },
      { name: "description", content: "A private workspace for authorized Tradition Watch report reviewers." },
      { property: "og:title", content: "Private Report Review | Tradition Watch" },
      { property: "og:description", content: "A private workspace for authorized Tradition Watch report reviewers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminReviewPage,
});

function AdminReviewPage() {
  const queryClient = useQueryClient();
  const listReports = useServerFn(getAdminReviewQueue);
  const saveReview = useServerFn(saveAdminReportReview);
  const [access, setAccess] = useState<AccessState>("checking");
  const [reports, setReports] = useState<AdminReviewReport[]>([]);
  const [totalReports, setTotalReports] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingQueue, setIsLoadingQueue] = useState(false);
  const [queueError, setQueueError] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ReviewDraft>(emptyDraft);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const loadQueue = useCallback(async (offset: number, replace: boolean) => {
    setIsLoadingQueue(true);
    setQueueError("");
    try {
      const result = await listReports({ data: { offset } });
      if (!result.authorized) {
        setReports([]);
        setSelectedReportId(null);
        setAccess("denied");
        return;
      }

      setTotalReports(result.total);
      setHasMore(result.hasMore);
      if (replace) {
        setReports(result.reports);
        const firstReport = result.reports[0];
        setSelectedReportId(firstReport?.id ?? null);
        setDraft(firstReport ? draftFromReport(firstReport) : emptyDraft);
      } else {
        setReports((current) => [...current, ...result.reports]);
      }
      setAccess("ready");
    } catch {
      setQueueError("The review queue could not be loaded. Please try again.");
      if (replace) setAccess("error");
    } finally {
      setIsLoadingQueue(false);
    }
  }, [listReports]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data.session) {
          setAccess("signed_out");
          return;
        }
        setAuthEmail(data.session.user.email ?? "");
        setAccess("loading");
        void loadQueue(0, true);
      })
      .catch(() => {
        if (active) setAccess("signed_out");
      });

    return () => {
      active = false;
    };
  }, [loadQueue]);

  const visibleReports = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase();
    return reports.filter((report) => {
      const matchesStatus = statusFilter === "all" || report.review_status === statusFilter;
      const searchableText = [
        report.reference_code,
        report.state_name,
        report.lga_name,
        report.community_name,
        report.practice_name ?? "",
        report.description,
        ...report.categories,
      ].join(" ").toLocaleLowerCase();
      return matchesStatus && (!query || searchableText.includes(query));
    });
  }, [reports, searchText, statusFilter]);

  const selectedReport = visibleReports.find((report) => report.id === selectedReportId)
    ?? visibleReports[0]
    ?? null;

  useEffect(() => {
    if (selectedReport) setDraft(draftFromReport(selectedReport));
    else setDraft(emptyDraft);
  }, [selectedReport?.id]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    setIsSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password,
      });
      if (error || !data.session) {
        setLoginError("Sign-in was unsuccessful. Check your email and password, then try again.");
        return;
      }

      setAuthEmail(data.user.email ?? loginEmail.trim());
      setPassword("");
      setAccess("loading");
      await loadQueue(0, true);
    } catch {
      setLoginError("Sign-in was unsuccessful. Check your email and password, then try again.");
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setQueueError("You could not be signed out. Please try again.");
      return;
    }
    setReports([]);
    setSelectedReportId(null);
    setAuthEmail("");
    setAccess("signed_out");
  }

  function chooseReport(report: AdminReviewReport) {
    setSelectedReportId(report.id);
    setDraft(draftFromReport(report));
    setSaveMessage("");
    setSaveError("");
  }

  async function handleSaveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedReport) return;

    setSaveMessage("");
    setSaveError("");
    const validation = adminReviewSubmissionSchema.safeParse({
      report_id: selectedReport.id,
      ...draft,
    });
    if (!validation.success) {
      setSaveError(validation.error.issues[0]?.message ?? "Review the publication details and try again.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveReview({ data: validation.data });
      if (!result.authorized) {
        setAccess("denied");
        return;
      }
      if (!result.saved) {
        setSaveError("This report could not be updated. Please try again.");
        return;
      }

      const savedDraft: ReviewDraft = {
        ...draft,
        moderation_note: draft.moderation_note.trim(),
        public_title: draft.public_title.trim(),
        public_summary: draft.public_summary.trim(),
        public_community: draft.public_community.trim(),
      };
      setDraft(savedDraft);
      setReports((current) => current.map((report) => report.id === selectedReport.id
        ? {
            ...report,
            ...savedDraft,
            moderation_note: savedDraft.moderation_note || null,
            public_title: savedDraft.public_title || null,
            public_summary: savedDraft.public_summary || null,
            public_community: savedDraft.public_community || null,
            updated_at: result.updatedAt,
          }
        : report));
      setSaveMessage(draft.publication_approved
        ? "This report was approved for publication."
        : "Review saved. This report remains unpublished.");
    } catch {
      setSaveError("This review could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <TraditionWatchShell>
      {access === "checking" || access === "loading" ? (
        <section className="mx-auto flex min-h-[55vh] w-full max-w-3xl items-center justify-center px-4 py-16">
          <p className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
            <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
            Checking administrator access…
          </p>
        </section>
      ) : null}

      {access === "signed_out" ? (
        <section className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase text-primary">Private review workspace</p>
          <h1 className="mt-2 font-display text-4xl text-foreground">Administrator sign in</h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-muted-foreground">
            Use an existing account assigned the administrator role. New accounts cannot be created here.
          </p>
          <form className="mt-8 grid gap-5 border-y border-border py-6" onSubmit={handleSignIn}>
            <div className="grid gap-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            {loginError ? <p role="alert" className="text-sm font-medium text-destructive">{loginError}</p> : null}
            <Button type="submit" disabled={isSigningIn}>
              {isSigningIn ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <ShieldCheck aria-hidden="true" />}
              {isSigningIn ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </section>
      ) : null}

      {access === "denied" ? (
        <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase text-primary">Private review workspace</p>
          <h1 className="mt-2 font-display text-4xl text-foreground">Administrator access required</h1>
          <p className="mt-4 leading-7 text-muted-foreground">
            This signed-in account does not have permission to view reports.
          </p>
          {authEmail ? <p className="mt-2 text-sm text-muted-foreground">Signed in as {authEmail}</p> : null}
          <Button type="button" variant="outline" className="mt-6" onClick={() => void handleSignOut()}>
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </section>
      ) : null}

      {access === "error" ? (
        <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="font-display text-3xl text-foreground">The review queue is unavailable.</h1>
          <p role="alert" className="mt-3 text-sm leading-6 text-muted-foreground">
            {queueError || "Please try again in a moment."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="button" onClick={() => void loadQueue(0, true)}>Try again</Button>
            <Button type="button" variant="outline" onClick={() => void handleSignOut()}>Sign out</Button>
          </div>
        </section>
      ) : null}

      {access === "ready" ? (
        <section className="mx-auto w-full max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
            <div>
              <p className="text-xs font-semibold uppercase text-primary">Private review workspace</p>
              <h1 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">Report review</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                Review submissions before making a carefully prepared summary public.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {authEmail ? <span className="hidden max-w-56 truncate text-xs text-muted-foreground sm:block">{authEmail}</span> : null}
              <Button type="button" variant="outline" size="sm" onClick={() => void handleSignOut()}>
                <LogOut aria-hidden="true" /> Sign out
              </Button>
            </div>
          </div>

          {queueError ? <p role="alert" className="mt-4 text-sm text-destructive">{queueError}</p> : null}

          <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(17rem,0.78fr)_minmax(0,1.5fr)]">
            <aside className="min-w-0" aria-label="Report queue">
              <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[minmax(0,1fr)_12rem] lg:grid-cols-1">
                <div className="grid gap-2">
                  <Label htmlFor="report-search">Search loaded reports</Label>
                  <div className="relative">
                    <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="report-search"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                      placeholder="Reference, place or practice"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="review-status-filter">Review status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger id="review-status-filter"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      {REPORT_REVIEW_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>{reviewStatusLabel(status)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 py-4">
                <p className="text-sm font-semibold text-foreground">Submissions</p>
                <p className="text-xs text-muted-foreground">{visibleReports.length} shown · {totalReports} total</p>
              </div>

              {visibleReports.length > 0 ? (
                <div className="divide-y divide-border border-y border-border">
                  {visibleReports.map((report) => (
                    <Button
                      key={report.id}
                      type="button"
                      variant="ghost"
                      aria-pressed={selectedReport?.id === report.id}
                      className={`h-auto w-full justify-start rounded-none px-3 py-4 text-left ${selectedReport?.id === report.id ? "bg-secondary" : "hover:bg-secondary/60"}`}
                      onClick={() => chooseReport(report)}
                    >
                      <span className="grid min-w-0 w-full gap-2 whitespace-normal">
                        <span className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-muted-foreground">{report.reference_code}</span>
                          <Badge variant="outline" className="rounded-sm">{reviewStatusLabel(report.review_status)}</Badge>
                        </span>
                        <span className="font-medium text-foreground">
                          {report.practice_name || report.categories[0] || "Community report"}
                        </span>
                        <span className="text-xs leading-5 text-muted-foreground">
                          {report.state_name} · {report.lga_name} · {report.community_name}
                        </span>
                        <span className="line-clamp-2 text-xs leading-5 text-muted-foreground">{report.description}</span>
                      </span>
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="border-y border-border py-8">
                  <h2 className="font-display text-xl text-foreground">
                    {reports.length === 0 ? "No reports have been submitted yet." : "No reports match these filters."}
                  </h2>
                  {reports.length > 0 ? (
                    <Button type="button" variant="ghost" className="mt-2 px-0" onClick={() => { setSearchText(""); setStatusFilter("all"); }}>
                      Clear filters
                    </Button>
                  ) : null}
                </div>
              )}

              {hasMore ? (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 w-full"
                  disabled={isLoadingQueue}
                  onClick={() => void loadQueue(reports.length, false)}
                >
                  {isLoadingQueue ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
                  {isLoadingQueue ? "Loading…" : "Load more reports"}
                </Button>
              ) : null}
            </aside>

            <div className="min-w-0 lg:border-l lg:border-border lg:pl-8">
              {selectedReport ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase text-primary">Private submission</p>
                      <h2 className="mt-2 break-words font-display text-3xl text-foreground">{selectedReport.reference_code}</h2>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Submitted {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(selectedReport.created_at))}
                      </p>
                    </div>
                    <Badge variant={selectedReport.publication_approved ? "secondary" : "outline"} className={selectedReport.publication_approved ? "rounded-sm bg-leaf-soft text-leaf" : "rounded-sm"}>
                      {selectedReport.publication_approved ? "Approved for publication" : "Private"}
                    </Badge>
                  </div>

                  <section className="py-6" aria-labelledby="report-details-heading">
                    <h3 id="report-details-heading" className="font-display text-2xl text-foreground">Report details</h3>
                    <dl className="mt-4 grid gap-4 border-y border-border py-5 sm:grid-cols-2">
                      <Detail label="State" value={selectedReport.state_name} />
                      <Detail label="Local government area" value={selectedReport.lga_name} />
                      <Detail label="Community" value={selectedReport.community_name} />
                      <Detail label="Specific location · private" value={selectedReport.specific_location} />
                      <Detail label="Community scope" value={selectedReport.community_scope.replaceAll("_", " ")} />
                      <Detail label="Practice name" value={selectedReport.practice_name} />
                      <Detail label="Current practice status" value={selectedReport.practice_status.replaceAll("_", " ")} />
                      <Detail label="Reporter mode" value={selectedReport.reporter_mode === "pseudonym" && selectedReport.reporter_pseudonym
                        ? `Pseudonym: ${selectedReport.reporter_pseudonym}`
                        : "Anonymous"} />
                    </dl>
                    <div className="grid gap-5 py-5">
                      <Detail label="Description" value={selectedReport.description} />
                      <Detail label="What happens" value={selectedReport.what_happens} />
                      <Detail label="Who is affected" value={selectedReport.affected_people} />
                      <Detail label="Who enforces or performs it" value={selectedReport.enforced_by} />
                      <Detail label="Voluntary status" value={selectedReport.voluntary_status} />
                      <Detail label="Consequences of refusal" value={selectedReport.refusal_consequences} />
                      <Detail label="Frequency" value={selectedReport.frequency} />
                      <Detail label="Other category" value={selectedReport.other_category} />
                      <Detail label="Impact explanation" value={selectedReport.impact_explanation} />
                    </div>
                    <div className="grid gap-5 border-t border-border py-5 sm:grid-cols-2">
                      <TagGroup title="Categories" values={selectedReport.categories} />
                      <TagGroup title="Reported impacts" values={selectedReport.impacts} />
                    </div>
                  </section>

                  <form className="grid gap-5 border-t border-border py-6" onSubmit={handleSaveReview}>
                    <div>
                      <p className="text-xs font-semibold uppercase text-primary">Moderation decision</p>
                      <h3 className="mt-2 font-display text-2xl text-foreground">Review and publication</h3>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="decision-status">Review status</Label>
                      <Select
                        value={draft.review_status}
                        onValueChange={(value) => setDraft((current) => ({ ...current, review_status: value as ReportReviewStatus }))}
                      >
                        <SelectTrigger id="decision-status"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {REPORT_REVIEW_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>{REVIEW_STATUS_LABELS[status] ?? status}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="public-title">Public title</Label>
                      <Input
                        id="public-title"
                        value={draft.public_title}
                        onChange={(event) => setDraft((current) => ({ ...current, public_title: event.target.value }))}
                        maxLength={160}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="public-community">Public community label (optional)</Label>
                      <Input
                        id="public-community"
                        value={draft.public_community}
                        onChange={(event) => setDraft((current) => ({ ...current, public_community: event.target.value }))}
                        maxLength={120}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="public-summary">Public summary</Label>
                      <Textarea
                        id="public-summary"
                        value={draft.public_summary}
                        onChange={(event) => setDraft((current) => ({ ...current, public_summary: event.target.value }))}
                        rows={5}
                        maxLength={4000}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="moderation-note">Private review note</Label>
                      <Textarea
                        id="moderation-note"
                        value={draft.moderation_note}
                        onChange={(event) => setDraft((current) => ({ ...current, moderation_note: event.target.value }))}
                        rows={3}
                        maxLength={2000}
                      />
                    </div>
                    <label htmlFor="approve-publication" className="flex items-start gap-3 border-y border-border py-4 text-sm leading-6 text-foreground">
                      <Checkbox
                        id="approve-publication"
                        checked={draft.publication_approved}
                        onCheckedChange={(checked) => setDraft((current) => ({ ...current, publication_approved: checked === true }))}
                        className="mt-1"
                      />
                      <span>Approve this curated summary for public viewing. Do not include names or details that could identify a survivor.</span>
                    </label>
                    {saveError ? <p role="alert" className="text-sm font-medium text-destructive">{saveError}</p> : null}
                    {saveMessage ? (
                      <p role="status" className="flex items-center gap-2 text-sm font-medium text-leaf">
                        <CheckCircle2 aria-hidden="true" className="size-4" /> {saveMessage}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs leading-5 text-muted-foreground">Only the public title, summary and optional community label are shown publicly.</p>
                      <Button type="submit" disabled={isSaving}>
                        {isSaving ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <ShieldCheck aria-hidden="true" />}
                        {isSaving ? "Saving…" : draft.publication_approved ? "Approve and publish" : "Save review"}
                      </Button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="border-y border-border py-8">
                  <h2 className="font-display text-2xl text-foreground">Select a report to review</h2>
                  <p className="mt-2 text-sm text-muted-foreground">Report details and moderation fields will appear here.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </TraditionWatchShell>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  if (!value?.trim()) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{value}</dd>
    </div>
  );
}

function TagGroup({ title, values }: { title: string; values: string[] }) {
  return (
    <div className="grid content-start gap-2">
      <h4 className="text-xs font-semibold text-muted-foreground">{title}</h4>
      <div className="flex flex-wrap gap-2">
        {values.map((value) => (
          <Badge key={value} variant="outline" className="h-auto whitespace-normal rounded-sm px-2 py-1 text-left leading-5">
            {value}
          </Badge>
        ))}
      </div>
    </div>
  );
}