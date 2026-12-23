## Context

The **Asset Library** serves an **Asset** to its owner only: `GET /assets/:id` (description) and `GET /assets/:id/content` (bytes) sit behind the session guard and look the **Asset** up by owner. The web client embeds **Assets** in **Notes** through the image form and, for every reader but the owner, shows "Media not available".

**Notes** have three ways of being readable: published **Notes** are readable by anyone (`publicNoteWhere`: live, published, with an owner who is neither banned nor deleted); a **Note** is readable by each user holding the `READ` right on it in `note_access` (ADR-0010), which includes its **Owner** and collaborators; and an **Administrator** reads any live **Note** through the administration endpoints. Ownership of a **Note** can be transferred.

The session guard knows two modes: a route is either public, in which case no session is looked at, or it requires a session.

Constraints set with the requester: visibility is derived from the **Notes**, never set per **Asset**; a **Note** shares only its **Owner**'s **Assets**; pictures carrying a location are marked, not refused or altered, and block publication; the six example **Note Templates** are development data, entered after apply.

### Container and component view (lightweight C4-inspired, ASCII)

```text
   Visitor (no Account)      Registered User / collaborator      Administrator
           |                           |                              |
           +---------------------------+------------------------------+
                                       v
+--------------------------------------------------------------------------+
| Web client (React SPA, apps/web)                                         |
|   NoteMedia          asks for the description, then shows the element    |
|   AssetLibraryPage   + copy embed code, usage count, location mark,      |
|                        explanation of a refused deletion                 |
|   NoteEditorPage     + explanation of a refused Publication Request      |
+-------------------------------------|------------------------------------+
                                      | same-site, session cookie if any
                                      v
+--------------------------------------------------------------------------+
| API (NestJS, apps/api)                                                   |
|                                                                          |
|  AuthGuard  (new mode: session used when present, not required)          |
|      |                                                                   |
|      v                                                                   |
|  AssetsController   GET /assets/:id   GET /assets/:id/content            |
|      |                                                                   |
|      v                                                                   |
|  AssetsService.readable(asset, reader)                                   |
|      owner?  ------------------------------------------> yes             |
|      else: a live Note uses it (note_assets)                             |
|            and the reader can read that Note ----------> yes / no        |
|                                                                          |
|  NotesService   create / update / delete / transfer ownership            |
|      |   +--> NoteAssetUsage.sync(note)   (rewrites the Note's rows)     |
|      |   +--> location guard on pending and published Notes              |
|  PublicationService.request  --> location guard                          |
|                                                                          |
|  AssetsService.upload  --> location detection (EXIF, XMP)                |
|  AssetsService.remove  --> refused while note_assets has live Notes      |
+-------------------------------------|------------------------------------+
                                      v
+--------------------------------------------------------------------------+
| PostgreSQL                                                               |
|   notes, note_access            (unchanged)                              |
|   assets        + has_location                                           |
|   asset_blobs                   (unchanged)                              |
|   note_assets   (note_id, asset_id)                      new             |
+--------------------------------------------------------------------------+
```

- **Boundaries**: the decision who may read an **Asset** is taken in the API per request; the web client only reacts to "found" or "not found".
- **Responsibilities**: the notes module keeps `note_assets` true; the assets module reads it.
- **Assumption**: every way a **Note**'s text, abstract, owner or liveness changes goes through the notes service. The implementation confirms this before relying on it (task 2.2).
- **Open questions**: listed at the end; none blocks the specification.

## Goals / Non-Goals

**Goals**

- An **Asset** is readable by exactly the readers of the live **Notes** of its owner that embed it, and by nobody else but its owner.
- Losing access is immediate.
- A picture carrying a location cannot reach the public through a **Note**.
- An **Asset** in use cannot disappear from under a **Note**.

**Non-Goals**

- Per-**Asset** visibility settings, public links to an **Asset** outside a **Note**.
- Altering uploaded files.
- A media picker in the editor.
- Seeded example templates.

## Decisions

### 1. Usage is recorded in a table, rewritten whenever a Note is saved

`note_assets (note_id, asset_id)`, primary key on both, foreign keys to `notes` and `assets` with cascade on hard deletes. When a **Note** is created or its text or abstract is updated, the repository extracts every address of the form `/api/v1/assets/<uuid>/content` that appears in either field, keeps those whose **Asset** is owned by the **Note**'s **Owner**, and replaces the **Note**'s rows in the same transaction. Any occurrence of the address counts, not only inside the image form: it is the owner's own file in the owner's own **Note** either way, and it spares the server a markdown parser. A deleted **Asset** is recorded too; it is unreadable while deleted (decision 2) and in use again the moment it is restored, without the **Note** having to be saved. Ownership transfer rewrites the rows for the new **Owner**, which drops the former owner's **Assets**. Soft-deleting a **Note** leaves its rows; every reader of the table joins live **Notes** only (ADR-0004).

The extraction lives in `packages/shared` and is used by the API. The web client keeps its own copy of the pattern in `apps/web/src/lib/note-media.ts`, as it does for every runtime constant of the shared package; the two are stated to mirror each other. Absolute addresses are not recognised: an embedded **Asset** is always written root-relative, as the library's "Copy embed code" produces it.

Existing **Notes** are filled in once by a start-up step that is idempotent (it rewrites the rows of **Notes** that have none and whose text mentions `/api/v1/assets/`), so the migration itself stays plain SQL.

Alternatives considered: searching **Note** text at request time (`LIKE '%<id>%'` on every media request, unindexable, and ownership and liveness rules repeated in SQL); a column of **Asset** ids on the **Note** (no foreign keys, awkward to query from the **Asset** side for "in use"); explicit attachment managed by the author (a second thing to keep in step with the text, and the cause of "attached but not shown" confusion).

### 2. Read access is decided per request from the usage table

`readable(asset, reader)` is true when the reader owns the **Asset** (unchanged rule, including "Recently deleted" within its 15 days), or when the **Asset** is live and at least one row in `note_assets` points to a live **Note** that the reader can read:

- anyone, with or without a session: the **Note** satisfies `publicNoteWhere`;
- a signed-in user: the user holds `READ` on the **Note** in `note_access`;
- an **Administrator**: any live **Note**.

It is one query with an `EXISTS` over `note_assets` joined to `notes`. When it is false the answer is "does not exist", for everyone, so the existence of an **Asset** is never confirmed to someone who may not read it.

A reader who is not the owner receives from the description endpoint only `id`, `kind` and `mimeType`. The owner's view additionally gains `usedInNotes` (count of live **Notes**) and `hasLocation`.

### 3. The session guard gains an optional mode

A new decorator marks the two **Asset** read routes as "session optional". The guard then behaves as for a protected route when a valid session cookie is present (the account is revalidated, as ADR-0003 requires), and lets the request through as a visitor's when there is no cookie, it is no longer valid, or the account is banned. A banned account thus keeps reading what the public may read and nothing more.

Consequence for the web client: an owner whose session has just expired would be treated as a visitor and see the notice for media of their private **Notes**. The media lookup therefore renews the session once and asks again when the first answer is "not found" and the page knows a signed-in user. Visitors never trigger a renewal.

Alternative considered: separate public routes under `/public/assets` (two addresses for one file; the address in a **Note**'s text would have to differ between private and published use, or be rewritten on publication).

### 4. Shared responses keep the protective headers and are never cached without revalidation

The content endpoint keeps `X-Content-Type-Options: nosniff`, the restrictive `Content-Security-Policy` with `sandbox`, `Content-Disposition: inline`, and `Cache-Control: private, no-cache` with an `ETag`. `no-cache` makes the browser revalidate every time, so the access check runs on each use and a withdrawal takes effect at once; an unchanged file still costs only a `304`. Serving through a shared cache is deliberately not enabled.

### 5. An Asset in use cannot be deleted

`DELETE /assets/:id` answers `409` with the code `ASSET_IN_USE` and the ids and titles of the owner's live **Notes** using it (at most 20, plus the total). The library shows the count from the owner's view and turns the refusal into a sentence naming the **Notes**.

Account deletion still soft-deletes all of the account's **Notes** and **Assets** together, which is the one way an **Asset** in use can become deleted; such an **Asset** is not shared (decision 2 requires a live **Asset**).

Alternative considered: letting the deletion happen and showing the notice in the **Notes** (a published **Note** would silently lose its media; the owner would learn it from readers).

### 6. Location is detected on upload from the file's own metadata, without a new dependency

For JPEG, PNG and WebP the upload path looks for a location in two places: the EXIF block (JPEG `APP1`, PNG `eXIf`, WebP `EXIF` chunk), where the GPS directory must be present and carry a latitude or longitude entry; and an XMP packet, where `exif:GPSLatitude` or `exif:GPSLongitude` must appear. The result is stored as `assets.has_location`. The parser is a small reader of the TIFF directory structure in `apps/api/src/assets/location.ts`; malformed metadata counts as "no location found" and never fails an upload.

Existing pictures are checked once by the same start-up step as in decision 1 (rows with `has_location` still unset; the column is nullable until checked and treated as "carries a location" while unset, so nothing slips through between migration and check).

Alternatives considered: an EXIF library (a dependency for reading two tags); stripping metadata (alters the stored file, against the library's rule); refusing such uploads (blocks private use, rejected by the requester).

### 7. The location guard sits where a Note becomes or stays public

Publication requests refuse with `422` and the code `NOTE_ASSET_HAS_LOCATION` when the **Note**'s usage rows include an **Asset** with `has_location`, listing the **Asset** names. The same check runs when a pending or published **Note** is saved, on the usage the save would produce, and refuses the save. A private **Note** is never checked. Only the **Owner**'s **Assets** can be in the usage rows, so the names disclosed are the owner's own.

### 8. Library and editor additions in the web client

- "Copy embed code" writes `![<name>](/api/v1/assets/<id>/content)` to the clipboard and confirms in the page; square brackets in the name are escaped.
- Each library entry shows "Used in N notes" when N is at least 1 and a "Location" mark when `hasLocation` is true.
- A refused deletion and a refused **Publication Request** are shown in the page with the names the API returned.
- `NoteMedia` treats the reduced description (no deletion time) as readable, and applies the renewal of decision 3.
- The **Moderation Queue** listed only titles and owners, so an **Administrator** could not read a **Note** before deciding. Each entry's title now opens the **Note**'s abstract and text inside the queue, rendered like anywhere else; its media loads through the same rule as for any reader.

## Risks / Trade-offs

- **A path that changes a Note without going through the service would leave usage rows stale**, sharing an **Asset** too long or not at all → task 2.2 lists every writer before implementation; the start-up fill can be re-run as a repair.
- **Asset bytes become reachable without an Account** → only through a published **Note** of a non-banned owner, decided per request; headers and SVG rules unchanged; the scenario that a hostile SVG opened directly runs nothing keeps running.
- **Location detection has gaps** (other metadata formats, audio, video, a location visible in the picture itself) → stated in the proposal; the mark is a safeguard, not a guarantee, and the library wording says "carries a location", not "safe to publish".
- **`no-cache` means one conditional request per embedded Asset per page view** → accepted for immediate withdrawal; revisit only with evidence of load.
- **Ownership transfer breaks the media of a Note** → stated in the proposal; the new **Owner** sees the notice and replaces the media.
- **Existing published Notes that already embed a picture with a location** stay published after deployment → the start-up step logs them; the owner is refused on the next save. With one user and no such **Note** today this is theoretical.

## Migration Plan

1. Migration: create `note_assets`; add nullable `assets.has_location`.
2. Deploy the API; its start-up step fills `note_assets` for existing **Notes** and `has_location` for existing pictures, and logs what it did.
3. Deploy the web client.
4. Development database only: enter the six example **Note Templates** (task 3.6).

Rollback: deploy the previous API and web client; the new table and column are ignored. **Assets** return to owner-only.

## Open Questions

- Should the notice tell an **Owner** why media is unavailable after an ownership transfer? Left out; the case is rare.
- Should an **Administrator** be warned in the **Moderation Queue** that a **Note** carries media? Not needed for correctness: the media is shown in the review.
