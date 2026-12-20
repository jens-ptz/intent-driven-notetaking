# ADR Review Manifest

- Status: completed
- Review date: 2026-12-20

## Review Summary

ADR review completed for this change. All nine prior ADRs under `adr/` (0001 through 0009) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving eight ADRs in force (`0001`, `0003` through `0009`).
The design honours every in-force ADR without superseding any prior decision, and introduces one new
durable architectural decision recorded as **ADR-0010** for mediating user-note ownership and permissions
through a unified `note_access` relation table.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; shared types live
  in `packages/shared`, schema and authorization live in `apps/api`, and `apps/web` stays compatible.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; all access-management and
  transfer endpoints run behind `AuthGuard`, and target accounts are checked live/non-banned in PostgreSQL.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  `DELETE /notes/:id` by an Owner or `DELETE`-permitted collaborator applies **Soft Delete**, and account
  soft-deletion soft-deletes owned **Notes** while removing non-owner `note_access` rows.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  publication requests remain **Owner**-only and editing a published **Note** as a collaborator returns it
  to `PENDING`.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all updated and
  added scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified requirements preserve
  their **Group Terms**, and added `Manage Note Access` and `Transfer Ownership` follow `<Verb> <Object>`.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.

## New Durable ADRs Created

- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` — `accepted`.
