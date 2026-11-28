import { useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, LockKeyhole, ShieldAlert } from "lucide-react";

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
import {
  COMMUNITY_SCOPE_OPTIONS,
  IMPACT_OPTIONS,
  lgasForState,
  NIGERIAN_STATES,
  PRACTICE_STATUS_OPTIONS,
  REPORT_CATEGORIES,
  reportStepSchemas,
  reportSubmissionSchema,
  type ReportSubmission,
} from "@/lib/report-domain";
import { submitCommunityReport } from "@/lib/reports.functions";

type ReportDraft = Omit<ReportSubmission, "good_faith_consent" | "privacy_consent"> & {
  good_faith_consent: boolean;
  privacy_consent: boolean;
};

const stepTitles = ["Location", "Practice", "Category and impact", "Privacy and consent"];
const progressWidths = ["w-1/4", "w-1/2", "w-3/4", "w-full"] as const;

const initialDraft: ReportDraft = {
  state_name: "",
  lga_name: "",
  community_name: "",
  specific_location: "",
  community_scope: "unsure",
  practice_name: "",
  description: "",
  what_happens: "",
  affected_people: "",
  enforced_by: "",
  voluntary_status: "uncertain",
  refusal_consequences: "",
  frequency: "",
  practice_status: "uncertain",
  categories: [],
  other_category: "",
  impacts: [],
  impact_explanation: "",
  reporter_mode: "anonymous",
  reporter_pseudonym: "",
  good_faith_consent: false,
  privacy_consent: false,
};

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [
      { title: "Report a Practice | Tradition Watch" },
      { name: "description", content: "Submit a private, anonymous report about a harmful traditional practice affecting women or girls in Nigeria." },
      { property: "og:title", content: "Report a Practice | Tradition Watch" },
      { property: "og:description", content: "Share community information privately. New reports are reviewed before anything is made public." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportPage,
});

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs leading-5 text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ReportPage() {
  const [form, setForm] = useState<ReportDraft>(initialDraft);
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [referenceCode, setReferenceCode] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submit = useServerFn(submitCommunityReport);
  const lgaOptions = lgasForState(form.state_name);
  const progressWidth = progressWidths[step] ?? "w-full";

  function update<K extends keyof ReportDraft>(key: K, value: ReportDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function continueStep() {
    const schema = reportStepSchemas[step];
    if (!schema) return;
    const checked = schema.safeParse(form);
    if (!checked.success) {
      setFormError(checked.error.issues[0]?.message ?? "Please review this step.");
      return;
    }
    setFormError("");
    setStep((current) => Math.min(current + 1, stepTitles.length - 1));
  }

  function toggleCategory(value: (typeof REPORT_CATEGORIES)[number]) {
    setForm((current) => ({
      ...current,
      categories: current.categories.includes(value)
        ? current.categories.filter((item) => item !== value)
        : [...current.categories, value],
    }));
  }

  function toggleImpact(value: (typeof IMPACT_OPTIONS)[number]) {
    setForm((current) => ({
      ...current,
      impacts: current.impacts.includes(value)
        ? current.impacts.filter((item) => item !== value)
        : [...current.impacts, value],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < stepTitles.length - 1) {
      continueStep();
      return;
    }

    setFormError("");
    setRequestError("");
    const checked = reportSubmissionSchema.safeParse(form);
    if (!checked.success) {
      setFormError(checked.error.issues[0]?.message ?? "Please review the details.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submit({ data: checked.data });
      if (result.ok) {
        setReferenceCode(result.referenceCode);
      } else {
        setRequestError("Too many reports have been sent from this connection recently. Please try again later.");
      }
    } catch {
      setRequestError("Your report could not be saved. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (referenceCode) {
    return (
      <TraditionWatchShell>
        <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="border-l-4 border-leaf bg-leaf-soft p-5 sm:p-7">
            <CheckCircle2 aria-hidden="true" className="size-8 text-leaf" />
            <h1 className="mt-4 font-display text-3xl text-foreground">Your report has been received.</h1>
            <p className="mt-3 max-w-xl leading-7 text-muted-foreground">
              It is private and marked unreviewed. Keep this reference to check its review status later.
            </p>
            <div className="mt-6 border border-border bg-background p-4">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Private report reference</p>
              <code className="mt-2 block break-all text-lg font-semibold text-foreground">{referenceCode}</code>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <Link to="/report-status">Check report status <ArrowRight aria-hidden="true" /></Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/">Return home</Link>
              </Button>
            </div>
          </div>
        </section>
      </TraditionWatchShell>
    );
  }

  return (
    <TraditionWatchShell>
      <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> Back home
        </Link>
        <div className="mt-6 max-w-2xl">
          <p className="text-xs font-semibold uppercase text-primary">Private submission · Nigeria</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-foreground sm:text-5xl">Report a practice</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Share what you know in your own words. You can report anonymously; your report will not be published automatically.
          </p>
        </div>

        <div className="mt-8 border border-border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foreground">Step {step + 1} of {stepTitles.length}: {stepTitles[step]}</p>
            <p className="text-xs text-muted-foreground">Your report stays private while it is reviewed.</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Report progress" aria-valuemin={1} aria-valuemax={stepTitles.length} aria-valuenow={step + 1}>
            <div className={`h-full ${progressWidth} rounded-full bg-leaf transition-all`} />
          </div>

          <form className="mt-7 grid gap-7" onSubmit={handleSubmit} noValidate>
            {step === 0 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="state-name" label="State">
                  <Select value={form.state_name} onValueChange={(value) => setForm((current) => ({ ...current, state_name: value, lga_name: "" }))}>
                    <SelectTrigger id="state-name" aria-label="State"><SelectValue placeholder="Choose a state" /></SelectTrigger>
                    <SelectContent>
                      {NIGERIAN_STATES.map((stateName) => <SelectItem key={stateName} value={stateName}>{stateName}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field id="lga-name" label="Local Government Area" hint="Suggestions depend on the state; you can type a local name if it is missing.">
                  <Input id="lga-name" list="report-lga-options" value={form.lga_name} onChange={(event) => update("lga_name", event.target.value)} autoComplete="off" />
                  <datalist id="report-lga-options">
                    {lgaOptions.map((lga) => <option key={lga} value={lga} />)}
                  </datalist>
                </Field>
                <Field id="community-name" label="Community, town or village">
                  <Input id="community-name" value={form.community_name} onChange={(event) => update("community_name", event.target.value)} maxLength={120} />
                </Field>
                <Field id="specific-location" label="Nearby landmark (optional)" hint="Do not enter a household address or exact coordinates.">
                  <Input id="specific-location" value={form.specific_location} onChange={(event) => update("specific_location", event.target.value)} maxLength={150} />
                </Field>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="community-scope">Where does the practice occur?</Label>
                  <Select value={form.community_scope} onValueChange={(value) => update("community_scope", value as ReportDraft["community_scope"])}>
                    <SelectTrigger id="community-scope"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {COMMUNITY_SCOPE_OPTIONS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="grid gap-5">
                <Field id="practice-name" label="Name of the practice (if locally known)">
                  <Input id="practice-name" value={form.practice_name} onChange={(event) => update("practice_name", event.target.value)} maxLength={120} />
                </Field>
                <Field id="description" label="Describe the practice" hint="Please share at least a few sentences. Avoid names or details that could identify a survivor.">
                  <Textarea id="description" value={form.description} onChange={(event) => update("description", event.target.value)} rows={5} maxLength={5000} />
                </Field>
                <Field id="what-happens" label="What happens during the practice? (optional)">
                  <Textarea id="what-happens" value={form.what_happens} onChange={(event) => update("what_happens", event.target.value)} rows={3} maxLength={2500} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="affected-people" label="Who is affected? (optional)">
                    <Input id="affected-people" value={form.affected_people} onChange={(event) => update("affected_people", event.target.value)} maxLength={800} />
                  </Field>
                  <Field id="enforced-by" label="Who enforces or performs it? (optional)">
                    <Input id="enforced-by" value={form.enforced_by} onChange={(event) => update("enforced_by", event.target.value)} maxLength={800} />
                  </Field>
                  <Field id="voluntary-status" label="Is it compulsory or voluntary?">
                    <Select value={form.voluntary_status ?? "uncertain"} onValueChange={(value) => update("voluntary_status", value as ReportDraft["voluntary_status"])}>
                      <SelectTrigger id="voluntary-status"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="compulsory">Compulsory</SelectItem>
                        <SelectItem value="voluntary">Voluntary</SelectItem>
                        <SelectItem value="uncertain">Uncertain</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field id="frequency" label="How often does it occur? (optional)">
                    <Input id="frequency" value={form.frequency} onChange={(event) => update("frequency", event.target.value)} maxLength={100} />
                  </Field>
                </div>
                <Field id="refusal-consequences" label="What may happen if someone refuses? (optional)">
                  <Textarea id="refusal-consequences" value={form.refusal_consequences} onChange={(event) => update("refusal_consequences", event.target.value)} rows={3} maxLength={1500} />
                </Field>
                <Field id="practice-status" label="How is the practice occurring now?">
                  <Select value={form.practice_status} onValueChange={(value) => update("practice_status", value as ReportDraft["practice_status"])}>
                    <SelectTrigger id="practice-status"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PRACTICE_STATUS_OPTIONS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-8">
                <fieldset className="grid gap-3">
                  <legend className="text-sm font-medium text-foreground">Categories <span className="text-muted-foreground">(choose all that apply)</span></legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {REPORT_CATEGORIES.map((category, index) => {
                      const id = `category-${index}`;
                      return (
                        <label key={category} htmlFor={id} className="flex min-h-11 items-start gap-3 border border-border px-3 py-3 text-sm leading-5 text-foreground">
                          <Checkbox id={id} checked={form.categories.includes(category)} onCheckedChange={() => toggleCategory(category)} className="mt-0.5" />
                          <span>{category}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                {form.categories.includes("Other harmful traditional practices") ? (
                  <Field id="other-category" label="Name the other practice">
                    <Input id="other-category" value={form.other_category} onChange={(event) => update("other_category", event.target.value)} maxLength={120} />
                  </Field>
                ) : null}
                <fieldset className="grid gap-3">
                  <legend className="text-sm font-medium text-foreground">Impact on women and girls <span className="text-muted-foreground">(choose all that apply)</span></legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {IMPACT_OPTIONS.map((impact, index) => {
                      const id = `impact-${index}`;
                      return (
                        <label key={impact} htmlFor={id} className="flex min-h-11 items-start gap-3 border border-border px-3 py-3 text-sm leading-5 text-foreground">
                          <Checkbox id={id} checked={form.impacts.includes(impact)} onCheckedChange={() => toggleImpact(impact)} className="mt-0.5" />
                          <span>{impact}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <Field id="impact-explanation" label="Anything else about the impact? (optional)">
                  <Textarea id="impact-explanation" value={form.impact_explanation} onChange={(event) => update("impact_explanation", event.target.value)} rows={3} maxLength={1500} />
                </Field>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="grid gap-6">
                <section className="flex items-start gap-3 border border-gold/70 bg-gold/20 p-4" aria-labelledby="evidence-safety-title">
                  <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-gold-foreground" />
                  <div>
                    <h2 id="evidence-safety-title" className="text-sm font-semibold text-foreground">Protect people’s safety</h2>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      Supporting files are not collected in this version. Do not include intimate images, identifiable images of survivors or children, private medical records, or anything shared without appropriate consent.
                    </p>
                  </div>
                </section>

                <fieldset className="grid gap-3">
                  <legend className="text-sm font-medium text-foreground">How would you like to be identified?</legend>
                  <label htmlFor="report-mode-anonymous" className="flex items-center gap-3 border border-border px-4 py-3 text-sm text-foreground">
                    <input id="report-mode-anonymous" type="radio" name="reporter-mode" value="anonymous" checked={form.reporter_mode === "anonymous"} onChange={() => update("reporter_mode", "anonymous")} className="size-4 accent-primary" />
                    Submit anonymously
                  </label>
                  <label htmlFor="report-mode-pseudonym" className="flex items-center gap-3 border border-border px-4 py-3 text-sm text-foreground">
                    <input id="report-mode-pseudonym" type="radio" name="reporter-mode" value="pseudonym" checked={form.reporter_mode === "pseudonym"} onChange={() => update("reporter_mode", "pseudonym")} className="size-4 accent-primary" />
                    Use a pseudonym
                  </label>
                </fieldset>
                {form.reporter_mode === "pseudonym" ? (
                  <Field id="reporter-pseudonym" label="Pseudonym">
                    <Input id="reporter-pseudonym" value={form.reporter_pseudonym} onChange={(event) => update("reporter_pseudonym", event.target.value)} maxLength={60} />
                  </Field>
                ) : null}

                <div className="grid gap-3 border-t border-border pt-5">
                  <label htmlFor="good-faith-consent" className="flex items-start gap-3 text-sm leading-6 text-foreground">
                    <Checkbox id="good-faith-consent" checked={form.good_faith_consent} onCheckedChange={(checked) => update("good_faith_consent", checked === true)} className="mt-1" />
                    <span>I am sharing this information in good faith and understand it may be reviewed and independently verified.</span>
                  </label>
                  <label htmlFor="privacy-consent" className="flex items-start gap-3 text-sm leading-6 text-foreground">
                    <Checkbox id="privacy-consent" checked={form.privacy_consent} onCheckedChange={(checked) => update("privacy_consent", checked === true)} className="mt-1" />
                    <span>I understand personal details and sensitive information will not be displayed publicly, and this portal is not an emergency service.</span>
                  </label>
                </div>
              </div>
            ) : null}

            {formError ? <p role="alert" className="text-sm font-medium text-destructive">{formError}</p> : null}
            {requestError ? <p role="alert" className="text-sm font-medium text-destructive">{requestError}</p> : null}

            <div className="flex flex-col-reverse justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <LockKeyhole aria-hidden="true" className="size-4" />
                <span>No account or contact details required</span>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                {step > 0 ? (
                  <Button type="button" variant="outline" onClick={() => { setStep((current) => Math.max(current - 1, 0)); setFormError(""); }}>
                    <ArrowLeft aria-hidden="true" /> Back
                  </Button>
                ) : null}
                {step < stepTitles.length - 1 ? (
                  <Button type="button" onClick={continueStep}>Continue <ArrowRight aria-hidden="true" /></Button>
                ) : (
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Sending…" : "Submit report"}
                    {!isSubmitting ? <Check aria-hidden="true" /> : null}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </div>
      </section>
    </TraditionWatchShell>
  );
}