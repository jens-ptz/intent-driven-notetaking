## 1. Prerequisites & Routing

- [ ] 1.1 Verify `add-note-abstract` and `add-note-types` are applied so `abstract`, `ABSTRACT_MAX_LENGTH`, `noteType`, `noteTypeId`, and `api.publicNoteTypes()` are available.
- [ ] 1.2 Register `/notes/new` pointing to `NoteEditorPage` in `apps/web/src/App.tsx` and update `NoteListPage.tsx` so clicking **New note** navigates directly to `/notes/new`.

## 2. Editor Subcomponents

- [ ] 2.1 Create `apps/web/src/components/CategoryDropdownPicker.tsx`: compact dropdown button showing selected count, outside-click & `Escape` dismissal, grouped checkboxes (**Subjects**, **Regions**, **Periods**), and removable selected **Category** badges.
- [ ] 2.2 Create `apps/web/src/components/TagTypeaheadInput.tsx`: removable **Tag** chip list + inline input with live type-ahead suggestions from `api.tags()` (excluding already-attached **Tags**), supporting mouse selection, `ArrowDown`/`ArrowUp`/`Enter`/`,`/`Escape`/`Backspace`, and commit on blur.

## 3. Redesigned NoteEditorPage

- [ ] 3.1 Refactor `apps/web/src/pages/NoteEditorPage.tsx` to handle both `/notes/new` (create via `POST /api/v1/notes` then redirect to `/notes/:id/edit`) and `/notes/:id/edit` (update via `PATCH /api/v1/notes/:id`).
- [ ] 3.2 Add **Note Type** `<select>` defaulting to `Standard` on `/notes/new` and fixed read-only **Note Type** display on `/notes/:id/edit`.
- [ ] 3.3 Add optional **Abstract (markdown)** `<Textarea>` (`maxLength={140}`) with live `<N> left` remaining character counter (e.g. `140 left`, `66 left`, `0 left`).
- [ ] 3.4 Integrate `CategoryDropdownPicker`, `TagTypeaheadInput`, and **Edit** / **Preview** tabs (`role="tablist"`, rendering sanitized abstract + body via `<Markdown>` per ADR-0006).
- [ ] 3.5 Implement snapshot-based dirty-state tracking: show an **Unsaved changes** marker while dirty and enable **Save** only when dirty (and with non-empty title on `/notes/new`).
- [ ] 3.6 Verify clean TypeScript build (`tsc --noEmit`) in `apps/web`.

## 4. Acceptance Suite & Validation

- [ ] 4.1 Update `acceptance-tests/support/pages/index.js` (`NoteEditorPage` page object) and `acceptance-tests/step-definitions/web-client.steps.js` for the new editor controls and scenarios (abstract counter, new-note Note Type selector → fixed, grouped **Categories** dropdown, **Tags** type-ahead chips, **Edit**/**Preview** tabs, dirty marker + gated **Save**).
- [ ] 4.2 Run `gherkin-lint` and the full browser **Acceptance Suite** (`cucumber-js -p web`) and verify all scenarios pass with zero undefined or pending steps.
- [ ] 4.3 Run `openspec validate edit-note-view --type change --strict` before archive.
