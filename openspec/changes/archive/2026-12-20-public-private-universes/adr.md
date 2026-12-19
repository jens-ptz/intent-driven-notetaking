# ADR Review Manifest

- Status: completed
- Review date: 2026-12-19

## Review Summary

ADR review completed for this change. All nine ADRs under `adr/` (0001 through 0009) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving eight ADRs in force (`0001`, `0003` through `0009`).
The design stays inside every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Replacing the redundant header links with a **Public / Private** universe switch, adding universe-coded
header styling, and scoping the sidebar **Tags** and **Notes** panels to `api.myNotes()` in the Private
universe are purely client-side SPA presentation and navigation refinements reusing existing API endpoints.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; all changes stay
  inside `apps/web` and `acceptance-tests` with `import type` only from `@notes/shared`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; Private universe reads go
  through the authenticated `GET /api/v1/notes` endpoint.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  Private tags and notes are computed strictly from live notes returned by `GET /api/v1/notes`.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  the Private universe displays all of the owner's notes across `PRIVATE`, `PENDING`, and `PUBLISHED` states
  while the Public universe displays only `PUBLISHED` notes.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all updated and
  new scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified `Read Tag Index`
  preserves its **Group Term**, and added `Switch Universe` follows the `<Verb> <Object>` convention.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - honoured; signing out clears
  both session cookies and resets the client back to the Public universe.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
