# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Acceptance Suite | `glossary/technical.md` | Extended with browser scenarios verifying the sidebar Notes tab, filtering, paging, and selection persistence. |
| Category | `glossary/business.md` | Optional first sidebar tab when `FEATURES.categories` is enabled, alongside Tags and Notes. |
| Note | `glossary/business.md` | Published document listed in the sidebar Notes tab and opened at `/public/notes/:id`. |
| Note Type | `glossary/business.md` | Compact metadata shown alongside the updated date under each sidebar Note title. |
| Public Feed | `glossary/business.md` | Source of published Notes shown when no Tags are selected; navigating to `/` clears preserved Tag selection. |
| Sidebar Menu | `glossary/business.md` | Left push/overlay navigation panel gaining the Notes tab beside Tags. |
| Tag | `glossary/business.md` | Active tag filter driving which Notes appear in the sidebar Notes tab (AND semantics). |
| Tag Index | `glossary/business.md` | `/tags` route; clearing all tags from a Tag Page returns here and clears preserved selection. |
| Tag Page | `glossary/business.md` | `/tags/:name?with=...` route whose URL tag selection populates and syncs with the sidebar Notes tab. |
