# Admin report review

## User experience
- Add a private `/admin` workspace for signed-in administrators to review every submitted report, filter/search the queue, open full private details, and save moderation decisions.
- Allow publication only with a reviewed public title and summary; keep private report details out of the public case list.
- Include email/password sign-in for existing accounts, access-denied and signed-out states, and no account creation or profile data.

## Security and data
- Add a protected `user_roles` table and a `has_role` check; only administrators can read report details or change review/publication fields.
- Keep report access behind authenticated server functions, verify the admin role on every call, and load the privileged database client only after authorization.
- Leave initial admin assignment pending the user’s email choice.

## Validation
- Add tests for the publication requirements, then verify route metadata, report review behavior, mobile/desktop rendering, and preview build status.

## Technical details
- Use TanStack Start server functions with the existing auth bearer middleware and Lovable Cloud.
- Keep `/admin` top-level so the existing public root route remains unique; the server functions remain the authorization boundary.
