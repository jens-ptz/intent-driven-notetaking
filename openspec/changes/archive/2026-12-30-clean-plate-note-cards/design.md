## Context

With Plate.js v53 active in the **Note** editor (`apps/web/src/components/editor/plate/`), `@platejs/markdown` serializes rich blocks into Markdown plus lightweight MDX/HTML tags:
- Media blocks (`mediaRules`): `<audio src="..." />`, `<video src="..." />`, `<media_embed src="..." />`, `<file src="..." />` (images use standard `![alt](url)`, though raw `<img src="..." />` can also occur).
- Multi-column layouts (`columnRules`): `<column_group><column width="50%">...</column></column_group>`.
- Tables (`tableRules` + GFM): pipe-delimited rows (`| a | b |`, `| --- | --- |`) plus inline HTML inside cells (`<br/>`, `<ul>`, `<ol>`, `<li>`, `<input type="checkbox" ... />`).
- Inline marks & expressions (`defaultRules`, `fontRules`): `<u>`, `<mark>`, `<sub>`, `<sup>`, `<kbd>`, `<span style="...">`, `<callout>`, `<date>`, `<toc>`, `<comment>`, `<suggestion>`, `<!-- ... -->`, and `\u200B` empty-line placeholders.
- Diagrams & math: ```` ```mermaid ```` fenced blocks and `$$ ... $$` / `$ ... $` KaTeX expressions.

Currently, [NoteCardList.tsx](file:///home/jens/code/vibe-code/intent-driven-notetaking/apps/web/src/components/NoteCardList.tsx) feeds each **Note** through two pure client utilities:
1. [note-summary.ts](file:///home/jens/code/vibe-code/intent-driven-notetaking/apps/web/src/lib/note-summary.ts) (`toPlainTextSnippet`): strips basic Markdown syntax only, leaving HTML/MDX tags, table pipes, checkbox inputs, Mermaid syntax, and math delimiters visible on cards.
2. [note-media.ts](file:///home/jens/code/vibe-code/intent-driven-notetaking/apps/web/src/lib/note-media.ts) (`cardVisualCandidates`, `embeddedYouTubeIds`): matches only Markdown `![alt](url)` image forms, so Plate `<video>`, `<audio>`, `<media_embed>`, and `<img>` embeds are ignored on cards.

Meanwhile, backend **Asset** access tracking (`packages/shared/src/index.ts` `extractEmbeddedAssetIds`) already matches `/api/v1/assets/<uuid>/content` anywhere in **Note** text (`ADR-0013`), so Plate `<video>` / `<audio>` **Asset** URLs already receive proper read permissions without API changes.

### Component Architecture (C4 Component — Web Client Note Card Preview Pipeline)

Purpose: design of the card snippet cleaner and unified card media extractor inside `apps/web`. Format: ASCII. Rigor: lightweight C4-inspired.

```text
+------------------------------------------------------------------------------+
| Container: Web Client (React SPA — apps/web)                                 |
|                                                                              |
|  +---------------------------+                                               |
|  | NoteCardList              |   reads note.abstract + note.text             |
|  | components/NoteCardList   +-------------------------+                     |
|  +-------------+-------------+                         |                     |
|                |                                       |                     |
|                | snippet (when no abstract)            | visual candidates   |
|                v                                       v                     |
|  +---------------------------+        +-----------------------------------+  |
|  | toPlainTextSnippet        |        | cardVisualCandidates              |  |
|  | lib/note-summary.ts       |        | lib/note-media.ts                 |  |
|  | - drop mermaid, script,   |        | - unified scan in doc order:      |  |
|  |   style, comments, media  |        |   1) Markdown ![alt](url)         |  |
|  | - unwrap HTML/MDX tags    |        |   2) HTML/MDX <img>, <video>,     |  |
|  | - clean GFM tables,       |        |      <audio>, <media_embed>       |  |
|  |   checkboxes, $ / $$ math |        | - classify via classifyNoteMedia  |  |
|  | - decode entities, trim   |        |   + tag-kind hints                |  |
|  |   to SUMMARY_MAX_LENGTH   |        +-----------------+-----------------+  |
|  +-------------+-------------+                          |                    |
|                | plain text (React text node)           | CardVisualCandidate|
|                v                                        v                    |
|  +---------------------------+        +-----------------------------------+  |
|  | Card Summary <p>          |        | CardVisual (components/NoteMedia) |  |
|  | (never innerHTML)         |        | - picture / video still /         |  |
|  +---------------------------+        |   YouTube thumbnail / audio icon  |  |
|                                       +-----------------------------------+  |
+------------------------------------------------------------------------------+
```

- **Boundary**: All changes live in two pure client modules (`apps/web/src/lib/note-summary.ts` and `apps/web/src/lib/note-media.ts`); `NoteCardList.tsx`, `NoteMedia.tsx`, and `Markdown.tsx` require no structural changes.
- **Security invariant (`ADR-0006`)**: Neither utility injects raw HTML into the DOM. `toPlainTextSnippet` produces a plain string rendered as a React text node; `cardVisualCandidates` parses `src` / `alt` / `title` attributes with pure string/regex parsing and passes URLs through `classifyNoteMedia` (which rejects non-`http:`/`https:` schemes and never contacts external video hosts).
- **Shared media extraction**: `embeddedYouTubeIds` reuses the same unified scanner in `note-media.ts`, so YouTube URLs inside Plate `<media_embed>` or `<video>` tags also trigger server-side **Video Preview** fetching (`ADR-0014`).
- **Assumption**: Plate.js v53 continues to serialize media blocks as `<audio src="...">`, `<video src="...">`, `<media_embed src="...">`, `<file src="...">` and columns as `<column_group>` / `<column>`.
- **Open questions**: Full **Note** detail rendering (`Markdown.tsx`) of Plate HTML/MDX blocks (columns, audio/video tags, Mermaid, KaTeX) remains deferred to a dedicated change.

## Goals / Non-Goals

**Goals:**
- Produce clean, readable plain-text card snippets from Plate.js-authored **Notes** (columns, tables, cell lists, inline HTML marks, checkboxes, Mermaid diagrams, LaTeX equations, media tags, comments, zero-width spaces).
- Preserve card media previews (pictures, video **Asset** stills, YouTube **Video Preview** thumbnails, and List-view audio symbols) for both classic Markdown `![alt](url)` embeds and Plate HTML/MDX media tags (`<img>`, `<video>`, `<audio>`, `<media_embed>`), in document order.
- Keep `toPlainTextSnippet` and `cardVisualCandidates` zero-dependency, synchronous, and safe against malformed HTML or script tags.

**Non-Goals:**
- Changing full **Note** detail rendering (`apps/web/src/components/Markdown.tsx`) or revisiting `ADR-0006`.
- Changing **Note** storage format, API endpoints, or database schema.
- Changing how explicit **Note** abstracts are rendered (`NoteCardList.tsx` renders `note.abstract` via `<Markdown media="label">`).

## Decisions

1. **Pure string-pipeline sanitization in `toPlainTextSnippet` (no DOM parser / `innerHTML`)**
   - *Decision*: Implement an ordered, deterministic text pipeline in `apps/web/src/lib/note-summary.ts`:
     1. Strip zero-width spaces (`\u200B`), HTML comments (`<!-- ... -->`), `<script>...</script>`, and `<style>...</style>` (including their inner content).
     2. Omit ```` ```mermaid ```` (and ```` ~~~mermaid ````) fenced blocks completely; unwrap other fenced code blocks (keeping inner code readable while removing fence lines).
     3. Remove self-closing and paired non-prose media/input tags (`<audio>`, `<video>`, `<media_embed>`, `<file>`, `<img>`, `<input>`).
     4. Replace remaining opening/closing HTML/MDX tags (`<column_group>`, `<column ...>`, `<table>`, `<tr>`, `<td>`, `<th>`, `<ul>`, `<ol>`, `<li>`, `<br/>`, `<u>`, `<mark>`, `<sub>`, `<sup>`, `<span>`, `<kbd>`, `<callout>`, `<date>`, etc.) with a space (or empty string for inline marks like `<u>`, `<mark>`, `<sub>`, `<sup>`, `<span>`, `<kbd>` so mid-word formatting never splits words!).
     5. Remove Markdown images (`![alt](url)` → `alt`), unwrap links (`[label](url)` / `[label][ref]` → `label`), strip GFM table separator rows (`^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$`) and table pipes (`|`), strip headings/blockquotes/list prefixes and task-list checkboxes (`[ ]` / `[x]` / `[X]`), unwrap block `$$...$$` and paired inline `$...$` LaTeX delimiters (requiring non-whitespace adjacent to `$` so currency like `$100` stays intact), strip inline Markdown emphasis markers (`` ` ``, `*`, `_`, `~`), decode common HTML entities (`&nbsp;`, `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`), collapse whitespace, and truncate to `maxLength`.
   - *Alternatives considered*: Using `DOMParser` / `document.createElement('div').innerHTML` — rejected because `innerHTML` triggers speculative subresource/image prefetching in browsers, breaks in Node unit tests without DOM globals, and introduces unnecessary XSS surface.
   - *Rationale*: Pure string transforms are fast, deterministic, SSR/test-safe, and uphold `ADR-0006`.

2. **Unified document-order media scanner in `note-media.ts`**
   - *Decision*: Add an internal helper `extractMediaReferences(text)` in `apps/web/src/lib/note-media.ts` that scans `text` with a combined regex matching BOTH:
     - Markdown image syntax: `![label](url)`
     - Plate/HTML self-closing or opening media tags: `<(img|video|audio|media_embed)\b[^>]*>` extracting `src="..."` / `src='...'` and optional `alt` / `title` attributes.
     Because both forms are matched in one pass (or sorted by `match.index`), `cardVisualCandidates` preserves exact document order when a **Note** mixes Markdown images and Plate media tags.
   - *Tag-kind classification rules*:
     - First pass `src` through `classifyNoteMedia(src, pageOrigin)`.
     - If `target.type` is `'asset'` or `'youtube'`, emit the exact same `asset` / `youtube` candidate as Markdown `![label](url)` (so `CardVisual` loads video stills, audio symbols, or stored YouTube thumbnails).
     - Otherwise (external URL without a recognized extension):
       - `<audio ...>`: classify as `'audio'` (shows audio symbol in List view; skipped in Cards view).
       - `<video ...>`: classify as `'video'` (shows video symbol in List view; skipped in Cards view; never fetches external video bytes).
       - `<media_embed ...>`: only emit if `target.type` is `'audio'` or `'video'` (in List view with `symbols: true`); ignore arbitrary non-media webpage embed URLs so cards never render broken `<img>` tags.
       - `<img ...>` or Markdown `![...](...)`: keep existing classification (`picture`, `audio`, `video`).
   - *Rationale*: Preserves every existing card media guarantee (`Preview Card Picture`, `ADR-0013`, `ADR-0014`) while seamlessly interpreting Plate's serialized media tags.

3. **In-force ADR review**
   - Reviewed all in-force ADRs (`0001`, `0003`–`0014`; `0002` superseded by `0009`). Coherent with `ADR-0006` (zero raw HTML rendering), `ADR-0007` (**Acceptance Suite**), `ADR-0008` (`<Verb> <Object>` **Group Term**), `ADR-0013` (**Asset** read access derived from `/api/v1/assets/<uuid>/content` references), and `ADR-0014` (server-side YouTube **Video Preview**). No durable ADR is contradicted or required.

## Risks / Trade-offs

- **Inline HTML tags inside words (e.g., `H<sub>2</sub>O` or `x<sup>2</sup>`)** -> *Mitigation*: Replace inline phrasing tags (`<u>`, `<mark>`, `<sub>`, `<sup>`, `<span>`, `<kbd>`, `<a>`, `<b>`, `<i>`, `<em>`, `<strong>`, `<code>`, `<s>`, `<del>`) with `''` rather than `' '` so `H<sub>2</sub>O` becomes `H2O`, while replacing block/cell tags (`<column>`, `<td>`, `<li>`, `<br/>`, `<p>`, `<div>`, etc.) with `' '` so adjacent columns/cells never glue words together.
- **Greedy `<...>` tag stripping matching literal `<` comparisons in prose (e.g., `a < b and c > d`)** -> *Mitigation*: Restrict the generic tag regex to valid HTML/MDX tag syntax (`<\/?[a-zA-Z][a-zA-Z0-9_-]*(?:\s[^<>]*)?\/?>`) so mathematical inequalities like `x < 5` or `a < b > c` are never stripped.
- **Currency amounts like `$50 to $100` mistakenly matched as inline LaTeX** -> *Mitigation*: Match inline `$...$` only when the opening `$` is not followed by whitespace, the closing `$` is not preceded by whitespace, and the expression does not start with a digit followed by whitespace/text (or only strip `$` when content looks like a single-line non-currency math expression, e.g. `(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$` while excluding `$100` when unpaired and `$50 ... $100` where digits + space follow `$`).

## Migration Plan

Pure client-side formatting and extraction update. No database migration, API change, or backfill required; existing stored **Notes** immediately render cleanly on cards on reload.

## Open Questions

- Follow-up change: decide how the full **Note** detail page (`apps/web/src/components/Markdown.tsx`) should render Plate.js HTML/MDX blocks (columns, audio/video tags, Mermaid, KaTeX) while preserving `ADR-0006` security guarantees.
