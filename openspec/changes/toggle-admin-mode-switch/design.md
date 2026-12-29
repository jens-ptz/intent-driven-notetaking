## Context

All administration UI in the web client (`apps/web`) currently checks `isAdmin` from `useSession()` (`apps/web/src/session.tsx`):
- `apps/web/src/components/Layout.tsx` renders the inline `nav-admin` links from `xl` (`1280px`) upward and the `Admin` section inside `NavOverflowMenu` below `xl`, and sets the overflow trigger visibility to `isAdmin ? 'xl:hidden' : user ? 'md:hidden' : 'sm:hidden'`.
- `apps/web/src/App.tsx` gates all `/admin/*` routes with `RequireAdmin`.

Because `isAdmin` is always `true` for a signed-in **Administrator**, administration controls remain permanently visible even during everyday reading and note-taking.

### Component Architecture (C4 Component — Web Client SPA)

Purpose: design review of existing SPA navigation container. Format: ASCII. Rigor: lightweight C4-inspired.

```text
+------------------------------------------------------------------------------+
| Container: Web Client (React SPA — apps/web)                                 |
|                                                                              |
|  +-----------------------+          +-------------------------------------+  |
|  | Session Context       |  isAdmin | Layout (Header + Universe State)    |  |
|  | apps/web/src/         +--------->| apps/web/src/components/Layout.tsx  |  |
|  | session.tsx           |          | - adminMode state (default: false)  |  |
|  +-----------------------+          | - showAdminUi = isAdmin && adminMode|  |
|                                     | - inline Admin switch (sm+)         |  |
|                                     | - inline nav-admin links (xl+)      |  |
|                                     | - auto-ON on /admin/* entry         |  |
|                                     | - redirect on OFF from /admin/*     |  |
|                                     +------+-----------------------+------+  |
|                                            |                       |         |
|                     read/write/remove      |                       | props   |
|                     key "admin-mode"       v                       v         |
|                        +-----------------------+   +-----------------------+ |
|                        | Browser localStorage  |   | NavOverflowMenu       | |
|                        | ("admin-mode")        |   | components/           | |
|                        +-----------------------+   | NavOverflowMenu.tsx   | |
|                                                    | - Admin switch (< sm) | |
|  +-----------------------+                         | - Admin links (< xl   | |
|  | App Router            |  direct /admin/* URL    |   when showAdminUi)   | |
|  | RequireAdmin          |  (unchanged Role check) +-----------------------+ |
|  | apps/web/src/App.tsx  |                                                   |
|  +-----------------------+                                                   |
+------------------------------------------------------------------------------+
```

- **Boundary**: The change is strictly confined to the Web Client presentation layer (`Layout.tsx` and `NavOverflowMenu.tsx`); backend API authorization (`Role`) and `RequireAdmin` route guards remain unchanged.
- **State ownership**: `Layout` owns `adminMode` state backed by `localStorage` (`admin-mode`) and derives `showAdminUi = isAdmin && adminMode`.
- **Responsive symmetry**: Inline `Admin` switch renders from `sm` (`640px`) upward next to `ThemeToggle` and `Sign out`; below `sm` (`320px`–`639px`), it moves into `NavOverflowMenu` so narrow viewports never overflow horizontally.
- **Assumption**: No other component outside `Layout.tsx` and `NavOverflowMenu.tsx` renders administrator-only UI on non-admin pages (verified by inspecting every `isAdmin` reference in `apps/web/src/`).
- **Open questions**: None — all behavior branches (default OFF, redirect on OFF from `/admin/*`, auto-ON on direct `/admin/*`, stay on current page on ON) were resolved before design.

## Goals / Non-Goals

**Goals:**
- Let a signed-in **Administrator** toggle all administration UI on or off via one compact `Admin` switch in the header.
- Default admin mode to OFF on non-admin pages (`/` and `/notes`) so an **Administrator** starts with the same clean interface as a regular **Registered User**.
- Persist the toggle across page reloads via `localStorage` (`admin-mode`), clearing it on sign-out.
- Stay on the current page when turning admin mode ON; redirect to the active universe (`/` for Public or `/notes` for Private) when turning admin mode OFF while on `/admin/*`.
- Automatically turn admin mode ON when an **Administrator** navigates directly to any `/admin/*` URL (preserving bookmarks and existing administration flows).
- Guarantee zero horizontal overflow from `320px` upward and keep every navigation item inline at `1280px` even when admin mode is ON and **Categories** are enabled.

**Non-Goals:**
- Changing server-side **Role** authorization, JWT claims, or `RequireAdmin` access enforcement.
- Adding a backend user preference endpoint for admin mode.
- Introducing any new administration screens or modifying existing `/admin/*` page contents.

## Decisions

1. **Client-side `localStorage` state in `Layout.tsx` (`admin-mode`)**
   - *Decision*: Store `"true"` / `"false"` in `localStorage` under `admin-mode`, defaulting to `false` when unset or unreadable; clear the key on `signOut()`.
   - *Rationale*: Mirrors the existing `sidebar-open` and `theme` preferences in `apps/web`. No backend round-trip or schema change is needed for a pure UI clutter toggle. Clearing on sign-out ensures every fresh sign-in starts cleanly with admin mode OFF.

2. **Derived `showAdminUi = isAdmin && adminMode` gates all admin navigation and overflow breakpoints**
   - *Decision*: Gate the inline `nav-admin` block, the `Admin` section of `NavOverflowMenu`, and the overflow trigger breakpoint on `showAdminUi`:
     - Trigger visibility becomes `showAdminUi ? 'xl:hidden' : user ? 'md:hidden' : 'sm:hidden'`.
     - When `isAdmin` is `true` and `adminMode` is `false`, `NavOverflowMenu` has no `Admin` links section, so at `md` (`768px`) and `lg` (`1024px`) the overflow trigger is hidden just like for a regular **Registered User**.
   - *Rationale*: Strictly fulfills "all admin features disappear as if the user was a simple user, except the switch to go back."

3. **Placement and horizontal budget at `320px` and `1280px`**
   - *Decision*: Place the compact `Admin` toggle pill (`data-testid="admin-mode-toggle"`, `aria-pressed={adminMode}`) in the right-hand controls cluster right before `ThemeToggle` and `Sign out` with `hidden sm:inline-flex`. Below `sm` (`< 640px`), render an equivalent toggle row (`data-testid="nav-menu-admin-mode-toggle"`, `aria-pressed={adminMode}`) inside a `sm:hidden` section of `NavOverflowMenu` that does not close the menu when toggled ON. Drop the redundant static `"Admin"` text span inside `nav-admin` (keeping the subtle left divider `border-l border-white/25 pl-2.5`).
   - *Rationale*: Pinning the switch in the right-hand cluster avoids horizontal cursor shift when `nav-admin` mounts or unmounts. Moving it into `NavOverflowMenu` below `sm` keeps `320px` uncluttered (`Sidebar` | `Notes` | `Public/Private` | `⋮`), and keeping the menu open on toggle-ON lets mobile admins immediately tap `Moderation` or another admin screen without reopening the menu. Removing the duplicate static `"Admin"` label ensures all 6 admin links + `Categories` + `Universe` + `Library` + `Admin` switch + `Theme` + `Sign out` comfortably fit within `1280px`.

4. **Auto-ON on direct `/admin/*` navigation without fighting toggle-OFF**
   - *Decision*: Run an effect keyed strictly on `[isAdmin, isAdminRoute]` (never `adminMode`): when `isAdmin && isAdminRoute` becomes `true`, call `setAdminMode(true)` and persist `"true"` to `localStorage`. When `toggleAdminMode()` switches from ON to OFF, set `adminMode` to `false`, persist `"false"`, and if `isAdminRoute` is currently `true`, immediately call `navigate(lastUniverse === 'private' ? '/notes' : '/')`.
   - *Rationale*: Excluding `adminMode` from the effect dependency array guarantees that turning the switch OFF while `pathname` is still `/admin/*` (including during `PageTransition` exit frames) will never re-trigger auto-ON before the redirect finishes. Direct URL visits (initial load or deep link) transition `(isAdmin, isAdminRoute)` into `(true, true)` and cleanly enable admin mode.

5. **In-force ADR review**
   - Reviewed all in-force ADRs (`0001`, `0003`–`0014`; `0002` superseded by `0009`). This change is a presentation-layer navigation toggle inside `apps/web` (`ADR-0001`), preserves server-side per-request revalidation (`ADR-0003`), and adds executable scenarios to the single **Acceptance Suite** (`ADR-0007`) with `<Verb> <Object>` requirement headings (`ADR-0008`). No in-force ADR is contradicted or superseded, and no new durable ADR is warranted.

## Risks / Trade-offs

- **Existing narrow-viewport acceptance scenarios for Hans**: Three scenarios in `Fit Narrow Viewports` (`320px`, `1024px`, `1280px`) previously assumed admin links were immediately visible when Hans opened `/notes`. → *Mitigation*: Explicitly updated in `specs/web-client/spec.md` under `## MODIFIED Requirements` so they turn on admin mode first and also assert default-OFF behavior.
- **`NavOverflowMenu` remaining open after turning OFF on mobile `/admin/*`**: Leaving the menu open during redirect could show a stale menu over `/` or `/notes`. → *Mitigation*: `NavOverflowMenu` closes automatically whenever `pathname` changes (or when turning admin mode OFF triggers navigation).

## Migration Plan

No database migration, API change, or deployment coordination is required. Users with an existing browser session simply start with `admin-mode` unset (defaulting to OFF). Rollback is a single commit revert in `apps/web`.

## Open Questions

None.
