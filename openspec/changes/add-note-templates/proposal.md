## Why

Every **Note** starts from an empty body, whatever its **Note Type**. A **Note Type** such as Person, Quote, or Concept implies a recurring structure (who, when, key points, sources), and today each **Owner** rebuilds it by hand, each a little differently. **Administrators** already curate the **Note Types**; they have no way to give a type its usual skeleton.

## What Changes

**A new concept: the Note Template**

- A **Note Template** belongs to one **Note Type** and consists of a name and a markdown body. Its body is ordinary markdown holding placeholder text for the author to overwrite ("AuthorName", "First point", ...). A **Note Type** has zero or more **Note Templates**.
- A template body may contain the marker `{{content}}` to say where text the author has already written belongs.

**Administrators manage templates per Note Type**

- On the note types administration screen, each **Note Type** shows its **Note Templates** and lets an **Administrator** add, edit, and delete them, and set the position that orders them. A template added without a position goes to the end.
- Templates stay manageable when the **Note Type** is locked by usage, and on the default `standard` type. A template is only copied into a **Note** when the note is written, so changing or deleting one never alters existing **Notes**.
- Deleting a **Note Type** also removes its **Note Templates**.

**Authors apply a template when creating a Note**

- In the new-note editor, when the chosen **Note Type** has templates, a "Template" dropdown appears beside it, listing them plus "No template". "No template" is the default; nothing is inserted until the author picks one.
- Picking a template writes it into the note body. Text already in the body is placed at the template's `{{content}}` marker, or, when the template has no marker, appended after it.
- Switching to another template, or back to "No template", starts again from the author's own text as long as she has not edited the inserted template; once she has edited it, what is in the body counts as her text.
- Changing the **Note Type** resets the choice to "No template" and lists the new type's templates.
- The title and abstract are never touched.

**Decisions taken with the requester**

- Templates remain manageable on locked and default **Note Types**.
- The author picks at most one template, and none is applied by default.
- Existing body text goes into the template's content place when it has one, otherwise it is appended.
- Templates are markdown only. HTML typed into a template is copied like any other text and, as in every **Note**, is not rendered (ADR-0006 stays as it is).

**Assumptions recorded**

- "All text is replaced with fakes" is read as: the administrator writes the placeholder text into the template by hand. There is no variable substitution.
- The template picker is offered only while creating a **Note**, because the **Note Type** is fixed after the first save. A saved **Note** keeps no link to the template it started from.
- Template name: 1–64 characters, unique within its **Note Type** among **Live Rows**. Body: 1–10,000 characters. An integer `sortOrder` orders a type's templates.
- Reading a type's templates requires a session; anonymous visitors have no use for them.

**Not in this change**

- Rendering raw HTML in **Notes** or templates.
- Applying a template to an already saved **Note**, or re-applying after an edit of the template.
- Per-user or per-**Owner** templates; variables or computed placeholders; a default template per type.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `note-types`:
  - `Manage Note Templates` (added): an **Administrator** creates, edits, and deletes the **Note Templates** of any live **Note Type**, including locked and default ones; a regular **Registered User** cannot.
  - `Read Note Templates` (added): a signed-in **Registered User** lists a **Note Type**'s live **Note Templates** in order.
- `web-client`:
  - `Manage Note Templates` (added): the note types administration screen lists each **Note Type**'s templates and lets an **Administrator** add, edit, and delete them.
  - `Apply Note Template` (added): the new-note editor offers the chosen **Note Type**'s templates and writes the picked one into the body, placing existing text at the content marker or after the template.

## Impact

- **Database**: a new `note_type_templates` table (one migration), soft-deleted like every other record.
- **API** (`apps/api`): template endpoints under the existing note-types module, for administrators (create, edit, delete, list) and for signed-in users (list). Creating or editing a **Note** is unchanged: the editor sends the resulting text as it always has.
- **Shared** (`packages/shared`): template view and request types, length limits, and one error code for a duplicate name.
- **Web client** (`apps/web`): the note types administration page, the note editor, and the API client.
- **Acceptance Suite** (`acceptance-tests`): new API and browser step definitions.
- **Docs and glossary**: add **Note Template** to `glossary/business.md` and to `docs/erd.svg`; remove the corresponding line under "jpe notes" in `docs/follow-ups.md`.
