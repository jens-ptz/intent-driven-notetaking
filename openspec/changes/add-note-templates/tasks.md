## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. API: `note-types` capability (`acceptance-tests/step-definitions/note-types.steps.js`)

- [x] 2.1 note-types: helpers in `acceptance-tests/support/actors.js` to resolve a note type id by name and to create, edit, delete, and list templates through the API
- [x] 2.2 note-types: `When {word} adds the template {string} with body {string} to the note type {string}` and `When {word} tries to add the template ...` — red → green → commit
- [x] 2.3 note-types: `Then the note type {string} has the template {string} with body {string}` and `Then the note type {string} has no templates` — red → green → commit
- [x] 2.4 note-types: `When {word} edits the template {string} of the note type {string} to {string} with body {string}` and `When {word} deletes the template {string} of the note type {string}` — red → green → commit
- [x] 2.5 note-types: `Given the note type {string} has the template {string} with body {string}` and the `... at position {int}` variant (created as the administrator) — red → green → commit
- [x] 2.6 note-types: `Then the template is refused because its name is already taken in that note type` (409, `NOTE_TEMPLATE_TAKEN`) and `Then the template is refused as invalid` (400) — red → green → commit
- [x] 2.7 note-types: `Given {word} owns a note titled {string} with note type {string} and text {string}` and `Then reading the note {string} shows the text {string}` — red → green → commit
- [x] 2.8 note-types: `Then no live template named {string} remains` (direct database check) — red → green → commit
- [x] 2.9 note-types: `When {word} lists the templates of the note type {string}`, `Then she sees the templates {string} and {string} in that order`, `Then she sees no templates` — red → green → commit
- [x] 2.10 note-types: `When a visitor with no account lists the templates of the note type {string}` and `Then the visitor is told to sign in` (401; reuse an existing step if one already asserts this) — red → green → commit

### 2b. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.11 web-client: page-object helpers in `acceptance-tests/support/pages/index.js` for the templates panel on the note types screen (open for a type, add, edit, delete, list, count) and for the editor (choose note type, template picker options, pick a template, title, body)
- [x] 2.12 web-client: `When {word} opens the templates of the note type {string}`, `When {word} adds the template {string} with the body {string}`, `When {word} edits the template {string} to {string} with the body {string}`, `When {word} deletes the template {string}` — red → green → commit
- [x] 2.13 web-client: `Then the note type {string} lists the template {string}`, `Then the note type {string} lists no templates`, `Then the note type {string} shows {int} template in the administration list` — red → green → commit
- [x] 2.14 web-client: `When {word} chooses the note type {string} in the editor`, `When {word} picks the template {string}`, `When {word} titles the note {string}` — red → green → commit
- [x] 2.15 web-client: `Then the template picker offers {string} and {string}`, `Then no template picker is shown` — red → green → commit
- [x] 2.16 web-client: `Then the editor body is {string}` (with `\n` read as a line break), `Then the editor body is empty`, `Then the editor title is {string}` — red → green → commit

### 2c. Implementation that turns the steps green (code zone)

- [x] 2.17 `packages/shared`: `NoteTemplateView`, `NoteTemplateList`, `NoteTemplateWriteRequest`, `NOTE_TEMPLATE_NAME_MAX_LENGTH` (64), `NOTE_TEMPLATE_BODY_MAX_LENGTH` (10000), error code `NOTE_TEMPLATE_TAKEN`, and `templateCount` on `AdminNoteTypeView`
- [x] 2.18 `apps/api/prisma`: `NoteTypeTemplate` model mapped to `note_type_templates` and a migration creating the table with the partial unique index on `(note_type_id, name) WHERE deleted_at IS NULL` (design decision 1)
- [x] 2.19 `apps/api/src/note-types`: template repository and service (create, update, soft delete, list; live-type check; duplicate-name conflict; validation) and DTOs (design decisions 2 and 3)
- [x] 2.20 `apps/api/src/note-types`: admin template endpoints under `admin/note-types/:id/templates` and the signed-in read endpoint `note-types/:id/templates`; add `templateCount` to the admin list
- [x] 2.21 `apps/api/src/note-types`: soft-delete a type's templates in the same transaction that soft-deletes the type
- [x] 2.22 `apps/web/src/api/client.ts`: client functions for the five template calls
- [x] 2.23 `apps/web/src/lib`: `composeTemplate(templateBody, ownText)` as a pure function (design decision 4)
- [x] 2.24 `apps/web/src/pages/NoteEditorPage.tsx`: the template picker for new notes and the own-text bookkeeping (design decisions 5 and 6)
- [x] 2.25 `apps/web/src/pages/admin/NoteTypesPage.tsx`: the per-row "Templates (n)" toggle and panel with add, edit, and delete, available on locked rows too (design decision 7)

Added after verify — template position in the browser:

- [x] 2.26 web-client: `When {word} adds the template {string} with the body {string} at position {int}`, `When {word} moves the template {string} to position {int}`, `Then the note type {string} lists the templates {string} and {string} in that order` — red → green → commit
- [x] 2.27 `apps/web/src/pages/admin/NoteTemplatesPanel.tsx`: position field on the add and edit forms, position shown per template, and "empty means end of list" on add (design decision 7)

## 3. Completion

- [x] 3.1 Type-check and build `packages/shared`, `apps/api`, and `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the templates panel (locked and unlocked rows, long body, light and dark theme) and the editor's template picker at 320 and 1280 pixel viewports
- [x] 3.4 Add **Note Template** to `glossary/business.md`, and `NoteTypeTemplate` (`note_type_templates`) with the `NoteType (1) — NoteTypeTemplate (0..n)` relationship to `docs/erd.svg`
- [x] 3.5 Remove the template line under "jpe notes" in `docs/follow-ups.md` (its own commit)
- [x] 3.6 Run `openspec validate add-note-templates --type change` and `extract-gherkin` + `gherkin-lint` before archive
