# ADR Review Manifest

- Status: completed
- Review date: 2026-12-19

## Review Summary

ADR review completed for this change. All nine ADRs under `adr/` (0001 through 0009) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving eight ADRs in force (`0001`, `0003` through `0009`).
The design stays inside every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Adding a **Notes** tab to the **Sidebar Menu** and preserving the active **Tag** selection across
`/public/notes/:id` via `sessionStorage` is a purely client-side SPA navigation refinement that reuses
existing public API queries.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; all changes stay
  within `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched (public read-only feed).
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  the sidebar **Notes** tab only lists published **Notes** from the public feed endpoints.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched (sidebar renders
  plain text titles and metadata only).
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new scenarios
  run in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the added `Browse Sidebar Notes`
  requirement uses a verb-first **Group Term** matching `Browse Sidebar Menu`.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched (supersedes
  `adr/0002`).

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
