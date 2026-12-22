# ADR Review Manifest

- Status: completed
- Review date: 2026-12-22

## Review Summary

ADR review completed for this change. All ten prior ADRs under `adr/` (0001 through 0010) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving nine ADRs in force (`0001`, `0003` through `0010`).
The design honours every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
A floating link in the sidebar and a back control with a local discard prompt in the editor are presentation
choices inside two existing components. Creating the router as a data router was weighed as a candidate: it is
done only to make React Router's navigation blocker available, keeps every route declared as before behind a
single catch-all route, and commits the project to no loader, action, or route-object pattern, so it was judged
an enabling detail rather than a durable architectural decision. If loaders or route objects are adopted
later, that would deserve its own ADR.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  the back control never saves, so leaving the editor cannot trigger re-moderation.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the seventeen new
  scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the added requirements use the
  new **Group Terms** `Start Note` and `Leave Editor`, each unique within `web-client`.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - not touched.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
