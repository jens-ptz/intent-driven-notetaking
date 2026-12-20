## Context

`apps/web/src/App.tsx` currently renders `<Routes>` directly inside `<Layout>`, so changing routes (such as clicking a **Note** in a list or the **Sidebar Menu**) or updating query parameters (such as adding/removing **Tags** via `?with=...` on `/tags/:name` or `?tags=...` on `/notes`) swaps `<main>` instantaneously with no blend transition.

### Component & Lifecycle Architecture (C4 Component View — Lightweight ASCII)

```text
+-------------------------------------------------------------------------+
| Layout (header + Sidebar Menu stay steady; never fade out)              |
|  +-------------------------------------------------------------------+  |
|  | <main> -> PageTransition (apps/web/src/components/PageTransition) |  |
|  |   tracks:                                                         |  |
|  |     - location (from useLocation())                               |  |
|  |     - displayLocation (passed to <Routes location={...}>)         |  |
|  |     - stage: "idle" -> "exiting" (100ms) -> "entering" (150ms)    |  |
|  |                                                                   |  |
|  |   locationKey = pathname + search                                 |  |
|  |   +--------+   key changed   +---------+  100ms  +----------+     |  |
|  |   |  idle  | --------------> | exiting | ------> | entering |     |  |
|  |   | op: 1  |  (hold old UI)  | op: 0   |  swap   | op: 0->1 |     |  |
|  |   +--------+ <-------------- +---------+  route  +----------+     |  |
|  |                    150ms fade-in completes                        |  |
|  +-------------------------------------------------------------------+  |
+-------------------------------------------------------------------------+
```

- **Boundary**: Purely inside `apps/web` (`styles.css`, `PageTransition.tsx`, `App.tsx`, `SidebarTagPanel.tsx`, `SidebarNotesPanel.tsx`); zero backend API or `@notes/shared` changes.
- **Trigger key**: `${location.pathname}${location.search}` — catches both path navigations (`/public/notes/4` -> `/public/notes/5`, `/` -> `/tags/stoicism`) AND query-string tag additions/removals (`/tags/stoicism` -> `/tags/stoicism?with=ethics`, `/notes` -> `/notes?tags=journal`). Hash-only changes or in-page typing do not trigger a transition.
- **Steady chrome**: Header and **Sidebar Menu** live outside `PageTransition`, so they never flicker during page transitions; inside the sidebar, the `<ul>` lists in `SidebarTagPanel` and `SidebarNotesPanel` carry a subtle `150ms` CSS keyframe fade-in keyed by `${universe}:${selectionKey}` so tag additions/removals feel unified across sidebar and main content.
- **Reduced motion**: Checks `window.matchMedia('(prefers-reduced-motion: reduce)').matches` before scheduling the exit phase; when true, `displayLocation` updates immediately (`stage = 'idle'`) and `@media (prefers-reduced-motion: reduce)` disables all transition/animation durations.

## Goals / Non-Goals

**Goals:**
- Deliver crisp, standard **blend-out (100ms) -> blend-in (150ms)** opacity transitions (~250ms total) across all main routes in `apps/web`.
- Ensure adding, combining, removing, or clearing **Tags** (Public and Private) and selecting any **Note** (from main lists or the **Sidebar Menu**) visibly blend out and blend in.
- Keep rapid consecutive clicks completely safe (cancelling pending timers and always settling cleanly at `opacity: 1` on the latest `location`).
- Respect `prefers-reduced-motion: reduce` with instant swap and zero animation.
- Expose clean DOM hooks (`data-testid="page-transition"`, `data-transition-stage`, `data-transition-key`, `data-reduced-motion`) for deterministic verification in the **Acceptance Suite**.

**Non-Goals:**
- No third-party animation library (`framer-motion`, `react-transition-group`).
- No View Transitions API dependency (ensures identical behavior across Chrome, Firefox, and Safari without scattering `viewTransition` flags across every `<Link>` and `navigate()`).
- No slide/scale/3D transforms — strictly clean opacity blend-out / blend-in.

## Decisions

### 1. Staged `displayLocation` Wrapper (`PageTransition.tsx`)

- **Decision**: Create `apps/web/src/components/PageTransition.tsx` wrapping `<Routes location={displayLocation}>` via a render prop `children: (location: Location) => ReactNode`:
  - `EXIT_MS = 100` (blend-out duration)
  - `ENTER_MS = 150` (blend-in duration)
  - Track `displayLocation` and `stage: 'idle' | 'exiting' | 'entering'`.
  - When `locationKey !== displayKey`:
    - If reduced motion is active, immediately set `displayLocation = location` and `stage = 'idle'`.
    - Otherwise, set `stage = 'exiting'` and schedule a single `EXIT_MS` timeout (clearing any prior timeout on re-trigger). When it fires, swap `displayLocation = location`, set `stage = 'entering'`, and schedule an `ENTER_MS` timeout back to `stage = 'idle'`.
  - Use a ref for the latest `location` so rapid navigations during `exiting` always swap directly to the most recent destination without restarting the fade loop indefinitely.
- **Rationale**: Gives true **blend-out then blend-in** (not just a harsh snap + fade-in), works uniformly for all `<Link>` and programmatic `navigate()` calls, and guarantees `stage` always returns to `'idle'` (`opacity: 1`).
- **Alternative considered**: CSS-only key remount (`<div key={locationKey} className="animate-fade-in">`). Rejected because React unmounts the outgoing page immediately so there is no blend-out phase — only an abrupt cut followed by fade-in.

### 2. CSS Primitives (`apps/web/src/styles.css`)

- **Decision**: Define lightweight CSS rules in `apps/web/src/styles.css`:
  ```css
  @keyframes page-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .page-transition {
    transition: opacity 100ms ease-out;
    will-change: opacity;
  }

  .page-transition-exiting {
    opacity: 0;
  }

  .page-transition-entering {
    animation: page-fade-in 150ms ease-out both;
  }

  .sidebar-list-fade {
    animation: page-fade-in 150ms ease-out both;
  }

  @media (prefers-reduced-motion: reduce) {
    .page-transition,
    .page-transition-entering,
    .sidebar-list-fade {
      transition: none;
      animation: none;
    }
  }
  ```
- **Rationale**: Pure GPU-composited `opacity` animation, zero layout shift, crisp 60fps performance, and automatic reduced-motion compliance.

### 3. Sidebar List Subtle Blend-In on Tag Selection Change

- **Decision**: In `SidebarTagPanel.tsx` and `SidebarNotesPanel.tsx`, attach `key={`${universe}:${selectionKey}`}` and `className="space-y-0.5 sidebar-list-fade"` on the `<ul>` (`sidebar-tag-list` and `sidebar-note-list`).
- **Rationale**: Does NOT remount the filter `<Input>` (preserving typing focus!), while giving the tag and note lists a gentle `150ms` blend-in whenever the user adds, removes, or clears a **Tag** or switches universes.

## Risks / Trade-offs

- **100ms exit delay before new route mounts** -> Mitigation: `100ms` is fast enough to feel snappy to humans and well within Playwright `.waitFor()` timeouts; all existing 78 browser acceptance scenarios will be run to confirm zero flakiness.
- **Keeping outgoing `<Routes location={displayLocation}>` mounted for 100ms during exit** -> Mitigation: Only `<main>` content is held for 100ms while `window.location` updates immediately; on `displayLocation` swap, React Router renders the new route cleanly and `window.scrollTo({ top: 0, behavior: 'instant' })` resets scroll position on pathname changes so new notes open cleanly at the top.

## Migration Plan

Pure frontend enhancement in `apps/web` — no migrations, no API changes, instant rollback by reverting the commit.

## Open Questions

None. All nine in-force ADRs (`0001`, `0003`–`0010`) were reviewed and remain honoured without supersession.
