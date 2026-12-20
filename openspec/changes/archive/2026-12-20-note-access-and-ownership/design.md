## Context

Currently, `Note.ownerId` in `apps/api/prisma/schema.prisma` directly references `User.id`, encoding a fixed 1:N ownership relation. Every authorization check in `NotesService`, `PublicationService`, `NotesRepository`, and `UsersRepository` compares `note.ownerId === userId`.

To support sharing private **Notes** with readers, collaborating with co-authors, and transferring ownership between **Registered Users**, the user-to-note relation must be mediated by an explicit `NoteAccess` entity carrying both ownership (`isOwner`) and granular rights (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`). This change delivers the complete data model, migration, shared contracts, API endpoints, and acceptance tests; web UI screens for managing access will follow in a separate change.

### Component & Data Architecture (C4 Component View — Lightweight ASCII)

```text
+-------------------------------------------------------------------------+
| apps/api (NestJS)                                                       |
|                                                                         |
|  +------------------------+      +------------------------------------+ |
|  | NotesController        |----->| NotesService / NoteAccessService   | |
|  |  GET/POST /notes       |      |  - requireRight(noteId, userId, R) | |
|  |  GET/PATCH/DEL /notes/ |      |  - requireOwner(noteId, userId)    | |
|  |    :id                 |      |  - grantOrUpdateAccess(...)        | |
|  |  GET/PUT/DEL /notes/   |      |  - revokeAccess(...)               | |
|  |    :id/access[/:user]  |      |  - transferOwnership(...)          | |
|  |  POST /notes/:id/      |      +-----------------+------------------+ |
|  |    transfer-ownership  |                        |                    |
|  +------------------------+                        v                    |
|                                  +------------------------------------+ |
|  +------------------------+      | NotesRepository + UsersRepository  | |
|  | PublicationController  |----->|  - publicNoteWhere() via owner     | |
|  |  request / withdraw    |      |    access row (isOwner = true)     | |
|  |  (owner-only)          |      |  - listAccessible(userId, access)  | |
|  +------------------------+      |  - softDeleteWithNotes(userId)     | |
|                                  +-----------------+------------------+ |
+----------------------------------------------------|--------------------+
                                                     v
+-------------------------------------------------------------------------+
| PostgreSQL                                                              |
|  +------+   1     N   +------------------------+   N     1   +------+  |
|  |users |<------------| note_access            |------------>|notes |  |
|  +------+             |  PK (note_id, user_id) |             +------+  |
|                       |  is_owner: boolean     |                       |
|                       |  rights: NoteRight[]   |                       |
|                       |  UNIQUE (note_id)      |                       |
|                       |   WHERE is_owner=true  |                       |
|                       +------------------------+                       |
+-------------------------------------------------------------------------+
```

- **Boundary**: All persistence and authorization rules live in `apps/api` and `packages/shared`; `apps/web` requires no code changes because `NoteView` retains `ownerId` and `ownerUserName` (computed from the single `isOwner = true` row).
- **Single source of truth**: Dropping `notes.owner_id` after migrating existing rows guarantees ownership can never drift between `notes` and `note_access`.
- **DB-enforced invariant**: Partial unique index `note_access_one_owner_per_note ON note_access (note_id) WHERE is_owner = true` ensures at most one **Owner** per **Note**, even under concurrent transfers.
- **Assumptions**: `GET /api/v1/notes/:id/access` is readable by any caller holding `READ`; non-owners may delete their own row to leave a shared **Note**; `request-publication` and `withdraw` remain **Owner-only** (plus **Administrator** for withdraw).

## Goals / Non-Goals

**Goals:**
- Replace `notes.owner_id` with a mediated `note_access` table (`isOwner: boolean`, `rights: NoteRight[]`) via a safe, data-preserving Prisma migration.
- Enforce permission-based checks (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`) across all **Note** endpoints while keeping anti-probing (`404` when caller has no access row at all; `403` when caller has `READ` without the required mutating right).
- Support `GET /notes` listing owned + shared **Notes** (`?access=owned|shared|all`, default `all`) with `isOwner` and `myRights` on `NoteView`.
- Provide `GET /notes/:id/access`, `PUT /notes/:id/access/:userName`, `DELETE /notes/:id/access/:userName`, and `POST /notes/:id/transfer-ownership`.
- Ensure **Public Feed**, **Owner Page**, and `softDeleteWithNotes` follow the `isOwner = true` **NoteAccess** relation.
- Grant `hans.admin` collaborator access on all live `philosophy`-tagged **Notes** in the dev database.

**Non-Goals:**
- Web UI for sharing, collaborator badges, or ownership transfer (deferred to a dedicated UI change).
- Group/team ACLs, invite emails, or link-based anonymous private sharing.

## Decisions

### 1. Data Model: `NoteRight` Enum + `NoteAccess` Join Table (Dropping `notes.owner_id`)

- **Decision**:
  ```prisma
  enum NoteRight {
    READ
    EDIT
    DELETE
    SHARE
    TRANSFER_OWNERSHIP
  }

  model NoteAccess {
    noteId    Int         @map("note_id")
    userId    Int         @map("user_id")
    isOwner   Boolean     @default(false) @map("is_owner")
    rights    NoteRight[]
    createdAt DateTime    @default(now()) @map("created_at")
    updatedAt DateTime    @updatedAt @map("updated_at")

    note Note @relation(fields: [noteId], references: [id], onDelete: Cascade)
    user User @relation(fields: [userId], references: [id], onDelete: Cascade)

    @@id([noteId, userId])
    @@index([userId, isOwner])
    @@map("note_access")
  }
  ```
  Plus partial unique index in migration SQL:
  ```sql
  CREATE UNIQUE INDEX "note_access_one_owner_per_note"
    ON "note_access" ("note_id")
    WHERE "is_owner" = true;
  ```
- **Migration steps** (single transactional SQL migration):
  1. Create `NoteRight` enum and `note_access` table + indexes (`note_access_user_id_is_owner_idx` and `note_access_one_owner_per_note`).
  2. Backfill every existing row of `notes` (live and soft-deleted alike, preserving historical owner info):
     `INSERT INTO note_access (note_id, user_id, is_owner, rights, created_at, updated_at) SELECT id, owner_id, true, ARRAY['READ','EDIT','DELETE','SHARE','TRANSFER_OWNERSHIP']::"NoteRight"[], created_at, updated_at FROM notes;`
  3. Drop `notes_owner_id_fkey`, `notes_owner_id_deleted_at_idx`, and column `notes.owner_id`.
- **Rationale**: Eliminates dual-source-of-truth drift between `notes.owner_id` and `note_access`, directly mirrors PostgreSQL's `Role[]` pattern already used on `User`, and supports both presets (`reader`, `collaborator`) and arbitrary granular combinations (`READ,EDIT` without `DELETE`, `READ,SHARE`, etc.).
- **Alternative considered**: Keeping `notes.owner_id` synced alongside `note_access`. Rejected because every transfer or seed path would have to keep two columns synchronized and any direct SQL edit could cause divergence.

### 2. Rights Presets, Implication Rules, and Authorization Error Semantics

- **Presets** (defined in `@notes/shared` and mirrored as constants):
  - `OWNER_RIGHTS = ['READ', 'EDIT', 'DELETE', 'SHARE', 'TRANSFER_OWNERSHIP']`
  - `COLLABORATOR_RIGHTS = ['READ', 'EDIT', 'DELETE', 'SHARE']`
  - `READER_RIGHTS = ['READ']`
- **Normalization & Validation on `PUT /notes/:id/access/:userName`**:
  - Request accepts `{ preset?: 'reader' | 'collaborator', rights?: NoteRight[] }` (at least one required; if both given, return `400`).
  - If `rights` is provided: must be non-empty, valid `NoteRight` values, MUST NOT contain `TRANSFER_OWNERSHIP` (`400`/`403`), and automatically includes `READ` (deduplicated in canonical order).
  - **No privilege escalation**: caller must hold `SHARE`, and every requested right must be contained in caller's own `rights` (`403` otherwise).
  - **Owner protection**: if target row has `isOwner = true` (or target is the note's owner), refuse with `403`.
  - **Target account check**: look up target user by `userName` where `deletedAt: null`. If missing -> `404`; if `bannedAt !== null` -> `409` (`TARGET_ACCOUNT_BANNED` / conflict).
- **Error status semantics (anti-probing preserved)**:
  - If the note does not exist, is soft-deleted, OR the caller has **no `NoteAccess` row** (not even `READ`) -> **`404 Not Found`** (identical to today's anti-probing rule!).
  - If the caller holds `READ` (so they already know the note exists) but lacks the required right (`EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`, or `isOwner` for publication) -> **`403 Forbidden`**.

### 3. Atomic Ownership Transfer (`POST /api/v1/notes/:id/transfer-ownership`)

- **Decision**: Execute in a single Prisma interactive transaction:
  1. Verify caller has `isOwner = true` and `TRANSFER_OWNERSHIP` on the live note (`404` if no access, `403` if non-owner).
  2. Resolve `targetUserName` among live accounts (`deletedAt: null` -> `404` if missing; `bannedAt !== null` -> `409` if banned). If target is already the owner -> `400` (`ALREADY_OWNER`).
  3. Update caller's `NoteAccess` row FIRST: set `isOwner = false`, `rights = COLLABORATOR_RIGHTS` (releasing the partial unique constraint slot on `(note_id) WHERE is_owner = true`).
  4. Upsert target user's `NoteAccess` row: set `isOwner = true`, `rights = OWNER_RIGHTS`.
- **Rationale**: Ordering step 3 before step 4 inside one transaction respects the `UNIQUE (note_id) WHERE is_owner = true` partial index without needing deferrable constraints, and guarantees atomicity (either both succeed or neither does).

### 4. View Shapes (`@notes/shared` & `note.view.ts`)

- `NoteWithRelations` includes `access: { include: { user: true } }`.
- Derive `ownerAccess = note.access.find((a) => a.isOwner)!` to populate existing `ownerId` and `ownerUserName` on both `NoteView` and `PublicNoteView`.
- Pass optional `viewerUserId?: number` into `toNoteView(note, viewerUserId)` to populate:
  - `isOwner: boolean` (`viewerAccess?.isOwner ?? false`)
  - `myRights: NoteRight[]` (`viewerAccess?.rights ?? []`)
  (For admin endpoints like `/admin/notes` or moderation queue where the admin may not hold a `NoteAccess` row, `isOwner` is `viewerAccess?.isOwner ?? false` and `myRights` is `viewerAccess?.rights ?? []`.)
- `NoteAccessView`: `{ userId: number; userName: string; isOwner: boolean; rights: NoteRight[] }` ordered with owner first, then `userName ASC`.

### 5. Public Feed, Owner Page, and Account Deletion

- `publicNoteWhere()` becomes:
  ```ts
  {
    deletedAt: null,
    publicationState: PublicationState.PUBLISHED,
    access: {
      some: {
        isOwner: true,
        user: { bannedAt: null, deletedAt: null },
      },
    },
  }
  ```
- `ownerUserName` filter on `listPublic()` matches `access: { some: { isOwner: true, user: { bannedAt: null, deletedAt: null, userName: options.ownerUserName } } }`.
- `UsersRepository.softDeleteWithNotes(id)` runs in a single transaction:
  1. Soft-delete every live `Note` where `access: { some: { userId: id, isOwner: true } }`.
  2. Delete non-owner `NoteAccess` rows where `{ userId: id, isOwner: false }` (leaving other owners' notes intact and removing the deleted collaborator from their access lists).
  3. Set `users.deletedAt = deletedAt`.

### 6. Dev Database Data Update (`hans.admin` Collaborator on Philosophy Notes)

- After running `prisma migrate deploy` on the local dev database (`localhost:5434`, database `notes`), run an idempotent SQL insert granting `hans.admin` collaborator rights (`is_owner = false`, `rights = ARRAY['READ','EDIT','DELETE','SHARE']::"NoteRight"[]`) on every live **Note** tagged `philosophy` where `hans.admin` is not already the owner (`ON CONFLICT (note_id, user_id) DO NOTHING`).

## Risks / Trade-offs

- **Slightly deeper Prisma join for `publicNoteWhere()`** -> Mitigation: Composite PK `(note_id, user_id)`, partial unique index on `(note_id) WHERE is_owner = true`, and index `(user_id, is_owner)` keep owner lookups index-only / O(log N).
- **Existing `apps/web` Private universe shows shared notes to collaborators immediately** -> Mitigation: Because `hans.admin` receives `COLLABORATOR_RIGHTS` (`READ, EDIT, DELETE, SHARE`), existing Edit and Delete actions in `apps/web` already work on those notes; full UI affordances (Read-only badges, Share dialog, Transfer dialog, Owned/Shared filter) will be added in the follow-up UI change.
- **Breaking schema drop of `notes.owner_id`** -> Mitigation: Single transactional migration backfills `note_access` from `notes.owner_id` before dropping the column; rollback SQL would reconstruct `owner_id` from `note_access WHERE is_owner = true`.

## Migration Plan

1. Apply Prisma migration (`20261220..._add_note_access`) via `pnpm migrate` against both test DB (automated in `acceptance-tests`) and local dev DB (`localhost:5434`).
2. Rebuild `@notes/shared` and `apps/api` (dev API server auto-rebuilds or restarts cleanly with regenerated Prisma client).
3. Run the idempotent SQL grant making `hans.admin` collaborator on all live `philosophy`-tagged notes in dev DB.

## Open Questions

None. This design introduces one durable architectural decision to be recorded as **ADR-0010** in the `adr` step (honouring all eight in-force ADRs `0001`, `0003`–`0009` without superseding any prior ADR).
