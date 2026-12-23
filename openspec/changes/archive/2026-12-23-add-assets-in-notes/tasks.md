## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

### 2a. Preparation

- [x] 2.1 Create `adr/0013-derive-asset-read-access-from-the-notes-that-use-it.md` if the requester confirmed it, and set its entry in `adr.md` from proposed to created
- [x] 2.2 List every code path that changes a **Note**'s text, abstract, owner or liveness (service methods, administration endpoints, account deletion, seed) and note it here; design decision 1 depends on all of them calling the usage sync
  - Found: `NotesRepository.create`, `.update` (owner, collaborator and administrator edits, and every publication transition), `.transferOwnership`, `.softDelete`, and `UsersRepository.softDeleteWithNotes`. The first three rewrite the usage; the two deletions leave it, since every reader joins live notes only. The seed creates no notes.
- [x] 2.3 Add the sample picture `acceptance-tests/fixtures/assets/geotagged.jpg`: a small valid JPEG whose EXIF block carries a GPS latitude and longitude
- [x] 2.4 Add helpers in `acceptance-tests/support/`: build the image form for any user's **Asset**; change a note's text through the API; fetch an **Asset** or its description as a given user or as a visitor; `TRUNCATE` `note_assets` in the per-scenario reset

### 2b. API: `asset-library` capability (`acceptance-tests/step-definitions/asset-library.steps.js`)

- [x] 2.5 asset-library: `Given {word} owns a private note titled {string} embedding her/his asset {string}`, the `published` variant, and `Given {word} owns a published note titled {string} embedding {word}'s asset {string}` — red → green → commit
- [x] 2.6 asset-library: `When a visitor with no account fetches {word}'s asset {string}`, `When {word} fetches {word}'s asset {string}`, `Then the visitor receives exactly the bytes of the sample file {string} as {string}`, `Then {word} receives exactly the bytes of the sample file {string} as {string}`, `Then the response forbids scripts and type sniffing` — red → green → commit
- [x] 2.7 asset-library: `Then the visitor is told the asset does not exist` (replaces "told to sign in" for the unshared case) — red → green → commit
- [x] 2.8 asset-library: `When {word} changes the text of {string} to {string}` and `When {word} deletes her note {string}` (reuse existing note steps where the wording already matches) — red → green → commit
- [x] 2.9 asset-library: `When a visitor with no account asks for the description of {word}'s asset {string}`, `Then the description gives the kind {string} and the type {string}`, `Then the description does not contain {string}` — red → green → commit
- [x] 2.10 asset-library: `When {word} tries to delete her asset {string}` and `Then the deletion is refused because the asset is used in {string}` — red → green → commit
- [x] 2.11 asset-library: `Then her asset library reports {string} as used in {int} notes` — red → green → commit
- [x] 2.12 asset-library: `Then her asset library marks {string} as carrying a location` and `Then her asset library does not mark {string} as carrying a location` — red → green → commit

### 2c. API: `note-publication` capability (`acceptance-tests/step-definitions/note-publication.steps.js`)

- [x] 2.13 note-publication: `Then the request is refused because {string} carries a location` — red → green → commit
- [x] 2.14 note-publication: `When {word} changes the text of {string} to embed her asset {string}`, `When {word} tries to change the text of {string} to embed her asset {string}`, `Then the change is refused because {string} carries a location`, `Then {string} is still on the public feed` — red → green → commit
- [x] 2.15 note-publication: `When {word} creates a note titled {string} embedding her asset {string}` — red → green → commit

### 2d. Browser: `web-client` capability (`acceptance-tests/step-definitions/web-client.steps.js`)

- [x] 2.16 web-client: `Given {word} owns a published note titled {string} embedding {word}'s asset {string} with the label {string}` — red → green → commit
- [x] 2.17 web-client: `When {word} copies the embed code of {string} in the library` and `When {word} starts a new note and pastes the copied embed code as its text` (clipboard permission granted to the test browser) — red → green → commit
- [x] 2.18 web-client: `Then the library shows {string} as used in {int} note(s)` — red → green → commit
- [x] 2.19 web-client: `Then the library explains that {string} is used in {string}` — red → green → commit
- [x] 2.20 web-client: `Then the library marks {string} as carrying a location` and `Then the library does not mark {string} as carrying a location` — red → green → commit
- [x] 2.21 web-client: `When {word} requests publication of {string} from the editor`, `Then the editor explains that {string} carries a location`, `Then the note is shown as private` — red → green → commit
- [x] 2.22 web-client: `When {word} opens {string} from the moderation queue` — red → green → commit

### 2e. Implementation that turns the steps green (code zone)

- [x] 2.23 `packages/shared`: the embedded-**Asset** address pattern and an extraction function; the reduced description type; `usedInNotes` and `hasLocation` on the owner's view; error codes `ASSET_IN_USE` and `NOTE_ASSET_HAS_LOCATION`
- [x] 2.24 `apps/api/prisma`: `NoteAsset` model and `note_assets` table, nullable `assets.has_location`, one migration (design decisions 1 and 6)
- [x] 2.25 `apps/api/src/notes`: the usage sync, called from every path listed in task 2.2, in the same transaction as the change (design decision 1)
- [x] 2.26 `apps/api/src/auth`: the session-optional decorator and guard mode (design decision 3)
- [x] 2.27 `apps/api/src/assets`: `readable(asset, reader)` and its use by the description and content endpoints, the reduced description, unchanged headers (design decisions 2 and 4)
- [x] 2.28 `apps/api/src/assets`: refusal of deletion in use with the **Note** titles, and `usedInNotes` in the list (design decision 5)
- [x] 2.29 `apps/api/src/assets`: location detection for JPEG, PNG and WebP, stored on upload (design decision 6)
- [x] 2.30 `apps/api/src/notes` and publication: the location guard on **Publication Requests** and on saving pending or published **Notes** (design decision 7)
- [x] 2.31 `apps/api`: the idempotent start-up step filling `note_assets` and `has_location` for existing data, with a log line (design decisions 1 and 6)
- [x] 2.32 `apps/web/src/lib/note-media.ts`: use the shared pattern; `NoteMedia` accepts the reduced description and renews a session once for a signed-in user (design decisions 3 and 8)
- [x] 2.33 `apps/web/src/pages/AssetLibraryPage.tsx`: "Copy embed code", usage count, location mark, explanation of a refused deletion (design decision 8)
- [x] 2.34 `apps/web/src/pages/NoteEditorPage.tsx` and the note actions: explanation of a refused **Publication Request** (design decision 8)

## 3. Completion

- [x] 3.1 Type-check and build `packages/shared`, `apps/api`, and `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Negative control: with the readable check forced to "owner only", confirm the visitor scenarios fail; restore
- [x] 3.4 Visually check the library (usage count, location mark, refused deletion) and a published note with media as a visitor, at 320 and 1280 pixel viewports in light and dark theme
- [x] 3.5 Update `glossary/business.md` (**Asset**, **Asset Library**) and `docs/erd.svg` (`note_assets`, `has_location`)
- [x] 3.6 Development database, after migrating it: six example **Note Templates** named "Self-hosted image", "Linked image", "Self-hosted audio", "Linked audio", "Self-hosted video", "Linked video" on the Image, Audio and Video **Note Types**; rename "Simple Image" and "Simple Audio" into the set; the self-hosted video needs one short video uploaded by the requester; choose stable public files for the linked ones and check that each address answers
  - Done 2026-12-23. Self-hosted: `runningshoes.webp`, `num_9_jiu.mp3`, `sample-10s-360p.mp4`. Linked: a Wikimedia Commons PNG, and an MP3 and a WebM from the MDN examples; all three answered.
- [x] 3.7 Run `openspec validate add-assets-in-notes --type change` and `extract-gherkin` + `gherkin-lint` before archive
