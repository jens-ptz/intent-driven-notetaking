# Follow-ups

Findings from `/opsx:verify` on `add-notetaking-platform` that were deliberately
deferred rather than fixed before archive. Each is small and self-contained; pick
one up as its own OpenSpec change.

## 1. Design D2 overstates the Origin check

**Where:** `openspec/changes/archive/*-add-notetaking-platform/design.md`, decision D2, and
`apps/api/src/common/origin.guard.ts:28`.

**Gap:** the design says mutating requests "must carry an `Origin` matching the
configured web origin, or be refused". The guard also allows a _missing_ Origin,
so non-browser clients (curl, the acceptance suite's HTTP world) can call the API.

**Why the code is right and the text is wrong:** CSRF is browser-borne, and
browsers always send `Origin` on cross-site non-GET requests. A client that sends
no Origin is not a browser and carries no ambient cookie to abuse. Tightening the
guard would break every non-browser client for no security gain.

**Fix:** amend the wording to "…must carry either no `Origin` or one matching
the configured web origin". Specs-zone edit, its own commit. If the project
later wants to forbid non-browser clients, that is a new decision (a new ADR
superseding nothing yet, since ADR-0002 only names the mechanism).

## 2. Moderation queue order can drift under edits

**Where:** `apps/api/src/notes/notes.repository.ts` (`listPending`, `orderBy: { updatedAt: 'asc' }`)
and `apps/api/prisma/schema.prisma` (`Note`).

**Gap:** the spec says "oldest request first". The queue orders by `updatedAt`,
which also moves when an owner edits a _pending_ note, sending it to the back of
the queue. No current scenario edits mid-queue, so the suite is green.

**Fix:**

1. Add `requestedAt DateTime? @map("requested_at")` to `Note` with a migration.
2. Set it in `PublicationService.request` on the `PRIVATE → PENDING` transition;
   clear it on approve/reject/withdraw.
3. Order `listPending` by `requestedAt asc`.
4. Pin it with a scenario in `platform-administration`: request A, request B,
   edit A while pending → A is still listed before B.

## 3. Nav bar and notes toolbar overflow a 320px viewport

Found while applying `note-card-min-width` (archived 2026-12-21), not during the
`add-notetaking-platform` verify. Deliberately left out of that change.

**Where:**

- `apps/web/src/components/Layout.tsx`: the right-hand group of the top
  navigation bar (theme toggle, Sign in, Register).
- `apps/web/src/pages/PublicFeedPage.tsx` and `apps/web/src/pages/NoteListPage.tsx`:
  the toolbar row holding the **Note Type** filter and the List / Cards switcher.

**Gap:** at a 320×800 viewport the landing page scrolls horizontally (document
width 374px). The Register link ends at 345px, and the toolbar row is 336px wide
and set not to shrink (`shrink-0`), so it starts 13px left of the page and ends
past its right edge. Note cards themselves fit (288px). No scenario covers page
width at 320px, so the suite is green.

**Fix:**

1. Let the navigation bar's right-hand group fit 320px (for example a tighter
   gap, or collapsing Sign in / Register on the narrowest screens).
2. Let the toolbar row shrink or wrap instead of holding its full width.
3. Pin it with a `web-client` scenario asserting the page does not scroll
   horizontally at 320px, on the **Public Feed** and on the signed-in note list.
   The step `a visitor opens the landing page on a {int} pixel wide viewport`
   already exists.

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true`: port 5433 is
taken by another project on this machine, and the Category scenarios need the
flag.

## Also noted (suggestions, not gaps)

- The `tag` filter on note lists does not normalize its input, so `?tag=Rust
Lang` will not match `rust-lang`. Run the value through `normalizeTag`
  (`apps/api/src/tags/tag-normalization.ts`), treating invalid input as an empty
  result.
- The archived design's "Migration Plan" names `pnpm --filter api prisma migrate
deploy`; the real commands are `pnpm migrate` and `pnpm seed`.

## jpe notes

- add a AddNote (+) for users, that allow to add a new note. it is round and it hovers over the lover part of the note list. when the user clicks she navigates to the note creation page.
- when the user selects a note type, he can select between zero and more templates, that the admin can create. A template is just a markdown (optional with html) text, that is injected by default into the note. All text is replaced with fakes like AuthorName, First point
