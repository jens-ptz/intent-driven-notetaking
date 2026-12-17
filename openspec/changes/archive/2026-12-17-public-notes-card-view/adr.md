# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and none
is superseded, so all eight are in force. The design stays inside each of them and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Exposing `updatedAt` on `PublicNoteView`, adding a persisted **List** / **Cards** toggle inside
`PublicNoteList`, and rendering sanitized markdown abstracts or 140-char plain-text snippets are incremental
UI and view-projection refinements.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; shared type
  update lives in `@notes/shared`, projection in `apps/api`, UI in `apps/web`.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  abstracts are already moderated whenever edited on published **Notes**.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; `abstract` is rendered
  through `<Markdown>` (sanitized, no raw HTML) on both `PublicNoteList` and `PublicNotePage`, while fallback
  snippets are stripped to plain text.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new scenarios
  run in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified `Read Public Feed`
  headings preserve their verb-first **Group Terms**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
