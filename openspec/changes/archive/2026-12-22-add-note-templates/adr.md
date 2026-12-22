# ADR Review Manifest

- Status: completed
- Review date: 2026-12-22

## Review Summary

ADR review completed for this change. All ten prior ADRs under `adr/` (0001 through 0010) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving nine ADRs in force (`0001`, `0003` through `0010`).
The design honours every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
**Note Templates** add one reference-data table and endpoints inside the existing note-types module, following
the patterns already recorded: soft delete with uniqueness among **Live Rows**, role-guarded administration,
and sanitized markdown. The request for optional HTML in templates was weighed against `ADR-0006` and
resolved with the requester in favour of keeping that decision unchanged.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; API, shared
  types, and web client change within their existing packages.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; the new endpoints sit
  behind the same guards.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  templates are soft-deleted and their names are unique per **Note Type** among **Live Rows**.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched;
  templates apply only to **Notes** not yet saved.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; template text is
  markdown copied into the note body and rendered like any other note text.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the new API and
  browser scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; `Manage Note Templates` is
  shared verbatim between `note-types` and `web-client`, and `Read Note Templates` and `Apply Note Template`
  are each unique within their capability.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - not touched; templates carry
  no ownership.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
