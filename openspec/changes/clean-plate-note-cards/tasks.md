## 1. Acceptance Tests First (Red Phase)

- [x] 1.1 Add browser step definitions in `acceptance-tests/step-definitions/web-client.steps.js` (and helper methods in `acceptance-tests/support/pages/index.js` as needed) for the `Clean Card Snippet` scenarios (`whose body is:` doc string, `the card for {string} shows the snippet {string}`) and the new Plate-tag scenarios in `Preview Card Picture` (`embedding her asset {string} with a Plate {string} tag`); run the targeted scenarios and confirm they fail for the right reason before implementation.

## 2. Card Snippet Cleaning & Media Interpretation (`apps/web`)

- [x] 2.1 Upgrade `toPlainTextSnippet` in `apps/web/src/lib/note-summary.ts` to strip zero-width spaces, HTML comments, `<script>` / `<style>` blocks, ```` ```mermaid ```` blocks, media/file/input HTML tags, unwrap layout/table/list/inline HTML/MDX tags while keeping readable inner text separated appropriately, strip GFM table pipes/separator rows and Markdown task-list checkboxes, unwrap paired `$` / `$$` LaTeX delimiters while preserving literal currency values, decode common HTML entities, and truncate cleanly to `SUMMARY_MAX_LENGTH`.
- [x] 2.2 Upgrade `cardVisualCandidates` and `embeddedYouTubeIds` in `apps/web/src/lib/note-media.ts` to extract media references in document order from both Markdown `![label](url)` image forms and Plate HTML/MDX media tags (`<img>`, `<video>`, `<audio>`, `<media_embed>`), applying tag-kind hints for external URLs without file extensions while preserving existing **Asset**, YouTube **Video Preview**, and List-view audio symbol behavior.

## 3. Verification

- [x] 3.1 Run `tsc --noEmit` and `vite build` in `apps/web` and verify zero TypeScript or bundling errors.
- [x] 3.2 Run the `web` **Acceptance Suite** (`DB_PORT=5434`) to verify all `Clean Card Snippet` and `Preview Card Picture` scenarios (both classic Markdown and Plate HTML/MDX) pass with zero undefined or pending steps and HTML reports generated.
- [x] 3.3 Run `openspec validate clean-plate-note-cards --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.
