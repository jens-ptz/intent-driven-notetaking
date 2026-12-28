## Why

When a reader filters **Notes** by one or more **Tags** (including the **Favorite** pseudo-tag) and opens a **Note** detail page, there is no direct control to return to the matching filtered list view. Clicking the header brand drops the selected **Tags**, and using browser Back steps through every previously opened **Note** when browsing via the **Sidebar Menu**.

## What Changes

- **Back-to-list link on Note detail pages**: Add a ghost `← Back to notes` navigation link directly above the **Note** card on both `PublicNotePage` (`/public/notes/:idSlug`) and `NoteDetailPage` (`/notes/:idSlug`), showing the active **Tags** when selected (e.g. `← Back to notes (#kant, #aristotle)`) and navigating straight to the matching list route (`/public/notes?tags=...` or `/notes?tags=...`, or unfiltered when no **Tags** are selected).
- **Sidebar list-view link**: Add a compact `List` navigation control in the **Sidebar Menu** `Notes` pane header on desktop and at the top of the mobile `Notes` tab whenever the reader is viewing a **Note** (not already on the list route), navigating to the same tag-filtered list URL and closing the mobile drawer on click.

## Capabilities

### New Capabilities

### Modified Capabilities

- `web-client`: Add direct return-to-list navigation from **Note** detail views (both above the **Note** card and in the **Sidebar Menu** `Notes` header) that preserves the active **Tag** selection across both **Public** and **Private** universes on desktop and mobile viewports.

## Impact

- **Web client (`apps/web`)**: Pure SPA navigation change in `apps/web/src/pages/PublicNotePage.tsx`, `apps/web/src/pages/NoteDetailPage.tsx`, `apps/web/src/components/Sidebar.tsx`, and `apps/web/src/components/SidebarNotesPanel.tsx`, reusing `notesListPath` and `parseTagsParam` from `apps/web/src/lib/note-url.ts`. No API or database changes required.
- **Acceptance Suite (`acceptance-tests`)**: Browser scenarios and page object helpers covering return-to-list navigation from the **Note** page and from the **Sidebar Menu** across **Public** and **Private** universes (with and without selected **Tags**, desktop and mobile).
