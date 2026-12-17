# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and none
is superseded, so all eight are in force. The design stays inside each of them and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Redesigning `NoteEditorPage` with `/notes/new`, abstract counter, selectable-then-fixed **Note Type**,
`CategoryDropdownPicker`, `TagTypeaheadInput`, **Edit**/**Preview** tabs, and dirty-state tracking is a
UI refinement inside the existing React SPA.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; all changes stay
  in `apps/web` consuming existing `@notes/shared` types and API endpoints.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  re-publish warning and **Publication Request** flow remain intact for persisted **Notes**.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; the **Preview** tab
  renders both abstract and body through the sanitized `<Markdown>` component without raw HTML.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new browser
  scenarios run in the existing **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified headings preserve
  their verb-first **Group Terms**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
