# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Acceptance Suite | `glossary/technical.md` | Test database suite kept isolated from local dev sample abstracts. |
| Account | `glossary/business.md` | Existing table unaffected by the additive `notes.abstract` migration. |
| Category | `glossary/business.md` | Reference model whose optional `description` normalization pattern is mirrored for `abstract`. |
| Note | `glossary/business.md` | Entity gaining the nullable `abstract` column and 140-character limit. |
| Owner | `glossary/business.md` | Actor subject to ADR-0005 re-moderation when editing a published Note's abstract. |
| Public Feed | `glossary/business.md` | Anonymous listing where published Notes expose `abstract` and page 1 holds the 20 sampled Notes. |
| Publication State | `glossary/business.md` | Transitions back to `PENDING` when a published Note's abstract changes. |
| Tag | `glossary/business.md` | Existing table unaffected by the additive migration. |
