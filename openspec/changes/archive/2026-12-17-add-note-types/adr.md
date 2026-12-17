# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and none
is superseded, so all eight are in force. The design stays inside each of them and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
Modeling administrable **Note Types** as a `note_types` table with **Soft Delete** (ADR-0004), a mandatory
foreign key on `notes`, and usage-based lock enforcement (D1–D4) follows the established PostgreSQL/Prisma
and NestJS/React architecture.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; shared types,
  API module, and SPA screens follow the existing workspace layout.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; admin **Note Type**
  mutations remain guarded by **Auth Guard** and admin **Role** checks.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  unused **Note Types** use **Soft Delete** with partial unique slug index `WHERE deleted_at IS NULL`, and
  in-use types are locked even when referenced only by soft-deleted **Notes**.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  because `noteTypeId` is immutable after creation, existing re-moderation rules on title, body, tags, and
  categories remain unchanged.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new API and
  browser scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; all added and modified
  requirement headings carry verb-first **Group Terms**.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
