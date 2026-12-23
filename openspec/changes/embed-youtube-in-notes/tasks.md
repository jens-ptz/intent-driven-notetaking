## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Helpers

- [ ] 2.1 In the steps that open a note or the editor for these scenarios, intercept and record every request to `youtube.com`, `youtu.be`, `youtube-nocookie.com` and `ytimg.com`, answering with an empty page (design decision 5)

### 2b. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [ ] 2.2 web-client: `Then the note shows a YouTube placeholder labelled {string}` and `Then the note shows no YouTube placeholder` — red → green → commit
- [ ] 2.3 web-client: `Then the placeholder links to {string}` — red → green → commit
- [ ] 2.4 web-client: `Then the note shows no picture labelled {string}` — red → green → commit
- [ ] 2.5 web-client: `Then the browser has requested nothing from YouTube` — red → green → commit
- [ ] 2.6 web-client: `When {word} plays the YouTube video labelled {string}` — red → green → commit
- [ ] 2.7 web-client: `Then the note shows a YouTube player for the video {string} labelled {string}` and `Then that player is loaded from {string}` — red → green → commit
- [ ] 2.8 web-client: `Then the YouTube placeholder labelled {string} is taller than wide` and `... is wider than tall` — red → green → commit
- [ ] 2.9 web-client: `Then the YouTube player labelled {string} starts at second {int}` — red → green → commit
- [ ] 2.10 web-client: `Then the preview shows a YouTube placeholder labelled {string}` — red → green → commit
- [ ] 2.11 web-client: `Then the card for {string} shows no YouTube placeholder` — red → green → commit

### 2c. Implementation that turns the steps green (code zone)

- [ ] 2.12 `apps/web/src/lib/note-media.ts`: recognise a YouTube video address and return its id, shape and start time (design decision 1)
- [ ] 2.13 `apps/web/src/components/NoteMedia.tsx`: `YouTubeEmbed` with the placeholder, the click, and the restricted frame; label text in label mode (design decisions 2, 3 and 4)
- [ ] 2.14 Styling: 16:9 and 9:16 shapes no wider than the text column at 320 pixels, readable in light and dark theme

## 3. Completion

- [ ] 3.1 Type-check and build `apps/web`
- [ ] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [ ] 3.3 By hand with a real video and a real short, in Chromium and Firefox: the placeholder contacts nobody (network panel), one click plays, fullscreen works, the page is not navigated away
- [ ] 3.4 Visually check placeholder and player at 320 and 1280 pixel viewports in light and dark theme
- [ ] 3.5 Run `openspec validate embed-youtube-in-notes --type change` and `extract-gherkin` + `gherkin-lint` before archive
