## Context

`apps/web/src/components/SidebarNotesPanel.tsx` renders each matching **Note** inside a `256px` column (`sidebar-pane-right` on desktop, `w-64` drawer on mobile). Today, line 1 truncates the title (`truncate`) and line 2 permanently shows `{statePrefix}{noteType} · {updatedDate}`, cutting off many titles after ~28 characters.

### Row State Layout (Lightweight ASCII)

```text
1) Unselected at rest (min-h: 3.125rem / 50px):
+------------------------------------+
| Epistemological break (rupture     |  <- line-clamp-2 (full 2 lines)
| epistemologique)                   |  <- metadata hidden (opacity: 0)
+------------------------------------+

2) Unselected on hover / focus-visible (ZERO height change):
+------------------------------------+
| Epistemological break (rupture     |  <- line 1 stays visible
| [Standard . 16 dec. 2026         ] |  <- absolute bottom-0 bg-accent overlay
+------------------------------------+     (opacity: 1, 150ms fade)

3) Selected (aria-current="page"):
+------------------------------------+
| Epistemological break (rupture     |  <- full 2-line title stays readable
| epistemologique)                   |
| Standard . 16 dec. 2026            |  <- always visible (opacity: 1)
+------------------------------------+
```

- **Boundary**: Purely inside `apps/web/src/components/SidebarNotesPanel.tsx` and browser test helpers in `acceptance-tests/`.
- **Visual density**: Keeping `min-h-[3.125rem]` (`50px`) matches the current two-line item height so single-line titles never get covered by the second-line hover overlay and total visible items per viewport remain unchanged.
- **Accessibility**: `group-focus-visible:opacity-100` ensures keyboard users get the exact same metadata reveal as pointer hover; `motion-reduce:transition-none` respects `prefers-reduced-motion`.

## Goals / Non-Goals

**Goals:**
- Use up to two lines (`line-clamp-2 leading-snug`) for **Note** titles in `SidebarNotesPanel`.
- Hide `{statePrefix}{noteType} · {date}` at rest on unselected rows.
- Reveal metadata smoothly (`150ms` opacity transition) as a **second-line overlay** (`absolute inset-x-0 bottom-0 bg-accent`) on `:hover` / `:focus-visible` with zero vertical layout shift.
- Always show metadata cleanly when the **Note** is currently selected (`isCurrent`).

**Non-Goals:**
- No change to `NoteCardList.tsx` (main **Public Feed** / **My notes** cards).
- No tooltip popovers or JavaScript hover state — pure CSS `group-hover` / `group-focus-visible`.

## Decisions

### 1. Second-Line Overlay on Hover vs. In-Flow Meta When Selected

- **Decision**:
  - Give `<Link>` `group relative block min-h-[3.125rem] rounded-md px-2.5 py-1.5 transition-colors`.
  - Render `<span data-testid="sidebar-note-title" className="block line-clamp-2 text-sm leading-snug">{note.title}</span>`.
  - Render `<span data-testid="sidebar-note-meta" data-visibility={isCurrent ? 'selected' : 'hover-overlay'}>`:
    - When `!isCurrent`: `pointer-events-none absolute inset-x-0 bottom-0 truncate rounded-b-md bg-accent px-2.5 pt-0.5 pb-1.5 text-xs font-normal text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none`.
    - When `isCurrent`: `mt-0.5 block truncate text-xs font-normal text-muted-foreground opacity-100`.
- **Rationale**: Hovering any unselected item overlays line 2 cleanly with `bg-accent` (exact match to `hover:bg-accent`), guaranteeing zero layout shift while scrolling or scanning with the pointer. On the single selected item, showing metadata in flow below the title guarantees the active **Note**'s full two-line title is never obscured while its metadata stays visible.
- **Alternative considered**: Keeping `absolute bottom-0` overlay on the selected item too. Rejected because a selected two-line title would permanently have its second line covered.

## Risks / Trade-offs

- **Touch devices have no hover state** -> Mitigation: On mobile/touch, tapping a **Note** selects it (`isCurrent`), immediately showing its metadata, and the main **Note** card already displays full metadata.

## Migration Plan

Single-component CSS/JSX update in `SidebarNotesPanel.tsx` — zero migrations, zero API changes.

## Open Questions

None. All nine in-force ADRs (`0001`, `0003`–`0010`) remain honoured without supersession.
