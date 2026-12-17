## Why

Public **Note** listings (**Public Feed**, **Category Page**, **Tag Page**, and **Owner Page**) currently
display only full-width rows showing a title, **Note Type** badge, and author—with no last-update date, no
summary preview (even though **Notes** now carry an optional 140-character markdown abstract), and no way
to switch between a list view and a denser card grid. The single public **Note** page also omits the
abstract. Adding a list/card view switcher, last-update date, and abstract/snippet summaries makes browsing
and scanning published **Notes** dramatically faster.

## What Changes

**Expose `updatedAt` on `PublicNoteView`.**

- Add `updatedAt: string` (ISO-8601 timestamp from `note.updatedAt`) to `PublicNoteView` in `@notes/shared`
  and `toPublicNoteView` in `apps/api/src/notes/note.view.ts` so every public listing and public **Note**
  read carries its last-update date.

**List / card view switcher across all public Note listings.**

- Enhance `PublicNoteList` (used by **Public Feed**, **Category Page**, **Tag Page**, and **Owner Page**)
  with a **List** / **Cards** toggle control (when at least one **Note** is present):
  - **List** (default): single-column full-width stacked entries (`grid-cols-1`).
  - **Cards**: responsive multi-column card grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`).
  - Persist the visitor's chosen layout in `localStorage` (`public-notes-view`: `'list' | 'cards'`) so it is
    remembered across reloads and across all four public listing pages.

**Rich public Note card content (in both list and card views).**

- Each entry displays:
  1. **Title** on top (linking to `/public/notes/:id`) alongside its **Note Type** badge.
  2. **Author** (`by <userName>` linking to the **Owner Page**) and **last update date** (`<time>` formatted
     from `updatedAt`).
  3. **Summary** below:
     - When `note.abstract` is present (non-empty), render it as sanitized markdown via `<Markdown>`
       (ADR-0006, no raw HTML).
     - When `note.abstract` is absent (`null`), derive a plain-text snippet from `note.text` by stripping
       markdown formatting, collapsing whitespace, and truncating to at most 140 characters (ending with `…`
       when truncated).

**Display abstract on the single public Note page.**

- On `PublicNotePage` (`/public/notes/:id`), display the **Note**'s last-update date alongside the author
  and render `note.abstract` (when present) as a styled lead block above the main markdown body using the
  sanitized `<Markdown>` component (ADR-0006).

**Clean up `docs/follow-ups.md` (Code Zone, applied during apply).**

- Remove or mark completed section 3 (*Public notes list / card view switcher*) in `docs/follow-ups.md`.

**Not in this change**

- Adding custom sorting controls (e.g., sort by updated date vs title).
- Pagination controls on the public feed (the client continues fetching all pages via `requestAll`).

## Capabilities

### New Capabilities

None. Extends existing anonymous public feed and browser reading capabilities.

### Modified Capabilities

- `note-publication`: extends `Read Public Feed` so every published **Note** returned by the public API also
  includes its `updatedAt` timestamp.
- `web-client`: extends `Read Public Feed` (showing each **Note**'s title, **Note Type** badge, author, last
  update date, sanitized abstract or ≤ 140-char snippet fallback, the persisted **List** / **Cards** view
  switcher across all `PublicNoteList` pages, and the sanitized abstract lead on `PublicNotePage`).

## Impact

- **Shared types** (`packages/shared`): add `updatedAt: string` to `PublicNoteView` and rebuild
  `@notes/shared`.
- **API** (`apps/api`): include `updatedAt: note.updatedAt.toISOString()` in `toPublicNoteView`
  (`apps/api/src/notes/note.view.ts`). No database migration required.
- **Web client** (`apps/web`):
  - `apps/web/src/lib/note-summary.ts`: pure helper `toPlainTextSnippet(markdown, maxLength = 140)` and date
    formatter `formatNoteDate(iso)`.
  - `apps/web/src/components/PublicNoteList.tsx`: `localStorage`-persisted **List** / **Cards** switcher,
    responsive grid (`1/2/3` cols in cards mode), `<time>` updated date, and sanitized abstract / 140-char
    snippet summary.
  - `apps/web/src/pages/PublicNotePage.tsx`: show last-update date and sanitized abstract lead block when
    present.
- **Acceptance Suite** (`acceptance-tests`): new API and browser scenarios covering `updatedAt` exposure,
  abstract vs 140-char snippet rendering, `PublicNotePage` abstract lead, and **List** / **Cards** switching
  with persistence across reloads.
