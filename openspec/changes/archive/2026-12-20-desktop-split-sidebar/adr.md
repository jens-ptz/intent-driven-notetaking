# ADR Review Manifest

- Status: completed
- Review date: 2026-12-20

## Review Summary

ADR review completed for this change. All nine ADRs under `adr/` (0001 through 0009) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving eight ADRs in force (`0001`, `0003` through `0009`).
The design stays inside every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Doubling the desktop **Sidebar Menu** width (`32rem` / `512px`) and rendering the **Notes** list beside the
**Tags** list in two side-by-side panes (while keeping the single-column tabbed drawer on mobile) is a purely
client-side SPA layout refinement reusing existing React Query caches and API endpoints.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; all changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all updated and
  new scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified `Browse Sidebar Menu`,
  `Browse Sidebar Notes`, and `Switch Universe` preserve their **Group Terms**.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
