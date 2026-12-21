## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

- [x] 2.1 web-client: add page-object helpers in `acceptance-tests/support/pages/` that, after the layout settles (sidebar transition finished), return each note card's rendered width, the number of cards sharing the first row's top offset, and where the cards end relative to the page — for both the public list (`public-notes-list` / `feed-item`) and the note list
- [x] 2.2 web-client: `Then the public notes view shows {int} cards per row` — red → green → commit
- [x] 2.3 web-client: `Then every public note card is at least {int} pixels wide` — red → green → commit
- [x] 2.4 web-client: `When a visitor opens the landing page on a {int} pixel wide viewport` — red → green → commit
- [x] 2.5 web-client: `Then no public note card extends past the page` — regression guard (green before and after: a per-card `min-width` would break it) → commit
- [x] 2.6 web-client: `Then her note list shows {int} cards per row` — red → green → commit
- [x] 2.7 web-client: `Then every note card in her note list is at least {int} pixels wide` — red → green → commit

Implementation that turns the steps green (code zone, `apps/web`):

- [x] 2.8 Add `@utility note-card-grid` to `apps/web/src/styles.css` with the column rule from design decision 1, commented with the `300px` floor and the 3-column cap
- [x] 2.9 In `apps/web/src/components/NoteCardList.tsx`, replace `grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3` on the Cards-view `ul` with `grid note-card-grid gap-4`; leave the List view and the `li`'s `min-w-0` unchanged

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the Cards view at 320, 1024, and 1280 pixel viewports with the **Sidebar Menu** open and closed
- [x] 3.4 Run `openspec validate note-card-min-width --type change` and `extract-gherkin` + `gherkin-lint` before archive — both pass. With `--strict` the only findings are the five "missing WHEN/THEN" warnings that every fenced-Gherkin scenario in this repository produces (the main `web-client` spec reports the same), so `--strict` cannot exit clean here
