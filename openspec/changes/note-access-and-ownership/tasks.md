## 1. Acceptance Suite step definitions (acceptance-test-first)

- [ ] 1.1 Update `acceptance-tests/support/database.js` (`truncateAll`) to include `note_access` once the table exists.
- [ ] 1.2 Add API step definitions in `acceptance-tests/step-definitions/notes.steps.js` (and `note-publication.steps.js` / `user-accounts.steps.js` if needed) covering:
  - Granting `reader` / `collaborator` presets and explicit granular rights (`READ,EDIT`, `READ,SHARE`).
  - Listing notes with `?access=owned|shared|all`, verifying `isOwner` and `myRights`.
  - Collaborator editing and deleting shared notes, and refusal for insufficient rights.
  - Listing access (`GET /notes/:id/access`), revoking access, self-leaving, owner protection, and no-privilege-escalation checks.
  - Ownership transfer (`POST /notes/:id/transfer-ownership`), collaborator demotion, refusal for non-owners and banned accounts, and **Owner Page** movement.
  - Collaborator publication request refusal, collaborator edit re-moderation, and collaborator account deletion leaving the owner's note intact.

## 2. Shared types, Prisma schema, and migration

- [ ] 2.1 Extend `packages/shared/src/index.ts` with `NoteRight`, `NoteAccessPreset`, `NoteAccessView`, `GrantNoteAccessRequest`, `TransferOwnershipRequest`, right preset constants (`OWNER_RIGHTS`, `COLLABORATOR_RIGHTS`, `READER_RIGHTS`), and add `isOwner: boolean` + `myRights: NoteRight[]` to `NoteView`; rebuild `@notes/shared`.
- [ ] 2.2 Update `apps/api/prisma/schema.prisma` to add enum `NoteRight` and model `NoteAccess` (`note_access`), replace `Note.ownerId` / `User.notes` with `Note.access` / `User.noteAccess`, and generate/author the data-preserving SQL migration (create enum & `note_access`, add partial unique index `note_access_one_owner_per_note`, backfill every existing `notes.owner_id` row as owner with all 5 rights, drop `notes.owner_id`).
- [ ] 2.3 Regenerate Prisma client (`prisma generate`) and update `apps/api/prisma/seed.ts` if it references `ownerId`.

## 3. API authorization, access management, and ownership transfer (`apps/api`)

- [ ] 3.1 Update `apps/api/src/notes/notes.repository.ts` and `apps/api/src/notes/note.view.ts` to resolve ownership and viewer rights through `note_access`, update `publicNoteWhere()` and `listPublic()` owner filtering, update `create()` to insert the creator's owner `NoteAccess` row atomically, add `listAccessible(userId, options)` supporting `access=owned|shared|all`, and add repository methods for listing/upserting/deleting `NoteAccess` and atomically transferring ownership.
- [ ] 3.2 Update `apps/api/src/notes/notes.service.ts`, `apps/api/src/notes/dto.ts`, and `apps/api/src/notes/notes.controller.ts` to enforce `READ`/`EDIT`/`DELETE`/`SHARE`/`TRANSFER_OWNERSHIP` (preserving `404` anti-probing for no access vs. `403` for missing right), expose `GET /notes/:id/access`, `PUT /notes/:id/access/:userName`, `DELETE /notes/:id/access/:userName`, and `POST /notes/:id/transfer-ownership`, and pass `viewerUserId` to `toNoteView`.
- [ ] 3.3 Update `apps/api/src/publication/publication.service.ts` (`request` and `withdraw` strictly checking `isOwner === true`, plus admin for withdraw) and `apps/api/src/users/users.repository.ts` (`softDeleteWithNotes` soft-deleting only owned notes and deleting non-owner `note_access` rows in one transaction).
- [ ] 3.4 Update `glossary/business.md` (`Owner` transferable definition, plus `Note Access` and `Collaborator` terms) and update `docs/erd.svg` if desired.

## 4. Verification, dev DB migration, and philosophy collaborator grant

- [ ] 4.1 Type-check and build `packages/shared`, `apps/api`, and `apps/web`.
- [ ] 4.2 Run the full API and browser **Acceptance Suite** (`DB_PORT=5434`, `-p api` and `VITE_FEATURE_CATEGORIES=true -p web`) and confirm every scenario passes with zero pending/undefined steps.
- [ ] 4.3 Apply the Prisma migration to the local dev database (`localhost:5434`), restart/verify the dev API server, and grant `hans.admin` collaborator access (`READ`, `EDIT`, `DELETE`, `SHARE`) on all live **Notes** tagged `philosophy` in `notes-db`.
- [ ] 4.4 Run `openspec validate note-access-and-ownership --type change` and confirm Gherkin extraction + `gherkin-lint` pass with 0 errors.
