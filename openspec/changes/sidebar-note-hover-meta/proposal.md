## Why

In the narrow `256px` **Notes** pane of the **Sidebar Menu**, each row currently reserves line 1 for a single-line truncated title (`truncate`) and permanently displays the **Note Type** and date on line 2 (`Standard · 16 déc. 2026`). As a result, many descriptive **Note** titles get cut off mid-word while repetitive metadata fills half the list.

Giving titles up to **two full lines** at rest and revealing the **Note Type** and updated date (plus publication state in Private mode) only when a row is **hovered/focused** (as a second-line overlay with zero layout shift) or **selected** makes scanning long titles dramatically easier without losing quick metadata access.

## What Changes

**Two-line titles with hover/selected metadata reveal in `SidebarNotesPanel`.**

- Change each **Note** title (`data-testid="sidebar-note-title"`) in the **Sidebar Menu** notes list from single-line `truncate` to two-line `line-clamp-2` (`leading-snug`) inside a uniform two-line minimum row height (`min-h-[3.125rem]`), allowing full titles to wrap across two lines when needed.
- Hide the metadata line (`data-testid="sidebar-note-meta"` — `{statePrefix}{noteType} · {date}`) at rest on unselected rows (`opacity-0`, `pointer-events-none`).
- **On hover or keyboard focus (`group-hover` / `group-focus-visible`)** of an unselected row: fade in (`150ms`, instant under `prefers-reduced-motion`) the metadata as an **overlay pinned to the second line** (`absolute inset-x-0 bottom-0 bg-accent ...`), matching the hovered row background so line 1 stays visible and surrounding rows never shift vertically.
- **When selected (`isCurrent`, `aria-current="page"`)**: always display the metadata cleanly (`opacity-100`) beneath the title (sitting on line 2 for single-line titles and cleanly below line 2 for two-line titles so the active **Note**'s full title stays readable).

**Not in this change**

- No change to main-area **Public Feed** or **My notes** cards (`NoteCardList.tsx`), which already have ample room for badges, owner, date, abstract, and tags.
- No backend API, shared-package, or database changes.

## Capabilities

### New Capabilities

None. Refines the existing sidebar notes browsing experience.

### Modified Capabilities

- `web-client`:
  - `Browse Sidebar Notes` (modified): specifies that **Sidebar Menu** **Note** items use up to two lines for the title and reveal the **Note Type** and updated date only on hover/focus (as a second-line overlay) or while selected, preserving all six existing scenarios and adding a scenario verifying idle hidden metadata, hover overlay reveal, and selected persistence.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/components/SidebarNotesPanel.tsx`: update `<Link>` row layout to `group relative block min-h-[3.125rem]`, switch title span to `line-clamp-2 leading-snug`, and add `data-testid="sidebar-note-meta"` (`data-visibility="selected" | "hover-overlay"`) with hover/focus second-line overlay styling for unselected items and visible in-flow metadata for the selected item.
- **Acceptance Suite** (`acceptance-tests`):
  - Add step definitions in `acceptance-tests/step-definitions/web-client.steps.js` (and helper methods on `SidebarPage` in `acceptance-tests/support/pages/index.js`) asserting hidden metadata at rest, visible second-line overlay on hover (without row height jump), and visible metadata when selected.
