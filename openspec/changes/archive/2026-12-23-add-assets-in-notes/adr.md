# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All twelve prior ADRs under `adr/` (0001 through 0012) were reviewed;
`ADR-0002` is superseded by `ADR-0009`, leaving eleven ADRs in force (`0001`, `0003` through `0012`).
The design honours every in-force ADR and proposes no divergence.

One major durable architectural decision is introduced: read access to an **Asset** is derived from the
**Notes** that use it and recorded in a usage table. It is recorded as `ADR-0013`, created on the
requester's confirmation.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; the shared
  address pattern moves to `packages/shared`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - honoured; the optional-session mode
  revalidates the account whenever a session is presented (design decision 3).
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - honoured;
  usage rows of a soft-deleted **Note** remain and every reader joins live **Notes** only.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - honoured;
  the location guard adds a refusal before the existing transitions and changes none of them.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all scenarios of
  this change execute in the single **Acceptance Suite**.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the new **Group Terms**
  `Share Asset`, `Protect Asset In Use`, `Mark Location`, `Guard Location`, `Show Media In Note` and
  `Use Assets In Notes` are unique within their capabilities.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - honoured; the media lookup
  renews a session through the existing mechanism.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - honoured and relied upon;
  `note_access` decides which signed-in readers a **Note** shares its **Assets** with.
- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md` - honoured; an **Asset** in
  use cannot enter the deletion period except through account deletion.
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md` - honoured; bytes are still read
  through the storage port.

## New Durable ADRs Created

- `adr/0013-derive-asset-read-access-from-the-notes-that-use-it.md` - records design decisions 1 and 2.
