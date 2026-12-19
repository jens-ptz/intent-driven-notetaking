# ADR Review Manifest

- Status: completed
- Review date: 2026-12-18

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and none
is superseded, so all eight are in force. The design stays inside each of them and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Sharing `NoteCardList` between public listings and **My notes**, making cards clickable, adding the
dependency-free `NoteActionsMenu` popover, and adding the `/notes/:id` owner detail view with client-driven
duplication are incremental SPA refinements that reuse existing API endpoints.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; all changes stay
  in `apps/web` and `acceptance-tests`, using `import type` only from `@notes/shared`.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - honoured; `/notes/:id`
  is guarded by `<RequireSession>` and reuses the existing cookie-authenticated API client.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  the **Delete** action in `NoteActionsMenu` calls the existing soft-delete endpoint `DELETE /api/v1/notes/:id`.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  **Request publication** appears only for `PRIVATE` **Notes**, **Withdraw** only for `PUBLISHED` **Notes**,
  and duplicated **Notes** are always created as `PRIVATE`.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; `NoteCardList` and
  `NoteDetailPage` render abstracts and bodies exclusively through the sanitized `<Markdown>` component.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all updated and
  new scenarios run in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified `Read Public Feed`
  and `Manage Notes` preserve their verb-first **Group Terms**, and added `View Owned Note` follows the same
  `<Verb> <Object>` convention.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
