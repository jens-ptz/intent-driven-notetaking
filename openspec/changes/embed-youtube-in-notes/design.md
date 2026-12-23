## Context

`apps/web/src/components/NoteMedia.tsx` turns every image form in a **Note** into a picture, an audio player, a video player, or a notice. It decides with `classifyNoteMedia` in `apps/web/src/lib/note-media.ts`, a pure function over the address: an **Asset** by the shape of its address, an outside audio or video file by the ending of its path, anything else a picture. `Markdown` passes a `media` setting, `players` where text is shown in full and `label` for note-card abstracts.

A YouTube address has no file ending, so it falls through to "picture". The browser then requests the YouTube page as an image, is redirected to YouTube's consent page, and blocks the result.

Author-written HTML never reaches the page (ADR-0006), so an author cannot paste YouTube's embed code. The web client sets no content security policy of its own that would forbid a frame.

### Component view (lightweight C4-inspired, ASCII)

```text
 Markdown --(image form: address, label, media setting)--> NoteMedia
                                                              |
                         classifyNoteMedia(address) ----------+
                           asset | audio | video | youtube | picture
                                                     |
                             { id, upright, startSeconds }
                                                     |
                              media = label ---------+--> label text
                              media = players -------+--> YouTubeEmbed
                                                             |
                    +----------------------------------------+
                    | not started                            | started (after a click)
                    v                                        v
        placeholder: label, play button,          <iframe> youtube-nocookie.com/embed/<id>
        link to youtube.com, notice               ?autoplay=1[&start=<s>]
        (no request to YouTube)                   (YouTube's player, in a restricted frame)
```

- **Boundary**: web client only; the browser talks to YouTube directly, and only after the click.
- **Responsibility**: `classifyNoteMedia` recognises the address; `YouTubeEmbed` holds the one piece of state, whether the reader has started it.
- **Assumption**: YouTube keeps serving its player at the privacy-enhanced address and keeps the 11-character video id.
- **Open questions**: none blocking.

## Goals / Non-Goals

**Goals**

- A YouTube video address in the image form plays inside the **Note**.
- No request to YouTube before the reader presses play.
- The frame can only be a YouTube player for the recognised video.

**Non-Goals**

- Other platforms, playlists, player options, remembered consent.

## Decisions

### 1. Recognition is part of the existing pure classification

`classifyNoteMedia` gains a result `{ type: 'youtube', id, upright, startSeconds }`. An address qualifies when its protocol is `http` or `https`, its host is `youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com`, `youtube-nocookie.com`, `www.youtube-nocookie.com` or `youtu.be`, and a video id of exactly 11 characters from `A–Z a–z 0–9 _ -` is found in the place that form uses: the `v` parameter of `/watch`, the first path segment of `youtu.be`, or the segment after `/shorts/`, `/embed/` or `/live/`. `upright` is true for `/shorts/`. `startSeconds` comes from `t` or `start` when it is a whole number of seconds, optionally followed by `s`. Everything else about the address is dropped.

Anything that does not qualify falls through to the existing rules, so a channel or playlist address behaves as today.

Alternative considered: a generic "oEmbed" lookup that asks the platform how to embed an address. It needs a request to the platform, or a proxy through the API, before anything is shown, and opens the door to embedding whatever a platform returns.

### 2. A placeholder first, the player only after a click

`YouTubeEmbed` renders a block with the label, a play button, a line saying that playing loads content from YouTube, and a link to the canonical address on YouTube (`https://www.youtube.com/watch?v=<id>` or `/shorts/<id>`), opened in a new tab with `rel="noopener noreferrer"`. It has the video's shape (16:9, or 9:16 for a short with a limited width), so the text does not jump when the player arrives. No preview picture: it would have to come from YouTube.

On the click, the block is replaced by the frame, with `autoplay=1` so that the one click also starts the video.

Alternative considered: loading the player at once from the privacy-enhanced address. That address avoids cookies before playback but still tells YouTube the reader's address and the page they are on for every **Note** they open.

### 3. The frame is built from the id only, and restricted

```text
src             https://www.youtube-nocookie.com/embed/<id>?autoplay=1[&start=<seconds>]
title           the label (or "YouTube video")
allow           autoplay; encrypted-media; picture-in-picture; fullscreen
sandbox         allow-scripts allow-same-origin allow-presentation allow-popups
referrerpolicy  strict-origin-when-cross-origin
loading         lazy
```

Only the validated id and the numeric start time are interpolated, so no part of the author's address reaches the frame. `sandbox` keeps the player from navigating the **Note**'s page; `allow-same-origin` refers to YouTube's own origin inside the frame, which its player needs. The referrer policy sends YouTube the site's origin, which its player requires, and not the address of the **Note**.

### 4. Label mode and other surfaces follow the existing media rules

With `media = label` (note-card abstracts) a YouTube address renders as its label text, like audio and video. Every other surface that renders `Markdown` gets the placeholder without further work: both note pages, the editor preview and the moderation preview.

### 5. The suite never contacts YouTube

The scenarios intercept every request to `youtube.com`, `youtu.be`, `youtube-nocookie.com` and `ytimg.com` in the test browser, record it, and answer it with an empty page. "Nothing requested" is asserted on that record before the click; after the click the scenarios assert the frame's address, not what YouTube serves.

## Risks / Trade-offs

- **YouTube changes address forms or its player requirements** → recognition is one small function; an unrecognised address degrades to today's behaviour.
- **An owner disables embedding for a video** → YouTube shows its own message inside the frame; the placeholder's link still opens the video on YouTube.
- **A published Note makes readers' browsers contact YouTube** → only after each reader's own click, and the placeholder says so.
- **The sandbox blocks something the player needs** → checked by hand in Chromium and Firefox with a real video (task 3.3); the list in decision 3 is the place to adjust.
- **Existing Notes change appearance** if they already use the image form with a YouTube address → from a broken picture to the placeholder.

## Migration Plan

Deploy the web client. Rollback restores the previous rendering. No data changes.

## Open Questions

- Should a reader be able to say "always load YouTube videos"? Left out; it needs a stored preference.
