# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All thirteen prior ADRs under `adr/` (0001 through 0013) were
reviewed; `ADR-0002` is superseded by `ADR-0009`, leaving twelve ADRs in force (`0001`, `0003` through
`0013`). The design honours every in-force ADR and proposes no divergence.

One major durable architectural decision is introduced: for the first time the API makes requests to
another service. It does so only at editing time, only for a signed-in user, and only to fixed addresses
built from a validated identifier, and it serves readers a stored copy. It is recorded as `ADR-0014`, created on
the requester's confirmation.

Recognising one platform's addresses and showing its player after a click remains a rendering rule inside
the markdown component and needs no ADR of its own.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not touched.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; the frame is
  produced by the application from a validated video id, the sanitizer schema is unchanged, and raw HTML
  stays disabled.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; all scenarios
  of this change execute in the single **Acceptance Suite**, with a stand-in for YouTube on both sides.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the new **Group Terms**
  `Embed YouTube Video`, `Preview YouTube Video`, `Fetch Video Preview` and `Read Video Preview` are unique
  within their capabilities.
- `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md` - not touched.
- `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md` - not touched.
- `adr/0011-remove-asset-bytes-fifteen-days-after-deletion-and-keep-the-row.md` - not touched.
- `adr/0012-store-media-bytes-in-postgresql-behind-a-storage-port.md` - honoured in what it decides:
  thumbnail bytes stay in PostgreSQL. They are not **Assets** and have their own table (design decision 6).
- `adr/0013-derive-asset-read-access-from-the-notes-that-use-it.md` - not touched; a YouTube address is
  never an **Asset**, and a **Video Preview** is public data without an owner.

## New Durable ADRs Created

- `adr/0014-fetch-third-party-previews-server-side-at-editing-time.md` - records design decisions 6
  and 7.
