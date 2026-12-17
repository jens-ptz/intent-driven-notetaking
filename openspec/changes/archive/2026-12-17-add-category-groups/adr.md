# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and
none is superseded, so all eight are in force. The design stays inside each of them and proposes no
divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were
created. Adding a fixed `CategoryGroup` enum and `sort_order` column on `categories` (D1, D2) and grouping
them via a shared frontend helper (D3) are tactical domain-model refinements inside the existing
PostgreSQL/Prisma + React SPA architecture.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; shared enum,
  API fields and SPA grouping helper follow the existing workspace split.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; admin category writes
  remain gated by `AuthGuard` and `RolesGuard`.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  live-row slug uniqueness and soft-delete semantics on `categories` are untouched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  changing a **Category**'s **Category Group** does not unpublish **Notes**.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; new scenarios
  run in the existing API and browser profiles.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; all modified headings keep
  their verb-first **Group Terms**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
