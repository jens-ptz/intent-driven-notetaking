## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Helpers

- [x] 2.1 Confirm what `GET /assets/:id` answers to the owner for an **Asset** in "Recently deleted" (not found, or a deletion time) and note it here; design decision 3 handles both
  - Found: within the 15 days the owner gets the description with a deletion time; afterwards "not found". Both show the notice.
- [x] 2.2 Add helpers in `acceptance-tests/support/`: build the image form for a user's **Asset** by name (content address from its id); create a note, private or published, with a given text or abstract through the API; a `NoteMedia` section on the note page objects (find a player, a picture, or the notice by label)

### 2b. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.3 web-client: `Given {word} owns a note titled {string} embedding her asset {string} with the label {string}` and the `owns a published note titled ...` variant — red → green → commit
- [x] 2.4 web-client: `Given {word} owns a note titled {string} whose text is {string}` and `Given {word} owns a note titled {string} whose abstract is {string}` (reuse existing steps where the wording already matches) — red → green → commit
- [x] 2.5 web-client: `When {word} opens her note {string}` and `When a visitor opens the published note {string}` — red → green → commit
- [x] 2.6 web-client: `Then the note shows an audio player labelled {string}`, `Then the note shows a video player labelled {string}`, `Then that player plays {word}'s asset {string}` — red → green → commit
- [x] 2.7 web-client: `Then the note shows a picture labelled {string}` and `Then the note shows no player` — red → green → commit
- [x] 2.8 web-client: `Then the browser has requested nothing from {string}` (requests recorded from before the page is opened) — red → green → commit
- [x] 2.9 web-client: `Then the note says the media labelled {string} is not available` — red → green → commit
- [x] 2.10 web-client: `When {word} starts a new note and types text embedding her asset {string} with the label {string}` and `Then the preview shows an audio player labelled {string}` — red → green → commit
- [x] 2.11 web-client: `When {word} opens her note list in the cards view`, `Then the card for {string} shows the text {string}`, `Then the card for {string} shows no player` (reuse existing card steps where the wording already matches) — red → green → commit

### 2c. Implementation that turns the steps green (code zone)

- [x] 2.12 `apps/web/src/lib/note-media.ts`: classify an address as **Asset** (with id), outside audio, outside video, or picture (design decision 2)
- [x] 2.13 `apps/web/src/api/client.ts` and a `useAssetKind` hook: describe one **Asset** with a plain same-site request, cached per id (design decision 3)
- [x] 2.14 `apps/web/src/components/NoteMedia.tsx`: picture, audio player, video player, pending placeholder, and the "Media not available" notice with the label (design decisions 3, 4, 5)
- [x] 2.15 `apps/web/src/components/Markdown.tsx`: the `img` override and the `media` setting; `NoteCardList` passes `label` for abstracts (design decisions 1 and 6)
- [x] 2.16 Styling: players no wider than the text column at 320 pixels, notice readable in light and dark theme

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check a note with an audio player, a video player, a picture, and the notice at 320 and 1280 pixel viewports in light and dark theme
- [x] 3.4 Run `openspec validate play-media-in-notes --type change` and `extract-gherkin` + `gherkin-lint` before archive
- [x] 3.5 After apply, on request: enter the Audio **Note Template** in the dev database using the **Asset** `num_9_jiu.mp3`
  - Done 2026-12-23: template "Simple Audio" on the Audio note type.
