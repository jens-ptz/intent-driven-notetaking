## Context

**Note** text is rendered by one component, `apps/web/src/components/Markdown.tsx`, using `react-markdown` with `rehype-sanitize` at its default schema and no raw HTML (ADR-0006). It overrides only the link element. The image form `![label](address)` therefore becomes a plain `<img>`, whatever the address points at. The component is used for the full text on the private and public note pages, for the editor preview, and for the abstract on note cards.

The **Asset Library** serves an **Asset**'s bytes at `/api/v1/assets/<id>/content` and describes it at `/api/v1/assets/<id>` (name, kind, deletion time). Both answer the owner only; anyone else receives "not found", and a visitor with no session receives "sign in required". The content address carries no file ending, so the kind of an **Asset** cannot be read from the address.

Constraints set with the requester: players for **Assets** and for files on other sites; readers who cannot load an **Asset** see a notice; who may read an **Asset** does not change.

### Component view (lightweight C4-inspired, ASCII)

```text
+--------------------------------------------------------------------+
| Web client (React SPA, apps/web)                                   |
|                                                                    |
|  NoteDetailPage   PublicNotePage   NoteEditorPage   NoteCardList   |
|        |                |            (preview)      (abstract)     |
|        +--------+-------+---------------+                |         |
|                 v                                        v         |
|        Markdown (media: players)            Markdown (media: label)|
|                 |  image form  ![label](address)                   |
|                 v                                                  |
|        NoteMedia (new)                                             |
|          classify(address)  --> asset | outside audio/video | other|
|             |                         |                       |    |
|             v                         v                       v    |
|        useAssetKind(id)        <audio>/<video>              <img>  |
|        (TanStack Query)         preload="none"                     |
|             |                                                      |
|   kind ok --+--> <img> / <audio> / <video>  (address unchanged)    |
|   failed or deleted --> "Media not available" notice               |
+-------------|------------------------------------------------------+
              | same-site, session cookie
              v
+--------------------------------------------------------------------+
| API (NestJS, apps/api)  assets module, unchanged                   |
|   GET /assets/:id          describes one Asset, owner only         |
|   GET /assets/:id/content  bytes, range requests, owner only       |
+--------------------------------------------------------------------+
```

- **Boundary**: everything new is inside the web client. The API is used as it is.
- **Responsibility**: `NoteMedia` decides what one image form becomes; `Markdown` only hands it the address and the label.
- **Assumption**: the describe endpoint keeps answering "not found" to non-owners, which is what turns into the notice.
- **Open question**: none blocking; see the end of this document.

## Goals / Non-Goals

**Goals**

- Audio and video written in the image form play in a **Note**, for **Assets** and for files on other sites.
- A reader never sees a broken picture or a dead player for an **Asset** they cannot load.
- Nothing is fetched from another site for a player until the reader starts it.

**Non-Goals**

- Changing who may read an **Asset**.
- New markdown syntax, a media picker, or author-written HTML.
- Custom player controls.

## Decisions

### 1. The image form is the only embed syntax; the renderer overrides the image element

`Markdown` gains an `img` override next to the existing `a` override and renders `NoteMedia` with the address and the label. The sanitizer already admits image addresses that are relative or `http`/`https`, so its schema stays untouched and nothing an author types can produce an element directly (ADR-0006).

Alternatives considered: a custom directive such as `::audio[...]` (new syntax to learn, a new parser plugin); letting authors write `<audio>` (forbidden by ADR-0006); turning plain links into players (a link that is meant to stay a link could no longer be written).

### 2. An address is classified without any network request

A pure function in `apps/web/src/lib/note-media.ts` returns one of: an **Asset** with its id, when the path is exactly `/api/v1/assets/<uuid>/content` on the page's own origin; outside audio or outside video, when the path of an `http`/`https` address ends in one of the recognised endings (case-insensitive, query and fragment ignored); otherwise a picture. Being pure, it is covered through the scenarios and can be reasoned about on its own.

The ending list mirrors the types the **Asset Library** accepts: `.mp3`, `.m4a`, `.ogg`, `.wav` for audio and `.mp4`, `.webm` for video.

### 3. The kind of an Asset comes from the existing describe endpoint

`useAssetKind(id)` asks `GET /assets/:id` through TanStack Query, keyed by the id so that several embeds of one **Asset** and repeated visits share one answer. While the answer is pending, a placeholder of fixed height is shown, so the text does not jump more than once.

- Answer with a kind and no deletion time: render `<img>`, `<audio controls preload="metadata">`, or `<video controls preload="metadata">` with the unchanged content address.
- Any failure (not found, not signed in, network) or an **Asset** carrying a deletion time: render the notice.

The request is made with a plain `fetch` carrying the session cookie, not through the client's helper that tries to renew a session on "sign in required": a visitor on a public page has no session to renew, and one extra failing renewal per embed would be wasted. An owner whose session has just expired sees the notice until any other request renews it; the query is then refetched on window focus.

Alternatives considered: a `HEAD` request on the content address (answers the same question but is not cacheable as data and repeats the access check on the bytes route); trying `<img>` and falling back to `<audio>` then `<video>` on error (up to three failing requests and visible flicker); writing the kind into the address, for example `#audio` (the author has to keep it in step with the file, and a wrong hint shows a dead player).

### 4. Outside players are inert until started

Outside audio and video are rendered with `preload="none"`, so the browser requests nothing from the other site before the reader presses play. Pictures from other sites keep today's behaviour. If loading fails after the reader starts it, the browser's own player shows the failure; no notice is specified for that case.

### 5. The notice replaces the element, with the label

"Media not available", followed by the label when there is one, is rendered as inline text with a muted style and `role="note"`. It is the same for every reader and every kind, because a reader who may not read an **Asset** must not learn its kind either.

### 6. Card abstracts opt out of players

`Markdown` takes a `media` setting, `players` by default and `label` for the abstract on note cards. With `label`, audio and video are rendered as their label text and pictures are unchanged. A file on another site causes no request. An **Asset** is still looked up as in decision 3, because without its kind a library picture could not be told from library audio; the notice applies as everywhere else. A card is one large link, and controls inside a link cannot be operated reliably.

## Risks / Trade-offs

- **One extra request per embedded Asset** → cached per id by TanStack Query; the answer is a few hundred bytes.
- **A published Note shows the notice to everyone but its owner** → intended for now and stated in the proposal; it disappears with the follow-up change on who may read an **Asset**.
- **An outside file without a recognised ending is not recognised** → stays a picture, as today; stated in the proposal.
- **Existing Notes change appearance** if they already use the image form with a media address → from a broken picture to a player; no stored text is modified.
- **The describe endpoint tells the owner about deleted Assets differently than assumed** (it may answer "not found" or carry a deletion time) → both lead to the notice; the first task of the implementation confirms which.

## Migration Plan

No data migration. Deploying the web client is enough; rolling back restores the plain image element.

After apply, an **Administrator** can enter the Audio **Note Template** whose text is the image form with the address of the wanted **Asset**.

## Open Questions

- None blocking. Whether the notice should later offer the owner a link to "Recently deleted" is left for the follow-up change.
