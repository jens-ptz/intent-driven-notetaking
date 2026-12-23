## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Fixtures and helpers

- [x] 2.1 Add small sample media under `acceptance-tests/fixtures/assets/`: `portrait.jpg`, `clip.mp3` (at least 200 bytes), `loop.mp4`, `drawing.svg`, `notes.txt`, and the hostile SVGs `script-element.svg`, `event-attribute.svg`, `javascript-link.svg`, `foreign-object.svg`, `external-image.svg`, `style-import.svg`, `entity-bomb.svg`
- [x] 2.2 Add helpers in `acceptance-tests/support/`: read a sample file; generate a file of an exact size with a valid signature for a kind; multipart upload on the world's HTTP client; find a user's asset by name; `TRUNCATE` the two new tables in the per-scenario reset

### 2b. API: `asset-library` capability (new `acceptance-tests/step-definitions/asset-library.steps.js`)

- [x] 2.3 asset-library: `When {word} uploads the sample file {string}`, the `... under the name {string}` variant, `When {word} tries to upload the sample file {string}`, and `When a visitor with no account tries to upload the sample file {string}` — red → green → commit
- [x] 2.4 asset-library: `When {word} uploads a generated {string} file of {int} bytes` and `When {word} tries to upload a generated {string} file of {int} bytes` — red → green → commit
- [x] 2.5 asset-library: `Then her asset library lists {string} as a/an {string}`, `Then her asset library holds {int} asset`, `Then {word}'s asset library holds {int} asset`, `Then her asset library is empty` — red → green → commit
- [x] 2.6 asset-library: `Then fetching {string} returns exactly the bytes of the sample file {string} as {string}` — red → green → commit
- [x] 2.7 asset-library: the upload refusals `... because the file type is not allowed`, `... as too large for the limit of {int} bytes`, `... because her asset library is full`, `... as an unsafe SVG because of {string}` — red → green → commit
- [x] 2.8 asset-library: `Given {word}'s asset library already holds {int} bytes` (metadata rows inserted directly, without bytes) — red → green → commit
- [x] 2.9 asset-library: `When {word} tries to fetch {word}'s asset {string}`, `When a visitor with no account tries to fetch {word}'s asset {string}`, `Then {word} is told the asset does not exist` — red → green → commit
- [x] 2.10 asset-library: `When {word} fetches bytes {int} to {int} of {string}` and `Then she receives {int} bytes as partial content matching the sample file {string}` — red → green → commit
- [x] 2.11 asset-library: `Then fetching {string} answers with headers that forbid scripts and type sniffing` — red → green → commit
- [x] 2.12 asset-library: `When {word} renames her asset {string} to {string}`, `When {word} tries to rename her asset {string} to {string}`, `When {word} tries to rename {word}'s asset {string} to {string}`, `Then the rename is refused as invalid` — red → green → commit
- [x] 2.13 asset-library: `When {word} deletes her asset {string}`, `When {word} tries to delete {word}'s asset {string}`, `When {word} restores her asset {string}`, `When {word} tries to restore her asset {string}`, `Then the restore is refused because the asset is gone for good` — red → green → commit
- [x] 2.14 asset-library: `Then her recently deleted assets list {string}` and `Then her recently deleted assets are empty` — red → green → commit
- [x] 2.15 asset-library: `Given {word} uploaded the sample file {string} and deleted it {int} days ago` (upload, delete, then backdate `deleted_at` directly) — red → green → commit
- [x] 2.16 asset-library: `When the asset clean-up runs` (the administrator calls the on-demand endpoint), `Then the bytes of {word}'s asset {string} are removed and its record remains`, `Then the bytes of {word}'s asset {string} are still stored` — red → green → commit
- [x] 2.17 asset-library: `Then no live asset of {word} remains` — red → green → commit

### 2c. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.18 web-client: an `AssetLibraryPage` page object in `acceptance-tests/support/pages/index.js` (open from the header, choose files, read the grid and the per-file results, rename, delete, switch to Recently deleted, restore)
- [x] 2.19 web-client: `When {word} opens her asset library from the header`, `Then the asset library is shown`, `When a visitor with no account navigates to the asset library` — red → green → commit
- [x] 2.20 web-client: `When {word} adds the sample file {string} to her library`, `When {word} adds the sample files {string} and {string} to her library together`, `When {word} adds a generated {string} file of {int} bytes named {string} to her library` — red → green → commit
- [x] 2.21 web-client: `Then the library shows {string} as a/an {string} with its size`, `Then the library shows {string} as a picture`, `Then the library offers a player for {string}`, `Then the library shows no assets` — red → green → commit
- [x] 2.22 web-client: `Then the library reports that {string} was refused because its file type is not allowed`, `... as larger than the 1 MB limit for images`, `... as an unsafe SVG` — red → green → commit
- [x] 2.23 web-client: `When {word} renames {string} to {string} in the library`, `When {word} deletes {string} in the library`, `When {word} opens Recently deleted in the library`, `Then Recently deleted shows {string}`, `When {word} restores {string} in the library` — red → green → commit
- [x] 2.24 web-client: `Given a script-carrying SVG was placed in {word}'s asset library bypassing the upload check` (rows inserted directly), `When {word} opens that asset directly in the browser`, `Then no script from the asset runs and it makes no request` — red → green → commit

### 2d. Implementation that turns the steps green (code zone)

- [x] 2.25 `packages/shared`: `AssetKind`, `AssetView`, `AssetList`, the three per-kind limits, the library total, the name limit, the retention period, and the error codes `ASSET_TYPE_NOT_ALLOWED`, `ASSET_TOO_LARGE`, `ASSET_SVG_REJECTED`, `ASSET_LIBRARY_FULL`, `ASSET_PURGED`
- [x] 2.26 `apps/api/prisma`: `Asset` and `AssetBlob` models, the `AssetKind` enum, and a migration creating `assets` and `asset_blobs` with the partial unique index on `(owner_id, sha256) WHERE purged_at IS NULL` (design decisions 1 and 6)
- [x] 2.27 `apps/api/src/assets`: the `AssetStorage` port and `PostgresAssetStorage`, including byte-range reads done in SQL (design decision 1)
- [x] 2.28 `apps/api/src/assets`: media-type detection from content (design decision 2), with unit-level coverage through the upload scenarios
- [x] 2.29 `apps/api/src/assets`: SVG validation with a streaming XML parser, refusing on the first violation with its reason (design decision 4)
- [x] 2.30 `apps/api/src/assets`: repository and service for upload in the fixed order of checks, list, rename, delete, restore, and the duplicate and restore-on-reupload rules (design decisions 3 and 6)
- [x] 2.31 `apps/api/src/assets`: controller with multipart upload, the content endpoint with range support and the response headers (design decision 5), and registration in the app module
- [x] 2.32 `apps/api/src/assets`: the clean-up service, its hourly timer, and the admin-only on-demand endpoint (design decision 6)
- [x] 2.33 `apps/api/src/users`: soft-delete an account's **Assets** in the same transaction as its **Notes**
- [x] 2.34 `apps/web/src/api/client.ts`: asset client functions, including multipart upload
- [x] 2.35 `apps/web/src/pages/AssetLibraryPage.tsx` and its route: upload, per-file results, usage total, grid with media elements, rename, delete, Recently deleted and restore (design decision 7)
- [x] 2.36 `apps/web/src/components/Layout.tsx`: treat `/library` as Private universe and add the "Library" entry inline and in the overflow menu (design decision 7)

## 3. Completion

- [x] 3.1 Type-check and build `packages/shared`, `apps/api`, and `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the library (empty, mixed kinds, refusals, Recently deleted) at 320 and 1280 pixel viewports in light and dark theme
- [ ] 3.4 Open a script-carrying SVG directly in Firefox and Safari by hand and note the result; the scenario covers Chromium only
  - Firefox (2026-12-23, by hand): an uploaded SVG opened directly at its content address shows as a static picture. Safari: not checked.
- [x] 3.5 Add **Asset** and **Asset Library** to `glossary/business.md`, and `Asset` and `AssetBlob` with their relationships to `docs/erd.svg`
- [x] 3.6 Run `openspec validate add-asset-library --type change` and `extract-gherkin` + `gherkin-lint` before archive
