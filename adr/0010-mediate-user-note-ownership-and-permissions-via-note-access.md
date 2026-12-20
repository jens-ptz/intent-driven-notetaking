# 0010 Mediate user-note ownership and permissions via NoteAccess

Status: accepted
Date: 2026-12-20

## Context

Previously, each `Note` carried a single direct foreign key `notes.owner_id -> users.id`, making ownership immutable and restricting all private read, edit, and delete operations to one user. Supporting shared readers, co-author collaborators, granular permission sets, and ownership transfers requires modeling the many-to-many access relationship between `User` and `Note` explicitly.

## Considered Options

- Keep `notes.owner_id` on `notes` and add a separate `note_collaborators` join table for non-owners only.
- Replace `notes.owner_id` with a unified `note_access` join table carrying a coarse role enum (`OWNER`, `COLLABORATOR`, `READER`).
- Replace `notes.owner_id` with a unified `note_access` join table carrying `is_owner: boolean` (enforced unique per note via a partial unique index) and a granular `rights: NoteRight[]` array (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`).

## Decision

Chosen option: replace `notes.owner_id` with a unified **`note_access` (`NoteAccess`)** table keyed by `(note_id, user_id)` with `is_owner: boolean` and `rights: NoteRight[]` (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`), enforced at most one owner per note via PostgreSQL partial unique index `CREATE UNIQUE INDEX note_access_one_owner_per_note ON note_access (note_id) WHERE is_owner = true`.

- Every existing `notes.owner_id` is backfilled into `note_access` (`is_owner = true`, all five rights) and `notes.owner_id` is dropped so `note_access` is the single source of truth.
- Creating a note atomically creates its creator's owner row.
- Transferring ownership atomically demotes the previous owner to collaborator (`READ`, `EDIT`, `DELETE`, `SHARE`, `is_owner = false`) and promotes the target live, non-banned user to `is_owner = true` with all five rights.
- Presets (`reader`, `collaborator`) are convenience inputs in the API while PostgreSQL stores the normalized `NoteRight[]` array, allowing custom subsets (such as `READ` + `EDIT` without `DELETE`) without future schema migrations.
- Publication (`request-publication`, `withdraw`) remains restricted to `is_owner = true` (plus `ADMIN` for withdraw). `Public Feed`, `Owner Page`, and account soft-delete cascades follow the `is_owner = true` relation.
- Keeping `notes.owner_id` alongside a separate collaborators table was rejected to prevent ownership drift between two sources of truth; a coarse role-only enum was rejected because it cannot represent granular non-preset permission subsets.

## Consequences

- Good, because one relation table governs ownership, reader access, collaborator access, and granular rights with zero dual-source-of-truth drift.
- Good, because the partial unique index guarantees single-owner integrity at the database level even under concurrent transfers.
- Good, because `NoteView` continues exposing `ownerId` and `ownerUserName` (plus `isOwner` and `myRights`), preserving full compatibility with existing API clients and the SPA.
- Bad, because `Public Feed`, `Owner Page`, and account-deletion queries traverse `note_access` instead of a direct column on `notes`, adding one indexed join.
- Bad, because authorization logic must enforce right-implication (`EDIT`/`DELETE`/`SHARE` imply `READ`), no privilege escalation, and owner-row protection across access-management endpoints.
