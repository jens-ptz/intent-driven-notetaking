## Why

Now that **Notes** can be authored in Plate.js, its Markdown/MDX serializer writes lightweight HTML/MDX tags for media (`<audio>`, `<video>`, `<media_embed>`, `<file>`, `<img>`), layouts (`<column_group>`, `<column>`), rich tables (`<br/>`, `<ul>`/`<li>`, `<input type="checkbox" ... />` alongside GFM `| --- |` syntax), inline marks (`<u>`, `<mark>`, `<sub>`, `<sup>`, `<span>`, `<kbd>`), ```` ```mermaid ```` diagrams, and `$` / `$$` LaTeX formulas. Because note cards currently strip only basic Markdown syntax (`toPlainTextSnippet`) and only extract card visuals from Markdown `![alt](url)` image forms (`cardVisualCandidates`), raw Plate HTML/MDX tags leak directly into card snippets while Plate-embedded media is ignored on cards.

## What Changes

- Clean **Note** card plain-text snippets (`apps/web/src/lib/note-summary.ts`) so Plate.js HTML/MDX artifacts never appear in cards across **Public Feed** and private **Note** listings (both List and Cards views):
  - Unwrap layout, table, list, and inline HTML/MDX tags (`<column_group>`, `<column>`, `<table>`/`<tr>`/`<td>`/`<th>`, `<ul>`/`<ol>`/`<li>`, `<br/>`, `<u>`, `<mark>`, `<sub>`, `<sup>`, `<span>`, `<kbd>`, `<callout>`, `<date>`, and other generic tags) while keeping their readable inner text cleanly separated by spaces.
  - Remove media/file tags (`<audio>`, `<video>`, `<media_embed>`, `<file>`, `<img>`), checkbox `<input>` elements, Markdown task-list markers (`- [ ]` / `- [x]`), HTML comments (`<!-- ... -->`), zero-width spaces (`\u200B`), and decode common HTML entities.
  - Strip GFM pipe-table delimiters (`|`) and header-separator lines (`| --- |`) while keeping cell text readable.
  - Omit ```` ```mermaid ```` diagram blocks and `<script>` / `<style>` blocks (including their body) completely so raw diagram/script syntax does not clutter card snippets.
  - Keep regular fenced code block content readable (stripping only the fence delimiters) and unwrap `$` / `$$` LaTeX delimiters while leaving literal currency values (such as `$100`) intact.
- Interpret Plate.js HTML/MDX media tags in **Note** card visual extraction (`apps/web/src/lib/note-media.ts`) alongside existing Markdown `![alt](url)` image forms, in document order:
  - Recognize `<img src>`, `<video src>`, `<audio src>`, and `<media_embed src>` so Plate-authored **Note** cards continue to show pictures, video **Asset** stills, stored **Video Preview** thumbnails for YouTube embeds (without contacting YouTube), and List-view audio symbols.
  - Respect the HTML tag kind when classifying external URLs without a recognized file extension (`<audio>` as audio symbol in List view / skipped in Cards view, `<video>` as video symbol in List view / skipped in Cards view, `<media_embed>` only when it resolves to an **Asset**, YouTube **Video Preview**, or audio/video file).
  - Share the unified media reference scanner with `embeddedYouTubeIds` so YouTube URLs written in Plate `<media_embed>` / `<video>` tags also trigger server-side **Video Preview** fetching while editing.
- Keep the full **Note** detail reader (`apps/web/src/components/Markdown.tsx`) and `ADR-0006` sanitization unchanged (strictly out of scope for this card-focused change).

## Capabilities

### New Capabilities

<!-- None: this change extends the existing web-client capability. -->

### Modified Capabilities

- `web-client`: Extend `Preview Card Picture` and add a `Clean Card Snippet` requirement so **Note** cards strip Plate.js HTML/MDX, table, Mermaid, and formula delimiter artifacts into readable plain text while interpreting Plate `<img src>`, `<video src>`, `<audio src>`, and `<media_embed src>` embeds as card media previews alongside Markdown `![alt](url)` embeds.

## Impact

- `apps/web/src/lib/note-summary.ts`: Upgrade `toPlainTextSnippet` to strip HTML/MDX tags, table syntax, task checkboxes, Mermaid blocks, script/style blocks, math delimiters, zero-width spaces, and decode HTML entities cleanly.
- `apps/web/src/lib/note-media.ts`: Extract media references from both Markdown `![alt](url)` forms and Plate HTML/MDX media tags (`<img>`, `<video>`, `<audio>`, `<media_embed>`) in document order for `cardVisualCandidates` and `embeddedYouTubeIds`.
- `acceptance-tests/`: Add browser acceptance scenarios covering clean card snippets for Plate HTML/MDX (columns, tables, inline marks, Mermaid, LaTeX, media tags) and card visual previews (video **Asset** stills, audio symbols, pictures, YouTube thumbnails) produced from Plate HTML/MDX media tags.
- Backend API (`packages/shared` already extracts **Asset** UUIDs from `/api/v1/assets/<uuid>/content` anywhere in **Note** text), database schema, and `apps/web/src/components/Markdown.tsx` (`ADR-0006`) remain untouched.
