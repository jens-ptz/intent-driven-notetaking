## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.1 web-client: `Then the action menu button of {string} is in the card header to the right of its badges` (the button lies inside the card's header region and its left edge is at or beyond the right edge of the last badge) — red → green → commit
- [x] 2.2 web-client: `Then the footer of {string} holds no action menu button` — red → green → commit
- [x] 2.3 web-client: `When {word} switches her note list to the cards view` (reuse the existing view switch where the wording already matches) — red → green → commit
- [x] 2.4 web-client: `Then the detail action menu button is in the header to the right of the badges` — red → green → commit
- [x] 2.5 web-client: `Then the note page shows no footer` — red → green → commit
- [x] 2.6 web-client: `When {word} opens her note {string} on a 320 pixel wide viewport` and `Then the page does not scroll horizontally` (reuse existing narrow-viewport steps where the wording already matches) — red → green → commit

### 2b. Implementation that turns the steps green (code zone)

- [x] 2.7 `apps/web/src/pages/NoteDetailPage.tsx`: render `NoteActionsMenu` as the last element of the header's badge group; render the footer only when there are **Tags** or **Categories** (design decisions 1 and 2)
- [x] 2.8 `apps/web/src/components/NoteCardList.tsx`: render `renderActions(note)` as the last element of the header's badge group; `showFooter` depends on **Tags** only; mark the header and footer regions so the scenarios can tell them apart (design decisions 1, 2 and 3)

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the note page and the owner's cards in both views, with and without tags and with the menu open, at 320 and 1280 pixel viewports in light and dark theme
- [x] 3.4 Run `openspec validate move-note-actions-to-header --type change` and `extract-gherkin` + `gherkin-lint` before archive
