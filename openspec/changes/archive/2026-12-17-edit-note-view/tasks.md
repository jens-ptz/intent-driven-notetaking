## 1. Prerequisites & Routing

- [x] 1.1 `add-note-abstract` and `add-note-types` applied (`abstract`, `ABSTRACT_MAX_LENGTH`, `noteType`, `noteTypeId`, `api.publicNoteTypes()`, `api.createNote`/`api.updateNote` payloads).
- [x] 1.2 `/notes/new` route registered pointing to `NoteEditorPage` in `apps/web/src/App.tsx` and `NoteListPage.tsx` **New note** navigates to `/notes/new` (completed in `add-note-types`).

## 2. Editor Subcomponents

- [x] 2.1 Create `apps/web/src/components/CategoryDropdownPicker.tsx`: compact dropdown button showing selected count, outside-click & `Escape` dismissal, grouped checkboxes (**Subjects**, **Regions**, **Periods**), and removable selected **Category** badges.
- [x] 2.2 Create `apps/web/src/components/TagTypeaheadInput.tsx`: removable **Tag** chip list + inline input with live type-ahead suggestions from `api.publicTags()` (excluding already-attached **Tags**), supporting mouse selection, `ArrowDown`/`ArrowUp`/`Enter`/`,`/`Escape`/`Backspace`, and commit on blur.

## 3. Redesigned NoteEditorPage

- [x] 3.1 `apps/web/src/pages/NoteEditorPage.tsx` supports `/notes/new` (`POST /api/v1/notes` → `/notes/:id/edit`) and `/notes/:id/edit` (`PATCH /api/v1/notes/:id` without `noteTypeId`) (completed in `add-note-types`).
- [x] 3.2 **Note Type** `<select>` defaulting to `Standard` on `/notes/new` and fixed read-only **Note Type** badge on `/notes/:id/edit` (completed in `add-note-types`).
- [x] 3.3 Add optional **Abstract (markdown)** `<Textarea>` (local `ABSTRACT_MAX_LENGTH = 140`, `maxLength={140}`) with live `<N> left` remaining character counter (e.g. `140 left`, `66 left`, `0 left`), persisted on `createNote` and `updateNote`.
- [x] 3.4 Integrate `CategoryDropdownPicker`, `TagTypeaheadInput`, and **Edit** / **Preview** tabs (`role="tablist"`, rendering sanitized abstract + body via `<Markdown>` per ADR-0006).
- [x] 3.5 Implement snapshot-based dirty-state tracking: show an **Unsaved changes** marker while dirty and enable **Save** only when dirty (and with non-empty title on `/notes/new`).
- [x] 3.6 Verify clean TypeScript build (`tsc --noEmit`) in `apps/web`.

## 4. Acceptance Suite & Validation

- [x] 4.1 Update `acceptance-tests/support/pages/index.js` (`NoteEditorPage` page object) and `acceptance-tests/step-definitions/web-client.steps.js` for the new editor controls and scenarios (abstract counter, new-note Note Type selector → fixed, grouped **Categories** dropdown, **Tags** type-ahead chips, **Edit**/**Preview** tabs, dirty marker + gated **Save**).
- [x] 4.2 Run `gherkin-lint` and the full browser **Acceptance Suite** (`cucumber-js -p web`) and verify all scenarios pass with zero undefined or pending steps.
- [x] 4.3 Run `openspec validate edit-note-view --type change --strict` before archive.
