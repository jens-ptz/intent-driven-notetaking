# 0012 Store media bytes in PostgreSQL behind a storage port

Status: accepted
Date: 2026-12-23

## Context

The platform gains an **Asset Library**: images, audio, and video that users upload and, in a later change, use in notes. Until now everything the platform stores is text in PostgreSQL, the only stateful service, and one database dump is a complete backup.

The files are small by decision: at most 1 MB for an image, 2 MB for audio, and 5 MB for video, with larger media hosted elsewhere and linked. The platform currently runs on one machine for one person. Media bytes have to live somewhere, and that choice shapes the migration, the backup procedure, how delete and restore stay consistent, and how hard a later move would be.

## Considered Options

- A local folder on the API host, with metadata in PostgreSQL.
- An S3-compatible object store (MinIO or a hosted equivalent), with metadata in PostgreSQL.
- PostgreSQL large objects.
- A PostgreSQL table of bytes, separate from the metadata table, reached only through a storage interface.

## Decision

Chosen option: a PostgreSQL table of bytes behind a storage port.

- Asset metadata and asset bytes live in two tables. Queries that list or describe assets never touch the bytes table.
- All code reaches bytes through one interface offering store, read (optionally a byte range), and remove. The PostgreSQL implementation is the only adapter today.
- Another backend (a folder, an object store) is added by writing another adapter and copying the bytes across; nothing outside the adapter changes.

A local folder was rejected because a backup would become two things that must be taken together, and a failure between writing a file and writing its row leaves them disagreeing. An object store was rejected for now because it is a second stateful service to run, secure, and back up, and nothing in a library of files under 5 MB on one machine needs it. Large objects were rejected because they are not removed with the row that references them and add their own clean-up, for a streaming benefit that does not matter at these sizes.

## Consequences

- Good, because one database dump remains a complete backup of the platform.
- Good, because storing, deleting, restoring, and cleaning up an asset are single transactions; bytes and metadata cannot drift apart.
- Good, because no new service is introduced.
- Bad, because the database grows with the libraries, and dumps and restores get larger and slower. This is bounded per user by the library total.
- Bad, because serving a file passes through the API and the database rather than straight from a file system or a CDN; acceptable at these sizes and this scale.
- This decision should be revisited if the per-file limits rise substantially, if the platform runs as several API instances behind shared storage, or if database size becomes an operational burden. The storage port exists so that revisiting it is an adapter and a data copy, not a redesign.
