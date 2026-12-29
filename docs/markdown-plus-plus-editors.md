needs# Reflection on Markdown++ editors

Date: 2026-12-29

This records a discussion about replacing the note editor with a "Markdown++"
WYSIWYG editor. It is a thinking record, not a decision: nothing has been chosen
or implemented.

## Origin of the idea

It started with a jotted note, "odoo-notebook wysiwyg-editor", in
`docs/follow-ups.md`. There is no Odoo product literally called "odoo-notebook";
it was read as the rich-text editor Odoo uses in its note-style apps (Notes/To-do
and Knowledge).

Traits of that editor worth borrowing:

- a `/` slash-command menu ("powerbox") for inserting blocks
- a floating toolbar on text selection rather than a fixed one
- Markdown-ish typing shortcuts: `#`, `-`, `1.` and `[]` at line start convert as
  you type
- first-class checklists
- real-time collaboration

It is built on `contenteditable`, stores HTML rather than Markdown, and is tied to
the Odoo framework. It cannot be dropped in here; only the experience can be
reproduced, using a React editor library.

## Current state of this repo

The editor is a plain textarea (`apps/web/src/pages/NoteEditorPage.tsx`,
`apps/web/src/components/ui/textarea.tsx`). Notes are stored as Markdown and
rendered with `react-markdown` and `remark-gfm`
(`apps/web/src/components/Markdown.tsx`).

## What we want

"Markdown++" means:

- all standard Markdown
- GFM
- checkboxes
- image, audio and video embedding
- formulas
- mermaid diagrams
- columns
- tables
- AI integration (my claude or gemini API)

## The key insight

Every serious candidate covers standard Markdown, GFM, checkboxes, images and tables. Markdown and GFM have no syntax for audio, video or columns, so whichever editor is picked, "Markdown++" means choosing an extension syntax for those three:

- **Raw HTML:** `<video>` and `<audio>` tags. The most portable.
- **Directives:** `:::columns` blocks via `remark-directive`.
- **MDX:** JSX-style tags. This is what Plate emits.

The reader side (`react-markdown` with `remark-gfm`) has to learn the same syntax,
so this syntax choice matters more than the editor choice.

## Candidates

| Editor                           | Audio / video                        | Columns                           | Markdown as storage                                               | Licence      |
| -------------------------------- | ------------------------------------ | --------------------------------- | ----------------------------------------------------------------- | ------------ |
| Plate (Slate-based, platejs.org) | built in (media plugin)              | built in (layout plugin)          | remark-based; non-standard blocks become MDX tags                 | MIT          |
| BlockNote (built on TipTap)      | built in                             | separate package, GPL-3.0 or paid | lossy export; native format is JSON                               | MPL-2.0 core |
| Milkdown (ProseMirror + remark)  | custom node                          | custom node                       | best: Markdown is its native model                                | MIT          |
| TipTap (ProseMirror)             | YouTube built in; audio/video custom | community or custom               | via a Markdown extension; custom nodes need their own serialisers | MIT core     |

## Leaning (not a decision)

Plate. It is the only candidate where audio, video and columns are all existing plugins under a permissive licence. Its Markdown plugin is built on remark, the same pipeline the renderer already uses, and its UI components areshadcn/ui-style, which looks like what `apps/web/src/components/ui` already is.

The runner-up is Milkdown, if a clean round trip of the stored Markdown matters more than out-of-the-box features. It would need three custom nodes (audio, video, columns) but keeps the stored text the most readable.

## Caveats and open questions

- The comparison was written from memory and not verified against current
  releases. Plugin names, licences and feature coverage must be checked before
  committing to anything.
- It was not checked whether the web app uses Tailwind, which Plate's UI kit
  expects.
- Open: which extension syntax for audio, video and columns (raw HTML,
  directives or MDX)?
- Open: does storage stay Markdown, or move to HTML/JSON?
- Open: how do the renderer and any sanitisation handle the new syntax, including
  on public note pages?

A sensible next step would be a small spike, then an OpenSpec change if it goes
ahead.
