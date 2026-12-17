# ADR Review Manifest

- Status: completed
- Review date: 2026-12-17

## Review Summary

ADR review completed for this change. All seven ADRs under `adr/` were accepted and none was
superseded, so all seven were in force. The design stays within each of them.

One decision in `design.md` met the durability bar and was recorded as a new repository-level ADR: the
requirement-heading convention itself. It is a long-term commitment every later change must follow,
it fixes the shape of the identity key that OpenSpec deltas, extraction and composition match on, and
no in-force ADR covered it. It extends ADR-0007 rather than diverging from it, so nothing is
superseded.

Decisions considered and **not** recorded, with the reason:

- Applying the rename only through the archive sync (D1), the pre-archive coverage check (D2) and
  the mechanical sync check (D3): how this one change is carried out, with no effect on later changes.
- The commit split by zone (D5): an application of the existing zone rule, not a new commitment.
- Turning off `no-files-without-scenarios` (D6): a lint configuration choice, kept beside the other
  deliberately-off rules with its reason, and reversible without structural consequence.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - not touched; no
  application code changes.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` - not
  touched.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` - not
  touched.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured and
  extended; the suite runs the same scenarios before and after, and ADR-0008 fixes the shape of the
  headings its composition keys on.

## New Durable ADRs Created

- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - the `<Group Term> - <Intent
  Sentence>` heading convention, its naming rules, and where it is recorded.
