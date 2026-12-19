## Context

The web client already exposes a rich **List** / **Cards** listing in `apps/web/src/components/PublicNoteList.tsx` (used by `PublicFeedPage`, `CategoryPage`, `TagPage`, and `OwnerPage`) and a card-wrapped public detail page in `apps/web/src/pages/PublicNotePage.tsx`. Meanwhile, `apps/web/src/pages/NoteListPage.tsx` still renders a flat HTML table, lacks a **Note Type** filter or view switcher, has no read-only owner detail route (`/notes/:id`), and routes title clicks straight to `/notes/:id/edit`.

The backend API already supports every required operation:
- `GET /api/v1/notes?noteType=<slug>` (filter own **Notes** by **Note Type** slug)
- `GET /api/v1/notes/:id` (returns `NoteView` including `abstract`, `text`, `noteType`, `tags`, `categories`, `publicationState`, `rejectionReason`, `updatedAt`)
- `POST /api/v1/notes` (creates a `PRIVATE` **Note** with optional `abstract`, `noteTypeId`, `tags`, `categoryIds`)
- `POST /api/v1/notes/:id/publication-request` (`api.requestPublication`)
- `DELETE /api/v1/notes/:id/publication` (`api.withdraw`)
- `DELETE /api/v1/notes/:id` (`api.deleteNote`)

Therefore this change is strictly scoped to `apps/web` and `acceptance-tests`.

## Goals / Non-Goals

**Goals:**
- Make whole **Note** cards clickable across both public listings (`/public/notes/:id`) and **My notes** (`/notes/:id`) without hijacking inner links, buttons, menus, text selections, or modifier-key clicks.
- Reuse a single `NoteCardList` component and persisted **List** / **Cards** toggle across public listings and **My notes**.
- Add a **Note Type** dropdown (`?noteType=<slug>`) to **My notes** matching `PublicFeedPage`.
- Add a compact, accessible three-dot (`⋮`) action menu (`NoteActionsMenu`) anchored to the bottom right of **My notes** cards and the owner detail card footer, without introducing a new UI dependency.
- Add `NoteDetailPage` at `/notes/:id` (protected by `<RequireSession>`) matching `PublicNotePage`'s card layout, displaying owner metadata (**Publication State**, `rejectionReason`), and offering `Duplicate` (`"<title> copy"` → `/notes/:newId/edit`).
- Preserve existing `data-testid` contracts on public listings (`feed-item`, `feed-item-title`, `feed-item-owner`, `feed-item-updated`, `feed-item-summary`, `feed-item-tags`, `public-notes-list`, `public-notes-view-switcher`, `view-mode-list`, `view-mode-cards`) and core **My notes** selectors (`note-list`, `new-note`, `note-row`, `note-row-title`, `note-row-state`).

**Non-Goals:**
- No backend API or schema changes.
- No server-side `/notes/:id/duplicate` endpoint (client calls `POST /api/v1/notes` with `NoteView` fields).
- No confirmation dialog before soft-delete (consistent with existing `NoteListPage` delete behavior and ADR-0004).
- No `Duplicate` entry on the **My notes** list menu (detail view only).
- No runtime imports from `@notes/shared` inside `apps/web` (`packages/shared` compiles to CommonJS; keep `import type` only and define `TITLE_MAX_LENGTH = 200` locally).

## Decisions

### 1. Shared `NoteCardList` vs. duplicating `PublicNoteList`

- **Decision**: Extract `apps/web/src/components/NoteCardList.tsx` (generic over a `NoteCardItem` shape satisfied by both `PublicNoteView` and `NoteView`) and make `PublicNoteList.tsx` a thin wrapper around it.
- **Why**: Keeps the `1/2/3`-column responsive grid, `List` / `Cards` switcher, abstract/snippet rendering, and clickable-card behavior in one place so public and owner views stay visually identical.
- **View mode persistence**: Share the existing `localStorage` key `'public-notes-view'` (default `'list'`) via a small `useNotesViewMode()` helper so a user's preferred layout stays consistent across the entire app and all existing public feed tests continue to pass untouched.
- **Testid parameterization**: Accept a `testIds` prop (or defaults) so `PublicNoteList` keeps `public-notes-list` / `feed-item` / `feed-item-*` while `NoteListPage` passes `my-notes-list` / `note-row` / `note-row-*` (preserving `note-row`, `note-row-title`, `note-row-state` for existing page object locators and adding `my-notes-view-switcher` / `my-notes-list` or reusing `view-mode-list` / `view-mode-cards`).
- **Footer alignment**: Render `<CardFooter className="mt-auto flex items-end justify-between gap-2 pt-3">` whenever `note.tags.length > 0 || renderActions` is truthy. Render `<TagList>` on the left (or an empty `<div />` spacer) and `renderActions(note)` on the right so the `⋮` trigger is always pinned to the bottom right even when a **Note** has no **Tags**.

### 2. Clickable Card Navigation Guard

- **Decision**: Add `shouldNavigateOnCardClick(event: React.MouseEvent<HTMLElement>): boolean` in `apps/web/src/lib/note-summary.ts` (or a new `apps/web/src/lib/note-actions.ts`).
- **Logic**:
  1. Return `false` if `event.defaultPrevented`, `event.button !== 0`, or any of `event.metaKey`, `event.ctrlKey`, `event.shiftKey`, `event.altKey` is pressed.
  2. Return `false` if `window.getSelection()?.toString().trim().length` is non-zero (user is selecting text to copy).
  3. Return `false` if `(event.target as Element | null)?.closest('a, button, input, select, textarea, label, [role="menu"], [role="menuitem"], [data-card-no-nav]')` matches.
  4. Otherwise return `true`, and call `navigate(getHref(note))`.
- **Accessibility & UX**: Keep the real `<Link to={getHref(note)}>` inside `<CardTitle>` for keyboard navigation, screen readers, middle-click/right-click "Open in new tab", and hover URL preview. Style `<Card>` with `cursor-pointer transition-colors hover:border-primary/40` (and subtle hover shadow if appropriate) when `onClick` is attached. Remember `<Card>` is a plain `<div>` (does not accept `asChild`), so keep `<li>` wrapping `<Card>`.

### 3. Accessible Three-Dot (`⋮`) Action Menu (`NoteActionsMenu`)

- **Decision**: Build a lightweight, dependency-free `apps/web/src/components/NoteActionsMenu.tsx` (matching the repo's existing small component set under `apps/web/src/components/ui/` — no `@radix-ui/react-dropdown-menu` is installed).
- **Trigger**: `<Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${noteTitle}`} aria-haspopup="menu" aria-expanded={open} data-testid={triggerTestId}>` rendering a crisp inline SVG vertical ellipsis (three stacked circles).
- **Menu**: Absolutely positioned (`right-0 bottom-full mb-1` or `right-0 top-full mt-1`; `bottom-full mb-1` on bottom-right card footers keeps it above the fold and avoids pushing page height, with `z-30` and `min-w-44 rounded-md border bg-popover p-1 text-popover-foreground shadow-md`). Wait — inside a card grid, check that `<Card>` does not set `overflow-hidden` (`card.tsx` uses plain `rounded-xl border bg-card`, no `overflow-hidden`), so the popover will not be clipped.
- **Dismissal & propagation**:
  - Call `event.stopPropagation()` on the container wrapper's `onClick` and on each item click so card navigation never fires.
  - Close the menu on outside `mousedown`/`pointerdown` (checking `!containerRef.current?.contains(target)`) and on `Escape` key (returning focus to the trigger button).
  - Close the menu immediately when an action is selected; disable action items while a mutation is pending (`busy` prop) to prevent double-submits.
- **Menu items** (driven by props):
  - `Edit` (`data-testid="note-action-edit"`)
  - `Duplicate` (`data-testid="note-action-duplicate"`, rendered only when `onDuplicate` is provided — i.e. on `NoteDetailPage`)
  - `Request publication` (`data-testid="note-action-request-publication"`, rendered only when `publicationState === 'PRIVATE'`)
  - `Withdraw` (`data-testid="note-action-withdraw"`, rendered only when `publicationState === 'PUBLISHED'`)
  - Divider + `Delete` (`data-testid="note-action-delete"`, destructive styling `text-destructive hover:bg-destructive/10`)
  - Note: For `PENDING` **Notes**, neither `Request publication` nor `Withdraw` is shown (matching ADR-0005 and existing editor behavior; `Edit`, `Delete`, and `Duplicate` on detail remain available).

### 4. Owner Note Detail Page (`/notes/:id`) and Duplicate Behavior

- **Route**: Register `<Route path="/notes/:id" element={<RequireSession><NoteDetailPage /></RequireSession>} />` in `apps/web/src/App.tsx` (alongside `/notes/new` and `/notes/:id/edit`). React Router v6 ranks static segments (`/notes/new`) and deeper routes (`/notes/:id/edit`) ahead of `/notes/:id`.
- **Layout**: Mirror `PublicNotePage.tsx` (`<article data-testid="owner-note">` wrapping `<Card>`):
  - `CardHeader`: `<h1>` title (`data-testid="note-title"`), right-aligned badge cluster containing `<PublicationBadge state={data.publicationState} data-testid="note-state" />` and `<Badge variant="outline" data-testid="note-type">{data.noteType.name}</Badge>`, plus `<time>` updated date (`Updated ...`).
  - `CardContent`:
    - If `data.rejectionReason`: render a warning/destructive `<Alert data-testid="note-rejection-reason">` showing why the previous publication request was rejected (matching `NoteEditorPage`).
    - If `data.abstract?.trim()`: render the styled sanitized `<Markdown>` lead block (`data-testid="note-abstract"`).
    - Render `<Markdown>{data.text}</Markdown>`.
  - `CardFooter`: border-top row with `flex items-end justify-between gap-3 pt-5`:
    - Left column: `<CategoryList>` (only when `FEATURES.categories && data.categories.length > 0`) and `<TagList>` (when `data.tags.length > 0`, linked).
    - Right: `<NoteActionsMenu>` with `Edit`, `Duplicate`, `Request publication` / `Withdraw`, and `Delete`.
  - Error / missing state: render `<Alert role="status" data-testid="note-missing">` matching `PublicNotePage` (also handles non-numeric `:id` by guarding `enabled: Number.isInteger(noteId) && noteId > 0`).
- **Duplicate helper (`formatDuplicateTitle`)**:
  - `const TITLE_MAX_LENGTH = 200;` (defined locally in `apps/web/src/lib/note-actions.ts`).
  - `const suffix = ' copy';`
  - If `trimmed.length + suffix.length <= maxLength`, return `${trimmed}${suffix}`.
  - Otherwise return `${trimmed.slice(0, maxLength - suffix.length).trimEnd()}${suffix}`.
- **Duplicate mutation**:
  - Calls `api.createNote({ title: formatDuplicateTitle(note.title), abstract: note.abstract, text: note.text, noteTypeId: note.noteType.id, tags: note.tags.map((t) => t.name), categoryIds: note.categories.map((c) => c.id) })`.
  - Forwarding `categoryIds` even when `FEATURES.categories` is `false` ensures hidden category links are preserved rather than silently stripped.
  - On success: invalidate `['my-notes']` and `navigate(`/notes/${created.id}/edit`)`.
- **Cache invalidation**:
  - On `Request publication` / `Withdraw`: invalidate `['my-notes']`, `['note', noteId]`, and `['public-feed']`.
  - On `Delete`: invalidate `['my-notes']` and `['public-feed']` (and from `NoteDetailPage`, remove `['note', noteId]` and `navigate('/notes')`).

### 5. `api.myNotes` Filter Extension & `NoteListPage` Header

- Extend `api.myNotes(filter?: { noteType?: string })` in `apps/web/src/api/client.ts` to append `?noteType=...` when provided, reusing `requestAll<NoteView>`.
- In `NoteListPage.tsx`:
  - Read `noteType` from `useSearchParams()` (`searchParams.get('noteType') ?? ''`), identical to `PublicFeedPage.tsx`.
  - Query `['note-types']` via `api.publicNoteTypes()` and `['my-notes', noteType]` via `api.myNotes(noteType ? { noteType } : undefined)`.
  - Render the `Type` `<select>` (`data-testid="my-notes-type-filter"`, `aria-label="Filter by note type"`) alongside the **New note** button (`data-testid="new-note"`) in `PageHeader`'s `action` slot (wrapped in a `flex flex-wrap items-center gap-3` container).
  - Show an empty-state message (`data-testid="note-list-empty"`) when `data && data.items.length === 0`.

## Risks / Trade-offs

- **Existing acceptance test coupling**: `NoteListPage.openEditor(title)` in `acceptance-tests/support/pages/index.js` currently clicks `note-row-title`, and `delete(title)` clicks `note-row-delete`. Both will be updated during apply to open `note-row-actions` (`⋮`) and click `note-action-edit` / `note-action-delete`. All existing scenario texts remain unchanged.
- **Popover stacking near top of viewport**: Positioning the `⋮` menu above the trigger (`bottom-full mb-1`) works naturally when the card has vertical height, and inside a single-line empty-summary list item at the very top of the page there is still the `PageHeader` and app header above it (≈140px). During apply, verify visually that the menu is never clipped by the sticky/top header or card border; if tight on mobile, flip to `top-full mt-1`.
- **Duplicate request error visibility**: If `createNote` fails (e.g. session expired or transient error), show an inline error banner or `Alert` on `NoteDetailPage` (and on `NoteListPage` for failed actions) rather than silently swallowing the rejection.

## Open Questions

None — duplicate landing behavior (edit mode `/notes/:newId/edit`) and `⋮` menu contents (including conditional `Request publication` / `Withdraw`) were confirmed with the user.
