# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Registered User | `glossary/business.md` | Account holder granted rights on Notes via `note_access`. |
| Note | `glossary/business.md` | Entity whose ownership and access rights are stored in `note_access`. |
| Owner | `glossary/business.md` | Single Registered User with `is_owner = true` on a Note (enforced by partial unique index). |
| Administrator | `glossary/business.md` | Retains platform-wide moderation and withdraw override powers. |
| Public Feed | `glossary/business.md` | Queries live published Notes whose `is_owner = true` user is neither banned nor deleted. |
| Owner Page | `glossary/business.md` | Queries published Notes by the `is_owner = true` user's user name. |
| Acceptance Suite | `glossary/technical.md` | Truncates `note_access` between scenarios and verifies all access/transfer rules. |
