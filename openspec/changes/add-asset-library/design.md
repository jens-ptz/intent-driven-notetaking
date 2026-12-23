## Context

The platform stores **Notes** as text in PostgreSQL. The API (`apps/api`, NestJS on Express) has no multipart handling, no file serving, and no storage dependency; `@nestjs/platform-express` already bundles Multer. Every request passes the session guard unless marked public, and mutating requests must carry a matching `Origin`. Removal is soft delete everywhere, with uniqueness scoped to **Live Rows** (ADR-0004). The web client (`apps/web`) talks to the API same-site through the Vite proxy, so a cookie-authenticated `<img src="/api/v1/...">` works without extra plumbing.

This change adds the **Asset Library** only. No **Note** can use an **Asset** yet; that, and every access rule beyond "the owner", belongs to a follow-up change. The design nevertheless has to hold when that change arrives, because it will make some **Assets** readable by anonymous visitors.

Constraints set with the requester: a personal library; per-file limits of `1 MB` (image), `2 MB` (audio), `5 MB` (video); oversized files refused, never compressed; 15 days to restore a deleted **Asset**; bytes in PostgreSQL; SVG accepted under strict rules.

### Container and component view (lightweight C4-inspired, ASCII)

```text
                         Registered User
                               |
                               v
+-----------------------------------------------------------------------+
| Web client (React SPA, apps/web)                                      |
|   AssetLibraryPage  (new, Private universe, /library)                 |
|     upload (multipart)   grid: <img> / <audio> / <video>              |
|     rename, delete, "Recently deleted" + restore                      |
+-------------------------------|---------------------------------------+
                                | same-site, session cookie
                                v
+-----------------------------------------------------------------------+
| API (NestJS, apps/api)   assets module (new)                          |
|                                                                       |
|   AssetsController ----> AssetsService ----> AssetsRepository         |
|     POST   /assets            |   |             (metadata rows)       |
|     GET    /assets            |   |                                   |
|     GET    /assets/:id/content|   +--> media-type detection           |
|     PATCH  /assets/:id        |   +--> SVG validation                 |
|     DELETE /assets/:id        |                                       |
|     POST   /assets/:id/restore+----> AssetStorage (port)              |
|                                          put / get / remove           |
|   AssetCleanup (timer) ----------------->   |                         |
|   POST /admin/assets/cleanup (ADMIN)        v                         |
|                                     PostgresAssetStorage (adapter)    |
+---------------------------------------------|-------------------------+
                                              v
+-----------------------------------------------------------------------+
| PostgreSQL                                                            |
|   users (1) ----< assets (metadata)  (1) ---- (0..1) asset_blobs      |
|                    owner, kind, type, size,           bytes           |
|                    sha256, deleted_at, purged_at                      |
+-----------------------------------------------------------------------+
```

- The assets module is self-contained; the notes module is untouched.
- `AssetStorage` is the only thing that knows where bytes live. Today it is a table; a folder or an S3-compatible store would be another adapter.
- Assumption: one API process. The clean-up timer does not coordinate across instances; it is idempotent, so a second instance would only repeat harmless work.

## Goals / Non-Goals

**Goals:**

- A **Registered User** can upload, browse, play, rename, delete, and restore their own media within the agreed limits.
- No **Asset** response can execute script or be reinterpreted as another type, whatever was uploaded.
- One database dump stays a complete backup.
- The data model and endpoints carry over unchanged to the follow-up change that puts **Assets** in **Notes**.

**Non-Goals:**

- Any use of **Assets** in **Notes**, any reader other than the owner, and refusing deletion of an **Asset** in use.
- Compression, resizing, thumbnails, drag-and-drop or paste into the editor.
- A folder or S3-compatible storage adapter.
- Resumable or chunked uploads; at these limits one request suffices.

## Decisions

### 1. Metadata and bytes in two tables, behind a storage port

- **Decision**: `assets` holds one row per **Asset**: `id` (random UUID, used in URLs), `owner_id`, `kind` (`IMAGE`, `AUDIO`, `VIDEO`), `name`, `mime_type`, `size_bytes`, `sha256`, `deleted_at`, `purged_at`, timestamps. `asset_blobs` holds `asset_id` (primary key, foreign key) and `bytes`. Services reach bytes only through an `AssetStorage` interface (`put`, `get` with an optional byte range, `remove`), implemented by `PostgresAssetStorage` over `asset_blobs`.
- **Rationale**: Listing a library must never drag megabytes of bytes along; a separate table makes that structural rather than a matter of remembering to select the right columns. The port keeps "where bytes live" a deployment choice. A random id means an **Asset**'s address cannot be guessed, which matters once some become public.
- **Alternatives considered**:
  - *A `bytes` column on `assets`*: one table fewer, but every careless query loads the file.
  - *A local folder*: keeps the database small, but a backup becomes two things that must be taken together, and a failure between writing a file and its row leaves them disagreeing.
  - *An S3-compatible store (MinIO or similar)*: a second stateful service to run and back up, with nothing in a 5 MB, single-machine library that needs it.
  - *PostgreSQL large objects*: streaming-friendly, but they are not removed with their row and need their own clean-up; unnecessary below 5 MB.

### 2. Kind and type are detected from content with a small signature table

- **Decision**: A hand-written detector reads the leading bytes and returns the accepted type or nothing: JPEG, PNG, GIF, WebP (RIFF/WEBP), MP3 (ID3 tag or frame sync), WAV (RIFF/WAVE), OGG (`OggS`), M4A and MP4 (ISO `ftyp` box, split by brand), WebM (EBML with a `webm` doctype), and SVG (decoded as UTF-8 text whose first element is `<svg`). The file name and the browser-declared type are ignored, except that the name becomes the default **Asset** name.
- **Rationale**: Eleven formats with well-known signatures do not justify a dependency, and the common library for this is ESM-only, which this CommonJS API cannot import without workarounds. A fixed table is also an allow-list by construction: anything unrecognised is refused.
- **Alternatives considered**:
  - *Trust the declared type or extension*: the cheapest, and exactly what an attacker controls.
  - *A detection library*: broader coverage nobody asked for, plus the module-format friction.
- **Known coarseness**: containers are classified by their label, not their streams. An OGG file is treated as audio and a WebM file as video even when the reverse is true; an MP4-branded file with only an audio track counts as video (limit `5 MB`). Accepted for now.

### 3. Limits are checked in a fixed order, with one file per request

- **Decision**: `POST /assets` takes one multipart file (Multer memory storage, hard ceiling `5 MB` plus slack). The service then: detects the type (else `415 ASSET_TYPE_NOT_ALLOWED`); checks the size against the kind's limit (else `413 ASSET_TOO_LARGE`, with `sizeBytes` and `limitBytes` in the body); validates SVG (else `422 ASSET_SVG_REJECTED` with a `reason`); looks up the owner's non-purged **Asset** with the same SHA-256 and returns it, restoring it if it was deleted (`200`); checks the `500 MB` total of live **Assets** (else `409 ASSET_LIBRARY_FULL`); and stores (`201`). The web client sends several chosen files as several requests.
- **Rationale**: One file per request makes "each accepted or refused on its own" fall out for free and keeps every error about exactly one file. Memory storage is fine at 5 MB and avoids temporary files.
- **Alternative considered**: one request carrying many files. It needs a per-file result format and partial-failure semantics for no gain.

### 4. SVG is validated against an allow-list and refused, never cleaned

- **Decision**: An SVG is parsed with a streaming XML parser (the `saxes` package, added to the API for this). It is refused if it declares a `DOCTYPE` or any entity; contains an element outside the allow-list of drawing elements (shapes, paths, text, groups, `defs`, `use`, gradients, patterns, clip paths, masks, filters and their primitives, `symbol`, `marker`, `title`, `desc`, `style`, `image`); carries any attribute starting with `on`; has an `href` or `xlink:href` that is not an internal `#fragment` or, on `image` only, a `data:` URI of a raster image; contains `foreignObject`, `script`, `iframe`, `object`, `embed`, `audio`, `video`, or animation elements; carries an attribute outside the allow-list of drawing and presentation attributes; or has styles containing `@import`, a CSS escape, or a `url(...)` that is not an internal `#fragment`. Elements and attributes with a namespace prefix are refused, which rules out editor-specific extras. The first violation is reported as one of the reasons `script`, `event attribute`, `link`, `foreignObject`, `external reference`, `entity`, `unsupported element`, `unsupported attribute`, or `malformed`.
- **Rationale**: Refusing keeps the rule that the library stores exactly what it was given, and an allow-list fails closed against constructs nobody thought of. Rejecting `DOCTYPE` outright removes the entity-expansion attacks on the parser itself. Animation elements are excluded because they can rewrite a link after load.
- **Alternatives considered**:
  - *Scan for `<script>`*: misses event attributes, script links, embedded HTML, and animation tricks.
  - *Sanitize with a library and store the cleaned file*: robust, but silently alters the user's file and makes stored bytes differ from uploaded ones.
  - *Do not accept SVG*: the original default; rejected by the requester given the use for diagrams.

### 5. Safety rests on how Assets are served, not on the upload check

- **Decision**: Every response carrying **Asset** bytes sets `Content-Type` to the detected type, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`, `Content-Disposition: inline` with the **Asset** name, `Cache-Control: private, no-cache`, an `ETag` derived from the SHA-256, and `Accept-Ranges: bytes`. A valid `Range` request is answered with `206` and `Content-Range`. The web client shows **Assets** only through `<img>`, `<audio>`, and `<video>`.
- **Rationale**: Shown as an image, an SVG runs nothing. Opened directly it would run as a page on the application's origin; the `sandbox` policy removes script execution and the origin itself. This holds for anything that slips past decision 4 and for formats not yet thought about. `private, no-cache` with an `ETag` lets the browser reuse bytes it has while re-checking permission every time, which stays correct when visibility later depends on **Notes**.
- **Verified**: in Chromium, a script-carrying SVG opened directly ran its script and made three outbound requests without these headers, and ran nothing and made none with them. Shown through `<img>`, the same file ran nothing either way and its inline styles still rendered under the policy. Firefox and Safari were not tested. During apply the browser scenario was also run with the policy header removed: it failed with "a script inside the asset ran", so the scenario does detect a regression. Under the policy the browser starts the SVG's embedded image request and then blocks it; the scenario therefore counts answered requests, not attempted ones.
- **Alternative considered**: serve **Assets** from a separate origin, as large platforms do. Stronger isolation still, but it needs a second host name and cross-site cookie handling; unwarranted for this deployment.

### 6. Soft delete, a 15-day window computed from the deletion time, and a clean-up that removes bytes

- **Decision**: Deleting sets `deleted_at`. "Recently deleted" lists the owner's **Assets** with `deleted_at` within the last 15 days and `purged_at` null; restore clears `deleted_at` under the same condition and otherwise answers `409 ASSET_PURGED`. An `AssetCleanup` service removes the blob and sets `purged_at` for every **Asset** deleted more than 15 days ago; it runs on an hourly in-process timer and on demand through `POST /admin/assets/cleanup` (admin **Role**). The row is never deleted. A partial unique index on `(owner_id, sha256) WHERE purged_at IS NULL` backs duplicate detection, so a purged file can be uploaded again as a new **Asset**. Soft-deleting an account soft-deletes its **Assets** in the same transaction, as it does its **Notes**.
- **Rationale**: Whether an **Asset** can be restored depends only on its deletion time, so the rule is exact even if the timer is late; the timer only reclaims space. The on-demand endpoint gives operators a manual trigger and gives the **Acceptance Suite** a way to exercise the clean-up without waiting.
- **Alternatives considered**:
  - *Never remove bytes* (ADR-0004 taken literally): the database only ever grows.
  - *Remove bytes immediately on delete*: no way back from a mistaken delete; rejected by the requester.
  - *A scheduling library*: one more dependency for a single hourly call.

### 7. The library is a Private-universe page with its own header entry

- **Decision**: A new route `/library` behind the session requirement renders `AssetLibraryPage`. `Layout` treats `/library` as part of the Private universe and adds a "Library" link beside the universe switch for signed-in users, inline from `768px` and in the overflow menu below that (not `640px` as first planned: with the Categories link enabled an administrator's bar would not fit there). The page has an upload control (multiple files), a per-file result list for the last upload, the total used of `500 MB`, a grid of **Assets** (image shown, audio and video with a player, name, kind, size, rename and delete), and a "Recently deleted" view with restore.
- **Rationale**: The library is personal, like the note list, so it belongs with it. A header entry keeps it one click away without crowding the sidebar, which is about browsing **Notes**.
- **Alternative considered**: a tab in the **Sidebar Menu**. The sidebar's panes are narrow and already full; a media grid needs the main area.

## Risks / Trade-offs

- [The database grows with the libraries; dumps get larger and slower] -> Bounded by `500 MB` per user; acceptable for the current single-machine use. The storage port is the exit if it stops being so.
- [Reading a whole **Asset** into memory per request] -> At most `5 MB`; byte ranges are sliced in SQL so a seek does not load the full file.
- [The SVG allow-list refuses legitimate files from drawing tools] -> The refusal names the reason; the library hint tells the user to export as plain SVG.
- [A flaw in SVG validation] -> Decision 5 does not depend on it; the browser scenario places a hostile SVG in the library directly and checks it is inert.
- [Header behaviour verified in Chromium only] -> The browser scenario pins it for Chromium; Firefox and Safari should be checked by hand before the follow-up change exposes **Assets** publicly.
- [Images keep embedded camera data, including location] -> Irrelevant while only the owner can read them; must be decided in the follow-up change before a published **Note** can show an **Asset**.
- [The clean-up removes data for good] -> It acts only on rows deleted more than 15 days ago, and a database backup taken in between still holds them.
- [Classifying containers by label misjudges some files] -> Documented under decision 2; affects only which size limit applies.

## Migration Plan

1. Ship the migration creating `assets` and `asset_blobs`; it touches no existing table.
2. Deploy API and web client together.
3. Rollback: revert the commits and drop the two tables. Uploaded media would be lost; nothing else depends on it.

## Open Questions

None outstanding. Two points raised while designing were settled by new decision records:

- Decision 6 keeps an **Asset**'s row but removes its bytes after 15 days, which narrows ADR-0004 (soft delete as the only removal semantic) without superseding it. Recorded as ADR-0011.
- Decision 1 keeps media bytes in PostgreSQL behind a storage port. Recorded as ADR-0012.
