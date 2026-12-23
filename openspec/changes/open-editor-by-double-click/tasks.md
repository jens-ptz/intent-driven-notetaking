## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

- [x] 2.1 web-client: `When {word} double-clicks the text of the note` — red → green → commit
- [x] 2.2 web-client: `When {word} double-clicks the action menu button of the note` — red → green → commit
- [x] 2.3 `apps/web/src/pages/NoteDetailPage.tsx`: the double-click handler, gated on the `EDIT` right and skipping links, controls and players (design decisions 1 and 2)

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Run `openspec validate open-editor-by-double-click --type change` and `extract-gherkin` + `gherkin-lint` before archive
