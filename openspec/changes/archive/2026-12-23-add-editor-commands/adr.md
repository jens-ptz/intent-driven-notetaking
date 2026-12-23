# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All fourteen prior ADRs under `adr/` (0001 through 0014) were
reviewed; `ADR-0002` is superseded by `ADR-0009`, leaving thirteen ADRs in force (`0001`, `0003` through
`0014`). The design honours every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Three buttons and two questions in one page reuse the existing leave guard and the existing endpoints.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  Delete in the editor is the existing soft delete.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  "Save and view" is the existing save, with its existing effect on a published **Note**.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the eleven new
  scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the added requirement uses
  the new **Group Term** `Use Editor Commands`, unique within `web-client`.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - honoured and relied upon;
  the `DELETE` right decides whether Delete is offered.
- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md` - not touched.
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md` - not touched.
- `adr/0013-derive-asset-read-access-from-the-notes-that-use-it.md` - not touched; deleting a **Note**
  from the editor ends its sharing of **Assets** like any other deletion.
- `adr/0014-fetch-third-party-previews-server-side-at-editing-time.md` - not touched.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
