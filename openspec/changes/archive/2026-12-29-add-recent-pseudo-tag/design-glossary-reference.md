# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Registered User | `glossary/business.md` | Signed-in actor whose note views are tracked in `note_views`. |
| Note | `glossary/business.md` | Document recorded on read and filtered by `recent`. |
| Tag | `glossary/business.md` | Regular shared labels that cannot be named `recent` and intersect with it. |
| Favorite | `glossary/business.md` | Companion pseudo-tag pinned above `recent` and combinable via `?tags=recent,favorite`. |
| Tag Normalization | `glossary/technical.md` | Refuses `recent` as a regular Tag name. |
| Publication State | `glossary/business.md` | Unchanged when a Note is viewed. |
| Account | `glossary/business.md` | Soft-deleted or banned Accounts are filtered out per ADR-0004. |
| Administrator | `glossary/business.md` | Explicitly out of scope for a global view-history screen. |
| Sidebar Menu | `glossary/business.md` | Hosts the pinned `recent` row below `favorite` for signed-in users. |
