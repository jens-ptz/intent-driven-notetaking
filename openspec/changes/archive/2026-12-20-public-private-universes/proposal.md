## Why

Right now, the top header mixes anonymous browsing links (**Public feed**, **Tags**) with **My notes**, while the left **Sidebar Menu** always shows **public** tags and **public** notes — even when a signed-in **Registered User** is working inside **My notes** (`/notes` or `/notes/:id`). As a result:
- The header is cluttered with redundant **Public feed** and **Tags** buttons even though the brand link and left sidebar already provide feed and tag navigation.
- A signed-in user has no way to browse *their own* **Tags** and *their own* **Notes** (both private and published, excluding other users' notes) from the sidebar, and clicking a **Tag** chip on one of their own notes unexpectedly jumps out to the public **Tag Page**.

Introducing an explicit **Public / Private** universe switch in the header (replacing **Public feed**, **Tags**, and **My notes**) with distinct header colors and universe-scoped sidebar **Tags** and **Notes** tabs gives signed-in users a clean, unmistakable separation between browsing the shared **Public Feed** and working inside their personal space.

## What Changes

**Simplify the top header and add the Public / Private universe switch.**

- Remove the **Public feed** and **Tags** navigation buttons from the header in `Layout.tsx`. (The `/tags` **Tag Index** page remains directly reachable at `/tags` and via clearing tag filters on a **Tag Page**.)
- When signed in, replace the **My notes** header link with a segmented **`Public | Private`** universe switch (`data-testid="universe-switch"` with `universe-public` and `universe-private`):
  - **Public** switches to the public universe and navigates to `/`.
  - **Private** switches to the private universe and navigates to `/notes`.
  - When signed out, the universe switch is not shown and the app stays in the **Public** universe.
- Clicking the **Notes** brand link in the header navigates to `/` in the **Public** universe and `/notes` in the **Private** universe.
- Change the header background color per universe (both light and dark modes, keeping crisp contrast):
  - **Public** (`data-universe="public"`): existing dark violet (`--header`).
  - **Private** (`data-universe="private"`): deep emerald/teal (`--header-private`).

**Scope the Sidebar Menu (`Tags` and `Notes` tabs) and tag links to the active universe.**

- **Public universe** (anonymous visitors, or signed-in users on `/`, `/tags*`, `/public/notes/:id`, `/users/:userName`, `/categories*`):
  - Unchanged: sidebar **Tags** shows published tags (and co-occurring public tags when narrowed), sidebar **Notes** shows matching published notes linking to `/public/notes/:id`, and tag chips link to `/tags/:name`.
- **Private universe** (signed-in users on `/notes`, `/notes/new`, `/notes/:id`, `/notes/:id/edit`):
  - **Sidebar `Tags` tab**: shows **only** tags used on the signed-in user's own live **Notes** (private, pending, and published combined — never another user's tags), sorted by count descending with 20-item **Show more** paging and live filtering. Selecting a tag navigates to `/notes?tags=<tag>` (combining additional tags with AND semantics in `?tags=a,b` and showing only co-occurring tags from her own matched notes).
  - **Sidebar `Notes` tab**: shows **only** the signed-in user's own live **Notes** matching her active private tag selection (or all of her own notes when no tags are selected), sorted by `updatedAt` descending, with live title filter, 20-item **Show more** paging, compact state/type/date metadata, and links opening `/notes/:id` (highlighting the current note).
  - **Separate persisted tag selection**: Public (`sidebar-selected-tags`) and Private (`sidebar-private-selected-tags`) tag selections are stored separately in `sessionStorage` so switching universes never leaks tags across modes; Private tag selection persists across `/notes/:id` and `/notes/:id/edit`.
  - **`NoteListPage` (`/notes`)**: honors `?tags=a,b` alongside `?noteType=<slug>`, displays active tag filter chips, and links tag chips on cards (and on `NoteDetailPage`) to `/notes?tags=<tag>` so clicking a tag stays inside the **Private** universe.
  - **Admin routes (`/admin/*`)**: keep the user's last active universe (`public` or `private`) rather than forcing a switch.

**Not in this change**

- No backend API changes or database migrations (`GET /api/v1/notes` already returns all of the signed-in user's live notes with their tags, note type, publication state, and timestamps).
- No third "Friends / Shared" universe (can be added as a future change once note sharing exists).
- No change to `FEATURES.categories` (remains off by default; when enabled, `Categories` stays public-only and hidden in the Private universe sidebar).

## Capabilities

### New Capabilities

None. Extends the existing browser client capability.

### Modified Capabilities

- `web-client`:
  - `Switch Universe` (added): specifies the header `Public | Private` switch (replacing `Public feed`, `Tags`, and `My notes`), universe-coded header styling, and Private-universe scoping of the sidebar `Tags` tab, sidebar `Notes` tab, `/notes?tags=...` filtering, and private tag links.
  - `Read Tag Index` (modified): updates navigation wording now that the header **Tags** button is removed (preserving all 3 existing scenarios while `/tags` remains accessible to every visitor).

## Impact

- **API / Shared / Database**: None. Reuses existing `GET /api/v1/notes` (`api.myNotes()`) and public feed/tags endpoints.
- **Web client** (`apps/web`):
  - `apps/web/src/styles.css`: add `--header-private` token (deep emerald/teal, light & dark modes) and `--color-header-private`.
  - `apps/web/src/lib/tag-selection.ts`: add `parsePrivateSelectedTags(searchParams)`, `privateTagPath(tags, noteType?)`, and `tagsFromNotes(notes, selected)` (generic over `NoteView` and `PublicNoteView`).
  - `apps/web/src/components/TagList.tsx` & `apps/web/src/components/NoteCardList.tsx`: add optional `getTagHref?: (tagName: string) => string` (defaulting to `/tags/:name`).
  - `apps/web/src/components/Layout.tsx`: remove `Public feed`, `Tags`, and `My notes` header links; add `Public | Private` switch (`universe-switch`, `universe-public`, `universe-private`) when signed in; apply `data-universe` and `--header` / `--header-private` header colors; pass `universe` to `Sidebar`.
  - `apps/web/src/components/Sidebar.tsx`, `SidebarTagPanel.tsx`, `SidebarNotesPanel.tsx`: support `universe: 'public' | 'private'` with independent `sessionStorage` tag selections, owner-scoped tag/note lists in Private mode, `/notes/:id` note links, and publication-state metadata in Private sidebar items.
  - `apps/web/src/pages/NoteListPage.tsx` & `NoteDetailPage.tsx`: filter by `?tags=a,b` on `/notes`, show active tag filter chips, and pass private `getTagHref` to cards and detail footer.
- **Acceptance Suite** (`acceptance-tests`): update `PublicFeedPage.openTagIndexFromNavigation()` (navigating directly to `/tags`), update `NoteListPage.isOffered()` / sign-in & sign-out nav checks from `nav-my-notes` to `universe-private`, and add browser scenarios for `Switch Universe`.
