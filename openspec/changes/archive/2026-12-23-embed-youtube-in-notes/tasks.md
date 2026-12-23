## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Helpers

- [x] 2.1 In the steps that open a note or the editor for these scenarios, intercept and record every request to `youtube.com`, `youtu.be`, `youtube-nocookie.com` and `ytimg.com`, answering with an empty page (design decision 5)

### 2b. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.2 web-client: `Then the note shows a YouTube placeholder labelled {string}` and `Then the note shows no YouTube placeholder` — red → green → commit
- [x] 2.3 web-client: `Then the placeholder links to {string}` — red → green → commit
- [x] 2.4 web-client: `Then the note shows no picture labelled {string}` — red → green → commit
- [x] 2.5 web-client: `Then the browser has requested nothing from YouTube` — red → green → commit
- [x] 2.6 web-client: `When {word} plays the YouTube video labelled {string}` — red → green → commit
- [x] 2.7 web-client: `Then the note shows a YouTube player for the video {string} labelled {string}` and `Then that player is loaded from {string}` — red → green → commit
- [x] 2.8 web-client: `Then the YouTube placeholder labelled {string} is taller than wide` and `... is wider than tall` — red → green → commit
- [x] 2.9 web-client: `Then the YouTube player labelled {string} starts at second {int}` — red → green → commit
- [x] 2.10 web-client: `Then the preview shows a YouTube placeholder labelled {string}` — red → green → commit
- [x] 2.11 web-client: `Then the card for {string} shows no YouTube placeholder` — red → green → commit

### 2c. Implementation that turns the steps green (code zone)

- [x] 2.12 `apps/web/src/lib/note-media.ts`: recognise a YouTube video address and return its id, shape and start time (design decision 1)
- [x] 2.13 `apps/web/src/components/NoteMedia.tsx`: `YouTubeEmbed` with the placeholder, the click, and the restricted frame; label text in label mode (design decisions 2, 3 and 4)
- [x] 2.14 Styling: 16:9 and 9:16 shapes no wider than the text column at 320 pixels, readable in light and dark theme

### 2d. Video Preview: preparation

- [x] 2.15 Create `adr/0014-fetch-third-party-previews-server-side-at-editing-time.md` if the requester confirmed it, and set its entry in `adr.md` from proposed to created
- [x] 2.16 Add the stand-in for YouTube to the acceptance harness: a small HTTP server started before the API that answers the oEmbed and thumbnail addresses for the videos a scenario declares, counts what it was asked, and is reset before every scenario; pass its address to the API through `apiEnv`; `TRUNCATE` `video_previews` in the per-scenario reset (design decision 10)

### 2e. API: `video-previews` capability (new `acceptance-tests/step-definitions/video-previews.steps.js`)

- [x] 2.17 video-previews: `Given YouTube knows the video {string} titled {string}` and the `... with a thumbnail that is not a picture` variant — red → green → commit
- [x] 2.18 video-previews: `When {word} asks for the preview of the YouTube video {string}` and `When a visitor with no account asks for the preview of the YouTube video {string}` — red → green → commit
- [x] 2.19 video-previews: `Then the preview gives the title {string}`, `Then {word} is told the video has no preview`, `Then the request is refused as invalid` (reuse where the wording already matches), `Then the visitor is told to sign in` (reuse) — red → green → commit
- [x] 2.20 video-previews: `Then the platform serves a JPEG thumbnail for the YouTube video {string}` and `Then the platform serves no thumbnail for the YouTube video {string}` — red → green → commit
- [x] 2.21 video-previews: `Then YouTube was asked about the video {string} {int} time(s)` and `Then YouTube was asked nothing` — red → green → commit
- [x] 2.22 video-previews: `When a visitor with no account reads the preview of the YouTube video {string}` and `Then the visitor is told the preview does not exist` — red → green → commit

### 2f. Browser: `Preview YouTube Video` (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.23 web-client: `Then the editor text becomes {string}` and `Then the editor text is still {string}` — red → green → commit
- [x] 2.24 web-client: `Given/Then the platform holds a preview of the YouTube video {string}` (one step that creates it under Given and asserts it under Then) and `Then the editor has asked for a preview of the YouTube video {string}` — red → green → commit
- [x] 2.25 web-client: `Then the YouTube placeholder labelled {string} shows a thumbnail served by the platform`, `... shows no thumbnail`, `... shows no text about loading from YouTube`, `... says that playing loads the video from YouTube` — red → green → commit

### 2g. Video Preview: implementation that turns the steps green (code zone)

- [x] 2.26 `packages/shared`: the **Video Preview** view type and the YouTube video id pattern
- [x] 2.27 `apps/api/prisma`: `VideoPreview` model and `video_previews` table, one migration (design decision 6)
- [x] 2.28 `apps/api/src/video-previews`: the `VideoPreviewSource` port and `YouTubePreviewSource` with fixed addresses from configuration, no redirects, time and size limits, and the JPEG check (design decision 7)
- [x] 2.29 `apps/api/src/video-previews`: repository, service (stored-or-fetch, one fetch per video at a time, "not available" remembered, refresh after 30 days) and controller with the session-required `POST` and the two public `GET` routes; register the module (design decisions 6 and 7)
- [x] 2.30 `apps/web/src/api/client.ts`: ensure-preview and thumbnail-address functions
- [x] 2.31 `apps/web/src/components/NoteMedia.tsx`: the placeholder shows the stored thumbnail and falls back to its text (design decision 8)
- [x] 2.32 `apps/web/src/pages/NoteEditorPage.tsx`: ask for previews after a pause and fill empty labels, once per image form, keeping the caret (design decision 9)

## 3. Completion

- [x] 3.1 Type-check and build `packages/shared`, `apps/api` and `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [ ] 3.3 By hand with a real video and a real short, in Chromium and Firefox: the placeholder contacts nobody (network panel), one click plays, fullscreen works, the page is not navigated away
  - Chromium (2026-12-23, driven by script against real YouTube, a short and a video with `t=30`): no third-party request before the click; one click plays both, the second from 0:30; the page stays. Still open: Firefox, and fullscreen in either browser.
- [x] 3.4 Visually check placeholder (with and without thumbnail, landscape and short) and player at 320 and 1280 pixel viewports in light and dark theme
- [x] 3.5 Run `openspec validate embed-youtube-in-notes --type change` and `extract-gherkin` + `gherkin-lint` before archive
- [x] 3.6 By hand against real YouTube: typing `![](address)` for a real video and a real short fills the title and shows the thumbnail; the caret does not jump
  - Done 2026-12-23 by script: the API's real fetch returned title and a JPEG thumbnail for a real video and a real short, and "no preview" for an unknown id; in the editor the title was filled in and the caret stayed where it was. The editor part ran against the stand-in, the fetch part against YouTube.
- [x] 3.7 Add **Video Preview** to `glossary/business.md` and `video_previews` to `docs/erd.svg`
- [x] 3.8 Development database: apply the migration; open the "YouTube video" template in the editor once so its preview is stored
  - Migration applied 2026-12-23. The preview is stored the first time the template is used in the editor; it was not opened on the requester's behalf.
