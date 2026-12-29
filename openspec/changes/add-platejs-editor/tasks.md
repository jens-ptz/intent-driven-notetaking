## 1. Acceptance Tests First (Red Phase)

- [ ] 1.1 Update `NoteEditorPage` helpers in `acceptance-tests/support/pages/index.js` (`switchSurface`, `activeSurface`, `insertMermaidDiagram`, `openSlashMenuAndChoose`, `openAiPromptBar`, `richEditor`, and Markdown-safe `typeBody` / `bodyText`) and add browser step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for the `Edit Rich Markdown` scenarios; confirm the new scenarios fail for the right reason before implementation.

## 2. Dependencies & Isolated Editor Boundary (`apps/web`)

- [ ] 2.1 Install Plate.js v53 (`platejs`, `@platejs/basic-nodes`, `@platejs/list`, `@platejs/link`, `@platejs/code-block`, `@platejs/code-drawing`, `@platejs/math`, `@platejs/table`, `@platejs/layout`, `@platejs/media`, `@platejs/caption`, `@platejs/resizable`, `@platejs/markdown`, `@platejs/autoformat`, `@platejs/slash-command`, `@platejs/combobox`, `@platejs/floating`, `@platejs/ai`), `remark-math`, `katex`, `@types/katex`, and `mermaid` in `apps/web`.
- [ ] 2.2 Create the swappable editor contract in `apps/web/src/components/editor/types.ts`, `PlainMarkdownEditor.tsx`, and `MarkdownEditor.tsx`, keeping zero Plate imports outside `apps/web/src/components/editor/plate/`.
- [ ] 2.3 Implement the isolated Plate.js v53 Markdown++ editor in `apps/web/src/components/editor/plate/` (`plugins.ts`, `components.tsx`, `FloatingToolbar.tsx`, `PlateEditor.tsx`) with default **Rich (Plate)** surface, `Rich (Plate) | Markdown` toggle, native v53 Markdown typing `inputRules`, `/` slash-command menu, selection floating toolbar, Mermaid ```` ```mermaid ```` round-trip, KaTeX equations, tables, multi-column layouts, media embeds, and inline AI prompt bar (`onAiRequest` hook).
- [ ] 2.4 Wire `<MarkdownEditor>` into `apps/web/src/pages/NoteEditorPage.tsx` (preserving dirty-state detection, **Note Templates**, and YouTube preview label filling) while leaving `apps/web/src/components/Markdown.tsx` and `ADR-0006` untouched.

## 3. Verification

- [ ] 3.1 Run `tsc --noEmit` and `vite build` in `apps/web` and verify zero TypeScript or bundling errors.
- [ ] 3.2 Run the `web` **Acceptance Suite** (`VITE_FEATURE_CATEGORIES=true`, `DB_PORT=5434`) to confirm all `Edit Rich Markdown` scenarios and existing editor scenarios pass with zero undefined or pending steps.
- [ ] 3.3 Run `openspec validate add-platejs-editor --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.
