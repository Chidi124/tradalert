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

  IF p_report IS NULL
    OR pg_catalog.jsonb_typeof(p_report) <> 'object'
    OR pg_catalog.length(pg_catalog.btrim(COALESCE(p_report->>'state_name', ''))) NOT BETWEEN 2 AND 80
    OR pg_catalog.length(pg_catalog.btrim(COALESCE(p_report->>'lga_name', ''))) NOT BETWEEN 2 AND 100
    OR pg_catalog.length(pg_catalog.btrim(COALESCE(p_report->>'community_name', ''))) NOT BETWEEN 2 AND 120
    OR pg_catalog.length(pg_catalog.btrim(COALESCE(p_report->>'description', ''))) NOT BETWEEN 30 AND 5000
    OR COALESCE(pg_catalog.jsonb_typeof(p_report->'categories'), '') <> 'array'
    OR COALESCE(pg_catalog.jsonb_array_length(p_report->'categories'), 0) NOT BETWEEN 1 AND 15
    OR COALESCE(pg_catalog.jsonb_typeof(p_report->'impacts'), '') <> 'array'
    OR COALESCE(pg_catalog.jsonb_array_length(p_report->'impacts'), 0) NOT BETWEEN 1 AND 12
    OR COALESCE(p_report->>'community_scope', '') NOT IN ('across_community', 'some_groups', 'unsure')
    OR COALESCE(p_report->>'practice_status', '') NOT IN ('ongoing', 'occasional', 'discontinued', 'declining', 'uncertain')
    OR COALESCE(p_report->>'reporter_mode', '') NOT IN ('anonymous', 'pseudonym')
    OR (p_report->>'reporter_mode' = 'pseudonym' AND pg_catalog.length(pg_catalog.btrim(COALESCE(p_report->>'reporter_pseudonym', ''))) = 0)
    OR COALESCE(p_report->>'good_faith_consent', 'false') <> 'true'
    OR COALESCE(p_report->>'privacy_consent', 'false') <> 'true' THEN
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