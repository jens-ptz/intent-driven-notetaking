## Why

The current **Note** editor (`NoteEditorPage`) lacks fields for the new optional 140-character markdown
abstract (`add-note-abstract`) and **Note Type** (`add-note-types`), dumps all 22 **Categories** inline as
flat checkboxes, uses a plain comma-separated text input for **Tags** without autocomplete, stacks a
permanent preview card below the form, and leaves **Save** always clickable with no dirty-state feedback.
Redesigning the edit **Note** view makes authoring focused, ergonomic, and unambiguous about unsaved edits.

## What Changes

**New-note creation route (`/notes/new`) with selectable-then-fixed Note Type.**

- Clicking **New note** from the **Note** list navigates to `/notes/new` (instead of immediately persisting an
  empty `"Untitled note"` draft).
- On `/notes/new`, a **Note Type** dropdown lists all live **Note Types** and defaults to `Standard`.
- Saving a new **Note** sends `POST /api/v1/notes` with the selected `noteTypeId` (alongside title,
  abstract, body, **Tags**, and **Categories**) and redirects to `/notes/:id/edit`.
- On `/notes/:id/edit` (any persisted **Note**), the **Note Type** is displayed as fixed (read-only badge /
  locked control) and cannot be changed.

**Abstract input with live remaining-character counter.**

- Add an optional **Abstract (markdown)** textarea capped at `ABSTRACT_MAX_LENGTH` (`140`) characters.
- Display a live remaining counter directly alongside the field formatted as `<N> left` (e.g., `140 left`
  when empty, `66 left` after 74 characters, `0 left` at 140 characters).

**Categories dropdown with grouped checkboxes.**

- Replace the inline 22-checkbox wall with a compact **Categories** dropdown trigger (showing selected count
  and removable badges of currently selected **Categories**).
- Opening the dropdown reveals live **Categories** organized under their **Category Group** headings
  (**Subjects**, **Regions**, **Periods**) with checkboxes to toggle assignments (still with no option for
  non-admins to create new **Categories**).

**Tag chip list with type-ahead autocomplete for existing Tags.**

- Replace the comma-separated **Tags** input with an interactive **Tag** chip list + inline text input.
- Typing into the input filters existing platform **Tags** (`GET /api/v1/tags`, excluding already-attached
  **Tags**) in a type-ahead dropdown supporting click and keyboard (`ArrowDown`, `ArrowUp`, `Enter`,
  `Escape`) selection.
- Pressing `Enter` or `,` adds a new or matching **Tag** (normalized on save); each chip has a remove button
  (and `Backspace` on an empty input removes the last chip).

**Tabbed Write / Preview mode.**

- Organize the markdown authoring area into two easy-to-switch tabs: **Edit** (default) and **Preview**.
- Switching to **Preview** renders both the optional abstract (when non-empty) and the markdown body through
  the sanitized `<Markdown>` renderer (ADR-0006).

**Dirty-state marker and gated Save button.**

- Compute dirty state by comparing current editor values (`title`, `abstract`, `text`, `tags`,
  `categoryIds`, and `noteTypeId` on new notes) against the last persisted snapshot.
- Display a clear **Unsaved changes** marker in the editor header/footer whenever the **Note** is dirty, and
  clear it immediately after a successful save.
- Keep the **Save** button disabled while clean (unmodified) and enable it only when the **Note** is dirty
  (and on `/notes/new`, when dirty with a non-empty title).

**Prerequisite changes.**

- Builds on `add-note-abstract` (`abstract` field and `ABSTRACT_MAX_LENGTH = 140`) and `add-note-types`
  (`noteType` / `noteTypeId` and `GET /api/v1/public/note-types`).

**Not in this change**

- Rendering the abstract on public list cards (`PublicNoteList`) or the public detail page
  (`PublicNotePage`) — kept separate if desired, or can be combined later without coupling to the editor.
- Unsaved-changes browser navigation confirmation dialogs (`beforeunload`).

## Capabilities

### New Capabilities

None. All changes refine the browser authoring experience in `web-client`.

### Modified Capabilities

- `web-client`: extends `Manage Notes` (clicking **New note** opens `/notes/new`) and `Edit Note` (abstract
  with remaining counter, selectable-then-fixed **Note Type**, **Categories** checkbox dropdown, **Tags**
  chip list with type-ahead autocomplete, **Edit** / **Preview** tabs, dirty-state marker, and dirty-gated
  **Save** button).

## Impact

- **Web client** (`apps/web`):
  - `apps/web/src/App.tsx`: register `/notes/new` route pointing to `NoteEditorPage`.
  - `apps/web/src/pages/NoteListPage.tsx`: navigate to `/notes/new` on **New note** click.
  - `apps/web/src/pages/NoteEditorPage.tsx`: refactor into dual create/edit mode with dirty tracking,
    abstract field + remaining counter, **Note Type** dropdown/fixed badge, **Edit**/**Preview** tabs, and
    modular subcomponents:
    - `apps/web/src/components/CategoryDropdownPicker.tsx` (grouped checkbox dropdown)
    - `apps/web/src/components/TagTypeaheadInput.tsx` (removable tag chips + existing-tag type-ahead)
- **API**: No new backend endpoints required; consumes existing `GET /api/v1/tags`,
  `GET /api/v1/public/categories`, `GET /api/v1/public/note-types`, `POST /api/v1/notes`, and
  `PATCH /api/v1/notes/:id`.
- **Acceptance Suite** (`acceptance-tests`): update browser Page Object (`NoteEditorPage`) and add browser
  scenarios verifying all 7 editor requirements.
