# ADR Review Manifest

- Status: completed
- Review date: 2026-12-30

## Review Summary

ADR review completed for this change. Extending the pure client-side card summary cleaner (`apps/web/src/lib/note-summary.ts`) and card media reference scanner (`apps/web/src/lib/note-media.ts`) to strip Plate.js HTML/MDX markup into plain text and recognize Plate media tags for card previews preserves `ADR-0006` (no raw HTML is ever injected into the DOM and `Markdown.tsx` is untouched), `ADR-0013` (**Asset** read access is already derived from `/api/v1/assets/<uuid>/content` anywhere in **Note** text), and `ADR-0014` (server-side YouTube **Video Preview** fetching). No new durable architectural decision is introduced.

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
- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md`
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md`
- `adr/0013-derive-asset-read-access-from-the-notes-that-use-it.md`
- `adr/0014-fetch-third-party-previews-server-side-at-editing-time.md`

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
