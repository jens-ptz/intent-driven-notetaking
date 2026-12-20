## Why

Right now, the relation between a **Registered User** and a **Note** is a direct, immutable `notes.owner_id` foreign key: only one user can ever read, edit, or delete a private **Note**, and ownership can never move. That blocks sharing private **Notes** with readers, collaborating with co-authors, and handing off ownership of a **Note** to another **Registered User**.

Mediating the **Registered User**–**Note** relation through an explicit `NoteAccess` table with ownership (`isOwner`) and granular permissions (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`) lays the clean data and API foundation for sharing, collaboration, and ownership transfer now, while leaving UI screens for a follow-up change.

## What Changes

**Replace direct `notes.owner_id` ownership with a mediated `NoteAccess` relation.**

- **BREAKING (schema):** Add a `NoteRight` PostgreSQL enum (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`) and a `note_access` (`NoteAccess`) join table keyed by `(note_id, user_id)` with `is_owner: boolean` and `rights: NoteRight[]`.
- Enforce **at most one owner per note** at the database level via a partial unique index `UNIQUE (note_id) WHERE is_owner = true`.
- Migrate every existing `notes.owner_id` row into `note_access` with `is_owner = true` and all five rights, then drop `notes.owner_id` so `note_access` is the single source of truth.
- On **Note** creation, insert the creator's `NoteAccess` row (`is_owner = true`, all five rights) atomically with the **Note**.

**Enforce permission-based access across Note endpoints and add access-management + ownership-transfer APIs.**

- **Existing Note endpoints (`GET /notes`, `GET /notes/:id`, `PATCH /notes/:id`, `DELETE /notes/:id`)**:
  - `GET /api/v1/notes` returns all live **Notes** where the caller holds `READ` (owned and shared), supports optional `?access=owned|shared|all` (default `all`), and adds `isOwner: boolean` and `myRights: NoteRight[]` to `NoteView` while keeping `ownerId` and `ownerUserName` (derived from the `is_owner = true` row) for backward compatibility with the existing SPA.
  - `GET /api/v1/notes/:id` requires `READ`; `PATCH /api/v1/notes/:id` requires `EDIT` (editing a `PUBLISHED` **Note** as a collaborator still returns it to `PENDING` per ADR-0005); `DELETE /api/v1/notes/:id` requires `DELETE`. Missing rights return `404` when the caller has no access at all (preserving anti-probing) or `403` when the caller holds `READ` without the required mutating right.
- **Publication (`POST /notes/:id/request-publication`, `POST /notes/:id/withdraw`)**:
  - Remains **Owner-only** (`is_owner = true`), plus **Administrator** for withdraw. A collaborator cannot request publication or withdraw another user's **Note**.
- **Access management endpoints**:
  - `GET /api/v1/notes/:id/access`: lists all `NoteAccess` entries (`userId`, `userName`, `isOwner`, `rights`) for any caller holding `READ`.
  - `PUT /api/v1/notes/:id/access/:userName`: grants or updates a live, non-banned **Registered User**'s rights via `{ preset?: 'reader' | 'collaborator', rights?: NoteRight[] }` (requires `SHARE`; `EDIT`/`DELETE`/`SHARE` implicitly include `READ`; caller cannot grant `TRANSFER_OWNERSHIP`, cannot grant rights they do not hold, and cannot modify the **Owner**'s row).
  - `DELETE /api/v1/notes/:id/access/:userName`: revokes a non-owner user's access (requires `SHARE`, OR the caller may remove their own non-owner row to leave a shared **Note**; cannot revoke the **Owner**).
- **Ownership transfer endpoint**:
  - `POST /api/v1/notes/:id/transfer-ownership` (`{ targetUserName }`): requires `TRANSFER_OWNERSHIP` / `is_owner = true`; refuses deleted or banned target **Accounts**; atomically promotes the target user to `is_owner = true` with all five rights and demotes the previous **Owner** to collaborator (`READ`, `EDIT`, `DELETE`, `SHARE`, `is_owner = false`).
- **Account deletion & Public Feed**:
  - Soft-deleting an **Account** soft-deletes **Notes** where that user has `is_owner = true`, and removes their non-owner `NoteAccess` rows without deleting other **Owners**' **Notes**.
  - **Public Feed** and **Owner Page** follow the current `is_owner = true` **Owner** (transferring ownership moves a published **Note** to the new **Owner**'s **Owner Page**).

**Dev database data update**

- After applying the migration and API changes, grant `hans.admin` collaborator access (`READ`, `EDIT`, `DELETE`, `SHARE`) on all live **Notes** tagged `philosophy` in the local dev database (`notes-db`).

**Not in this change**

- No web UI screens for sharing, managing collaborators, or transferring ownership (planned as a follow-up change; existing `apps/web` continues working seamlessly via unchanged `ownerId`/`ownerUserName`).
- No third "Friends / Shared" universe switch in the header yet.

## Capabilities

### New Capabilities

None. Extends the existing note management, publication, and account capabilities.

### Modified Capabilities

- `note-management`:
  - `Create Note` (modified): creator becomes initial **Owner** via `NoteAccess` with all five rights (no longer immutable).
  - `List Notes` (modified): returns owned and shared **Notes** (`READ` access) with optional `?access=owned|shared|all` and exposes `isOwner` and `myRights`.
  - `Update Note` (modified): permits any user holding `EDIT` (owner or collaborator); refuses `READ`-only users.
  - `Delete Note` (modified): permits any user holding `DELETE` (owner or collaborator); refuses users without `DELETE`.
  - `Manage Note Access` (added): specifies listing, granting/updating (`reader`/`collaborator` presets or granular rights with no privilege escalation and owner protection), revoking, and self-leaving `NoteAccess`.
  - `Transfer Ownership` (added): specifies atomic ownership transfer promoting the target user to **Owner** and demoting the former **Owner** to collaborator.
- `note-publication`:
  - `Request Publication` (modified): explicitly confirms collaborators cannot request publication (owner-only).
  - `Re-moderate Note` (modified): confirms a collaborator editing a published **Note** also returns it to `PENDING`.
  - `Read Owner Page` (modified): confirms ownership transfer moves a published **Note** to the new **Owner**'s **Owner Page**.
- `user-accounts`:
  - `Delete Own Account` (modified): clarifies that soft-deleting an **Account** soft-deletes only owned **Notes** while removing non-owner `NoteAccess` entries without deleting shared **Notes** owned by others.

## Impact

- **Shared package** (`packages/shared`): add `NoteRight`, `NoteAccessPreset`, `NoteAccessView`, `GrantNoteAccessRequest`, `TransferOwnershipRequest`, and extend `NoteView` with `isOwner: boolean` and `myRights: NoteRight[]`.
- **Database** (`apps/api/prisma`): add `NoteRight` enum and `NoteAccess` model, write data-preserving migration (backfill `note_access` from `notes.owner_id`, add partial unique index `note_access_one_owner_per_note`, drop `notes.owner_id`), and update `apps/api/prisma/seed.ts` if needed.
- **API** (`apps/api/src`): refactor `NotesRepository`, `NotesService`, `NotesController`, `note.view.ts`, `PublicationService`, and `UsersRepository` to resolve ownership and rights through `NoteAccess`; add access-management and transfer-ownership routes/DTOs.
- **Docs & ADRs**: record `adr/0010-mediate-user-note-ownership-and-permissions-via-note-access.md`, update `glossary/business.md` (`Owner`, `Note Access`, `Collaborator`), and update `docs/erd.svg` (optional/noted).
- **Acceptance Suite** (`acceptance-tests`): update `database.js` (`TRUNCATE` includes `note_access`), add API step definitions for access sharing, presets/granular rights, collaborator edit/delete/publication refusal, self-leave, ownership transfer, and account deletion of a collaborator.
