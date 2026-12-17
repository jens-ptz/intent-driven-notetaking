# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All eight ADRs under `adr/` (0001 through 0008) are accepted and
none is superseded, so all eight are in force. The design stays inside each of them and proposes no
divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were
created. Each decision in `design.md` was assessed against the durability bar and judged either an
application of an existing ADR or a tactical/behavioural choice already governed by the specifications:

- Modeling **Categories** with **Soft Delete**, explicit `deleted_at` filters in repositories, and a
  live-row partial unique index on **Category Slug** (D1) directly applies ADR-0004 rather than introducing
  a new persistence pattern.
- **Category Slug** derivation and validation (D2) is a domain rule fixed in `note-categorization/spec.md`,
  parallel to **Tag Normalization**.
- Route layout under `/public`, `/notes` and `/admin` (D3) and web routes/components (D5) follow the
  existing API/SPA split and guard conventions without adding a new boundary or container.
- Re-moderating published **Notes** on **Category** edit while keeping published **Notes** live on admin
  **Category** rename or delete (D3) stays inside ADR-0005.
- Idempotent seeding of the 22 philosophy **Categories** in `prisma/seed.ts` (D4) extends the existing
  initialization script without changing how environments bootstrap.
- Running API and browser scenarios in the existing **Acceptance Suite** profiles (D6) applies ADR-0007.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; **Categories**
  add shared DTOs, one NestJS module and React screens within the same workspace split.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - honoured; no change
  to session transport.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; admin **Category**
  endpoints and authenticated note endpoints pass through the existing **Auth Guard** and `RolesGuard`.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  extended directly to `categories` with explicit `deletedAt: null` filters and a hand-written partial
  unique index on live **Category Slugs**.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  changing a published **Note**'s **Categories** returns it to pending moderation.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; **Category** names
  and descriptions are rendered as plain text, and **Category Pages** link to the existing sanitized note
  page.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all new
  scenarios run in the existing API and browser profiles.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; every new and modified
  requirement uses a verb-first **Group Term** shared verbatim across capabilities.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
