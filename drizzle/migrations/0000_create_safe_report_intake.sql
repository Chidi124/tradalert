CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  reference_code text NOT NULL UNIQUE DEFAULT 'TW-' || pg_catalog.upper(pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', '')),
  country text NOT NULL DEFAULT 'Nigeria',
  state_name text NOT NULL,
  lga_name text NOT NULL,
  community_name text NOT NULL,
  specific_location text,
  community_scope text NOT NULL,
  practice_name text,
  description text NOT NULL,
  what_happens text,
  affected_people text,
  enforced_by text,
  voluntary_status text,
  refusal_consequences text,
  frequency text,
  practice_status text NOT NULL,
  categories text[] NOT NULL,
  other_category text,
  impacts text[] NOT NULL,
  impact_explanation text,
  reporter_mode text NOT NULL DEFAULT 'anonymous',
  reporter_pseudonym text,
  good_faith_consent boolean NOT NULL DEFAULT false,
  privacy_consent boolean NOT NULL DEFAULT false,
  review_status text NOT NULL DEFAULT 'unreviewed',
  moderation_note text,
  public_title text,
  public_summary text,
  public_community text,
  publication_approved boolean NOT NULL DEFAULT false,
  submitted_by uuid,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT reports_scope_check CHECK (community_scope IN ('across_community', 'some_groups', 'unsure')),
  CONSTRAINT reports_practice_status_check CHECK (practice_status IN ('ongoing', 'occasional', 'discontinued', 'declining', 'uncertain')),
  CONSTRAINT reports_reporter_mode_check CHECK (reporter_mode IN ('anonymous', 'pseudonym', 'account', 'organisation')),
  CONSTRAINT reports_review_status_check CHECK (review_status IN ('unreviewed', 'under_review', 'community_supported', 'independently_verified', 'disputed', 'historical', 'insufficient_information', 'rejected')),
  CONSTRAINT reports_categories_nonempty CHECK (cardinality(categories) > 0),
  CONSTRAINT reports_impacts_nonempty CHECK (cardinality(impacts) > 0)
);
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trusted server access to reports" ON public.reports FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE public.report_submission_limits (
  fingerprint_hash text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  submission_count integer NOT NULL DEFAULT 0,
  CONSTRAINT report_submission_limits_hash_check CHECK (fingerprint_hash ~ '^[a-f0-9]{64}$'),
  CONSTRAINT report_submission_limits_count_check CHECK (submission_count >= 0)
);
GRANT ALL ON public.report_submission_limits TO service_role;
ALTER TABLE public.report_submission_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trusted server access to report limits" ON public.report_submission_limits FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE INDEX reports_created_at_idx ON public.reports (created_at DESC);
CREATE INDEX reports_review_status_idx ON public.reports (review_status, publication_approved);

CREATE OR REPLACE FUNCTION public.submit_community_report(p_report jsonb, p_fingerprint_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
  v_reference text;
BEGIN
  IF p_fingerprint_hash IS NULL OR p_fingerprint_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid submission fingerprint';
  END IF;

  INSERT INTO public.report_submission_limits AS current_limit (fingerprint_hash, window_started_at, submission_count)
  VALUES (p_fingerprint_hash, pg_catalog.now(), 1)
  ON CONFLICT (fingerprint_hash) DO UPDATE
  SET window_started_at = CASE
        WHEN current_limit.window_started_at <= pg_catalog.now() - interval '1 hour' THEN pg_catalog.now()
        ELSE current_limit.window_started_at
      END,
      submission_count = CASE
        WHEN current_limit.window_started_at <= pg_catalog.now() - interval '1 hour' THEN 1
        ELSE current_limit.submission_count + 1
      END
  RETURNING submission_count INTO v_count;

  IF v_count > 5 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'error', 'rate_limited');
  END IF;

  IF p_report IS NULL OR pg_catalog.jsonb_typeof(p_report) <> 'object'
    OR pg_catalog.length(pg_catalog.btrim(pg_catalog.coalesce(p_report->>'state_name', ''))) NOT BETWEEN 2 AND 80
    OR pg_catalog.length(pg_catalog.btrim(pg_catalog.coalesce(p_report->>'lga_name', ''))) NOT BETWEEN 2 AND 100
    OR pg_catalog.length(pg_catalog.btrim(pg_catalog.coalesce(p_report->>'community_name', ''))) NOT BETWEEN 2 AND 120
    OR pg_catalog.length(pg_catalog.btrim(pg_catalog.coalesce(p_report->>'description', ''))) NOT BETWEEN 30 AND 5000
    OR pg_catalog.jsonb_typeof(p_report->'categories') <> 'array'
    OR pg_catalog.jsonb_array_length(p_report->'categories') = 0
    OR pg_catalog.jsonb_typeof(p_report->'impacts') <> 'array'
    OR pg_catalog.jsonb_array_length(p_report->'impacts') = 0
    OR p_report->>'community_scope' NOT IN ('across_community', 'some_groups', 'unsure')
    OR p_report->>'practice_status' NOT IN ('ongoing', 'occasional', 'discontinued', 'declining', 'uncertain')
    OR p_report->>'reporter_mode' NOT IN ('anonymous', 'pseudonym')
    OR p_report->>'good_faith_consent' <> 'true'
    OR p_report->>'privacy_consent' <> 'true' THEN
    RAISE EXCEPTION 'Report details are incomplete or invalid';
  END IF;

  INSERT INTO public.reports (
    state_name, lga_name, community_name, specific_location, community_scope,
    practice_name, description, what_happens, affected_people, enforced_by,
    voluntary_status, refusal_consequences, frequency, practice_status, categories,
    other_category, impacts, impact_explanation, reporter_mode, reporter_pseudonym,
    good_faith_consent, privacy_consent
  ) VALUES (
    pg_catalog.btrim(p_report->>'state_name'),
    pg_catalog.btrim(p_report->>'lga_name'),
    pg_catalog.btrim(p_report->>'community_name'),
    NULLIF(pg_catalog.btrim(p_report->>'specific_location'), ''),
    p_report->>'community_scope',
    NULLIF(pg_catalog.btrim(p_report->>'practice_name'), ''),
    pg_catalog.btrim(p_report->>'description'),
    NULLIF(pg_catalog.btrim(p_report->>'what_happens'), ''),
    NULLIF(pg_catalog.btrim(p_report->>'affected_people'), ''),
    NULLIF(pg_catalog.btrim(p_report->>'enforced_by'), ''),
    NULLIF(pg_catalog.btrim(p_report->>'voluntary_status'), ''),
    NULLIF(pg_catalog.btrim(p_report->>'refusal_consequences'), ''),
    NULLIF(pg_catalog.btrim(p_report->>'frequency'), ''),
    p_report->>'practice_status',
    ARRAY(SELECT pg_catalog.jsonb_array_elements_text(p_report->'categories')),
    NULLIF(pg_catalog.btrim(p_report->>'other_category'), ''),
    ARRAY(SELECT pg_catalog.jsonb_array_elements_text(p_report->'impacts')),
    NULLIF(pg_catalog.btrim(p_report->>'impact_explanation'), ''),
    p_report->>'reporter_mode',
    NULLIF(pg_catalog.btrim(p_report->>'reporter_pseudonym'), ''),
    true,
    true
  ) RETURNING reference_code INTO v_reference;

  RETURN pg_catalog.jsonb_build_object('ok', true, 'reference_code', v_reference);
END;
$$;
REVOKE ALL ON FUNCTION public.submit_community_report(jsonb, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_community_report(jsonb, text) TO service_role;

CREATE OR REPLACE FUNCTION public.get_report_status(p_reference_code text)
RETURNS TABLE(reference_code text, review_status text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.reference_code, r.review_status, r.created_at
  FROM public.reports AS r
  WHERE r.reference_code = pg_catalog.upper(pg_catalog.btrim(p_reference_code))
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_report_status(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_report_status(text) TO service_role;

CREATE OR REPLACE FUNCTION public.list_public_cases()
RETURNS TABLE(
  reference_code text,
  title text,
  state_name text,
  lga_name text,
  community_name text,
  categories text[],
  summary text,
  practice_status text,
  review_status text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    r.reference_code,
    r.public_title,
    r.state_name,
    r.lga_name,
    CASE WHEN r.public_community IS NOT NULL THEN r.public_community ELSE NULL END,
    r.categories,
    r.public_summary,
    r.practice_status,
    r.review_status,
    r.created_at
  FROM public.reports AS r
  WHERE r.publication_approved = true
    AND r.public_title IS NOT NULL
    AND r.public_summary IS NOT NULL
    AND r.review_status IN ('community_supported', 'independently_verified', 'historical', 'disputed')
  ORDER BY r.created_at DESC
  LIMIT 200;
$$;
REVOKE ALL ON FUNCTION public.list_public_cases() FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_cases() TO anon, authenticated;
