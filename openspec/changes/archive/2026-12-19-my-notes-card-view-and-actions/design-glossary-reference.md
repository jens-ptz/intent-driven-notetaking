# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Category | `glossary/business.md` | Gated behind `FEATURES.categories` on `NoteDetailPage` and forwarded in `categoryIds` when duplicating. |
| Category Page | `glossary/business.md` | Public listing sharing `PublicNoteList` (thin wrapper around `NoteCardList`). |
| Note | `glossary/business.md` | Displayed in `NoteCardList`, read in `NoteDetailPage`, and copied via `POST /api/v1/notes`. |
| Note Type | `glossary/business.md` | Filterable via `?noteType=<slug>` on `NoteListPage` and shown as a badge on cards and detail pages. |
| Owner | `glossary/business.md` | Authenticated user reading and managing their own **Note** via `NoteListPage` and `NoteDetailPage`. |
| Owner Page | `glossary/business.md` | Public listing sharing `PublicNoteList` and linked from author names inside public cards. |
| Public Feed | `glossary/business.md` | Anonymous listing whose `NoteType` dropdown pattern and `PublicNoteList` layout are shared with **My notes**. |
| Publication State | `glossary/business.md` | Controls visibility of `Request publication` (`PRIVATE`) and `Withdraw` (`PUBLISHED`) in `NoteActionsMenu`. |
| Tag | `glossary/business.md` | Rendered on the left of card footers and copied by name when duplicating a **Note**. |
| Tag Page | `glossary/business.md` | Public listing sharing `PublicNoteList` and linked from **Tag** chips inside cards. |
