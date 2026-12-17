# ADR Review Manifest

- Status: completed
- Review date: 2026-12-16

## Review Summary

ADR review completed for this change. All seven ADRs under `adr/` are accepted and none is superseded,
so all seven are in force. The design stays inside each of them and proposes no divergence.

No major durable architectural decisions were introduced, and no new repository-level ADR files were
created. The decisions in `design.md` were assessed against the durability bar and judged tactical:

- Extracting one visibility predicate (D1) consolidates a rule the previous change already decided and
  implemented; it changes where the clause is written, not what the platform commits to.
- The route shapes (D2, D3, D5) follow the existing `/public` prefix convention, which the previous
  review already classed as a routing convention rather than an architectural boundary.
- Answering hidden **Owners** and **Tags** exactly like absent ones is a behavioural rule. It is fixed
  by the requirements in `note-publication` and `note-tagging` and enforced by their scenarios, which
  is the right home for it; the existing single-note read already behaves this way.
- Reusing the feed's tag filter for the **Tag Page** (D4) and the scenario placement (D6) add nothing
  new.

## In-Force ADRs Reviewed

- `adr/0001-split-the-platform-into-an-api-and-an-spa-in-one-pnpm-workspace.md` - honoured; the change
  adds routes on both sides of the same split.
- `adr/0002-carry-the-session-in-an-httponly-jwt-cookie-without-a-refresh-token.md` - not touched; the
  new reads are anonymous.
- `adr/0003-revalidate-the-account-on-every-authenticated-request.md` - not touched; the new routes
  bypass the guard as the existing public routes do.
- `adr/0004-make-soft-delete-the-only-removal-semantic-and-scope-uniqueness-to-live-rows.md` -
  honoured; relied on for resolving a reused user name to its live holder.
- `adr/0005-model-publication-as-a-moderated-state-machine-that-re-moderates-edited-notes.md` -
  honoured; it is why an **Owner Page** can disappear while a **Note** is back in moderation.
- `adr/0006-render-markdown-with-sanitization-and-never-enable-raw-html.md` - honoured; the new pages
  list titles and link to the existing sanitized note page.
- `adr/0007-execute-every-specification-scenario-from-one-acceptance-suite.md` - honoured; the new
  scenarios run in the existing profiles.

## New Durable ADRs Created

- None - no major durable architectural decisions were introduced.

## Follow-Up

- `NotesRepository.listPublic` cites an "ADR-0008" that does not exist. Correcting that comment is a
  task in this change; it does not call for a new ADR.
