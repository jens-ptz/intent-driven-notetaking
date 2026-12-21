# ADR Review Manifest

- Status: completed
- Review date: 2026-12-20

## Review Summary

ADR review completed for this change. Unifying Public and Private note routes, adding client-derived `<id>-<slug>` path segments, preserving `?tags=...` across navigation and universe switches, and rendering internal Markdown tag links via React Router are tactical SPA routing changes fully coherent with existing architecture boundaries.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md`
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md`
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md`
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md`
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md`
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md`
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md`
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` (supersedes `ADR-0002`)
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md`

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
