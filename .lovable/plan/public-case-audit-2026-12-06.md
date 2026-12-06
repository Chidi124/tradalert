# Public case audit

## User experience
- Add a public audit area to every case detail page, with a shortcut from each case entry in the explorer.
- Let visitors privately corroborate/support a case, share a current update, or flag a concern; link “Report a new case” to the existing report form.
- Keep submissions anonymous and do not request account or profile details.
- Explain that audit submissions are private until an administrator reviews them; do not show unreviewed content or counts publicly.

## Review and safety
- Store audit submissions separately from original reports, linked to the public case reference, with a type, visitor note, and review state.
- Apply server-side validation, same-origin checks, and database-backed rate limiting to public submissions.
- Add audit submissions to the administrator workspace with case context, full submission text, and controls to mark reviewed or not suitable for publication. Any publication remains curated and administrator-controlled.
- Keep a clear path to the existing private report form for a different/new case.

## Technical details
- Add the audit table, submission limits, least-privilege grants, RLS, and a database submission function using the Lovable Database migration tool.
- Keep privileged writes in TanStack Start server functions and load the privileged database client only inside handlers; re-check the administrator role before reading or changing audit submissions.
- Extend the existing case detail route, explorer entry links, administrator page, and report-domain tests. Add focused tests for validation and moderation/publication rules, then verify the public submission and administrator review flow, route metadata, responsive layout, and build status.
