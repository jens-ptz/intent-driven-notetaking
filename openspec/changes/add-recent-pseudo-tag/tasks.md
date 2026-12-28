## 1. Acceptance Tests First (Red Phase)

- [ ] 1.1 Add API step definitions in `acceptance-tests/step-definitions/note-tagging.steps.js` for reserved `recent` tag refusal, recording views on read without re-moderating, newest-viewed-first ordering, the 20-note cap, per-user isolation, anonymous empty results, and combining `recent` with regular **Tags** and `favorite`, and verify the new API scenarios fail for the right reason.
- [ ] 1.2 Add browser page object helpers in `acceptance-tests/support/pages/index.js` and step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for the pinned `recent` sidebar entry below `favorite`, newest-viewed-first note ordering, combined `?tags=recent,...` filtering, and anonymous hiding, and verify the new web scenarios fail for the right reason.

## 2. Database Schema, Shared Types & Glossary

- [ ] 2.1 Add `NoteViewRecord` (`note_views`) model to `apps/api/prisma/schema.prisma`, create the SQL migration under `apps/api/prisma/migrations/`, and regenerate Prisma client.
- [ ] 2.2 Update `packages/shared/src/index.ts` to add `RECENT_PSEUDO_TAG = 'recent'`, `RECENT_NOTES_LIMIT = 20`, include `'recent'` in `RESERVED_TAG_NAMES`, add `isRecent?: boolean` and `lastViewedAt?: string | null` on `NoteView` and `PublicNoteView`, add `recentCount?: number` on `TagList`, and rebuild `@notes/shared`.
- [ ] 2.3 Add the **Recent** term to `glossary/business.md` (Code Zone).

## 3. API Implementation (`apps/api`)

- [ ] 3.1 Verify `apps/api/src/tags/tag-normalization.ts` refuses `recent` via `RESERVED_TAG_NAMES` with `InvalidTagError` (`400`).
- [ ] 3.2 Add `recordView`, `findRecentAccessibleViews`, and `findRecentPublicViews` (top 20 live rows ordered by `viewedAt DESC`) in `apps/api/src/notes/notes.repository.ts`, and record views on `NotesService.read` and `PublicationService.readPublic` (when signed in) without touching `notes.updated_at` or **Publication State**.
- [ ] 3.3 Update `NotesService.listAccessible`, `PublicationService.feed`, `NoteView` / `PublicNoteView` mappers, and `PublicTagsController` / `TagsService` to populate `isRecent`, `lastViewedAt`, and `recentCount` (`0..20`), filter by `recent` intersected with regular **Tags** and `favorite` (empty for anonymous), and sort newest-viewed first when `recent` is active.

## 4. Web Client Implementation (`apps/web`)

- [ ] 4.1 Update `apps/web/src/lib/tag-selection.ts` to define `RECENT_PSEUDO_TAG = 'recent'`, evaluate `recent` via `note.isRecent === true` in `filterNotesByTags`, and add a helper to sort `recent`-filtered notes by `lastViewedAt` descending.
- [ ] 4.2 Pin `recent` directly below `favorite` at the top of `apps/web/src/components/SidebarTagPanel.tsx` for signed-in users in both **Public** and **Private** universes (with count `0..20`, muted clock icon, hidden from anonymous visitors), without adding any `recent` badge to `TagList.tsx`.
- [ ] 4.3 Order `recent`-filtered lists newest-viewed first in `apps/web/src/pages/NoteListPage.tsx` and `apps/web/src/components/SidebarNotesPanel.tsx`, and invalidate `['my-notes']`, `['public-feed']`, and `['tags']` when a signed-in user loads `NoteDetailPage.tsx` or `PublicNotePage.tsx`.

## 5. Verification

- [ ] 5.1 Build `packages/shared`, `apps/api`, and `apps/web` cleanly, apply the migration to local `notes-db`, and run the full **Acceptance Suite** (`-p api` and `-p web` with `VITE_FEATURE_CATEGORIES=true`) until 100% green.
- [ ] 5.2 Run `openspec validate add-recent-pseudo-tag --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.
