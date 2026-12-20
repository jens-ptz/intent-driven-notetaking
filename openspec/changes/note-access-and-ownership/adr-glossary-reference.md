# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Note | `glossary/business.md` | Entity whose ownership and permissions are mediated by `note_access` (ADR-0010). |
| Owner | `glossary/business.md` | Single Registered User with `is_owner = true` on a Note, exclusive to publication requests. |
| Soft Delete | `glossary/technical.md` | Removal semantic preserved for Notes deleted by Owners or `DELETE`-permitted collaborators. |
| Acceptance Suite | `glossary/technical.md` | Single cucumber-js suite executing all access and ownership transfer scenarios. |
| Group Term | `glossary/technical.md` | Naming convention followed by `Manage Note Access` and `Transfer Ownership`. |
