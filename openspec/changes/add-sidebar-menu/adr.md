# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and
none is superseded, so all eight are in force. The design stays inside each of them and proposes no
divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were
created. The decisions in `design.md` are tactical extensions of existing patterns:

- Computing published **Note** counts on the **Category Index** and **Tag Index** via `publicNoteWhere()`
  (D1) and adding multi-tag AND filtering to `GET /public/notes` (D2) reuse the single visibility
  predicate already in place.
- The overlay **Sidebar Menu**, animated hamburger-to-cross toggle, two-tab UI and `?with=` multi-tag
  narrowing (D3, D4) are React SPA presentation and client-routing choices inside ADR-0001.
- Desktop and mobile viewport scenarios (D5) execute inside the existing **Acceptance Suite** (ADR-0007).

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; small DTO,
  API query and SPA UI additions within the existing split.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched; all
  new reads are anonymous.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched; public reads bypass
  the guard as before.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  `publicNoteWhere()` and `deletedAt: null` exclude soft-deleted records from all counts and filters.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  only published **Notes** count toward public totals and appear in combined tag filters.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; sidebar items and
  chips render plain text.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; new API and
  Playwright scenarios run in the existing profiles.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; new requirements use
  verb-first **Group Terms**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
