# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Registered User | `glossary/business.md` | Actor who holds an Account and receives NoteAccess entries on Notes. |
| Note | `glossary/business.md` | Content record whose ownership and permissions are mediated by NoteAccess. |
| Owner | `glossary/business.md` | The single Registered User with `isOwner = true` and all five rights on a Note (now transferable). |
| Administrator | `glossary/business.md` | Privileged user who retains admin override rights (such as withdrawing published Notes). |
| Account | `glossary/business.md` | User identity whose ban/delete status governs eligibility for sharing, transfer, and cascade deletion. |
| Public Feed | `glossary/business.md` | Public listing governed by the current Owner's Account status. |
| Owner Page | `glossary/business.md` | Public page listing published Notes currently owned by a user name; updates on ownership transfer. |
| Acceptance Suite | `glossary/technical.md` | Single cucumber-js suite executing all API and browser scenarios. |
