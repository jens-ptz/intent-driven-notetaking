## 1. Acceptance Tests First (Red Phase)

- [ ] 1.1 Add API step definitions in `acceptance-tests/step-definitions/note-tagging.steps.js` and `acceptance-tests/step-definitions/platform-administration.steps.js` for reserved `favorite` tag refusal, `PUT`/`DELETE /notes/:id/favorite`, `isFavorite` assertions, combined `favorite` + regular **Tag** filtering across private and public feeds, and `GET /admin/favorites` (plus `403`/`401` guards), and verify the new API scenarios fail for the right reason.
- [ ] 1.2 Add browser page object helpers in `acceptance-tests/support/pages/index.js` and step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for heart toggle buttons, pinned `favorite` sidebar entry, combined `?tags=favorite,...` filtering, anonymous hiding, and the `/admin/favorites` screen, and verify the new web scenarios fail for the right reason.

## 2. Database Schema, Shared Types & Glossary

- [ ] 2.1 Add `NoteFavorite` (`note_favorites`) model to `apps/api/prisma/schema.prisma`, create the SQL migration under `apps/api/prisma/migrations/`, and regenerate Prisma client.
- [ ] 2.2 Update `packages/shared/src/index.ts` to add `FAVORITE_PSEUDO_TAG = 'favorite'`, `isFavorite?: boolean` on `NoteView` and `PublicNoteView`, `favoriteCount?: number` on `TagList`, `FavoriteStatusView`, `AdminFavoriteView`, and `AdminFavoriteList`, and rebuild `@notes/shared`.
- [ ] 2.3 Add the **Favorite** term to `glossary/business.md` (Code Zone).

## 3. API Implementation (`apps/api`)

- [ ] 3.1 Reserve `favorite` in `apps/api/src/tags/tag-normalization.ts` so regular **Tag** writes refuse `favorite` with `InvalidTagError` (`400`).
- [ ] 3.2 Add `PUT /notes/:id/favorite` and `DELETE /notes/:id/favorite` in `apps/api/src/notes/` checking live readability (`NoteAccess` or published live **Note** with live, unbanned **Owner**) without altering `notes.updated_at` or **Publication State**.
- [ ] 3.3 Update `apps/api/src/publication/public.controller.ts` and `apps/api/src/tags/public-tags.controller.ts` to use `@OptionalSession()` + `@Reader()`, populate `isFavorite` on `NoteView` and `PublicNoteView`, return `favoriteCount` for signed-in readers on `GET /public/tags`, and support `favorite` in `tag` / `tags` filters on `GET /notes` and `GET /public/notes` (returning empty for anonymous `favorite` queries).
- [ ] 3.4 Add `GET /admin/favorites` (optional `userName` filter, excluding deleted **Accounts** and **Notes**, guarded by `@Roles(Role.ADMIN)`) in `apps/api/src/admin/`.

## 4. Web Client Implementation (`apps/web`)

- [ ] 4.1 Add API client methods (`favoriteNote`, `unfavoriteNote`, `adminFavorites`) in `apps/web/src/api/client.ts` and update `filterNotesByTags` in `apps/web/src/lib/tag-selection.ts` to evaluate `favorite` against `note.isFavorite`.
- [ ] 4.2 Create `FavoriteHeartButton` (`apps/web/src/components/FavoriteHeartButton.tsx`) displaying an outline heart when unfavorited and a filled red heart when favorited (toggling immediately without navigating), and integrate it into `NoteCardList.tsx`, `PublicNoteList.tsx`, `NoteListPage.tsx`, `PublicNotePage.tsx`, and `NoteDetailPage.tsx` for signed-in **Registered Users** only.
- [ ] 4.3 Pin the `favorite` pseudo-tag at the top of `SidebarTagPanel.tsx` for signed-in users in both **Public** and **Private** universes (showing the user's universe-scoped favorite count and combining cleanly with regular **Tags** via `?tags=favorite,...`), while keeping it hidden from anonymous visitors.
- [ ] 4.4 Add **Admin → Favorites** (`apps/web/src/pages/admin/FavoritesPage.tsx`, route `/admin/favorites` in `App.tsx`, and `Favorites` nav link in `Layout.tsx`) displaying all users' live favorites with user filtering.

## 5. Verification

- [ ] 5.1 Build `packages/shared`, `apps/api`, and `apps/web` cleanly, apply the migration to local `notes-db`, and run the full **Acceptance Suite** (`-p api` and `-p web` with `VITE_FEATURE_CATEGORIES=true`) until 100% green.
- [ ] 5.2 Run `openspec validate add-favorite-pseudo-tag --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.
