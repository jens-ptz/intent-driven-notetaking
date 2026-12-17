## Context

Visitors can browse the **Category Index** (`/categories`), **Category Pages** (`/categories/:slug`), the
**Tag Index** (`/tags`) and **Tag Pages** (`/tags/:name`), but navigating between them requires returning
to index pages, neither index reports published **Note** counts, and **Tag Pages** support only one **Tag**
at a time.

This change adds a left overlay **Sidebar Menu** across the React SPA—inspired by `alternative-web`’s
two-tab sidebar and tag panel—alongside published **Note** counts on the public index endpoints and
multi-tag AND filtering on the **Public Feed**.

All eight repository ADRs (`adr/0001` through `adr/0008`) are accepted and in force; none is superseded.
This design honors all eight, notably:

- API/SPA pnpm workspace split (ADR-0001)
- Single `publicNoteWhere()` visibility predicate ensuring unpublished, deleted or banned-owner **Notes**
  never inflate public counts or leak through multi-tag filters (ADR-0004, ADR-0005)
- Single **Acceptance Suite** executing API and Playwright browser scenarios (ADR-0007)
- Verb-first **Group Term** requirement headings (ADR-0008)

Diagrams use plain Mermaid and lightweight C4, matching prior changes.

### Component view - Sidebar Menu, public counts and multi-tag narrowing

```mermaid
flowchart TB
  visitor([Visitor<br/>desktop or mobile])

  subgraph spa[Web SPA container]
    layout["Layout<br/>sticky header + animated hamburger/X toggle"]
    sidebar["SidebarMenu (fixed left overlay)<br/>Categories tab | Tags tab"]
    tagPanel["SidebarTagPanel<br/>selected chips + live filter + Show more"]
    tagPage["TagPage<br/>/tags/:name?with=a,b"]
    catPage["CategoryPage<br/>/categories/:slug"]
  end

  subgraph api[API container - @Public]
    pubCats["PublicCategoriesController<br/>GET /public/categories (+ noteCount)"]
    pubTags["PublicTagsController<br/>GET /public/tags (+ noteCount)"]
    pubNotes["PublicNotesController<br/>GET /public/notes?tag=...&tags=a,b"]
    rule["publicNoteWhere()<br/>the one visibility predicate"]
  end

  db[(PostgreSQL)]

  visitor --> layout
  layout --> sidebar & tagPage & catPage
  sidebar --> tagPanel
  sidebar --> pubCats
  tagPanel --> pubTags
  tagPanel & tagPage -->|"shared React Query cache"| pubNotes
  pubCats & pubTags & pubNotes --> rule --> db
```

### Dynamic view - Narrowing a Tag Page by combining Tags in the Sidebar Menu

```mermaid
sequenceDiagram
  actor V as Visitor
  participant SB as SidebarTagPanel
  participant TP as TagPage
  participant API as PublicNotesController
  participant DB as PostgreSQL

  V->>TP: open /tags/stoicism
  TP->>API: GET /public/notes?tags=stoicism
  API->>DB: notes where publicNoteWhere() AND tag="stoicism"
  DB-->>API: matched notes (with their tags)
  API-->>TP: PublicNoteView[] (shared via React Query)
  SB-->>V: Tags tab active, chip "stoicism", co-occurring tags ("ethics", "logic")

  V->>SB: click "ethics"
  SB->>TP: navigate /tags/stoicism?with=ethics
  TP->>API: GET /public/notes?tags=stoicism,ethics
  API->>DB: notes where publicNoteWhere() AND tag="stoicism" AND tag="ethics"
  DB-->>API: narrowed notes
  API-->>TP: PublicNoteView[]
  SB-->>V: chips "stoicism", "ethics"; non-co-occurring "logic" disappears
```

- All published-note counts and multi-tag AND queries reuse `publicNoteWhere()`, so a **Ban**, **Soft
  Delete**, or edit returning a **Note** to moderation updates counts and filter results immediately.
- Sharing the React Query key between `TagPage` and `SidebarTagPanel` avoids duplicate HTTP fetches when
  narrowing or widening tag combinations.
- No database schema change or migration is needed.

## Goals / Non-Goals

**Goals:**

- Add a fixed left overlay **Sidebar Menu** below the sticky header that goes over the page body:
  - Open by default on desktop (`>= 1024px`), non-blocking, stays open on link clicks, open/closed
    preference persisted in `localStorage`.
  - Closed by default on mobile (`< 1024px`), dimmed backdrop scrim closing on backdrop click, `Escape`,
    toggle button or link navigation.
- Render a 3-line hamburger button in the header that animates smoothly into a cross (`X`) when open and
  back to three lines when closed.
- Provide two accessible tabs (**Categories** and **Tags**) with session memory (`sessionStorage`,
  auto-selecting **Tags** on `/tags/:name`), live text filtering on top of **Tags** (`Enter` activates the
  first match), count-descending tag sorting, 20-item **Show more** paging, and published **Note** counts.
- Support multi-tag AND combinations (`/tags/:first?with=tag2,tag3`) with removable selected chips,
  **Clear all**, and dynamic co-occurring tag recomputation.

**Non-Goals:**

- Pushing/padding body content on desktop or collapsing to an icon rail.
- Combining a **Category** with **Tags** in one URL.
- Region pickers, theme switchers, or internationalization from `alternative-web`.

## Decisions

### D1 - Public counts on Tag Index and Category Index built on `publicNoteWhere()`

Extend `TagView` and `CategoryView` in `@notes/shared` with optional `noteCount?: number` (always populated
by `GET /public/tags` and `GET /public/categories`; optional so note-embedded tag/category badges do not
carry redundant counts):

- `TagsService.listPublic()` adds `include: { _count: { select: { notes: { where: { note: publicNoteWhere() } } } } }` and returns `{ id, name, noteCount }`. Ordering remains alphabetical (`name: 'asc'`), preserving `Read Tag Index`.
- `CategoriesRepository.listLiveWithPublicCount()` selects live categories (`deletedAt: null`) with `include: { _count: { select: { notes: { where: { note: publicNoteWhere() } } } } }` in alphabetical order, returning `{ id, name, slug, description, noteCount }`.

*Alternative:* a separate `/public/counts` endpoint. Rejected because returning `noteCount` inline avoids
an extra round-trip and guarantees the index list and counts come from one consistent query.

### D2 - Multi-tag AND filter on `GET /api/v1/public/notes`

Extend `FeedQuery` with optional `tags?: string` (comma-separated tag names) alongside existing `tag?: string`.
`PublicationService.feed()` combines `tag` and split `tags` into a deduplicated `string[]` and passes
`tags` to `NotesRepository.listPublic()`, which builds:

```ts
AND: tagList.map((name) => ({ tags: { some: { tag: { name } } } }))
```

Single-tag requests (`?tag=rust-lang`) behave identically to today; multi-tag requests
(`?tags=stoicism,ethics`) return only published **Notes** carrying every requested **Tag**.

*Alternative:* fetching all notes of the first tag and filtering client-side only. Rejected because the API
paginates at 100 items and having server-side AND filtering ensures `GET /public/notes` itself satisfies
`note-tagging`'s `Filter by Tag` requirement cleanly for both API clients and the SPA.

### D3 - Overlay Sidebar Menu architecture and hamburger-to-cross animation

In `apps/web/src/components/Layout.tsx`, render a sticky top header (`sticky top-0 z-50 h-14`) containing
the animated toggle button (`data-testid="sidebar-toggle"`, `aria-controls="sidebar"`,
`aria-expanded={isOpen}`, `data-state={isOpen ? 'open' : 'closed'}`):

- Three `<span>` bars positioned inside a `20×16` container rotate/fade cleanly via CSS transforms:
  - Closed: three parallel horizontal bars.
  - Open: top bar translates down and rotates `45deg`, middle bar fades/scales to `0`, bottom bar
    translates up and rotates `-45deg`.
  - Respects `prefers-reduced-motion` (`motion-reduce:transition-none`).
- Responsive state management in `Layout`:
  - Tracks desktop viewport via `window.matchMedia('(min-width: 1024px)')`.
  - Desktop state initializes from `localStorage.getItem('sidebar-open') !== 'false'` (default open) and
    writes back on desktop toggle.
  - Mobile state initializes to `false` (always closed on load) and resets to `false` when crossing the
    breakpoint or following a navigation link (outside in-place multi-tag updates).
- `Sidebar` (`id="sidebar"`, `data-testid="sidebar"`, `data-state={isOpen ? 'open' : 'closed'}`):
  - Positioned `fixed top-14 bottom-0 left-0 z-40 w-72 border-r bg-background shadow-lg` with
    `translate-x-0` when open and `-translate-x-full` when closed—always overlaying the body without adding
    body padding.
  - Mobile-only backdrop (`fixed inset-0 top-14 z-30 bg-black/40 lg:hidden`,
    `data-testid="sidebar-backdrop"`) rendered when open on mobile; clicking it or pressing `Escape` closes
    the drawer.

### D4 - Two-tab navigation, live tag filter, sorting, paging and multi-tag TagPage

Create `apps/web/src/components/Sidebar.tsx` and `SidebarTagPanel.tsx`:

- **Tabs (`role="tablist"`):** `Categories` (`sidebar-tab-categories`) and `Tags` (`sidebar-tab-tags`),
  supporting keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`), persisting user choice in
  `sessionStorage` (`'sidebar-tab'`), and automatically selecting `Tags` when the route matches `/tags/:name`.
- **Categories tab:** renders `api.publicCategories()` in alphabetical order with each category's
  `noteCount`, linking to `/categories/:slug`, marking the current category with `aria-current="page"`.
- **Tags tab (`SidebarTagPanel`):**
  - Search input (`data-testid="sidebar-tag-filter"`, `type="search"`) at top filters case-insensitively on
    every keystroke; when non-empty, all matching tags are shown unpaged and pressing `Enter` activates the
    first matching tag; when zero match, renders `data-testid="sidebar-tag-no-match"`.
  - Outside a **Tag Page**: uses `api.publicTags()`, sorted by `noteCount` descending then `name` ascending,
    showing `20 * pages` items with a **Show more** button (`data-testid="sidebar-tag-more"`) while more
    remain. Clicking a tag navigates to `/tags/:name`.
  - On a **Tag Page** (`/tags/:name` with optional `?with=a,b`):
    - Reads selected tags `[name, ...withList]` from route params + `useSearchParams()`.
    - Shares React Query key `['public-feed', 'tags', ...selectedTags]` with `TagPage` (calling
      `api.publicFeed({ tags: selectedTags })`).
    - Renders removable selected tag chips (`data-testid="sidebar-tag-chip"`, `data-tag={tag}`) and **Clear
      all** (`data-testid="sidebar-tag-clear"`).
    - Recomputes available co-occurring tags and counts from the matched notes (excluding selected tags),
      sorted by count descending then name ascending.
    - Clicking an available tag navigates to `/tags/${first}?with=${[...rest, clicked].join(',')}` (keeping
      mobile drawer open on in-place narrowing, matching `alternative-web`, or updating immediately);
      removing a chip navigates to the remaining selection (promoting the second tag if the first was
      removed), and removing the last chip or clicking **Clear all** navigates to `/tags`.

### D5 - Acceptance Suite scenarios (desktop and mobile viewports)

- API scenarios for counts and multi-tag AND filtering run in the `api` profile.
- Browser scenarios for `Browse Sidebar Menu` and `Combine Tag Filters` run in the `web` profile using
  Playwright `page.setViewportSize({ width: 1280, height: 800 })` for desktop scenarios and
  `page.setViewportSize({ width: 390, height: 844 })` for mobile scenarios (resetting viewport cleanly in
  the browser fixture so existing scenarios are unaffected).

## Risks / Trade-offs

- [Overlaying the left sidebar on desktop can overlap the left edge of centered main content on mid-width
  screens around `1024px–1280px`] -> Accepted per user requirement (“menu goes over the body”); the
  animated toggle button stays in the sticky header so the user can dismiss the overlay in one click and
  that preference is remembered.
- [Existing `web-client` browser tests run at Playwright’s default `1280×720` viewport, where the sidebar
  starts open] -> Because the sidebar overlays without a blocking scrim and uses distinct `data-testid`
  attributes (`sidebar-*`), existing page objects and tests targeting `main` and header nav links remain
  clickable and unambiguous.
- [Computing co-occurring tags from `TagPage`'s loaded notes assumes `requestAll` fetches all matching notes
  for the selected tag] -> Already how `TagPage` works today (`requestAll` fetches all pages), and narrowing
  only reduces the note set.

## Migration Plan

No database schema change and no migration. Build and deploy `@notes/shared`, `@notes/api` and `@notes/web`
together. Rollback is reverting the commits.

## Open Questions

- None. All eight in-force ADRs (0001–0008) remain valid and none needs supersession.
