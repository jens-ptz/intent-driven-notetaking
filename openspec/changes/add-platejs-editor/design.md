## Context

[NoteEditorPage.tsx](file:///home/jens/code/vibe-code/intent-driven-notetaking/apps/web/src/pages/NoteEditorPage.tsx) currently renders a plain `<Textarea>` for the body of a **Note**, while [Markdown.tsx](file:///home/jens/code/vibe-code/intent-driven-notetaking/apps/web/src/components/Markdown.tsx) renders stored Markdown via `react-markdown` + `remark-gfm` + `rehype-sanitize` (`ADR-0006`). To evaluate **Plate.js** v53 as a Markdown++ WYSIWYG editor (as outlined in `docs/markdown-plus-plus-editors.md`) without locking `NoteEditorPage.tsx` to Slate/Plate internals or altering reader-side sanitization, we isolate Plate behind a small, swappable `MarkdownEditor` boundary.

### Component Architecture (C4 Component — Web Client Editor Isolation)

Purpose: design of an isolated, swappable Markdown++ editor inside `apps/web`. Format: ASCII. Rigor: lightweight C4-inspired.

```text
+------------------------------------------------------------------------------+
| Container: Web Client (React SPA — apps/web)                                 |
|                                                                              |
|  +---------------------------+        MarkdownEditorProps                    |
|  | NoteEditorPage            |   (value, onChange, placeholder, onAiRequest) |
|  | pages/NoteEditorPage.tsx  +-----------------------+                       |
|  | - Zero Plate.js imports   |                       |                       |
|  +---------------------------+                       v                       |
|                                       +-------------------------------+      |
|                                       | MarkdownEditor (Swap Point)   |      |
|                                       | components/editor/            |      |
|                                       | MarkdownEditor.tsx            |      |
|                                       +-------+---------------+-------+      |
|                                               |               |              |
|                                 default impl  |               | fallback     |
|                                               v               v              |
|  +------------------------------------------------+  +--------------------+  |
|  | PlateEditor (Isolated Plate v53 Module)        |  | PlainMarkdownEditor|  |
|  | components/editor/plate/                       |  | (original Textarea)|  |
|  | - plugins.ts (BasicNodes, List, Link,          |  +--------------------+  |
|  |   CodeBlock, CodeDrawing/Mermaid, Math/KaTeX,  |                          |
|  |   Table, Layout/Columns, Media, Caption,       |  +--------------------+  |
|  |   Slash, AI/AIChat, Markdown+GFM+Math+MDX)     |  | Markdown Reader    |  |
|  | - components.tsx (shadcn/Tailwind renderers)   |  | Markdown.tsx       |  |
|  | - FloatingToolbar.tsx (selection formatting)   |  | (UNCHANGED,        |  |
|  | - Rich (Plate) <-> Markdown source switcher    |  |  ADR-0006 intact)  |  |
|  +------------------------------------------------+  +--------------------+  |
+------------------------------------------------------------------------------+
```

- **Boundary**: Every `platejs` and `@platejs/*` import lives strictly inside `apps/web/src/components/editor/plate/`. `NoteEditorPage.tsx` communicates solely through `MarkdownEditorProps` (`value: string`, `onChange: (markdown: string) => void`, optional `onAiRequest`).
- **One-line swap**: Switching to another editor (Milkdown, TipTap, or `PlainMarkdownEditor`) only changes the single import inside `MarkdownEditor.tsx`.
- **Reader untouched**: `Markdown.tsx` and `ADR-0006` (`rehype-sanitize`, no `rehype-raw`) remain completely untouched; reader-side extension syntax for formulas, Mermaid, columns, and media is intentionally deferred until after testing Plate's serialized Markdown.
- **Assumption**: `apps/web` uses React 18.3 + Tailwind v4 + shadcn/ui, which Plate v53 supports natively without peer dependency overrides.
- **Open questions**: Reader-side syntax for non-standard Markdown++ blocks (columns, audio/video) and backend proxy design for Claude/Gemini API keys are deferred to follow-up changes.

## Goals / Non-Goals

**Goals:**
- Isolate Plate.js v53 completely under `apps/web/src/components/editor/plate/` behind a library-agnostic `MarkdownEditorProps` contract.
- Install and wire the full Markdown++ plugin set: standard Markdown, GFM, interactive checklists, tables, 2/3-column layouts, KaTeX inline/block formulas, live Mermaid diagrams (round-tripped via fenced ```` ```mermaid ```` blocks), image/audio/video/embed blocks, `/` slash-command menu, selection floating toolbar, native v53 Markdown typing shortcuts (`inputRules`), and `@platejs/ai` + `onAiRequest` hook.
- Default to **Rich (Plate)** mode with a `Rich (Plate) | Markdown` toggle in the editor bar so authors can switch seamlessly between WYSIWYG and raw Markdown source.
- Preserve all existing editor workflows: saving, dirty-state leave guard, **Note Template** application, and YouTube preview label filling.

**Non-Goals:**
- Modifying `apps/web/src/components/Markdown.tsx` or revisiting `ADR-0006` sanitization.
- Implementing a backend AI proxy endpoint or storing Claude/Gemini API keys.
- Changing backend **Note** storage format away from plain Markdown text.

## Decisions

1. **Swappable `MarkdownEditor` facade (`components/editor/`)**
   - *Decision*: Expose `MarkdownEditorProps` (`value`, `onChange`, `id`, `ariaLabel`, `testId`, `placeholder`, `onAiRequest`) from `types.ts`, wrap the legacy `<Textarea>` in `PlainMarkdownEditor.tsx`, and keep all Plate code inside `plate/`.
   - *Rationale*: Lets us evaluate Plate on a branch and swap to Milkdown, TipTap, or back to `<Textarea>` without touching `NoteEditorPage.tsx`.

2. **Plate v53 native `inputRules` instead of deprecated `@platejs/autoformat`**
   - *Decision*: Register feature-owned `inputRules` (`HeadingRules`, `BlockquoteRules`, `HorizontalRuleRules`, `BoldRules`, `ItalicRules`, `StrikethroughRules`, `CodeRules`, `BulletedListRules`, `OrderedListRules`, `TaskListRules`, `CodeBlockRules`, `MathRules`) on each owning plugin.
   - *Rationale*: In Plate v53, `AutoformatPlugin` is deprecated and inert; feature-owned `inputRules` provide native Markdown-as-you-type shortcuts (`# `, `- `, `1. `, `[] `, `**`, `$$`, ` ``` `).

3. **Markdown sync with feedback-loop guard + Mermaid fenced-block round-trip**
   - *Decision*: Track `lastMarkdownRef` in `PlateEditor.tsx`. On external `value` updates (initial API load, picking a **Note Template**, or editing in **Markdown** source mode), deserialize via `editor.api.markdown.deserialize(value)` and call `editor.tf.setValue(nodes)` with a re-entry guard. On Plate edits, serialize via `editor.api.markdown.serialize()` and emit `onChange` only when changed. Add a custom `MarkdownPlugin` rule mapping `code_drawing` (`Mermaid`) ↔ standard ```` ```mermaid ```` fenced blocks.
   - *Rationale*: Prevents infinite deserialize/serialize loops, keeps **Note Templates** working automatically, and stores Mermaid diagrams as portable standard fenced code blocks instead of proprietary MDX tags.

4. **Rich (Plate) default surface with Rich / Markdown toggle**
   - *Decision*: Open the editor in **Rich (Plate)** by default, with a `Rich (Plate) | Markdown` toggle in the editor top bar (`data-testid="editor-surface-rich"` / `data-testid="editor-surface-source"`).
   - *Rationale*: Delivers the WYSIWYG experience immediately while giving power users and automated tests instant access to exact raw Markdown source (and preserving caret-based YouTube auto-fill in Markdown source mode).

5. **In-force ADR review**
   - Reviewed all in-force ADRs (`0001`, `0003`–`0014`; `0002` superseded by `0009`). Preserves `ADR-0001` (SPA boundary), `ADR-0006` (reader sanitization untouched), `ADR-0007` (**Acceptance Suite**), and `ADR-0008` (`<Verb> <Object>` requirement heading). No durable ADR is contradicted or required while evaluating Plate behind a swappable boundary.

## Risks / Trade-offs

- **Bundle size increase from Plate + Mermaid + KaTeX** -> *Mitigation*: Acceptable during spike evaluation; code-splitting (`React.lazy` on `PlateEditor`) can be added before production rollout if Plate is adopted permanently.
- **Existing browser acceptance tests using `.inputValue()` / `.fill()` on `editor-text`** -> *Mitigation*: Update `NoteEditorPage` page-object helpers in `acceptance-tests/support/pages/index.js` (`typeBody`, `bodyText`, plus `switchSurface('rich' | 'source')`) so existing markdown-exact tests switch to Markdown surface or read contenteditable cleanly without changing any existing Gherkin scenarios.
- **Non-standard blocks (columns, audio/video) rendered in `Markdown.tsx`** -> *Mitigation*: Explicitly out of scope here; `Markdown` source toggle lets users inspect exact Plate output before designing reader support.

## Migration Plan

No database or API migration required. Rolling back or swapping editors is a 1-line import change in `MarkdownEditor.tsx`.

## Open Questions

- Follow-up change after evaluation: decide reader-side extension syntax for columns and audio/video (raw HTML vs `remark-directive` vs MDX) and whether `ADR-0006` needs a companion or superseding ADR.
- Follow-up change: add a backend AI proxy endpoint (Claude / Gemini) wired into `MarkdownEditorProps.onAiRequest`.
