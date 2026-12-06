CREATE TABLE public.case_audit_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_reference_code text NOT NULL REFERENCES public.reports(reference_code) ON DELETE CASCADE,
  contribution_type text NOT NULL CHECK (contribution_type IN ('corroboration', 'update', 'concern')),
  message text,
  review_status text NOT NULL DEFAULT 'unreviewed' CHECK (review_status IN ('unreviewed', 'reviewed', 'not_suitable')),
  moderation_note text,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT case_audit_message_length CHECK (message IS NULL OR pg_catalog.length(pg_catalog.btrim(message)) <= 2500),
  CONSTRAINT case_audit_details_required CHECK (
    contribution_type = 'corroboration'
    OR pg_catalog.length(pg_catalog.btrim(COALESCE(message, ''))) BETWEEN 20 AND 2500
  ),
  CONSTRAINT case_audit_moderation_note_length CHECK (
    moderation_note IS NULL OR pg_catalog.length(pg_catalog.btrim(moderation_note)) <= 2000
  )
);
GRANT ALL ON TABLE public.case_audit_submissions TO service_role;
ALTER TABLE public.case_audit_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trusted server access to case audit submissions"
  ON public.case_audit_submissions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE TABLE public.case_audit_submission_limits (
  fingerprint_hash text PRIMARY KEY CHECK (fingerprint_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamp with time zone NOT NULL,
  submission_count integer NOT NULL DEFAULT 0 CHECK (submission_count >= 0)
);
GRANT ALL ON TABLE public.case_audit_submission_limits TO service_role;
ALTER TABLE public.case_audit_submission_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trusted server access to case audit submission limits"
  ON public.case_audit_submission_limits
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX case_audit_submissions_case_created_idx
  ON public.case_audit_submissions (case_reference_code, created_at DESC);
CREATE INDEX case_audit_submissions_status_created_idx
  ON public.case_audit_submissions (review_status, created_at DESC);

CREATE OR REPLACE FUNCTION public.submit_case_audit(
  p_case_reference text,
  p_contribution_type text,
  p_message text,
  p_fingerprint_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_count integer;
  v_case_reference text;
  v_submission_id uuid;
  v_message text;
BEGIN
  v_case_reference := pg_catalog.upper(pg_catalog.btrim(COALESCE(p_case_reference, '')));
  v_message := NULLIF(pg_catalog.btrim(COALESCE(p_message, '')), '');

  IF p_fingerprint_hash IS NULL OR p_fingerprint_hash !~ '^[a-f0-9]{64}$'
    OR v_case_reference !~ '^TW-[A-F0-9]{32}$'
    OR p_contribution_type IS NULL
    OR p_contribution_type NOT IN ('corroboration', 'update', 'concern')
    OR (p_contribution_type <> 'corroboration' AND pg_catalog.length(COALESCE(v_message, '')) NOT BETWEEN 20 AND 2500)
    OR (p_contribution_type = 'corroboration' AND pg_catalog.length(COALESCE(v_message, '')) > 2500) THEN
    RAISE EXCEPTION 'Invalid public case audit submission';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.reports AS r
    WHERE r.reference_code = v_case_reference
      AND r.publication_approved = true
      AND r.public_title IS NOT NULL
      AND r.public_summary IS NOT NULL
      AND r.review_status IN ('community_supported', 'independently_verified', 'historical', 'disputed')
  ) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'error', 'case_unavailable');
  END IF;

  INSERT INTO public.case_audit_submission_limits AS current_limit
    (fingerprint_hash, window_started_at, submission_count)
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

  INSERT INTO public.case_audit_submissions (case_reference_code, contribution_type, message)
  VALUES (v_case_reference, p_contribution_type, v_message)
  RETURNING id INTO v_submission_id;

  RETURN pg_catalog.jsonb_build_object('ok', true, 'submission_id', v_submission_id);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.submit_case_audit(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_case_audit(text, text, text, text) TO service_role;