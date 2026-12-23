## Context

`apps/web/src/components/NoteMedia.tsx` turns every image form in a **Note** into a picture, an audio player, a video player, or a notice. It decides with `classifyNoteMedia` in `apps/web/src/lib/note-media.ts`, a pure function over the address: an **Asset** by the shape of its address, an outside audio or video file by the ending of its path, anything else a picture. `Markdown` passes a `media` setting, `players` where text is shown in full and `label` for note-card abstracts.

A YouTube address has no file ending, so it falls through to "picture". The browser then requests the YouTube page as an image, is redirected to YouTube's consent page, and blocks the result.

Author-written HTML never reaches the page (ADR-0006), so an author cannot paste YouTube's embed code. The web client sets no content security policy of its own that would forbid a frame.

The API has never made a request to another service: everything it serves comes from PostgreSQL. Media bytes are kept in PostgreSQL behind a storage port (ADR-0012). The acceptance harness starts the API with an environment it builds itself (`apiEnv`), which is where a test can point the API somewhere else.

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

- **Boundary**: the reader's browser talks to YouTube directly, and only after the click. The thumbnail and title come from the platform.
- **Responsibility**: `classifyNoteMedia` recognises the address; `YouTubeEmbed` holds the one piece of state, whether the reader has started it.
- **Assumption**: YouTube keeps serving its player at the privacy-enhanced address and keeps the 11-character video id.

### Container view for the Video Preview (lightweight C4-inspired, ASCII)

```text
  Owner, editing                                  any reader
       |                                               |
       v                                               v
+------------------------------------------------------------------------+
| Web client                                                             |
|  NoteEditorPage                              NoteMedia / YouTubeEmbed  |
|    for each YouTube video in the text          placeholder shows       |
|    POST preview (once, after a pause)          <img src= our thumbnail>|
|    fill an empty label with the title          or its text if 404      |
+-----------|--------------------------------------------|---------------+
            | session required                           | no session needed
            v                                            v
+------------------------------------------------------------------------+
| API   video-previews module (new)                                      |
|  POST /video-previews/youtube/:id   ensure: stored? else fetch + store |
|  GET  /video-previews/youtube/:id             title                    |
|  GET  /video-previews/youtube/:id/thumbnail   JPEG bytes               |
|        |                                                               |
|        v                                                               |
|  VideoPreviewSource (port)  -->  YouTubePreviewSource                  |
+--------|-------------------------------------------|-------------------+
         | only here, only two fixed addresses       v
         v                                    +----------------------+
  www.youtube.com/oembed   (title)            | PostgreSQL           |
  i.ytimg.com/vi/<id>/...  (thumbnail)        |  video_previews      |
                                              +----------------------+
```

- **Boundary**: only the API talks to YouTube for previews, only from the `POST` route, and only to two addresses built from the validated id.
- **Assumption**: YouTube keeps its oEmbed address and its thumbnail address pattern; if either fails, a video simply has no preview.
- **Open questions**: none blocking.

## Goals / Non-Goals

**Goals**

- A YouTube video address in the image form plays inside the **Note**.
- No request to YouTube before the reader presses play.
- The frame can only be a YouTube player for the recognised video.

- Thumbnail and title are fetched once, while a **Note** is edited, and served from the platform.
- The API can only be made to contact the two YouTube addresses, by a signed-in user, about a validated video id.

**Non-Goals**

- Other platforms, playlists, player options, remembered consent.
- Previews for anything but YouTube videos; scheduled refreshing; an administration screen.

## Decisions

### 1. Recognition is part of the existing pure classification

`classifyNoteMedia` gains a result `{ type: 'youtube', id, upright, startSeconds }`. An address qualifies when its protocol is `http` or `https`, its host is `youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com`, `youtube-nocookie.com`, `www.youtube-nocookie.com` or `youtu.be`, and a video id of exactly 11 characters from `A–Z a–z 0–9 _ -` is found in the place that form uses: the `v` parameter of `/watch`, the first path segment of `youtu.be`, or the segment after `/shorts/`, `/embed/` or `/live/`. `upright` is true for `/shorts/`. `startSeconds` comes from `t` or `start` when it is a whole number of seconds, optionally followed by `s`. Everything else about the address is dropped.

Anything that does not qualify falls through to the existing rules, so a channel or playlist address behaves as today.

Alternative considered: a generic "oEmbed" lookup that asks the platform how to embed an address. It needs a request to the platform, or a proxy through the API, before anything is shown, and opens the door to embedding whatever a platform returns.

### 2. A placeholder first, the player only after a click

`YouTubeEmbed` renders a block with the label, a play button, the stored thumbnail as its background (decision 8) or, without one, a line saying that playing loads content from YouTube, and a link to the canonical address on YouTube (`https://www.youtube.com/watch?v=<id>` or `/shorts/<id>`), opened in a new tab with `rel="noopener noreferrer"`. It has the video's shape (16:9, or 9:16 for a short with a limited width), so the text does not jump when the player arrives.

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

### 6. A Video Preview is stored per video, in its own table

`video_previews`: `provider` (only `youtube`) and `video_id` as primary key, `title`, `thumbnail` (bytes, nullable), `thumbnail_mime_type`, `fetched_at`, and `available` (false when YouTube did not know the video). One row per video for the whole platform: the data is public, identical for everyone, and small (a title and a picture of some tens of kilobytes), so there is no owner, no quota and no deletion. Bytes stay in PostgreSQL in line with ADR-0012; they are not **Assets** and do not pass through the **Asset** storage port, because an **Asset** has an owner, a library and visibility rules that do not apply here.

A row with `available = false` remembers that YouTube was asked and had nothing, so a mistyped id is not looked up again on every keystroke. Rows older than 30 days are fetched again the next time an editor asks; a row saying "nothing" is believed for one day only, because a video can appear. When YouTube cannot be reached at all, nothing new is recorded and what was stored before stands.

Alternatives considered: storing the thumbnail as an **Asset** of the author (it would appear in their library, count against their total, and need the **Note** to "use" it for readers to see it); storing the title and thumbnail address in the **Note** text or beside the **Note** (the same video in two **Notes** fetched and stored twice, and nothing to show in **Notes** that only reference the video).

### 7. The API fetches from YouTube through a port, from two fixed addresses, with limits

`VideoPreviewSource` has one operation: given a video id, return a title and thumbnail bytes, or "not available". `YouTubePreviewSource` implements it with two requests: `GET https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=<id>` for the title, and `GET https://i.ytimg.com/vi/<id>/hqdefault.jpg` for the picture. Both addresses are built by the API from the validated id; the thumbnail address in YouTube's answer is not followed, and redirects are not followed, so the API cannot be steered to any other host. Each request has a 5-second limit. The picture is accepted only if it is at most 500 kB and its content is a JPEG by the same signature check the **Asset Library** uses; otherwise the title is stored without it. The title is cut to 200 characters.

The two base addresses come from configuration with those defaults, which is how the acceptance suite points the API at a stand-in (decision 10) and how a deployment could route them through a proxy.

Only the `POST` route fetches, it requires a session, and concurrent requests for the same video share one fetch. The two `GET` routes are public, never fetch, and answer "not found" for a video without a stored preview. The thumbnail is served as `image/jpeg` with `X-Content-Type-Options: nosniff` and may be cached by browsers for a day.

Alternatives considered: letting the author's browser call YouTube's oEmbed address (not reliably allowed across origins, and the picture would still have to reach the server somehow); fetching on **Note** save (a save would wait on, or fail with, another service, and the author would not see the title before saving); fetching on first read by anyone (a visitor could then make the server contact YouTube at will).

### 8. The placeholder shows the stored thumbnail and falls back by itself

`YouTubeEmbed` renders an `<img>` whose address is the platform's thumbnail route for the video, covering the placeholder behind the play button (cropped to the frame, which also turns YouTube's landscape picture into an upright one for a short). The line of text is shown until the picture has loaded and again if it fails, so a video without a preview, and a reader who is offline, see the text. No separate request asks whether a preview exists.

### 9. The editor asks for previews after a pause and fills empty labels

The editor extracts the YouTube videos from the current text with the same classification as the renderer. For each id it has not asked about in this session it sends the `POST` once, 600 ms after the author stops typing. The textarea is a plain controlled element, so the caret is read and restored on the element itself. When a title arrives and the text still contains an image form for that video with an empty label, `![](address)`, the label is filled with the title, with square brackets escaped; the caret keeps its place relative to the surrounding text. A label that is not empty is never touched, and each image form is filled at most once, so an author who deletes the title again is not overruled.

### 10. The suite stands in for YouTube on both sides

The browser's requests to YouTube are intercepted as in decision 5. For the API, the harness starts a small HTTP stand-in before the API and passes its address as the two base addresses of decision 7. Steps tell the stand-in which videos exist, with which title and what kind of thumbnail, and read back how often it was asked. "YouTube was asked nothing" is asserted on that count.

## Risks / Trade-offs

- **The API now depends on another service at editing time** → a failure or a timeout only means "no preview": the editor keeps working, the label stays empty, the placeholder keeps its text.
- **Server-side requests are a classic way to reach internal systems** → fixed hosts, an id of 11 safe characters, no redirects, signed-in users only (decision 7).
- **Titles and thumbnails go stale** when a video is renamed → refreshed after 30 days when an editor shows the video again; the label in the **Note** is the author's text and never changes by itself.
- **Stored previews are never removed** → bounded by the number of distinct videos authors embed; a clean-up can be added if that ever matters.
- **The platform shows YouTube's pictures and titles** → shown as a preview next to a link to the video, the way YouTube's own oEmbed interface is meant to be used; recorded in the proposal.
- **Filling the label while the author types could feel like the text jumps** → done after a pause, once per image form, with the caret kept in place; checked by hand.

- **YouTube changes address forms or its player requirements** → recognition is one small function; an unrecognised address degrades to today's behaviour.
- **An owner disables embedding for a video** → YouTube shows its own message inside the frame; the placeholder's link still opens the video on YouTube.
- **A published Note makes readers' browsers contact YouTube** → only after each reader's own click, and the placeholder says so.
- **The sandbox blocks something the player needs** → checked by hand in Chromium and Firefox with a real video (task 3.3); the list in decision 3 is the place to adjust.
- **Existing Notes change appearance** if they already use the image form with a YouTube address → from a broken picture to the placeholder.

## Migration Plan

Run the migration that creates `video_previews`, deploy the API, then the web client. Existing **Notes** get previews when they are next opened in the editor. Rollback: deploy the previous versions; the table is ignored.

## Open Questions

- Should a reader be able to say "always load YouTube videos"? Left out; it needs a stored preference.
