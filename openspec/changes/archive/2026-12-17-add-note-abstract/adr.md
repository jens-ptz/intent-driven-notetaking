# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and none
is superseded, so all eight are in force. The design stays inside each of them and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Adding an optional 140-character markdown `abstract` column on `notes` (D1), treating abstract edits as
moderated content changes (D2), and keeping dev sample population outside schema migration SQL (D3) are
tactical extensions inside the existing architecture.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; shared types and
  `ABSTRACT_MAX_LENGTH` live in `@notes/shared`, consumed by the API and future web UI.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; note write endpoints remain
  protected by the existing **Auth Guard**.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  soft-delete semantics and explicit `deleted_at IS NULL` read filters are untouched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  changing a published **Note**'s abstract returns it to pending **Publication State** and removes it from
  the **Public Feed**.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; `abstract` is stored
  as raw markdown and will be rendered through the sanitized renderer without raw HTML in the next UI change.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new scenarios
  execute in the existing **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; modified requirement headings
  preserve their verb-first **Group Terms**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
