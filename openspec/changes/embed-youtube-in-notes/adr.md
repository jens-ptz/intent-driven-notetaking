# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All thirteen prior ADRs under `adr/` (0001 through 0013) were
reviewed; `ADR-0002` is superseded by `ADR-0009`, leaving twelve ADRs in force (`0001`, `0003` through
`0013`). The design honours every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Recognising one platform's addresses and showing its player after a click is a rendering rule inside the
markdown component. Should embedding grow into several platforms or remembered consent, that would be the
moment for an ADR on third-party content in **Notes**.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; the frame is
  produced by the application from a validated video id, the sanitizer schema is unchanged, and raw HTML
  stays disabled.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the eight new
  scenarios execute in the single **Acceptance Suite**, without contacting YouTube.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the added requirement uses
  the new **Group Term** `Embed YouTube Video`, unique within `web-client`.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - not touched.
- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md` - not touched.
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md` - not touched.
- `adr/0013-derive-asset-read-access-from-the-notes-that-use-it.md` - not touched; a YouTube address is
  never an **Asset**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
