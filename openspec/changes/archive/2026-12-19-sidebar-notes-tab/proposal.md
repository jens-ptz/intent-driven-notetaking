## Why

Today, the left **Sidebar Menu** only lets visitors browse **Tags** (and **Categories** when enabled). To step through multiple **Notes** matching a tag combination, a visitor has to click a **Note** on the **Tag Page**, read it at `/public/notes/:id`, hit the browser's Back button to return to the **Tag Page**, and click the next **Note** — losing quick side-by-side navigation through matching **Notes**.

Adding a **Notes** tab directly in the **Sidebar Menu** (as the second tab beside **Tags** when Categories are hidden, or alongside **Categories** and **Tags** when enabled) that stays synced with the current **Tag** selection — and preserves that selection when opening `/public/notes/:id` — turns the sidebar into a fast reader list for stepping through matching **Notes** without leaving the detail view.

## What Changes

**Add a `Notes` tab to the Sidebar Menu.**

- Always render the accessible `role="tablist"` in `Sidebar.tsx`:
  - With `FEATURES.categories = false` (default): **2 tabs** — **`Tags`** | **`Notes`**.
  - With `FEATURES.categories = true`: **3 tabs** — **`Categories`** | **`Tags`** | **`Notes`**.
- Persist the active sidebar tab (`'categories' | 'tags' | 'notes'`) in `sessionStorage` (`sidebar-tab`), falling back to `'tags'` when Categories are disabled and `'categories'` was stored.
- Support keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`) across all visible tabs.

**Preserve the active Tag selection across `/public/notes/:id`.**

- Track the sidebar's active **Tag** selection in `Sidebar` (persisted in `sessionStorage` under `sidebar-selected-tags`):
  - On `/tags/:name?with=a,b`, the URL is authoritative and syncs into the sidebar's active selection.
  - When navigating from a **Tag Page** or from the sidebar **Notes** tab to `/public/notes/:id`, keep the active **Tag** selection intact so the **Notes** tab continues listing the matched **Notes** (and the **Tags** tab continues showing the active chips and co-occurring **Tags**).
  - When navigating to `/` (**Public Feed**), `/tags` (**Tag Index**), or any route outside `/tags/:name` and `/public/notes/:id`, clear the preserved selection.

**Display matching Notes in `SidebarNotesPanel`.**

- When **Tags** are selected, list all published **Notes** matching all selected **Tags** (AND semantics, reusing the cached `['public-feed', 'tags', selectionKey]` query).
- When no **Tags** are selected, list all published **Notes** (reusing the cached `['public-feed', '']` query).
- Sort listed **Notes** by most recently updated first (`updatedAt ?? publishedAt` descending).
- Show compact selected-tag chips + **Clear all** at the top of the **Notes** panel whenever tags are active:
  - Removing a chip or clearing all on a **Tag Page** navigates to the updated tag URL (or `/tags`).
  - Removing a chip or clearing all while reading `/public/notes/:id` updates the sidebar's active selection in place without navigating away from the current **Note**.
- Provide a live title filter input (`Filter notes...`, pressing `Enter` opens the first matching **Note**) and **20-per-page** pagination with a **Show more** button (matching `SidebarTagPanel`).
- Each **Note** entry links to `/public/notes/:id`, highlights the currently open **Note** (`aria-current="page"`), displays its title plus compact **Note Type** and updated date metadata, and closes the drawer on mobile (`onNavigate`) while keeping the push sidebar open on desktop.

**Not in this change**

- No backend API changes or database migrations (`GET /api/v1/public/notes` and `?tags=...` already exist).
- No Recent / Favorites switch or private **My notes** mode inside the sidebar **Notes** tab (follows public **Tags** scope; can be added in a future change).

## Capabilities

### New Capabilities

None. Extends the existing browser sidebar navigation capability.

### Modified Capabilities

- `web-client`: adds `Browse Sidebar Notes` (disjoint from `Browse Sidebar Menu`, `Read Public Feed`, `Manage Notes`, `View Owned Note`, and `Maintain Session` so there is zero conflict with active changes).

## Impact

- **API / Shared / Database**: None. Reuses existing `GET /api/v1/public/notes` and `GET /api/v1/public/notes?tags=...`.
- **Web client** (`apps/web`):
  - `apps/web/src/components/Sidebar.tsx`: add `'notes'` tab to `SidebarTab`, always render `role="tablist"` (`Tags` | `Notes`, or `Categories` | `Tags` | `Notes` when `FEATURES.categories` is true), manage/persist active `selectedTags` across `/tags/:name` and `/public/notes/:id`, and render `SidebarNotesPanel`.
  - `apps/web/src/components/SidebarTagPanel.tsx`: accept the shared `selectedTags` and remove/clear callbacks so removing a chip while viewing `/public/notes/:id` stays in sync with `SidebarNotesPanel` (while preserving exact `/tags/:name` URL behavior).
  - `apps/web/src/components/SidebarNotesPanel.tsx`: new component displaying matched/all published **Notes** sorted by `updatedAt` desc, selected-tag chips + **Clear all**, live title filter (`Enter` opens first match), 20-item **Show more** paging, and active-note highlighting.
- **Acceptance Suite** (`acceptance-tests`): extend `SidebarPage` in `acceptance-tests/support/pages/index.js` (`openNotesTab`, `noteTitles`, `filterNotes`, `followNote`, `showMoreNotes`, `activeTab` supporting `'notes'`) and add browser scenarios for `Browse Sidebar Notes` in `acceptance-tests/step-definitions/web-client.steps.js`.
