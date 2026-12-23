## Why

A **Note** plays audio and video files, but most video an **Owner** wants to point at lives on YouTube, and a YouTube address is a web page, not a file. Written in the image form, `![label](https://youtube.com/shorts/…)`, it is treated as a picture: the browser asks YouTube for an image, receives a consent page, and shows a broken picture with errors in the console. The only thing that works today is a plain link that leaves the **Note**.

## What Changes

**A YouTube video plays inside a Note**

- The image form with the address of a YouTube video shows that video in the **Note**. The usual forms of the address are recognised: a watch page (`youtube.com/watch?v=…`), a short link (`youtu.be/…`), a short (`youtube.com/shorts/…`), and an embed address, with or without `www.` or `m.`.
- A short is shown upright, any other video in landscape.
- A start time in the address (`t=` or `start=`, in seconds) is kept.

**Nothing is loaded from YouTube until the reader asks**

- The **Note** first shows a placeholder with the label, a play button, and a link that opens the video on YouTube. No request goes to YouTube, and no cookie is set, while the reader only reads.
- Pressing play loads YouTube's player in place of the placeholder and starts the video. The player is loaded from YouTube's privacy-enhanced address (`youtube-nocookie.com`).

**Where it applies**

- Wherever a **Note**'s text is shown in full: the note page in both universes, the editor's preview, and the preview in the **Moderation Queue**.
- An abstract shown on a note card shows the label only, as for other audio and video.

**Decisions taken with the requester**

- YouTube videos are embedded through YouTube's own player, as its own change, because it brings third-party content into **Notes**.

**Assumptions recorded** (taken from the recommendation the requester agreed to; each can be overruled)

- The player loads only after a click, never on its own.
- The privacy-enhanced address is used.
- Only YouTube is recognised. Other platforms stay plain links or pictures as today.
- A YouTube address that does not name a video, such as a channel or a playlist without a video, is not recognised and behaves as today.
- No preview picture is shown before the click, because fetching it would already be a request to YouTube.
- The placeholder says that playing loads content from YouTube.

**Not in this change**

- Other platforms (Vimeo, Dailymotion, podcasts).
- Playlists, captions settings, or any player option beyond the start time.
- Remembering the reader's consent, so that later videos load without a click.
- A dedicated syntax or an editor button; the image form stays the one way to embed media.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `web-client`:
  - `Embed YouTube Video` (added): the image form with a YouTube video address shows a placeholder that loads nothing from YouTube, and on request YouTube's privacy-enhanced player in its place; shorts are upright; a start time is kept; card abstracts show the label only.

## Impact

- **Web client** (`apps/web`): the classification of an embedded address gains "YouTube video" with its id, shape and start time; `NoteMedia` gains the placeholder and the player frame. No new dependency.
- **API** (`apps/api`): none.
- **Acceptance Suite** (`acceptance-tests`): new browser scenarios; requests to YouTube are intercepted in the tests, so the suite neither depends on nor contacts YouTube.
- **Privacy**: a reader's browser contacts YouTube only after that reader presses play. From then on YouTube's own terms apply inside the frame.
- **Security**: the frame is produced by the application from a recognised video id, never from author-written HTML (ADR-0006), and is restricted to what a video player needs.
- **Decisions recorded**: no ADR is expected.
- **Docs and glossary**: no new term.
