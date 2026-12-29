## Why

The note editor in `apps/web` is currently a plain `<textarea>` (`NoteEditorPage.tsx`), which offers no rich-text ergonomics (slash-command block menu, floating formatting toolbar, live Markdown typing shortcuts, interactive checklists, tables, multi-column layouts, LaTeX formulas, or live Mermaid diagrams). Introducing a **Plate.js** v53 Markdown++ editor behind a clean, isolated `MarkdownEditor` component boundary lets us evaluate rich Markdown++ authoring in the browser while keeping the editor engine swappable in one line if we later adopt another editor.

## What Changes

- Define a library-agnostic `MarkdownEditor` component contract (`apps/web/src/components/editor/types.ts`, `MarkdownEditor.tsx`, and `PlainMarkdownEditor.tsx`) so `NoteEditorPage.tsx` contains zero Plate.js imports and swapping editors requires changing a single import.
- Install Plate.js v53 (`platejs`) and the Markdown++ plugin set in `apps/web`:
  - Standard Markdown, GFM, and native v53 typing input rules (`@platejs/basic-nodes`, `@platejs/markdown`, `@platejs/link`, `@platejs/code-block`)
  - Interactive checklists and lists (`@platejs/list`)
  - Tables (`@platejs/table`)
  - Multi-column layouts (`@platejs/layout`)
  - LaTeX formulas (`@platejs/math`, `remark-math`, `katex`)
  - Mermaid diagrams with live preview (`@platejs/code-drawing`, `mermaid`, round-tripping as fenced ```` ```mermaid ```` blocks)
  - Image, audio, video, and media embed blocks (`@platejs/media`, `@platejs/caption`, `@platejs/resizable`)
  - `/` slash-command menu and selection floating toolbar (`@platejs/slash-command`, `@platejs/combobox`, `@platejs/floating`)
  - AI plugin and provider-agnostic `onAiRequest` hook ready for Claude or Gemini (`@platejs/ai`)
- Open the note editor in **Rich (Plate)** mode by default with a `Rich (Plate) | Markdown` toggle in the editor bar so **Registered Users** can edit visually or switch to raw Markdown source at any time, keeping existing **Note** storage as Markdown, dirty-state protection, **Note Template** application, YouTube auto-fill, and the reader (`Markdown.tsx`, `ADR-0006`) untouched.

## Capabilities

### New Capabilities

<!-- None: this change extends the existing web-client capability. -->

### Modified Capabilities

- `web-client`: Add `Edit Rich Markdown` requirement covering the isolated **Rich (Plate)** editor default surface, `Rich (Plate) | Markdown` source toggle, `/` slash-command block menu, floating selection toolbar, Markdown++ block insertion (checklists, tables, columns, KaTeX formulas, Mermaid diagrams, media blocks), AI prompt bar hook, and clean Markdown round-trip persistence.

## Impact

- `apps/web/package.json` & `pnpm-lock.yaml`: Add Plate.js v53 packages, `remark-math`, `katex`, `@types/katex`, and `mermaid`.
- `apps/web/src/components/editor/`: New isolated editor directory (`types.ts`, `MarkdownEditor.tsx`, `PlainMarkdownEditor.tsx`, and `plate/` containing `plugins.ts`, `components.tsx`, `FloatingToolbar.tsx`, `PlateEditor.tsx`).
- `apps/web/src/pages/NoteEditorPage.tsx`: Replace raw `<Textarea>` body field with `<MarkdownEditor>` (zero Plate imports).
- `acceptance-tests/`: Update `NoteEditorPage` page-object helpers so existing editor scenarios work seamlessly with the Rich/Markdown surfaces, and add browser acceptance scenarios for `Edit Rich Markdown`.
- Reader-side rendering (`apps/web/src/components/Markdown.tsx`), `ADR-0006` sanitization, backend API, and database schema remain unchanged.
