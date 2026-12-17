# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Administrator | `glossary/business.md` | Actor managing Note Types and constrained by the usage lock. |
| Category | `glossary/business.md` | Existing taxonomy contrasted with Note Type cardinality and immutability rules. |
| Live Row | `glossary/technical.md` | Scope of the partial unique slug index on `note_types`. |
| Note | `glossary/business.md` | Core content entity carrying required `note_type_id` (`ON DELETE RESTRICT`). |
| Owner | `glossary/business.md` | Actor who can switch a Note's Note Type (re-moderating if published). |
| Public Feed | `glossary/business.md` | Anonymous feed exposing Note Types and supporting `?noteType=<slug>` filtering. |
| Publication State | `glossary/business.md` | Returns to `PENDING` when a published Note's Note Type changes (ADR-0005). |
| Soft Delete | `glossary/technical.md` | Removal semantic used for unused, non-default Note Types (ADR-0004). |
