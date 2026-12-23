## Why

A **Note** plays audio and video files, but most video an **Owner** wants to point at lives on YouTube, and a YouTube address is a web page, not a file. Written in the image form, `![label](https://youtube.com/shorts/…)`, it is treated as a picture: the browser asks YouTube for an image, receives a consent page, and shows a broken picture with errors in the console. The only thing that works today is a plain link that leaves the **Note**.

## What Changes

**A YouTube video plays inside a Note**

- The image form with the address of a YouTube video shows that video in the **Note**. The usual forms of the address are recognised: a watch page (`youtube.com/watch?v=…`), a short link (`youtu.be/…`), a short (`youtube.com/shorts/…`), and an embed address, with or without `www.` or `m.`.
- A short is shown upright, any other video in landscape.
- A start time in the address (`t=` or `start=`, in seconds) is kept.

**Nothing is loaded from YouTube until the reader asks**

- The **Note** first shows a placeholder with the video's thumbnail, the label, a play button, and a link that opens the video on YouTube. The thumbnail comes from the platform's own stored copy, so no request goes to YouTube, and no cookie is set, while the reader only reads.
- When the platform holds no thumbnail for a video, the placeholder says instead that playing loads the video from YouTube.
- Pressing play loads YouTube's player in place of the placeholder and starts the video. The player is loaded from YouTube's privacy-enhanced address (`youtube-nocookie.com`).

**Thumbnail and title are fetched while the Note is edited**

- When an **Owner** writes a YouTube video into a **Note** in the editor, the platform fetches that video's title and thumbnail from YouTube once and keeps them as a **Video Preview**. The request is made by the platform's server, not by the author's or a reader's browser.
- If the label of the image form is empty, `![](address)`, the editor fills in the video's title, where the author sees it and can change it. A label the author wrote is never replaced.
- A **Video Preview** belongs to the video, not to a **Note** or a user: the same video in another **Note** uses the same stored copy, and anyone who can open a page showing the video can load its thumbnail from the platform.
- A video YouTube does not know, or does not allow to be embedded, gets no **Video Preview**; the label stays as written and the placeholder keeps its text.

**Where it applies**

- Wherever a **Note**'s text is shown in full: the note page in both universes, the editor's preview, and the preview in the **Moderation Queue**.
- An abstract shown on a note card shows the label only, as for other audio and video.

**Decisions taken with the requester**

- YouTube videos are embedded through YouTube's own player, as its own change, because it brings third-party content into **Notes**.
- The thumbnail is shown from a copy stored on the platform, so that readers still contact YouTube only when they press play.
- The title is put into the label only when the label is empty.
- Thumbnail and title are part of this change, not a later one.

**Assumptions recorded** (taken from the recommendation the requester agreed to; each can be overruled)

- The player loads only after a click, never on its own.
- The privacy-enhanced address is used.
- Only YouTube is recognised. Other platforms stay plain links or pictures as today.
- A YouTube address that does not name a video, such as a channel or a playlist without a video, is not recognised and behaves as today.
- A **Video Preview** is fetched when a signed-in user's editor asks for it, and at most once per video; it is asked for again only when the stored copy is older than 30 days and an editor shows the video again.
- A **Note** written before this change, or created without the editor, shows the placeholder with its text until it is opened in the editor once.
- The title is filled in shortly after the author stops typing, not on every keystroke, and counts as an edit like any other.
- The thumbnail is YouTube's standard preview picture for the video. For a short it is cropped to the upright shape.
- A thumbnail that is not a JPEG picture or is larger than 500 kB is not stored; the title is still kept.
- Stored previews are small and are not removed when a **Note** is deleted.

**Not in this change**

- Other platforms (Vimeo, Dailymotion, podcasts).
- Playlists, captions settings, or any player option beyond the start time.
- Previews for videos on other sites, for audio, or for ordinary links.
- Refreshing previews on a schedule, or an administrator screen for them.
- Remembering the reader's consent, so that later videos load without a click.
- A dedicated syntax or an editor button; the image form stays the one way to embed media.

## Capabilities

### New Capabilities

- `video-previews`: how the platform fetches the title and thumbnail of a YouTube video when a signed-in user's editor asks, stores them once per video, and serves them to anyone from its own address.

### Modified Capabilities

- `web-client`:
  - `Embed YouTube Video` (added): the image form with a YouTube video address shows a placeholder that loads nothing from YouTube, and on request YouTube's privacy-enhanced player in its place; shorts are upright; a start time is kept; card abstracts show the label only.
  - `Preview YouTube Video` (added): the editor obtains a **Video Preview** for each YouTube video in the text and fills an empty label with the title; the placeholder shows the stored thumbnail, or its text when there is none.

## Impact

- **Web client** (`apps/web`): the classification of an embedded address gains "YouTube video" with its id, shape and start time; `NoteMedia` gains the placeholder and the player frame. No new dependency.
- **API** (`apps/api`): a new module that fetches a video's title and thumbnail from YouTube, stores them, and serves them. This is the first time the API makes requests to another service; they go to two fixed YouTube addresses built from a validated video id, with a time limit and a size limit.
- **Database**: one new table holding, per video, the title, the thumbnail bytes and when they were fetched (one migration).
- **Shared** (`packages/shared`): the **Video Preview** view type.
- **Acceptance Suite** (`acceptance-tests`): new API and browser scenarios. The browser's requests to YouTube are intercepted, and the API is pointed at a stand-in for YouTube that the suite starts, so the suite neither depends on nor contacts YouTube.
- **Privacy**: a reader's browser contacts YouTube only after that reader presses play. From then on YouTube's own terms apply inside the frame. While editing, YouTube sees a request from the platform's server for the video, not the author.
- **Third-party content**: the platform stores copies of YouTube's preview pictures and titles and shows them next to a link to the video.
- **Security**: the frame is produced by the application from a recognised video id, never from author-written HTML (ADR-0006), and is restricted to what a video player needs.
- **Decisions recorded**: letting the API fetch from another service, restricted to fixed addresses and done at editing time, is proposed as ADR-0014.
- **Docs and glossary**: add **Video Preview** to `glossary/business.md` and the new table to `docs/erd.svg`.
