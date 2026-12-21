## Why

Public and Private views currently use asymmetric URL patterns (`/` and `/tags/:name?with=...` in Public versus `/notes?tags=...` in Private), omit human-readable title slugs on **Note** detail routes, and drop active **Tag** selections from the URL when opening a **Note** or switching universes. Unifying both universes around symmetric, slugged, tag-preserving URLs makes every list and **Note** view bookmarkable, reload-safe, and seamlessly linkable from inside Markdown content (such as cross-linked thinker cards).

## What Changes

- **Canonical Public **Note** list URL**: Serve the **Public Feed** and tag-filtered public **Notes** at `/public/notes` and `/public/notes?tags=a,b` (comma-separated, URL-encoded). Keep `/` rendering the **Public Feed** directly, and redirect legacy `/tags/:name` (including `?with=...`) to `/public/notes?tags=...`.
- **Slugged **Note** detail and edit URLs**: Format **Note** links with `<id>-<slug>` derived from the **Note** title (`/public/notes/42-what-is-beauty`, `/notes/42-what-is-beauty`, `/notes/42-what-is-beauty/edit`), resolving by leading numeric ID so bare numeric URLs (`/notes/42`, `/public/notes/42`) and stale slugs after title renames continue to work without breaking links.
- **URL-preserved **Tag** selection**: Carry `?tags=...` onto **Note** detail URLs when opening a **Note** from a filtered list or the **Sidebar Menu** (e.g. `/notes/42-what-is-beauty?tags=kant%2Caristotle`, `/public/notes/42-what-is-beauty?tags=kant%2Caristotle`) so reloading or sharing preserves active **Tag** filters without `sessionStorage` workarounds.
- **Universe-preserving header switch**: Preserve active `?tags=...` when a **Registered User** toggles between **Public** (`/public/notes`) and **Private** (`/notes`) in the header.
- **Universe-aware internal Markdown links**: Render internal app links inside **Note** Markdown via React Router (instead of full-page reloads), resolving `/tags/:name` links to `/notes?tags=:name` in the **Private** universe and `/public/notes?tags=:name` in the **Public** universe.

## Capabilities

### New Capabilities

### Modified Capabilities

- `web-client`: Unify Public and Private list/detail URLs with `?tags=...` and `<id>-<slug>` segments, preserve `?tags=...` across **Note** navigation and universe switching, redirect legacy `/tags/:name` routes to `/public/notes?tags=...`, and resolve internal Markdown `/tags/:name` links within the active universe.

## Impact

- **Web client (`apps/web`)**: Routing (`App.tsx`), URL helpers (`lib/tag-selection.ts` / `lib/note-url.ts`), navigation and sidebar (`Layout.tsx`, `Sidebar.tsx`, `SidebarTagPanel.tsx`, `SidebarNotesPanel.tsx`), public and private list/detail/editor pages (`PublicFeedPage.tsx`, `TagPage.tsx`, `PublicNotePage.tsx`, `NoteListPage.tsx`, `NoteDetailPage.tsx`, `NoteEditorPage.tsx`, `PublicNoteList.tsx`, `TagList.tsx`, `TagsPage.tsx`), and Markdown link rendering (`Markdown.tsx`).
- **API & Database (`apps/api`, `packages/shared`)**: No backend API or schema changes; slugs are derived client-side from `note.title` and resolved via the leading numeric **Note** ID.
- **Acceptance Suite (`acceptance-tests`)**: Update URL assertions and add scenarios covering slugged URLs, `?tags=...` persistence across reload and universe switch, legacy `/tags/:name` redirects, and universe-aware Markdown tag links.
