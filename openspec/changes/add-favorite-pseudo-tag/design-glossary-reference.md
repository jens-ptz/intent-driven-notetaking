# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Registered User | `glossary/business.md` | Actor who marks/unmarks personal favorites on readable Notes. |
| Note | `glossary/business.md` | Target entity of `note_favorites`, left unmodified when favorited. |
| Owner | `glossary/business.md` | Note owner whose liveness and Ban state govern public readability. |
| Collaborator | `glossary/business.md` | Non-owner with Note Access who can read and favorite shared Notes. |
| Tag | `glossary/business.md` | Shared global classification kept separate from the personal `favorite` pseudo-tag. |
| Public Feed | `glossary/business.md` | Published-Note surface supporting optional-session `isFavorite` and `tags=favorite`. |
| Moderation Queue | `glossary/business.md` | Pending-publication workflow intentionally bypassed by favoriting (ADR-0005). |
| Sidebar Menu | `glossary/business.md` | Navigation panel pinning `favorite` above regular Tags for signed-in users. |
| Tag Index | `glossary/business.md` | Anonymous public tag list that never exposes personal favorites to visitors. |
| Administrator | `glossary/business.md` | Privileged user inspecting all users' favorites at `/admin/favorites`. |
| Account | `glossary/business.md` | User account linked in `note_favorites`; soft-deleted accounts are excluded from live reads. |
| Note Access | `glossary/business.md` | Per-user permission relation checked alongside public visibility to decide favoritability. |
| Access Token Cookie | `glossary/technical.md` | Cookie inspected by `@OptionalSession()` on public note endpoints. |
| Tag Normalization | `glossary/technical.md` | Transform rejecting reserved name `favorite` on regular Tag writes. |
