## 1. Shared Contract & API Projection

- [ ] 1.1 Add `updatedAt: string` to `PublicNoteView` in `packages/shared/src/index.ts` and rebuild `@notes/shared`.
- [ ] 1.2 Include `updatedAt: note.updatedAt.toISOString()` in `toPublicNoteView` in `apps/api/src/notes/note.view.ts`.

## 2. Web Helpers & Public Note Components

- [ ] 2.1 Create `apps/web/src/lib/note-summary.ts` with `toPlainTextSnippet(markdown, maxLength = 140)` (stripping markdown syntax, collapsing whitespace, truncating with `…` to `<= 140` chars) and `formatNoteDate(iso)`.
- [ ] 2.2 Update `apps/web/src/components/PublicNoteList.tsx` to add the persisted **List** / **Cards** toggle (`localStorage` key `'public-notes-view'`, default `'list'`), responsive `1/2/3`-column card grid in cards mode, `<time>` last-update date beside the author, and sanitized markdown abstract (or ≤ 140-char plain-text snippet fallback) on each entry.
- [ ] 2.3 Update `apps/web/src/pages/PublicNotePage.tsx` to display the formatted last-update date beside the author and render `data.abstract` (when present) as a styled lead block via `<Markdown>` above the body.
- [ ] 2.4 Verify clean TypeScript and production builds (`tsc --noEmit` across API & Web, `vite build` in `apps/web`).

## 3. Acceptance Suite & Follow-ups Cleanup

- [ ] 3.1 Add API and browser step definitions in `acceptance-tests/step-definitions/note-publication.steps.js` and `acceptance-tests/step-definitions/web-client.steps.js` for `updatedAt`, abstract vs ≤ 140-char snippet rendering, **List** / **Cards** switching with reload persistence, and `PublicNotePage` abstract display.
- [ ] 3.2 Run `gherkin-lint` and the **Acceptance Suite** (`cucumber-js` against `public-notes-card-view` specs) and verify all scenarios pass with zero undefined or pending steps.
- [ ] 3.3 Remove the completed section 3 (*Public notes list / card view switcher*) from `docs/follow-ups.md`.
- [ ] 3.4 Run `openspec validate public-notes-card-view --type change --strict` before archive.
