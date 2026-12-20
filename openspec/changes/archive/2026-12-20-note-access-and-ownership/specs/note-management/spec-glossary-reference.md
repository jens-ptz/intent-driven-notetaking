# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Registered User | `glossary/business.md` | Actor who creates Notes, receives NoteAccess rights, or receives transferred ownership. |
| Note | `glossary/business.md` | Content record governed by NoteAccess permissions. |
| Owner | `glossary/business.md` | The single user holding `isOwner = true` and all five rights on a Note, transferable via Transfer Ownership. |
| Tag | `glossary/business.md` | Editable by any user holding the `EDIT` right on a Note. |
| Category | `glossary/business.md` | Editable by any user holding the `EDIT` right on a Note. |
| Note Type | `glossary/business.md` | Fixed structural kind set at creation; immutable even by Owners or collaborators. |
| Administrator | `glossary/business.md` | Holds platform-wide moderation and override powers outside NoteAccess. |
| Soft Delete | `glossary/technical.md` | Removal semantic applied when an Owner or `DELETE`-permitted collaborator deletes a Note. |
| Public Feed | `glossary/business.md` | Loses a published Note when deleted by its Owner or a `DELETE`-permitted collaborator. |
| Account | `glossary/business.md` | Must be live and non-banned to receive shared access or transferred ownership. |
