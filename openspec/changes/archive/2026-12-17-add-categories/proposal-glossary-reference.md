# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Account | `glossary/business.md` | Referenced by platform-foundation removal and identity rules alongside Category. |
| Registered User | `glossary/business.md` | Actor who selects from existing Categories on Notes but cannot create or edit them. |
| Administrator | `glossary/business.md` | Sole actor permitted to create, edit and soft-delete Categories. |
| Note | `glossary/business.md` | Content record that carries 0..n live Categories alongside 0..n Tags. |
| Owner | `glossary/business.md` | The Registered User updating Categories on their own Note. |
| Tag | `glossary/business.md` | Free-text classification contrasted with admin-curated Categories. |
| Public Feed | `glossary/business.md` | Visibility rule inherited by Category Pages and filterable by Category. |
| Seed Administrator | `glossary/business.md` | Existing idempotent seed alongside which philosophy Categories are initialized. |
| Category | `glossary/business.md` | New term, added during apply: admin-curated domain label with name, slug and optional description. |
| Category Index | `glossary/business.md` | New term, added during apply: public list of all live Categories. |
| Category Page | `glossary/business.md` | New term, added during apply: public page listing published Notes under one live Category. |
| Soft Delete | `glossary/technical.md` | Removal semantic applied when an Administrator deletes a Category. |
| Live Row | `glossary/technical.md` | Row with null deletion timestamp; Category Slug uniqueness and all default reads are scoped to Live Rows. |
| Category Slug | `glossary/technical.md` | New term, added during apply: normalized lowercase-hyphenated identifier derived from a Category's name. |
| Code Zone | `glossary/technical.md` | Why glossary edits are applied during implementation rather than in this specs-zone proposal. |
| Acceptance Suite | `glossary/technical.md` | Where the new API and browser scenarios are executed. |
