## Context

Opening a **Note** from a filtered list preserves the active **Tags** in the URL query string (`/public/notes/<id>-<slug>?tags=kant,aristotle` or `/notes/<id>-<slug>?tags=kant,aristotle`). However, once a reader is on a **Note** detail page (`PublicNotePage` or `NoteDetailPage`), there is no direct affordance to return to the corresponding list view: clicking the header brand drops `?tags=...`, and browser Back steps through every previously opened **Note** when browsing from the **Sidebar Menu**.

### Prior Architectural Decisions Checked
In-force ADRs in `adr/`: `0001`, `0003`, `0004`, `0005`, `0006`, `0007`, `0008`, `0009` (supersedes `0002`), `0010`, `0011`, `0012`, `0013`, `0014`.
- This is a pure client-side routing and UI change inside `apps/web` (`ADR-0001`), verified through the existing browser **Acceptance Suite** (`ADR-0007`).
- No API contract, database schema, authentication boundary, or in-force ADR is altered or superseded.

## Goals / Non-Goals

**Goals:**
- Provide a `← Back to notes` link directly above the **Note** card on both `PublicNotePage` and `NoteDetailPage`, linking to `notesListPath(universe, selectedTags, noteType)` and displaying the selected **Tags** inline when present (e.g. `← Back to notes (#kant, #aristotle)`).
- Provide a compact `List` link in the **Sidebar Menu** `Notes` pane header (desktop split layout) and at the top of the `Notes` tab (mobile tabbed layout) whenever the reader is on a **Note** route (not already on the list page), linking to `notesListPath(universe, selectedTags, noteType)` and closing the mobile drawer on click.
- Work consistently across both **Public** and **Private** universes, with or without selected **Tags** (including the **Favorite** pseudo-tag).

**Non-Goals:**
- Changing the behavior of `NoteEditorPage`'s `← Back to note` / `← Back to notes` button (editing still returns to the **Note** detail page, which then offers one-click return to the filtered list).
- Changing how removing or clearing **Tags** in the **Sidebar Menu** updates `?tags=...` on the current **Note** route.

## Architecture (C4 Component Sketch)

*Diagram scope: lightweight C4-inspired Component view inside the Web SPA container (`apps/web`, ASCII format). Assumption: URL query parameters (`?tags=...`, optional `noteType`) remain the single source of truth for active list filters.*

```text
+-----------------------------------------------------------------------------+
|                        Web SPA Container (apps/web)                         |
|                                                                             |
|  [PublicNotePage] (/public/notes/:idSlug?tags=...)                          |
|  [NoteDetailPage] (/notes/:idSlug?tags=...)                                 |
|     |-- reads selectedTags & noteType from URLSearchParams                  |
|     |-- renders [BackToNotesLink] above <Card>                              |
|     +-- links to notesListPath(universe, selectedTags, noteType)            |
|                                                                             |
|  [Sidebar] / [SidebarNotesPanel]                                            |
|     |-- detects when current route is a Note route (not already list route) |
|     |-- desktop: renders compact "List" <Link> in Notes pane header         |
|     |-- mobile:  renders "List" <Link> at top of Notes tab & closes drawer  |
|     +-- links to notesListPath(universe, selectedTags, noteType)            |
|                                                                             |
|                                   |                                         |
|                                   v                                         |
|  [note-url.ts] notesListPath(universe, selectedTags, noteType)              |
|     --> /public/notes?tags=...  or  /notes?tags=...                         |
+-----------------------------------------------------------------------------+
```

- **Shared `BackToNotesLink` component (`apps/web/src/components/BackToNotesLink.tsx`)**: Renders a ghost link (`Button asChild variant="ghost" size="sm"`) styled consistently with `NoteEditorPage`'s `editor-back` control, using `data-testid="note-back-to-list"`.
- **`PublicNotePage` & `NoteDetailPage`**: Both parse `selectedTags` via `parseTagsParam(searchParams)` and optional `noteType` from `searchParams`, rendering `<BackToNotesLink>` directly above the `<Card>`.
- **`Sidebar` & `SidebarNotesPanel`**: When `isNoteRoute` is true (`isPublicNoteRoute || isOwnerNoteRoute`), render a `<Link data-testid="sidebar-notes-list-link">` pointing to `notesListPath(universe, selectedTags, noteType)` in the desktop `Notes` pane header and in the mobile `Notes` tab header, calling `onNavigate()` on click so the mobile drawer closes.

## Decisions

### 1. Always show both controls on Note detail routes (with or without selected Tags)
- **Choice:** Render `← Back to notes` on every **Note** detail page (`← Back to notes (#tag1, #tag2)` when filtered, `← Back to notes` when unfiltered) and show the **Sidebar Menu** `List` link whenever on a **Note** route (hidden on list routes where it would be redundant).
- **Rationale:** Keeps navigation predictable and prevents layout shifts if a user clears **Tags** from the **Sidebar Menu** while reading a **Note**.
- **Alternative considered:** Showing the controls only when `selectedTags.length > 0` — rejected because readers still benefit from a single-click return to the list after browsing multiple **Notes** in the **Sidebar Menu**.

### 2. Reuse a single `BackToNotesLink` component styled like `NoteEditorPage`
- **Choice:** Extract `apps/web/src/components/BackToNotesLink.tsx` matching `NoteEditorPage`'s ghost `←` button placement above the card, using a real `<Link>` element for native browser link affordances (middle-click, open-in-new-tab, keyboard navigation).
- **Rationale:** Maintains visual consistency across detail and editor pages and avoids duplicating tag-formatting logic between `PublicNotePage` and `NoteDetailPage`.

### 3. Keep the Note detail page double-click-to-edit guard unaffected
- **Choice:** Render `BackToNotesLink` above `<Card>` inside `<article>` (or in a wrapper above `<article>`), using a real `<a>` tag so `NoteDetailPage`'s double-click handler (`target.closest('a, button, ...')`) ignores clicks on it.
- **Rationale:** Prevents accidental editor launches when quickly clicking the back link.

## Risks / Trade-offs

- **[Long tag lists in `BackToNotesLink` on narrow viewports]** -> Allow wrapping or clean truncation (`min-w-0` + `truncate` on the tag suffix) so the link never causes horizontal overflow at 320px width.
- **[Sidebar `List` link hidden on list routes]** -> Explicitly check `isPublicNoteRoute || isOwnerNoteRoute` (not `isPrivateListRoute || isPublicListRoute`) so the `Notes` pane header stays uncluttered on list pages while appearing whenever a **Note** is open.

## Migration Plan

Pure client-side UI change in `apps/web`; no database or API migration needed.

## Open Questions

None — placement (both above the **Note** card and in the **Sidebar Menu** `Notes` header) and always-visible behavior on **Note** routes are confirmed.
