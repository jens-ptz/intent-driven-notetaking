## Why

A **Note** can show a picture, but it cannot play sound or video. An **Owner** who writes the image form `![label](address)` with the address of an audio file gets a broken picture, and a plain link to an **Asset** leads nowhere. The Audio and Video **Note Types**, and any **Note Template** for them, therefore have nothing to show, although the **Asset Library** already holds audio and video and larger files are meant to be linked from other sites.

## What Changes

**Audio and video play inside a Note**

- The image form `![label](address)` is the one way to embed media in a **Note**. What appears depends on what the address points at: a picture stays a picture, an audio file becomes an audio player, a video becomes a video player.
- For an **Asset**, the kind recorded in the **Asset Library** decides. The address is the one the library already serves, `/api/v1/assets/<id>/content`.
- For a file on another site, the ending of the address decides: `.mp3`, `.m4a`, `.ogg`, and `.wav` are audio; `.mp4` and `.webm` are video. Anything else is treated as a picture, as today.
- A player for a file on another site loads nothing from that site until the reader presses play.
- The label is shown with the player, so the reader knows what it is.
- Players appear wherever the text of a **Note** is shown in full: the **Note**'s page in both universes and the editor's preview.
- An abstract shown on a note card shows embedded audio or video as its label only, never as a player.

**When the media cannot be loaded**

- **Assets** stay readable by their owner only. A reader who cannot load an **Asset** embedded in a **Note**, for example a visitor reading a published **Note**, sees a short "Media not available" notice with the label instead of a broken picture or a dead player. This applies to pictures from the library as well.
- The owner sees the same notice for an **Asset** that is in "Recently deleted". Restoring the **Asset** brings the media back without editing the **Note**.

**Decisions taken with the requester**

- Playback is proposed before any Audio **Note Template** is created, because such a template would otherwise show a broken picture.
- Players are offered both for **Assets** and for audio and video linked from other sites.
- Readers who cannot load an **Asset** get the "Media not available" notice. Making an **Asset** readable by whoever can read a **Note** that uses it remains the separate, larger change agreed earlier.

**Assumptions recorded**

- The image form is reused, so no new markdown syntax is introduced and existing **Notes** keep their meaning. A **Note** that already uses the image form with an audio or video address changes from a broken picture to a player.
- The ending is read from the path of the address; anything after `?` or `#` is ignored, and upper or lower case does not matter.
- A file on another site whose address has no recognised ending cannot be recognised as audio or video and stays a picture.
- Players use the browser's own controls. No autoplay, no playlist, no download button of our own.
- Author-written HTML stays forbidden (ADR-0006): the players are produced by the application from the image form, never from HTML in the **Note**.

**Not in this change**

- Any change to who may read an **Asset**: published **Notes**, shared **Notes**, and **Administrator** review still cannot load another user's **Asset**.
- Refusing to delete an **Asset** that a **Note** uses, or listing the **Notes** that use an **Asset**.
- A picker, pasting, or dragging a file into the editor; the address is typed or comes from a **Note Template**.
- Players for services that need their own embed, such as video platforms.
- Creating the Audio **Note Template** itself: that is data an **Administrator** enters once this change is applied.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `web-client`:
  - `Play Media In Note` (added): a **Note**'s text shows media written in the image form as a picture, an audio player, or a video player, for **Assets** and for files on other sites; media a reader cannot load is replaced by a "Media not available" notice; note-card abstracts show audio and video as their label only.

## Impact

- **Web client** (`apps/web`): the markdown renderer gains a media element that decides between picture, audio player, video player, and the notice; a lookup of an **Asset**'s kind; styling for players and the notice. No new dependency.
- **API** (`apps/api`): no change expected. The existing owner-only endpoint that describes one **Asset** supplies the kind.
- **Acceptance Suite** (`acceptance-tests`): new browser scenarios for players from the library and from other sites, the notice for a visitor and for a deleted **Asset**, the editor preview, and the card abstract.
- **Other sites**: a published **Note** may point at audio or video elsewhere. Nothing is requested from that site until the reader presses play; pictures from other sites keep loading immediately, as today.
- **Decisions recorded**: no ADR is expected. The rendering stays within ADR-0006.
- **Docs and glossary**: no new term.
