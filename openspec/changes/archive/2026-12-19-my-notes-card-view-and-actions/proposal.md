## Why

Public **Note** listings already use a shared **List** / **Cards** layout with **Note Type** badges, updated dates, sanitized abstracts (or 140-character snippets), linked **Tags**, and a **Note Type** filter on the **Public Feed** — yet opening a public **Note** still requires clicking the small title link rather than the card itself.

Meanwhile, **My notes** (`/notes`) still renders a plain HTML table with no **Note Type** filter, no **List** / **Cards** switcher, no summary preview, no **Tags**, and only an inline **Delete** button, and clicking a **Note** title jumps straight into the editor (`/notes/:id/edit`) without a read-only view mode. Owners also lack a quick **Duplicate** action or a compact per-note menu for editing, publication lifecycle commands, and deletion.

Aligning **My notes** with the public **Note** card layout, making **Note** cards clickable as a whole, adding a dedicated owner view mode at `/notes/:id`, and consolidating per-note commands behind a three-dot (`⋮`) action menu makes browsing and managing personal **Notes** faster and visually consistent across the app.

## What Changes

**Clickable cards across public Note listings.**

- In `PublicNoteList` (used by **Public Feed**, **Category Page**, **Tag Page**, and **Owner Page**), clicking anywhere on a **Note** card/row navigates to `/public/notes/:id` in addition to clicking the title link.
- Interactive descendants (links such as title, owner, and **Tags**, as well as buttons/controls), active text selection, and modifier-key clicks (`Ctrl`/`Cmd`/`Shift`/`Alt`, or non-primary mouse buttons) preserve their native browser behavior and do not trigger card navigation.

**My notes unified layout, Note Type filter, and view switcher.**

- Replace the plain table in `NoteListPage` (`/notes`) with the same **List** / **Cards** layout used by `PublicNoteList`, sharing the `NoteCardList` rendering and persisted **List** / **Cards** toggle (`localStorage` key `public-notes-view`, default `list`).
- Add a **Note Type** dropdown (`All types` + `api.publicNoteTypes()`, synced with the `?noteType=<slug>` query parameter) beside the **New note** button in the page header, mirroring `PublicFeedPage`.
- Extend `api.myNotes` in `apps/web/src/api/client.ts` to accept an optional `{ noteType?: string }` filter and forward it to the existing `GET /api/v1/notes?noteType=<slug>` endpoint.
- Each **My notes** entry displays:
  1. Title (linking to `/notes/:id` in view mode), **Publication State** badge (`PublicationBadge`), and **Note Type** badge.
  2. Last-update date (`<time>` formatted from `updatedAt`).
  3. Sanitized markdown abstract (or ≤ 140-character plain-text snippet when absent).
  4. Bottom row: linked **Tags** on the left (when present) and a three-dot (`⋮`) action button anchored to the bottom right.
- Clicking anywhere on a **My notes** card/row (outside interactive descendants, selection, or modifier keys) or clicking its title link navigates to `/notes/:id` (owner view mode).

**Bottom-right three-dot (`⋮`) action menu on My notes.**

- Opening the `⋮` menu on a **My notes** card/row offers:
  - **Edit** — navigates to `/notes/:id/edit`.
  - **Request publication** — shown when the **Note** is `PRIVATE`; calls `POST /api/v1/notes/:id/publication-request` and refreshes the list.
  - **Withdraw** — shown when the **Note** is `PUBLISHED`; calls `DELETE /api/v1/notes/:id/publication` and refreshes the list.
  - **Delete** — destructive soft-delete calling `DELETE /api/v1/notes/:id` (ADR-0004) and refreshing the list.
- Clicking the `⋮` trigger or any menu item stops event propagation so it never triggers card navigation.

**Owner Note Detail view (`/notes/:id`) and Duplicate action.**

- Add a protected route `/notes/:id` (`NoteDetailPage` wrapped in `<RequireSession>`) rendering the **Owner**'s **Note** in a read-only `<Card>` matching `PublicNotePage`: title, **Publication State** badge, **Note Type** badge, updated date, rejection reason alert when `rejectionReason` is present, optional sanitized markdown abstract lead, rendered sanitized markdown body (ADR-0006), optional **Categories** (gated by `FEATURES.categories`), and linked **Tags**.
- Include the same `⋮` action menu on `NoteDetailPage` (bottom right of the card footer) with:
  - **Edit** — navigates to `/notes/:id/edit`.
  - **Duplicate** — creates a new `PRIVATE` **Note** via `POST /api/v1/notes` titled `"${title} copy"` (truncated cleanly to at most 200 characters if needed), copying `abstract`, `text`, `noteTypeId`, `tags`, and `categoryIds`, then navigates directly to `/notes/:newId/edit`.
  - **Request publication** (when `PRIVATE`) — refreshes the detail view and list cache.
  - **Withdraw** (when `PUBLISHED`) — refreshes the detail view and list cache.
  - **Delete** — soft-deletes the **Note** and navigates back to `/notes`.

**Not in this change**

- No backend API changes, new endpoints, or database migrations (`GET /api/v1/notes?noteType=<slug>`, `GET /api/v1/notes/:id`, `POST /api/v1/notes`, publication-request, withdraw, and delete already exist).
- No confirmation dialog before soft-delete (matches existing list delete behavior; soft-delete is reversible at the data layer per ADR-0004).
- No duplicate action in the **My notes** list menu (only on the owner detail view, as requested).

## Capabilities

### New Capabilities

None. Extends the existing browser application capability.

### Modified Capabilities

- `web-client`:
  - `Read Public Feed`: adds full-card click navigation to `/public/notes/:id` while preserving inner interactive links, selection, and modifier-key clicks.
  - `Manage Notes`: adopts the shared **List** / **Cards** layout with **Note Type** filter dropdown and view switcher, card/title click navigation to `/notes/:id` (view mode), and the bottom-right `⋮` action menu (`Edit`, `Request publication`, `Withdraw`, `Delete`).
  - `View Owned Note` (added requirement): specifies `/notes/:id` read-only owner view mode and its `⋮` action menu including `Duplicate` (`"${title} copy"` → `/notes/:newId/edit`), `Edit`, `Request publication`, `Withdraw`, and `Delete`.

## Impact

- **API / Shared / Database**: None. Reuses existing `GET /api/v1/notes`, `GET /api/v1/notes/:id`, `POST /api/v1/notes`, `POST /api/v1/notes/:id/publication-request`, `DELETE /api/v1/notes/:id/publication`, and `DELETE /api/v1/notes/:id`.
- **Web client** (`apps/web`):
  - `apps/web/src/api/client.ts`: add optional `{ noteType?: string }` parameter to `api.myNotes`.
  - `apps/web/src/lib/note-summary.ts` (or `note-actions.ts`): helper `formatDuplicateTitle(title, maxLength = 200)` and interactive-click guard `shouldNavigateOnCardClick(event)`.
  - `apps/web/src/components/NoteCardList.tsx`: shared list/card grid component with persisted **List** / **Cards** switcher, clickable cards, and optional slots for metadata badge and bottom-right actions.
  - `apps/web/src/components/PublicNoteList.tsx`: thin wrapper around `NoteCardList` preserving public testids and behavior.
  - `apps/web/src/components/NoteActionsMenu.tsx`: accessible three-dot (`⋮`) popover menu (`aria-haspopup="menu"`, `aria-expanded`, `role="menu"`, `role="menuitem"`, outside-click and `Escape` dismissal, no new dependency).
  - `apps/web/src/pages/NoteListPage.tsx`: replace table with `PageHeader` (**Note Type** dropdown + **New note**), empty state, and `NoteCardList` + `NoteActionsMenu`.
  - `apps/web/src/pages/NoteDetailPage.tsx`: new read-only owner detail card at `/notes/:id` with `NoteActionsMenu` (including `Duplicate`).
  - `apps/web/src/App.tsx`: register `<Route path="/notes/:id" element={<RequireSession><NoteDetailPage /></RequireSession>} />`.
- **Acceptance Suite** (`acceptance-tests`): update `NoteListPage` page object (`openEditor` via `⋮` → `Edit`, `delete` via `⋮` → `Delete`, add view/filter/detail/duplicate helpers), add `NoteDetailPage` page object, and add step definitions for the new scenarios.
