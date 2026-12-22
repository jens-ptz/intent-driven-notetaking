## Context

**Note Types today.** `note_types` rows are curated by **Administrators** through `apps/api/src/note-types` (`admin/note-types` for management, `public/note-types` for the anonymous list). A type is locked against edit and delete once any **Note** references it, and the default `standard` type is always locked (`NOTE_TYPE_IN_USE`). Removal is a soft delete, with uniqueness scoped to **Live Rows** (ADR-0004).

**Editor today.** `NoteEditorPage.tsx` loads the type list (`['note-types']`), shows a type dropdown only for a new **Note**, and sends `noteTypeId` and `text` on save. The type is fixed after the first save. The body is plain markdown, rendered with sanitization and never as raw HTML (ADR-0006). Since the previous change the editor also tracks unsaved changes and guards navigation.

**Admin screen today.** `admin/NoteTypesPage.tsx` is one table of types with inline create and edit forms, a locked/unlocked badge, and edit/delete actions on unlocked rows.

### Container and component view (lightweight C4-inspired, ASCII)

```text
                  Administrator                Registered User (author)
                        |                               |
                        v                               v
+-----------------------------------------------------------------------+
| Web client (React SPA, apps/web)                                      |
|  admin/NoteTypesPage                    NoteEditorPage (new note)     |
|   templates panel per type  <-- new      template picker  <-- new     |
|   add / edit / delete                    compose(template, own text)  |
+---------|----------------------------------------|--------------------+
          | JSON over HTTP (session cookie)        |
          v                                        v
+-----------------------------------------------------------------------+
| API (NestJS, apps/api)   note-types module                            |
|  admin/note-types/:id/templates   (ADMIN)      <-- new                |
|     GET list, POST create, PATCH :tid, DELETE :tid                    |
|  note-types/:id/templates         (any session) <-- new               |
|     GET list                                                          |
|  NoteTemplatesService / repository             <-- new                |
|  notes module: unchanged (receives the composed text as `text`)       |
+-------------------------------|---------------------------------------+
                                v
+-----------------------------------------------------------------------+
| PostgreSQL                                                            |
|  note_types (1) ---- (0..n) note_type_templates   <-- new table       |
|  notes: unchanged, no reference to a template                         |
+-----------------------------------------------------------------------+
```

- A **Note Template** is reference data hanging off a **Note Type**; **Notes** never point at one.
- Applying a template happens entirely in the browser; the API sees only the resulting note text.
- Assumption: no other client creates **Notes**, so composing in the web client is sufficient.

## Goals / Non-Goals

**Goals:**

- **Administrators** can give any live **Note Type** zero or more named markdown templates, whether or not the type is locked.
- Authors can start a new **Note** from one of the chosen type's templates without losing text already typed.
- Existing **Notes** are never altered by template changes.

**Non-Goals:**

- Raw HTML rendering in **Notes** or templates (ADR-0006 unchanged).
- Variables, computed placeholders, or a default template.
- Applying templates to saved **Notes**, or recording which template a **Note** came from.

## Decisions

### 1. Templates are their own table, outside the Note Type lock

- **Decision**: New table `note_type_templates` (`id`, `note_type_id` FK, `name`, `body`, `sort_order`, `deleted_at`, `created_at`, `updated_at`) with a partial unique index on `(note_type_id, name) WHERE deleted_at IS NULL`. Template writes never consult the type's lock; they only require the **Note Type** to be a **Live Row**.
- **Rationale**: The lock exists because a type's name and slug appear on existing **Notes**. A template is copied by value at authoring time, so nothing existing depends on it. Tying templates to the lock would make them unusable on every type people actually use, the built-in ones included.
- **Alternatives considered**:
  - *A JSON column of templates on `note_types`*: no migration of rows later, but edits would go through the locked type's update path and per-template uniqueness, ordering, and soft delete would all be hand-rolled.
  - *A single `template` text column per type*: cannot express "zero or more".

### 2. Soft delete, and cascade from the Note Type in the service

- **Decision**: Deleting a template sets `deleted_at`. Soft-deleting a **Note Type** soft-deletes its live templates in the same transaction. Every read filters on `deleted_at IS NULL` for both the template and its type.
- **Rationale**: ADR-0004 makes soft delete the only removal semantic and scopes uniqueness to **Live Rows**; a deleted template's name becomes reusable within its type.
- **Alternative considered**: leave templates of a deleted type in place and rely on the type filter. Simpler, but it leaves live-looking rows under a dead parent.

### 3. Separate endpoints for managing and for reading

- **Decision**:
  - `GET|POST /admin/note-types/:id/templates`, `PATCH|DELETE /admin/note-types/:id/templates/:templateId`, guarded by the admin **Role** like the existing controller. `AdminNoteTypeView` gains `templateCount`.
  - `GET /note-types/:id/templates` for any signed-in **Registered User**, returning `{ items: [{ id, name, body, sortOrder }] }` ordered by `sortOrder`, then name.
  - Validation: name trimmed, 1–64 chars; body 1–10,000 chars, stored byte-for-byte; a duplicate live name in the type answers `409` with the new code `NOTE_TEMPLATE_TAKEN`; an unknown or deleted type or template answers `404`.
- **Rationale**: Mirrors how note types are already split between an admin and a read surface. Bodies are fetched per type only when the editor needs them, so the anonymous `public/note-types` list keeps its size and shape.
- **Alternatives considered**:
  - *Embed templates in `public/note-types`*: one request fewer, but every anonymous feed load would carry all template bodies.
  - *Anonymous read endpoint*: templates are not secret, but nobody without a session can create a **Note**, so there is no reader to serve.

### 4. Composition is a pure function in the web client

- **Decision**: A pure helper `composeTemplate(templateBody, ownText)` in `apps/web/src/lib/`:
  - If the body contains `{{content}}`: the first occurrence is replaced by `ownText`; any further occurrences are removed.
  - Otherwise: the template alone when `ownText` is blank, else the template, a blank line, then `ownText`.
  - Nothing else in the template is interpreted.
- **Rationale**: The requester wants existing text placed "into the content part of the template, otherwise appended". One literal marker is the smallest way for an **Administrator** to mark that place, and a pure function is trivially unit-testable. The API stays unaware of templates on the write path.
- **Alternatives considered**:
  - *Compose on the server at note creation* (send `templateId`): keeps one implementation if other clients appear, but the author could not see or edit the result before saving.
  - *Always replace the body, asking first*: rejected by the requester.
  - *A richer placeholder syntax*: nothing asks for variables.

### 5. The editor remembers the author's own text while a template is untouched

- **Decision**: The editor keeps two values next to the body: the text the author had before the last application (`ownText`) and the exact body that application produced (`appliedText`). When a template or "No template" is picked, the author's text is taken to be `ownText` if the body still equals `appliedText`, and the current body otherwise. Picking a template writes `composeTemplate(template.body, thatText)`; picking "No template" writes `thatText` back. Changing the **Note Type** behaves like picking "No template" and reloads the picker.
- **Rationale**: Without this, switching from one template to another would wrap the first template inside the second. With it, trying templates in turn is free of residue, while any edit by the author is respected as hers from then on.
- **Alternative considered**: treat whatever is in the body as the author's text every time. One rule, but browsing templates would stack them.

### 6. Picker shown only for a new Note whose type has templates

- **Decision**: The editor queries `['note-templates', noteTypeId]` for the selected type on a new **Note** and renders the "Template" dropdown (`data-testid="editor-template-select"`) only when the list is non-empty, defaulting to "No template".
- **Rationale**: The type is fixed after the first save, and the request ties templates to choosing the type. An always-present empty dropdown would be noise for the many types without templates.
- **Alternative considered**: offer the picker on saved **Notes** too. Out of scope; it raises the question of composing into long existing text.

### 7. Templates are managed in an expandable panel per type row

- **Decision**: Each row of the note types table gets a "Templates (n)" toggle that expands a panel under the row: the type's templates with name, position, and a body preview, edit and delete actions, and a form (name, optional position, body textarea) to add one. The toggle and panel are available on every row, locked or not. Position is the template's `sortOrder`; when the add form's position is left empty, the panel sends one more than the highest position in the list, so new templates go to the end rather than sorting alphabetically among equal positions. (Added after verify, which found the API's ordering had no control in the browser.)
- **Rationale**: Templates only make sense in the context of their type, and the screen already works with inline forms. A separate page would need its own navigation entry for a small amount of content.
- **Alternative considered**: a dedicated `/admin/note-types/:id/templates` page. More room for long bodies; can follow if panels prove cramped.

## Risks / Trade-offs

- [An **Administrator** edits a template while an author has the editor open] -> The author keeps what she already picked; the list refreshes on the next type selection. No **Note** is affected either way.
- [HTML typed into a template shows as inert text in the note] -> Intended (ADR-0006); the admin form states that templates are markdown.
- [`{{content}}` typed by an author in her own text is not special] -> The marker is interpreted only in template bodies at application time.
- [A long template body in an inline panel] -> The body field is a resizable textarea; the 10,000-character limit bounds it.
- [Applying a template makes a new note "dirty"] -> Correct: it is unsaved text, and the leave guard then protects it.

## Migration Plan

1. Ship the migration creating `note_type_templates`; it adds a table and touches no existing rows.
2. Deploy API and web client together.
3. Rollback: revert the commits and drop the table; no existing data depends on it.

## Open Questions

None. No in-force ADR needs revisiting; ADR-0006 was considered for the "optional HTML" request and deliberately left as it is.
