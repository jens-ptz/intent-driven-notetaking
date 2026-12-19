# ADR Review Manifest

- Status: completed
- Review date: 2026-12-18

## Review Summary

ADR review completed for this change. All eight prior ADRs under `adr/` (0001 through 0008) were reviewed;
all eight were accepted and none was previously superseded. Introducing a 30-day rotating `HttpOnly`
refresh token alongside the 2-hour `HttpOnly` access JWT cookie directly supersedes ADR-0002, so a new
repository-level ADR (`ADR-0009`) was created while leaving `adr/0002-...` completely frozen and untouched.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; schema and auth
  endpoints live in `apps/api`, single-flight retry logic in `apps/web`.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - **superseded** by
  `ADR-0009` (file left frozen and untouched per immutability rule).
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; both `AuthGuard` and
  `POST /api/v1/auth/refresh` reload and check the **Account** against PostgreSQL so bans and deletions
  take effect immediately.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  `refresh_tokens` uses a nullable `revoked_at` timestamp for soft revocation rather than hard-deleting rows.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new API and
  browser session scenarios run in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; `Carry Session` preserves its
  **Group Term**, and added `Refresh Session` and `Maintain Session` follow the same `<Verb> <Object>` form.

## New Durable ADRs Created

- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` — `accepted, supersedes ADR-0002`.
