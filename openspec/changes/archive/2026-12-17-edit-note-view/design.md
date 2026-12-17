## Context

All eight existing ADRs (ADR-0001 through ADR-0008) remain accepted and in force; none are superseded.

`NoteEditorPage` currently handles only `/notes/:id/edit` (because `NoteListPage` immediately `POST`s an
`"Untitled note"` draft), renders 22 inline **Category** checkboxes, uses a plain comma-separated **Tag**
input, always renders the markdown preview card below the form, lacks abstract and **Note Type** fields, and
leaves **Save** enabled even when nothing has changed.

This design stays strictly inside the existing React SPA container (ADR-0001) and builds on the API
contracts defined by `add-note-abstract` and `add-note-types`:

```mermaid
flowchart TB
  Editor["NoteEditorPage\n(/notes/new & /notes/:id/edit)"]
  Editor --> Meta["Metadata Bar\nNote Type (select → fixed)\nDirty Marker + Gated Save"]
  Editor --> Abs["Abstract Textarea\nmax 140 · '<N> left'"]
  Editor --> CatDD["CategoryDropdownPicker\nGrouped checkbox popover\n(Subjects / Regions / Periods)"]
  Editor --> TagTA["TagTypeaheadInput\nTag chips + GET /public/tags autocomplete"]
  Editor --> Tabs["Edit / Preview Tabs\nMarkdown textarea ↔ sanitized <Markdown>"]
```

## Goals / Non-Goals

**Goals:**

- Support unsaved creation at `/notes/new` where **Note Type** defaults to `Standard` via `<select>` and
  becomes fixed (read-only) once saved and redirected to `/notes/:id/edit`.
- Provide an optional 140-character markdown abstract field with a live `<N> left` remaining counter.
- Replace inline **Category** checkboxes with a compact grouped checkbox dropdown
  (`CategoryDropdownPicker`) plus removable selected badges.
- Replace the comma-separated **Tag** input with removable tag chips and live type-ahead suggestions against
  existing platform **Tags** (`TagTypeaheadInput`).
- Switch cleanly between **Edit** and **Preview** tabs using ARIA `tablist`/`tab`/`tabpanel` semantics,
  rendering both abstract and body through the sanitized `<Markdown>` component (ADR-0006).
- Track exact dirty state against the last saved snapshot, show an **Unsaved changes** marker while dirty,
  and disable **Save** unless the **Note** is dirty.

**Non-Goals:**

- Auto-save or local draft recovery in `localStorage`.
- Adding public card rendering of `abstract` (`PublicNoteList` / `PublicNotePage`).
- Adding new backend endpoints (every required query already exists: `GET /api/v1/public/tags`,
  `GET /api/v1/public/categories`, `GET /api/v1/public/note-types`).

## Decisions

### D1. Dual-mode `NoteEditorPage` (`/notes/new` vs `/notes/:id/edit`)

- **Choice:** Register both `/notes/new` and `/notes/:id/edit` to `NoteEditorPage` (protected by
  `RequireAuth`). Detect `isNew = id === undefined`.
  - When `isNew`: initialize `noteTypeId` to the live `standard` type's ID once `publicNoteTypes` loads,
    render a `<select>` (`data-testid="editor-note-type-select"`), omit **Request publication** until the
    note is persisted, and on **Save** call `POST /api/v1/notes` then `navigate('/notes/' + created.id +
    '/edit', { replace: true })`.
  - When `!isNew`: load the note via `GET /api/v1/notes/:id` and render its **Note Type** as a read-only
    fixed badge/field (`data-testid="editor-note-type-fixed"`).
- **Rationale:** Prevents orphan `"Untitled note"` database rows and aligns naturally with immutable
  `Note.noteTypeId` after creation.

### D2. Deterministic dirty-state comparison

- **Choice:** Maintain a `savedSnapshot` derived from the loaded `NoteView` (or an empty baseline on
  `/notes/new`: `{ title: '', abstract: '', text: '', tags: [], categoryIds: [], noteTypeId: standardId }`).
  Compute `isDirty` via pure value equality:
  - `title !== savedSnapshot.title`
  - `abstract !== savedSnapshot.abstract`
  - `text !== savedSnapshot.text`
  - sorted normalized `tags` differ from sorted `savedSnapshot.tags`
  - sorted `categoryIds` differ from sorted `savedSnapshot.categoryIds`
  - (when `isNew`) `noteTypeId !== savedSnapshot.noteTypeId`
- **Save button enablement:** `disabled={!isDirty || save.isPending || (isNew && title.trim() === '')}`.
  Show `<Badge data-testid="editor-dirty-indicator">Unsaved changes</Badge>` whenever `isDirty` is `true`.
- **Rationale:** Pure comparison avoids stale boolean flags: if a user edits a field and reverts it back to
  the saved value, the dirty indicator disappears and **Save** disables again automatically.

### D3. Abstract counter (`<N> left`)

- **Choice:** Define `const ABSTRACT_MAX_LENGTH = 140` locally in `apps/web` (avoiding a runtime import
  from CommonJS `@notes/shared`, matching `apps/web/src/lib/category-groups.ts`), bind
  `maxLength={ABSTRACT_MAX_LENGTH}` on the abstract `<Textarea>`, and display
  `{ABSTRACT_MAX_LENGTH - abstract.length} left` (`data-testid="editor-abstract-counter"`).
- **Rationale:** Prevents exceeding 140 characters interactively while giving immediate feedback (`140 left`,
  `66 left`, `0 left`) and staying compatible with Vite/Rollup ESM bundling.

### D4. `CategoryDropdownPicker` (grouped checkbox popover)

- **Choice:** Render a trigger button (`data-testid="editor-categories-trigger"`, e.g. `Categories (2)`)
  toggling an anchored popover panel (`data-testid="editor-categories-menu"`) with outside-click and
  `Escape` dismissal. Inside, render `groupCategories(...)` sections (**Subjects**, **Regions**, **Periods**)
  with checkboxes (`data-testid="editor-category-option"`), plus removable selected category badges outside
  the dropdown (`data-testid="editor-category-list"` / `data-testid="editor-category"`).
- **Rationale:** Preserves compact vertical form layout while keeping grouped scannability and existing
  test hooks clean.

### D5. `TagTypeaheadInput` (chip list + existing-tag type-ahead)

- **Choice:** Query existing public tags via `api.publicTags()` (`GET /api/v1/public/tags`, cached by
  TanStack Query), so type-ahead reflects the **Tag Index** without ever exposing tags used exclusively on
  another user's private notes. Render selected tags as removable chips (`data-testid="editor-tag"` with a
  remove `×` button) inside a flex-wrap container alongside an inline text input
  (`data-testid="editor-tag-input"`).
- **Matching & keyboard UX:**
  - Filter `allTags` case-insensitively (`tag.name.includes(normalizedQuery)`) excluding tags already in the
    chip list (case-insensitive / normalized match), capped to top 8 suggestions in a listbox
    (`data-testid="editor-tag-suggestions"`).
  - `ArrowDown` / `ArrowUp` move highlighted suggestion; `Enter` or `,` commits the highlighted suggestion
    (or the typed raw tag if no suggestion is highlighted); `Escape` closes the dropdown; `Backspace` on an
    empty input removes the last chip.
  - Clicking a suggestion (`onMouseDown` with `preventDefault` to avoid blur race) appends the tag chip and
    clears the input.

### D6. Edit / Preview tabs

- **Choice:** Render a two-tab bar (`role="tablist"`): **Edit** (`data-testid="editor-tab-edit"`) and
  **Preview** (`data-testid="editor-tab-preview"`). **Edit** displays the body markdown `<Textarea>`;
  **Preview** (`data-testid="editor-preview"`) renders the optional abstract (in a subtle styled lead block
  if non-empty) and the body text through `<Markdown>` (sanitized, no raw HTML per ADR-0006), or an empty
  hint when both are blank.

## Risks / Trade-offs

- **Forgetting to commit text left in the tag input when clicking Save** → Mitigated by also committing any
  non-empty uncommitted text in `TagTypeaheadInput` on `blur` (or including pending input text if comma/tag
  typed before Save), while keeping dirty tracking responsive to typed tag input.
- **Popover clipping inside cards** → Mitigated by ensuring the `<Card>` container uses `overflow-visible`
  around `CategoryDropdownPicker` and `TagTypeaheadInput` menus.
- **Uncommitted dependency order** → `edit-note-view` relies on `abstract` (`add-note-abstract`) and
  `noteType`/`noteTypeId` (`add-note-types`) being applied first.

## Migration Plan

No database migration required; purely frontend SPA changes deployed once `add-note-abstract` and
`add-note-types` are in place.

## Open Questions

None. All decisions fit within in-force ADRs 0001–0008.
