## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Page objects and helpers

- [x] 2.1 List the page-object methods and steps that read a card's state, **Note Type**, date or **Tags**, or open its menu, in the private and the public lists, and note them here
  - Found: reading or waiting for the state badge (`NoteListPage.waitForState`), clicking the owner link on public cards (two page objects), opening a card's menu (`chooseAction`), clicking the updated date to open a card (`openCard`, now clicks the text), the note-type badge and updated-date steps on public cards, and the menu-placement step. Each now points at the card first.
- [x] 2.2 Give those readers a hover on the card first; keep every existing scenario's wording (design decision 6)
- [x] 2.3 Add a helper that opens a page in a browser context with touch enabled, and one that long-presses or taps an element with touch pointer events

### 2b. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.4 web-client: `Then the card for {string} shows its title and its text` and `Then the card for {string} still shows its text` — red → green → commit
- [x] 2.5 web-client: `Then the card for {string} hides its publication state, note type, menu, owner, date and tags` — red → green → commit
- [x] 2.6 web-client: `Then the title of the card for {string} is as wide as the card's text` — red → green → commit
- [x] 2.7 web-client: `When {word} points at the card for {string}` and `When {word} moves the pointer off the cards` — red → green → commit
- [x] 2.8 web-client: `Then the top band of the card for {string} shows {string}, its note type and the action menu button`, `Then the card for {string} shows its owner and its updated date under the top band`, `Then the bottom band of the card for {string} shows the tag {string}` — red → green → commit
- [x] 2.9 web-client: `Then the card for {string} has the size it had at rest` and `Then the card for {string} has not moved` (sizes and positions recorded when the list is opened) — red → green → commit
- [x] 2.10 web-client: `When {word} moves keyboard focus to the title of the card for {string}` — red → green → commit
- [x] 2.11 web-client: `When {word} opens the action menu of the card for {string}` and `Then the action menu of the card for {string} is still open` — red → green → commit
- [x] 2.12 web-client: `When {word} opens her note list on a touch screen`, `When {word} long-presses the card for {string}`, `When {word} taps the card for {string}`, `Then her note list is still shown` — red → green → commit
- [x] 2.13 web-client: `Given {word} owns a published note titled {string} tagged {string}`, `When a visitor opens the public feed` (reuse where the wording already matches), `Then the public card for {string} shows its title and its text`, `... hides its note type, owner, date and tags`, `When the visitor points at the public card for {string}`, `Then the public card for {string} shows its note type, its owner, its updated date and the tag {string}`, `... has no publication state and no action menu button` — red → green → commit

### 2c. Implementation that turns the steps green (code zone)

- [x] 2.14 `apps/web/src/styles.css`: the utility that shows a card's bands on hover (hover-capable pointers), focus within, an open menu, or `data-details="shown"`, with a short transition that "reduce motion" removes (design decisions 2 and 3)
- [x] 2.15 `apps/web/src/components/NoteCardList.tsx`: the face with the title at full width and the text; the top band (badges, type, menu; owner and date) and the bottom band (tags) as overlays keeping the region names; the always-present description for assistive technology (design decisions 1, 2 and 5)
- [x] 2.16 `apps/web/src/components/NoteCardList.tsx`: long press for touch pointers, swallowing the click that follows, the context menu on cards, and clearing on an outside touch or a scroll (design decision 4)

### 2d. Refinements requested while applying (all done; see the proposal's decisions)

- [x] 2.17 Card height 200 to 300 pixels, no space between title and text; transparent top band with badges at the top edge and the menu level with the title; owner and date in the bottom band; bottom band light grey, semi-transparent, without a top line; menu stacked above the bottom band (design decisions 1 and 3)
- [x] 2.18 Details after a 500 ms pause with the pointer, blended in (design decision 3)
- [x] 2.19 Titles cut after two lines on cards and in the sidebar's notes list; title limit 100 characters in the shared package, the API and the editor's field, with their steps and scenarios (design decision 7)
- [x] 2.20 A card's picture, video still or YouTube thumbnail; in the List view a square of at most 120 pixels beside the text, with a symbol for audio; a small real video as a sample file; their steps and scenarios (design decision 8)

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check own and public cards at rest and with details, with and without tags, with a long title, and with the menu open, in the List and the Cards view at 320 and 1280 pixel viewports in light and dark theme
- [x] 3.4 By hand on a real phone or a touch emulation in the browser: tap opens, long press reveals, scrolling does not reveal
  - Done 2026-12-23 by script with touch pointer events, not on a real phone: a tap opens the note, a held finger reveals the details, a finger that moves does not, and touching elsewhere hides them again. A real device was not available.
- [x] 3.5 Run `openspec validate reveal-note-card-details --type change` and `extract-gherkin` + `gherkin-lint` before archive
