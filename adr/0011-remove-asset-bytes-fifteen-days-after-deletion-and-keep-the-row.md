# 0011 Remove an asset's bytes fifteen days after deletion and keep its row

Status: accepted
Date: 2026-12-23

## Context

ADR-0004 makes soft delete the only removal semantic: a deleted row is marked with a timestamp and never removed, so every delete can be audited and undone by an operator. That is cheap for accounts, notes, categories, and note types, whose rows are small.

Assets are different in kind. An **Asset** is a media file of up to several megabytes kept in the database (ADR-0012). Applying ADR-0004 to its content as well as its row would mean storage only ever grows: a user who deletes a recording frees nothing. At the same time a mistaken delete of a file the user no longer has elsewhere should be recoverable for a while.

## Considered Options

- Keep ADR-0004 literally: mark the asset deleted and keep its bytes forever.
- Remove the row and its bytes immediately on delete.
- Remove the bytes immediately on delete and keep the row.
- Soft-delete the row, keep the bytes for a fixed grace period during which the owner can restore the asset, then remove the bytes for good while keeping the row.

## Decision

Chosen option: soft-delete the row, keep the bytes for **15 days**, then remove the bytes and keep the row.

- Deleting an asset sets its deletion timestamp, exactly as ADR-0004 prescribes. Nothing else happens at that moment.
- For 15 days from that timestamp the owner can restore the asset. Whether an asset is restorable is decided from the timestamp alone, never from whether the clean-up has run.
- A clean-up removes the stored bytes of every asset deleted more than 15 days ago and records when it did so. The asset's row, with its owner, name, kind, type, size, and content hash, is never removed.
- An asset whose bytes are gone cannot be restored. Uploading the same file again creates a new asset.

This narrows ADR-0004 without superseding it. ADR-0004 remains in force for every row on the platform, including the asset row. The exception is limited to bulky stored content that is separate from its row, and it is bounded by a fixed grace period.

Keeping bytes forever was rejected because the database would grow without limit and deleting would never reclaim space. Removing immediately, with or without the row, was rejected because a mistaken delete would be unrecoverable.

## Consequences

- Good, because deleting media eventually frees the space it used.
- Good, because a mistaken delete can be undone by the owner for 15 days without an operator.
- Good, because the row survives, so the audit trail ADR-0004 exists for (who had what, and when it was deleted) is intact.
- Bad, because the platform now has one place where data is destroyed on purpose, and a restore from the database after the grace period needs a backup taken before the clean-up ran.
- Bad, because a background clean-up exists and must keep working; if it stops, nothing breaks, but space is no longer reclaimed.
- Any future bulky content stored apart from its row (for example generated thumbnails) should follow this decision rather than invent its own retention rule.
