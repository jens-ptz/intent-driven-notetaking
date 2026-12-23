## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.1 web-client: `Given {word} owns a note titled {string} tagged {string}` — red → green → commit
- [x] 2.2 web-client: `When {word} opens the editor for {string}` and `When {word} opens the editor for {string} from the note list` (the second keeps the selected tags in the address) — red → green → commit
- [x] 2.3 web-client: `When {word} chooses {string} in the editor command bar`, `Then the editor command bar offers {string}`, `... offers no {string}`, `... does not allow {string}` — red → green → commit
- [x] 2.4 web-client: `Then the editor asks whether to discard the changes`, `When {word} discards the changes`, `When {word} keeps editing` (reuse the existing discard steps where the wording already matches) — red → green → commit
- [x] 2.5 web-client: `Then the editor asks whether to delete {string}`, `Then the question says that unsaved changes will be lost`, `When {word} confirms the deletion`, `When {word} declines the deletion` — red → green → commit
- [x] 2.6 web-client: `Then the editor asks whether to save the changes`, `When {word} saves and views`, `When {word} keeps editing instead of viewing` — red → green → commit
- [x] 2.7 web-client: `Then the note page for {string} is shown` and `Then the note page shows the text {string}` — red → green → commit
- [x] 2.8 web-client: `Then her note list for the tag {string} is shown` and `Then {word} still owns a note titled {string}` — red → green → commit

### 2b. Implementation that turns the steps green (code zone)

- [x] 2.9 `apps/web/src/pages/NoteEditorPage.tsx`: extract the discard dialog into a local `ConfirmDialog`, keeping its identifiers and behaviour (design decision 4)
- [x] 2.10 `apps/web/src/pages/NoteEditorPage.tsx`: Cancel, navigating to the existing back target through the leave guard (design decision 1)
- [x] 2.11 `apps/web/src/pages/NoteEditorPage.tsx`: View, with the save question, saving through the existing mutation and navigating once, also for a new **Note**; disabled while the **Note** cannot be saved (design decision 2)
- [x] 2.12 `apps/web/src/pages/NoteEditorPage.tsx`: Delete, with its question, the deletion, the guard bypass and the navigation to the list for the selected **Tags**; offered only with the `DELETE` right on an existing **Note** (design decision 3)
- [x] 2.13 `apps/web/src/pages/NoteEditorPage.tsx`: order, styles and wrapping of the command bar (design decision 5)

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the command bar and the three questions at 320 and 1280 pixel viewports in light and dark theme
- [x] 3.4 Run `openspec validate add-editor-commands --type change` and `extract-gherkin` + `gherkin-lint` before archive
