Ordering follows `spec-as-source`: no implementation task exists on its own. Each task in section 2
takes one step definition (or one tightly parameterized family of them) from undefined to passing -
**fails for the right reason -> implement the smallest thing that satisfies it -> passes -> commit** -
so the production code arrives inside the step task that demands it.

Zone discipline: every `openspec/` edit is **specs-zone** work and is committed separately from
code-zone work. `tasks.md` itself is exempt and may be ticked from either zone. Before task 1.1, this
change's proposal artifacts must already be committed on `main`.

## 1. Preparation - `acceptance-tests/` already exists, so there is no first-time setup

- [x] 1.1 Confirm the starting point: `git status` is clean, the proposal is on `main`, and `pnpm test:acceptance` passes the 96 existing scenarios before anything changes
- [x] 1.2 Add the three business terms **Owner Page**, **Tag Page** and **Tag Index** to `glossary/business.md` with definition, use-when and avoid columns - commit
- [x] 1.3 Confirm the baseline for this change: a cucumber dry run lists the 25 new scenarios with their new steps undefined and no existing step ambiguous

## 2. Step definitions - each one: red -> green -> commit

### 2.1 note-publication - the per-Owner listing (API profile)

- [x] 2.1.1 note-publication: `a visitor with no account lists the published notes of <person>`, reusing `"X" is listed` / `"X" is not listed` against the returned page - red -> green -> commit. Brings `publicNoteWhere()` (design D1, correcting the stale "ADR-0008" comment) and `GET /public/owners/:userName/notes` (D2)
- [x] 2.1.2 note-publication: `the listing names its owner by user name` and `the listing reveals no other detail of the owner's account` - red -> green -> commit
- [x] 2.1.3 note-publication: `a visitor with no account tries to list the published notes of <person>` and `the visitor is told no such owner exists`, for the private-only and banned cases - red -> green -> commit. Brings the 404 derived from an empty result
- [x] 2.1.4 note-publication: `no account uses the user name "X"` and `a visitor with no account tries to list the published notes of the user name "X"` - red -> green -> commit. Verify the response body is identical to the one in 2.1.3

### 2.2 note-tagging - the Tag Index (API profile)

- [x] 2.2.1 note-tagging: `a visitor with no account reads the tag index` and `the tag index lists "X" before "Y"` - red -> green -> commit. Brings `GET /public/tags` built on `publicNoteWhere()` (D3)
- [x] 2.2.2 note-tagging: `<person> owns a private note tagged "X"` and `"X" is absent from the tag index` - red -> green -> commit
- [x] 2.2.3 note-tagging: `<person> owns a note tagged "X" that is pending publication` - red -> green -> commit
- [x] 2.2.4 note-tagging: `the tag "X" is attached to no note` - red -> green -> commit
- [x] 2.2.5 note-tagging: `<person> is banned and owns a published note tagged "X"` - red -> green -> commit
- [x] 2.2.6 note-tagging: `the visitor is shown no notes`, after the existing `a visitor browses the public feed filtered by the tag "X"` - red -> green -> commit. Expected to pass without production change (D4); if it does not, the feed filter leaks and is fixed here
- [x] 2.2.7 Remove the unspecified authenticated `GET /api/v1/tags` and `TagsController`, and point the web client's tag list call at `GET /public/tags` - API scenarios still pass - commit

### 2.3 web-client - the Owner Page (browser profile)

- [x] 2.3.1 web-client: `a visitor opens the owner page of <person>`, `the owner page shows "X"`, `the owner page shows neither "X" nor "Y"`, `the owner page does not show "X"` - red -> green -> commit. Brings the `/users/:userName` route, its page object, and the shared `PublicNoteList` component (D5)
- [x] 2.3.2 web-client: `a visitor opens "X" and follows the link to its owner` and `the owner page of <person> is shown` - red -> green -> commit. Brings the owner link on the public note page
- [x] 2.3.3 web-client: `a visitor follows the owner link of "X" in the public feed` - red -> green -> commit. Brings the owner link on feed entries, keeping the existing `feed-item` hooks
- [x] 2.3.4 web-client: `a visitor opens that note from the owner page of <person>` - red -> green -> commit
- [x] 2.3.5 web-client: `<person> opens the owner page of <person>` while signed in - red -> green -> commit
- [x] 2.3.6 web-client: `a visitor tries to open the owner page of <person>` and `the visitor is told the page does not exist` - red -> green -> commit

### 2.4 web-client - the Tag Page (browser profile)

- [x] 2.4.1 web-client: `<person> owns a published note titled "X" tagged "Y"` and `<person> owns a private note titled "X" tagged "Y"` - the shared fixture steps for 2.4 and 2.5 - red -> green -> commit
- [x] 2.4.2 web-client: `a visitor opens the tag page of "X"`, `the tag page shows "X" and "Y"`, `the tag page shows "X"`, `the tag page does not show "X"` - red -> green -> commit. Brings the `/tags/:name` route and its page object
- [x] 2.4.3 web-client: `a visitor opens "X" and follows its tag "Y"` and `the tag page of "X" is shown` - red -> green -> commit. Brings linked **Tags** on the public note page via `TagList`
- [x] 2.4.4 web-client: `a visitor follows the owner link of "X" on the tag page of "Y"` - red -> green -> commit
- [x] 2.4.5 web-client: `the tag page reports that no published note carries the tag` - red -> green -> commit

### 2.5 web-client - the Tag Index (browser profile)

- [x] 2.5.1 web-client: `a visitor with no account opens the tag index from the navigation`, `"X" is offered in the tag index`, `"X" is not offered in the tag index` - red -> green -> commit. Brings the public `/tags` route and moves its navigation entry out of the signed-in section
- [x] 2.5.2 web-client: `a visitor follows "X" in the tag index` - red -> green -> commit. Brings linked entries on the **Tag Index**

## 3. Completion

- [x] 3.1 Run the full suite: all 121 scenarios pass (96 existing, 25 new), zero pending or undefined steps, HTML report generated
- [x] 3.2 Run `pnpm typecheck` and `pnpm lint:specs`; the only lint findings allowed are the known ones from `add-requirement-group-terms`
- [x] 3.3 Update the README's "How the platform behaves" list with the three public pages - commit
- [x] 3.4 Run `openspec validate add-author-and-tag-pages --type change` before archive; it must pass. The `--strict` form fails for every change in this repository, archived ones included, because the validator expects `**WHEN**`/`**THEN**` bullets and these specs use fenced Gherkin - so under `--strict` only those format warnings are acceptable
