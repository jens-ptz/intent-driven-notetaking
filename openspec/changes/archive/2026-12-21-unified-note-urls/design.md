## Context

The web SPA (`apps/web`) currently exposes two parallel navigation structures for **Notes** and **Tags**:
- **Public universe:** `/` for the **Public Feed**, `/tags/:name?with=a,b` for the **Tag Page**, and `/public/notes/:id` for reading a published **Note**.
- **Private universe:** `/notes?tags=a,b` for the **Owner**'s note list, `/notes/:id` for view mode, and `/notes/:id/edit` for editing.

Because **Note** detail routes omit `?tags=...` and public/private tag routes differ in format, `Sidebar.tsx` currently duplicates tag state into `sessionStorage` (`sidebar-selected-tags` and `sidebar-private-selected-tags`) so the **Sidebar Menu** does not lose its filter while reading a **Note**. Additionally, **Note** detail URLs contain bare numeric IDs without human-readable slugs, and internal links inside rendered Markdown (`Markdown.tsx`) use plain `<a>` elements (causing full page reloads and forcing hard-coded universe paths).

### Prior Architectural Decisions Checked
In-force ADRs in `adr/`: `0001`, `0003`, `0004`, `0005`, `0006`, `0007`, `0008`, `0009` (supersedes `0002`), `0010`. This change stays strictly inside the SPA container (`ADR-0001`), preserves `rehype-sanitize` without raw HTML (`ADR-0006`), keeps all executable scenarios in the single **Acceptance Suite** (`ADR-0007`), and follows **Group Term** headings (`ADR-0008`). No in-force ADR needs revision.

## Goals / Non-Goals

**Goals:**
- Unify Public and Private list/detail URLs into one symmetric, bookmarkable, reload-safe scheme:
  - Public list / tag filter: `/public/notes` and `/public/notes?tags=a,b` (keeping `/` rendering the same public list directly).
  - Private list / tag filter: `/notes` and `/notes?tags=a,b`.
  - Public **Note** detail: `/public/notes/<id>-<slug>` with optional `?tags=a,b`.
  - Private **Note** detail & edit: `/notes/<id>-<slug>` and `/notes/<id>-<slug>/edit` with optional `?tags=a,b`.
- Make the URL query string (`?tags=...`) the single source of truth for selected **Tags** in both universes, removing `sessionStorage` tag-preservation logic.
- Preserve `?tags=...` when toggling between **Public** and **Private** in the header and when navigating between list, **Sidebar Menu**, and **Note** detail/edit views.
- Keep bare numeric IDs (`/notes/42`, `/public/notes/42`), stale slugs after title renames, and legacy `/tags/:name?with=...` links working cleanly.
- Render internal Markdown links with React Router `<Link>`, resolving `/tags/:name` links to the active universe (`/notes?tags=:name` in Private, `/public/notes?tags=:name` in Public).

**Non-Goals:**
- Storing or enforcing unique **Note** slugs in Postgres or changing REST endpoints under `/api/v1` (the API continues to key **Notes** by numeric `id`).
- Changing the **Tag Index** (`/tags`), **Owner Page** (`/users/:userName`), **Category Page** (`/categories/:slug`), or admin routes.
- Introducing custom non-Markdown wiki-link syntax (`[[...]]`).

## Architecture (C4 Component Sketch)

*Diagram scope: lightweight C4-inspired Component view inside the `apps/web` SPA container (ASCII format). Assumption: all URL parsing, slug generation, and universe resolution stay client-side with zero API contract changes.*

```text
+------------------------------------------------------------------------------+
|                         Web SPA Container (apps/web)                         |
|                                                                              |
|  [Browser URL / History]                                                     |
|     |   / , /public/notes?tags=a,b , /public/notes/42-slug?tags=a,b          |
|     |   /notes?tags=a,b , /notes/42-slug?tags=a,b , /tags/:name -> redirect  |
|     v                                                                        |
|  +---------------------------+      +-------------------------------------+  |
|  | App Router & Transitions  |----->| URL & Tag Helpers                   |  |
|  | (App.tsx, PageTransition) |      | (lib/note-url.ts, tag-selection.ts) |  |
|  +-------------+-------------+      | - slugifyTitle(title)               |  |
|                |                    | - parseNoteIdParam("42-slug") -> 42 |  |
|       +--------+--------+           | - notesListPath(universe, tags, ..) |  |
|       |                 |           | - noteDetailPath(universe, note,..) |  |
|       v                 v           +------------------+------------------+  |
|  +-----------+   +-------------+                       ^                     |
|  | Layout &  |   | List/Detail |                       |                     |
|  | Sidebar   |   | Pages       |-----------------------+                     |
|  | - Header  |   | - PublicFeed|                                             |
|  |   switch  |   | - NoteList  |    +-------------------------------------+  |
|  | - Tags &  |   | - PublicNote|--->| Markdown Renderer (Markdown.tsx)    |  |
|  |   Notes   |   | - NoteDetail|    | - External http(s): <a target=_new> |  |
|  |   panes   |   | - NoteEditor|    | - Internal /tags/:n: SPA <Link> in  |  |
|  +-----------+   +-------------+    |   active universe (?tags=:n)        |  |
|                                     | - Other internal: SPA <Link>        |  |
|                                     +-------------------------------------+  |
+------------------------------------------------------------------------------+
```

- **URL & Tag Helpers (`lib/note-url.ts`, `lib/tag-selection.ts`)**: Pure functions shared by all pages, header switch, sidebar, and Markdown renderer so every link produces canonical `?tags=...` and `<id>-<slug>` paths.
- **App Router (`App.tsx`)**: Routes `/` and `/public/notes` to `PublicFeedPage`, `/public/notes/:idSlug` to `PublicNotePage`, `/notes/:idSlug` and `/notes/:idSlug/edit` to `NoteDetailPage` / `NoteEditorPage`, and `/tags/:name` to a lightweight `LegacyTagRedirect`.
- **Layout & Sidebar (`Layout.tsx`, `Sidebar.tsx`, `SidebarNotesPanel.tsx`)**: Derive `selectedTags` strictly from `searchParams.get('tags')` on list and detail routes; preserve `?tags=...` when switching universes or clicking notes.
- **Public & Private Pages**: `PublicFeedPage` supports both unfiltered and `?tags=...` + `?noteType=...` views (matching `NoteListPage`), showing active tag chips and `Clear`.
- **Markdown Renderer (`Markdown.tsx`)**: Keeps `rehype-sanitize` intact; renders external links with `target="_new" rel="noopener noreferrer"` and internal links via React Router `<Link>`, mapping `/tags/:name` into the active universe.

## Decisions

### 1. Client-derived `<id>-<slug>` without database slugs
- **Choice:** Build slugs deterministically from `note.title` (`NFD` diacritic strip, lowercase, non-alphanumeric runs to `-`, trimmed, capped at ~80 chars) as `${id}-${slug}` (falling back to `${id}` if slug is empty). Parse `:idSlug` via `/^(\d+)(?:-.*)?$/` to extract `Number(id)`.
- **Rationale:** Zero DB migrations, zero uniqueness collisions between notes with identical titles, and automatic backward compatibility for bare `/notes/42` or renamed titles.
- **Alternative considered:** Storing a unique `slug` column on `notes` — rejected because titles are non-unique across users, renames would require redirect tables, and API endpoints do not need to change.

### 2. Unify `PublicFeedPage` and `TagPage` at `/public/notes` with legacy `/tags/:name` redirect
- **Choice:** Extend `PublicFeedPage` to read `?tags=...` (AND semantics) alongside `?noteType=...` and display active tag chips with a `Clear` control (mirroring `NoteListPage`), mounted at both `/` and `/public/notes`. Keep `/tags/:name` as a redirect component mapping `name` + `?with=a,b` to `/public/notes?tags=name,a,b` (`replace`).
- **Rationale:** Gives Public and Private identical UX, identical URL structure (`/public/notes?tags=...` vs `/notes?tags=...`), and lets visitors combine tag filtering with Note Type filtering in Public too.
- **Alternative considered:** Keeping `TagPage` separate at `/tags/:name?with=...` — rejected because it preserves URL asymmetry and forces special cases in `Sidebar` and header universe switching.

### 3. URL `?tags=` as the single source of truth (drop `sessionStorage` tag mirroring)
- **Choice:** Every note link from a list card or the **Sidebar Menu** appends current `?tags=...` when non-empty. Clearing or removing a tag chip while reading a **Note** updates `?tags=...` on the current **Note** URL in place; clearing all tags on `/public/notes?tags=...` navigates to `/public/notes`, and on `/notes?tags=...` navigates to `/notes`.
- **Rationale:** Eliminates desynchronization between the address bar and sidebar state, survives full browser reloads, and makes filtered reading sessions directly shareable.
- **Alternative considered:** Continuing to mirror tags in `sessionStorage` — rejected because reloading or opening a shared URL in a new tab loses tag context.

### 4. Preserve `?tags=...` across Public / Private universe toggle
- **Choice:** In `Layout.tsx`, toggling the header universe switch reads current `?tags=...` from `useSearchParams()` and navigates to `/notes?tags=...` (Private) or `/public/notes?tags=...` (Public), omitting `?tags` when empty.
- **Rationale:** Matches user expectation when comparing public and private notes on the same topic (e.g. `kant,aristotle`).

### 5. Universe-aware SPA links in `Markdown.tsx`
- **Choice:** Inside `Markdown.tsx`'s custom `a` renderer, detect internal paths (`href.startsWith('/')` and not protocol-relative `//`). If `href` matches `/tags/:name` (optionally with `?with=...`), resolve it to `notesListPath(universe, tags)` using the current route's universe (`/notes?...` in Private, `/public/notes?...` in Public) and render via React Router `<Link>`. Render other internal paths (`/public/notes/...`, `/notes/...`) via `<Link>` as well.
- **Rationale:** Keeps external links opening safely in `target="_new"` while allowing Markdown content (such as cross-linked philosopher cards) to stay smoothly inside the active universe with page transitions and no full-page reloads.

## Risks / Trade-offs

- **[PageTransition re-triggering on query-only `?tags=` changes on a Note detail page]** -> `PageTransition` keys on `${location.pathname}${location.search}`, so removing a tag chip while reading a **Note** triggers a quick 100ms/150ms fade; if jarring, `PageTransition` can stay keyed on `pathname` for detail routes and `pathname + search` for list routes (we will keep list transitions animated and verify detail tag-clearing stays smooth).
- **[Existing acceptance tests asserting `/tags/:name` or `tag-page` test IDs]** -> Update `acceptance-tests/support/pages/index.js` and step definitions alongside the delta spec so all existing and new scenarios verify the canonical `/public/notes?tags=...` and `<id>-<slug>` behavior cleanly.
- **[`NoteDetailPage` / `NoteEditorPage` back/cancel/duplicate navigation losing `?tags=`]** -> Pass current `?tags=` through view -> edit -> save/cancel links so editing a **Note** inside a filtered session preserves context.

## Migration Plan

Pure frontend change with no database migration or API downtime:
1. Deploy updated `apps/web` bundle.
2. Legacy bookmarks to `/tags/:name?with=...` automatically redirect client-side to `/public/notes?tags=...`.
3. Legacy bookmarks to `/notes/:id` or `/public/notes/:id` continue to resolve cleanly by numeric ID.
4. Rollback is a standard frontend revert.

## Open Questions

None — legacy route handling (`/` kept as Public Feed, `/tags/:name` redirecting to `/public/notes?tags=...`) and universe-switch `?tags=` preservation are confirmed.
