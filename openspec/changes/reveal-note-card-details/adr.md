# ADR Review Manifest

- Status: completed
- Review date: 2026-12-23

## Review Summary

ADR review completed for this change. All fourteen prior ADRs under `adr/` (0001 through 0014) were
reviewed; `ADR-0002` is superseded by `ADR-0009`, leaving thirteen ADRs in force (`0001`, `0003` through
`0014`). The design honours every in-force ADR and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were created.
When a card shows which of its details is a presentation choice inside one component.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; changes stay
  inside `apps/web` and `acceptance-tests`.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - not touched; a card's abstract
  is rendered as before.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the ten new
  scenarios execute in the single **Acceptance Suite**, and existing scenarios keep their wording.
- `adr/0008-prefix-every-requirement-heading-with-a-group-term.md` - honoured; the added requirement uses
  the new **Group Term** `Reveal Card Details`, unique within `web-client`.
- `adr/0003`, `adr/0004`, `adr/0005`, `adr/0009`, `adr/0010`, `adr/0011`, `adr/0012`, `adr/0013`,
  `adr/0014` - not touched.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.
