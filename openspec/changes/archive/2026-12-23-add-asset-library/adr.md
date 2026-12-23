# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All ten prior ADRs under `adr/` (0001 through 0010) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving nine ADRs in force (`0001`, `0003` through `0010`).

Two decisions in the design are durable architectural commitments that later changes will build on, and
neither was captured by an in-force ADR. Both are now recorded as new ADRs, listed at the end of this
manifest:

1. **Remove an Asset's bytes 15 days after deletion while keeping its row** (`ADR-0011`). It narrows
   `ADR-0004` without superseding it: soft delete stays the rule for every row, and a bounded exception is
   made for bulky media content stored apart from its row.
2. **Store media bytes in PostgreSQL behind a storage port** (`ADR-0012`). It chooses the database over a
   folder or an object store for the current deployment and fixes the seam through which that can change.

With these, eleven ADRs are in force (`0001`, `0003` through `0012`).

Serving **Assets** only as media elements with locked-down response headers is recorded in the design. It
is closely tied to `ADR-0006` (never render raw HTML) and was weighed as a third candidate; it was judged a
security rule of this module rather than a platform-wide commitment, and can be promoted to an ADR when
the follow-up change exposes **Assets** publicly.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; the change adds
  an API module, shared types, and a web page within the existing packages.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; every asset endpoint sits
  behind the same guard, so a banned or deleted account loses access at once.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured for
  the **Asset** row, which is only ever soft-deleted; narrowed for its bytes by decision 1 above.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched;
  **Assets** cannot appear in **Notes** yet. Immutable bytes are chosen now so moderation stays meaningful later.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched; no rendering of
  note text changes. The serving rules follow the same principle for media.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the 38 new
  scenarios execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; `Upload Asset`,
  `Validate SVG`, `Read Asset Library`, `Rename Asset`, `Remove Asset`, and `Manage Asset Library` are each
  unique within their capability.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - honoured; media elements send
  the session cookie same-site, and uploads carry the required `Origin`.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - not touched; an **Asset** has a
  single owner and no shared access in this change.

## New Durable ADRs Created

- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md` - records design decision 6.
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md` - records design decision 1.
