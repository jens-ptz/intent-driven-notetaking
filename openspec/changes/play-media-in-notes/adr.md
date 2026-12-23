# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All twelve prior ADRs under `adr/` (0001 through 0012) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving eleven ADRs in force (`0001`, `0003` through `0012`).
The design honours every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Choosing a picture, an audio player, or a video player for the image form is a rendering rule inside the
markdown component; it adds no syntax, no dependency, and no API.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; players are produced
  by the application from the sanitized image element, the sanitizer schema is unchanged, and raw HTML stays
  disabled.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the ten new
  scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the added requirement uses the
  new **Group Term** `Play Media In Note`, unique within `web-client`.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - honoured; the kind lookup
  relies on the session cookie and performs no renewal of its own.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - not touched.
- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md` - honoured; a deleted
  **Asset** shows the notice whether or not its bytes are still stored.
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md` - not touched.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
