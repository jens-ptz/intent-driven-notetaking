## Context

All eight existing ADRs (ADR-0001 through ADR-0008) remain accepted and in force; none are superseded.

Every public listing page (**Public Feed**, **Category Page**, **Tag Page**, and **Owner Page**) renders
`PublicNoteList` with `PublicNoteView[]`. Currently `PublicNoteList` displays a vertical stack of cards
containing only `title`, `noteType.name`, and `ownerUserName`. Meanwhile `PublicNoteView` already carries
`abstract: string | null` and `text: string`, and only needs `updatedAt: string` added (a 1-line projection
change, no database migration).

No new deployable containers or external dependencies are introduced (ADR-0001):

```mermaid
flowchart LR
  API["NestJS API\ntoPublicNoteView (+updatedAt)"] -->|PublicNoteView[]| List["PublicNoteList\n(Feed, Category, Tag, Owner)"]
  List -->|localStorage 'public-notes-view'| Toggle["List (1 col) ↔ Cards (1/2/3 col)"]
  List -->|abstract present| MD["<Markdown> (sanitized, ADR-0006)"]
  List -->|abstract null| Snip["toPlainTextSnippet(text, 140)"]
  API -->|PublicNoteView| Detail["PublicNotePage\n(updatedAt + abstract lead + body)"]
```

## Goals / Non-Goals

**Goals:**

- Expose `updatedAt: string` on `PublicNoteView` in `@notes/shared` and `toPublicNoteView`.
- Add a persisted **List** / **Cards** view switcher (`localStorage` key `'public-notes-view'`, defaulting
  to `'list'`) inside `PublicNoteList` so all four public listing pages share it automatically.
- Display title (+ **Note Type** badge), author + formatted `<time>` last-update date, and summary
  (sanitized markdown abstract when present, or plain-text ≤ 140-char snippet fallback when absent) on every
  entry in both list and card modes.
- Render the last-update date and sanitized markdown abstract lead paragraph (when present) on
  `PublicNotePage`.

**Non-Goals:**

- Database migrations (`notes.updated_at` already exists).
- Custom sort dropdowns or server-side pagination changes.
- Adding a view switcher to `NoteListPage` ("My notes") or admin tables.

## Decisions

### D1. Expose `updatedAt` directly on `PublicNoteView`

- **Choice:** Add `updatedAt: string` (`note.updatedAt.toISOString()`) to `PublicNoteView` alongside
  `publishedAt: string`.
- **Rationale:** Matches the user's request for the exact "last update date" (rather than conflating it with
  initial `publishedAt`), while requiring zero schema changes and remaining fully backwards-compatible.

### D2. Self-contained view switcher inside `PublicNoteList`

- **Choice:** Read/write `localStorage.getItem('public-notes-view')` (`'cards'` vs `'list'`, defaulting to
  `'list'`, guarded with `try/catch` for restricted storage) inside `PublicNoteList` (and sync across tabs
  or route navigations naturally on mount). Render a segmented two-button toggle
  (`data-testid="public-notes-view-switcher"`, buttons `data-testid="view-mode-list"` and
  `data-testid="view-mode-cards"` with `aria-pressed`) right-aligned above the `<ul>` whenever
  `notes.length > 0`.
  - Expose `data-view-mode={viewMode}` on the `<ul>` (`data-testid="public-notes-list"`).
  - **List mode:** `grid grid-cols-1 gap-3`.
  - **Cards mode:** `grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3`, with each `<Card>` using
    `flex h-full flex-col` so cards align cleanly to equal height per row.
- **Rationale:** Automatically equips **Public Feed**, **Category Page**, **Tag Page**, and **Owner Page**
  with zero duplicate state or prop drilling across four pages.

### D3. Abstract vs plain-text 140-char snippet fallback (`note-summary.ts`)

- **Choice:** Create `apps/web/src/lib/note-summary.ts` with:
  - `toPlainTextSnippet(markdown: string, maxLength = 140): string`: strips markdown links
    (`[label](url)` → `label`), images (`![alt](url)` → `alt`), fenced/inline code ticks, headings (`#`),
    blockquotes (`>`), list markers (`- `, `* `, `1. `), and emphasis markers (`*`, `_`, `~`), collapses
    whitespace to single spaces, trims, and if `> maxLength` returns `text.slice(0, maxLength - 1).trimEnd()
    + '…'` (always `<= 140` chars).
  - `formatNoteDate(iso: string): string`: formats via `Intl.DateTimeFormat(undefined, { dateStyle: 'medium'
    })` (falling back to `iso.slice(0, 10)` on invalid input).
- **Rendering:** When `note.abstract && note.abstract.trim().length > 0`, render `<Markdown>{note.abstract}
  </Markdown>` inside `<div data-testid="feed-item-summary">` (ADR-0006 sanitized). Otherwise render the
  plain-text snippet inside `<p data-testid="feed-item-summary">`.
- **Rationale:** Stripping markdown for fallback snippets prevents broken syntax like `**unclosed` or raw
  `[Wikipedia: ...](https://...)` URLs from consuming the 140-character budget (especially helpful for the
  existing philosophy notes that start with reference link lists!).

### D4. `PublicNotePage` abstract lead & updated date

- **Choice:** In `PublicNotePage`, display `· Updated <time dateTime={data.updatedAt}>` beside `by <owner>`,
  and when `data.abstract && data.abstract.trim().length > 0`, render a styled lead block
  (`data-testid="note-abstract"`, subtle left purple border & muted foreground) containing
  `<Markdown>{data.abstract}</Markdown>` above the main `<Markdown>{data.text}</Markdown>`.

## Risks / Trade-offs

- **Markdown links inside `abstract` nested near the title `<Link>`** → Mitigated by keeping the summary
  outside the title `<Link>` (only the title itself is a link, preventing invalid nested `<a>` tags).
- **Fallback snippet on notes starting with empty/whitespace text** → When `snippet === ''`, omit the empty
  summary block rather than rendering blank vertical space.

## Migration Plan

No database migration required. Rebuild `@notes/shared`, restart/reload API (`toPublicNoteView`), and Vite
serves the updated SPA bundle.

## Open Questions

None. All decisions are coherent with in-force ADRs 0001–0008.
