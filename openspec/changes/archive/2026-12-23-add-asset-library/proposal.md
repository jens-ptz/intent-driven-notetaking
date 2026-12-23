## Why

**Notes** are text only. An **Owner** who wants a portrait in a Person note or a short recording in an Audio note has to host the file somewhere else and link to it, and nothing on the platform keeps track of those files. The Image, Audio, and Video **Note Types** exist but have no media to carry.

This change is the first of two. It adds a personal library of media files and nothing else: no file can be used in a **Note** yet. Using **Assets** in **Notes**, and the visibility rules that follow from that, are a second change built on this one.

## What Changes

**A new concept: the Asset, and each user's Asset Library**

- An **Asset** is one uploaded media file belonging to one **Registered User**: an image, an audio file, or a video. Its **Asset Library** is the collection of that user's **Assets**.
- The library lives in the Private universe, reachable from the header (and from the header's overflow menu on narrow screens).

**Uploading**

- A signed-in **Registered User** uploads one or several files. Each is accepted or refused on its own.
- Size limits: images under `1 MB`, audio under `2 MB`, video under `5 MB`. A larger file is refused with a message naming its size and the limit. Nothing is compressed or re-encoded: the library stores exactly the bytes it was given. Larger media is meant to be hosted elsewhere and linked.
- The kind and type of a file are determined from its content, not from its name or the type the browser claims. Files that are not an accepted image, audio, or video type are refused.
- SVG images are accepted when they are plain drawings. An SVG is checked against an allow-list of drawing elements and attributes and refused, not cleaned, if it contains anything else: scripts, event attributes, script-carrying links, embedded HTML (`foreignObject`), references to other servers, or XML entity definitions. The message says why.
- Uploading a file the user already has is recognised, and the existing **Asset** is returned instead of a second copy.
- An **Asset**'s bytes never change after upload. Only its name can be edited.

**Browsing and managing**

- The library shows each **Asset** with its name, kind, and size, and lets the owner preview an image, play audio or video, rename, and delete.
- Only the owner can list or fetch an **Asset**. There is no sharing and no public access in this change.

**Serving files safely**

- **Assets** are only ever displayed as media elements (image, audio, video), never placed inline in a page.
- Every **Asset** response carries headers telling the browser to run no scripts in it and not to reinterpret its type. An **Asset** opened directly in a browser tab is therefore inert, whatever it contains.
- These two rules, not the upload check, are what safety rests on: shown as an image an SVG cannot run code, and the headers cover the case where it is opened directly. The upload check is a second line of defence.

**Deleting, with 15 days to change one's mind**

- Deleting an **Asset** moves it to "Recently deleted". It can be restored from there for 15 days.
- After 15 days the platform removes the **Asset**'s bytes for good; the record of it remains as a deleted row.

**Storage**

- Bytes are stored in PostgreSQL alongside the metadata, behind a small storage interface so another backend can replace it later. One database dump therefore remains a complete backup.

**Decisions taken with the requester**

- A personal library whose **Assets** will be reusable across **Notes**, rather than attachments belonging to one **Note**.
- Library first, use in **Notes** second, as two changes.
- The three size limits, and that oversized files are refused rather than compressed by the application.
- SVG is accepted under three rules: displayed only as an image, served with locked-down headers, and validated against an allow-list on upload.
- A 15-day period during which a deleted **Asset** can be restored.
- PostgreSQL as the first storage backend, rather than a local folder or an S3-compatible store.

**Assumptions recorded**

- Accepted types: JPEG, PNG, WebP, GIF, and SVG images; MP3, M4A (AAC), OGG, and WAV audio; MP4 and WebM video.
- The SVG allow-list is strict, so some legitimate files are refused: drawings using `foreignObject` for text, embedded fonts, or editor-specific extras may need exporting as plain SVG first.
- SVG counts as an image and shares the `1 MB` limit.
- A total of `500 MB` of live **Assets** per **Registered User**; an upload that would exceed it is refused.
- An **Asset** name is 1–120 characters and defaults to the uploaded file's name. Names need not be unique.
- Duplicate detection is per owner, by a hash of the content. Uploading a file that is currently in "Recently deleted" restores that **Asset**.
- Audio and video can be seeked while playing (the fetch endpoint answers partial-content requests).
- No thumbnails are generated; the library shows images scaled down by the browser.
- **Assets** in "Recently deleted" do not count toward the total or toward duplicate detection of live **Assets**.

**Not in this change**

- Using an **Asset** in a **Note**, in any form.
- Any visibility beyond the owner: published **Notes**, shared **Notes**, and **Administrator** review all come with the second change, as does refusing to delete an **Asset** that a **Note** uses.
- Playing externally linked audio or video inside a **Note**.
- Compressing or resizing in the application, thumbnails, pasting or dragging a file into the editor, and giving the Image, Audio, and Video **Note Types** a main **Asset**.
- A local-folder or S3-compatible storage backend.

## Capabilities

### New Capabilities

- `asset-library`: how a **Registered User** uploads, lists, fetches, renames, deletes, and restores their own **Assets**; the size, type, and total limits; duplicate detection; owner-only access; and permanent removal of bytes 15 days after deletion.

### Modified Capabilities

- `web-client`:
  - `Manage Asset Library` (added): the Private universe offers a library screen where a **Registered User** uploads files, sees them with name, kind, and size, previews or plays them, renames and deletes them, and restores them from "Recently deleted"; refusals are explained in the page.

## Impact

- **Database**: a new table holding each **Asset**'s metadata and bytes (one migration). Database size grows with the libraries, bounded by the per-user total.
- **API** (`apps/api`): a new assets module with upload (multipart), list, fetch with partial-content support, rename, delete, and restore endpoints; SVG validation with an XML parser that ignores entity definitions; locked-down response headers on every **Asset**; a scheduled clean-up that removes the bytes of **Assets** deleted more than 15 days ago; a storage interface with a PostgreSQL implementation.
- **Shared** (`packages/shared`): **Asset** view types, the limits, and error codes for the refusals.
- **Web client** (`apps/web`): the library screen, its entry in the header and overflow menu, and API client functions.
- **Acceptance Suite** (`acceptance-tests`): new API and browser scenarios, with small sample media files as fixtures, including SVGs that must be refused and a browser check that a script-carrying SVG opened directly runs nothing.
- **To verify during design**: the header behaviour is as understood, not yet tested here; the design step should confirm it in a real browser before the approach is relied on.
- **Decisions recorded**: removing bytes after the grace period narrows soft delete being the only removal semantic (ADR-0004); this is recorded as ADR-0011. Keeping media bytes in PostgreSQL behind a storage port is recorded as ADR-0012.
- **Docs and glossary**: add **Asset** and **Asset Library** to `glossary/business.md`, and the new table to `docs/erd.svg`.
- **Privacy note for the follow-up change**: since nothing is re-encoded, an image keeps whatever its camera embedded, including location. That only matters once an **Asset** can appear in a published **Note**.
