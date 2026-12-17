# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Account | `glossary/business.md` | Existing entity preserved during migration and seed. |
| Registered User | `glossary/business.md` | Actor who selects existing Categories in the editor and filters their notes. |
| Administrator | `glossary/business.md` | Sole actor with access to `/admin/categories` CRUD endpoints and screen. |
| Note | `glossary/business.md` | Content record linked to 0..n Categories via `note_categories`. |
| Owner | `glossary/business.md` | Actor whose Note edits trigger re-moderation when Categories change. |
| Tag | `glossary/business.md` | Contrasted with Category; existing `tags` and `note_tags` tables are untouched. |
| Publication State | `glossary/business.md` | Returns to pending on Note Category edit; unaffected by admin Category rename or delete. |
| Public Feed | `glossary/business.md` | Visibility rule shared via `publicNoteWhere()` with the Category Page. |
| Category | `glossary/business.md` | New term, added during apply: admin-curated classification modeled in `categories`. |
| Category Index | `glossary/business.md` | New term, added during apply: public `/categories` page and `GET /public/categories`. |
| Category Page | `glossary/business.md` | New term, added during apply: public `/categories/:slug` page and `GET /public/categories/:slug/notes`. |
| Soft Delete | `glossary/technical.md` | Removal semantic for `categories` via `deleted_at` (ADR-0004). |
| Live Row | `glossary/technical.md` | Row with `deleted_at IS NULL`; slug uniqueness and default reads are scoped to Live Rows. |
| Access Token Cookie | `glossary/technical.md` | Existing authentication mechanism honored by ADR-0002. |
| Auth Guard | `glossary/technical.md` | Existing per-request account check honored by ADR-0003. |
| Tag Normalization | `glossary/technical.md` | Contrasted with Category Slug derivation. |
| Category Slug | `glossary/technical.md` | New term, added during apply: normalized slug derived from Category name with live-row uniqueness. |
| Acceptance Suite | `glossary/technical.md` | Executes the new API and browser scenarios (ADR-0007). |
| Group Term | `glossary/technical.md` | Verb-first requirement heading prefix honored per ADR-0008. |
