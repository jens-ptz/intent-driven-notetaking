# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Editorial Status | `glossary/business.md` | Five-state authoring maturity field (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, `DONE`) added to Note. |
| Note | `glossary/business.md` | Core content record carrying the new `editorialStatus` column. |
| Publication State | `glossary/business.md` | Moderation/visibility lifecycle kept independent of Editorial Status. |
| Publication Request | `glossary/business.md` | Explicitly non-gated by Editorial Status. |
| Public Feed | `glossary/business.md` | Anonymous feed from which Editorial Status is omitted. |
| Owner | `glossary/business.md` | Note owner who can read and update Editorial Status. |
| Collaborator | `glossary/business.md` | Shared co-author with `EDIT` right who can update Editorial Status. |
| Registered User | `glossary/business.md` | Authenticated user reading or filtering Notes by Editorial Status. |
| Note Access | `glossary/business.md` | Rights model (`READ`, `EDIT`) governing who can view and change Editorial Status (`ADR-0010`). |
| Acceptance Suite | `glossary/technical.md` | Single cucumber-js suite running API and web scenarios (`ADR-0007`). |
