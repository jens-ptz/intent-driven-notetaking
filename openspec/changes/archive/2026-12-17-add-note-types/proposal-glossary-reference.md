# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Acceptance Suite | `glossary/technical.md` | Executable specification suite extended with API and browser scenarios for Note Types. |
| Account | `glossary/business.md` | Confirms existing user accounts are preserved by the additive migration. |
| Administrator | `glossary/business.md` | Actor permitted to create, edit, and soft-delete unused Note Types. |
| Category | `glossary/business.md` | Existing admin-curated model whose slug and soft-delete patterns Note Type mirrors. |
| Code Zone | `glossary/technical.md` | Notes that glossary and ERD edits happen during apply. |
| Live Row | `glossary/technical.md` | Scope of the partial unique slug index on `note_types` (`deleted_at IS NULL`). |
| Note | `glossary/business.md` | Core content entity carrying a mandatory Note Type (defaulting to `standard`). |
| Owner | `glossary/business.md` | Actor who can assign or switch their Note's Note Type. |
| Public Feed | `glossary/business.md` | Anonymous feed exposing each Note's Note Type and supporting type filtering. |
| Publication State | `glossary/business.md` | Returns to pending when a published Note's Note Type changes. |
| Soft Delete | `glossary/technical.md` | Removal semantic used when deleting unused, non-default Note Types (ADR-0004). |
| Tag | `glossary/business.md` | Existing Note metadata preserved by the migration. |
