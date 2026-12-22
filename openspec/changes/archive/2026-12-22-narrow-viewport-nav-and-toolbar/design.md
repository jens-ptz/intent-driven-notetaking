## Context

`Layout.tsx` renders the navigation bar as one non-wrapping flex row (`flex h-14 items-center gap-1 px-4`) whose children all keep their natural width. Its contents depend on who is looking:

| Who | In the bar today | Natural width |
| --- | --- | --- |
| Visitor | menu button, brand, [Categories], theme switch, Sign in, Register | `374px` / `473px` with Categories |
| **Registered User** | menu button, brand, [Categories], Public / Private switch, theme switch, Sign out | `423px` |
| **Administrator** | the above plus an "Admin" label and five links | `1040px` |

The notes toolbar on `PublicFeedPage.tsx` and `NoteListPage.tsx` is a wrapping row with two groups. The right-hand group (Note Type filter, New note, List / Cards switcher) is `shrink-0`, so it keeps `336px` (visitor) or `443px` (signed in) even inside a `288px` page, which also stops its own `flex-wrap` from ever acting.

The header is not pushed by the **Sidebar Menu**; it always spans the viewport, so viewport breakpoints are the right tool here (unlike the note card grid, which lives inside the pushed content area).

### Component view (lightweight C4-inspired, ASCII)

```text
Web client (React SPA, apps/web)
+----------------------------------------------------------------------+
| Layout                                                               |
| +------------------------------------------------------------------+ |
| | Navigation bar                                                   | |
| |  [=] Notes  [Categories] [Public|Private]   ...inline items  [⋮] | |
| |                                                               |  | |
| |                              NavOverflowMenu (new) <----------+  | |
| |                              holds the items hidden at this width| |
| +------------------------------------------------------------------+ |
| +----------------+ +-----------------------------------------------+ |
| | Sidebar Menu   | | main                                          | |
| | (unchanged)    | |  PublicFeedPage / NoteListPage                | |
| |                | |   notes toolbar  <-- right group may wrap     | |
| |                | |   NoteCardList   (unchanged)                  | |
| +----------------+ +-----------------------------------------------+ |
+----------------------------------------------------------------------+
```

- Two boundaries change: the navigation bar inside `Layout`, and the toolbar row in the two listing pages.
- `NavOverflowMenu` is a new component used only by `Layout`.
- Assumption: no other page renders its own copy of these controls (confirmed by search).

### What sits where

| Viewport | In the bar | In the overflow menu |
| --- | --- | --- |
| `< 640px` | menu button, brand, Public / Private switch, `⋮` | Categories, administration links, theme switch, Sign in + Register or Sign out |
| `640px – 1279px` | the above plus Categories, theme switch, Sign in + Register or Sign out; `⋮` only for an **Administrator** | administration links |
| `>= 1280px` | everything, no `⋮` | nothing |

## Goals / Non-Goals

**Goals:**

- No horizontal page scroll on the **Public Feed** and the note list from `320px` upward, for all three roles.
- Every navigation destination and action stays reachable at every width.
- No visual or DOM change at `1280px` and above, so existing scenarios and habits are untouched.

**Non-Goals:**

- Fixing narrow-viewport overflow on the administration screens or the note editor.
- Redesigning the navigation, or moving anything into the **Sidebar Menu**.
- A general-purpose dropdown library; the menu follows the hand-rolled pattern already in `NoteActionsMenu`.

## Decisions

### 1. One overflow menu, with CSS breakpoints deciding what is inline

- **Decision**: Inline items get responsive visibility classes (`hidden sm:inline-flex` for theme switch, auth actions, and Categories; `hidden xl:flex` for the administration group). The `⋮` button is `sm:hidden` for visitors and non-administrators and `xl:hidden` for an **Administrator**. The menu's sections carry the complementary classes (`sm:hidden` on the theme / auth / Categories section, always shown administration section, since the button itself disappears at `xl`).
- **Rationale**: The header spans the viewport, so viewport breakpoints describe its room exactly. CSS visibility needs no resize listener and cannot flash the wrong layout on first paint. `640px` clears the widest non-administrator bar (`473px`); `1280px` clears the administrator bar (`1040px`) and matches the suite's default viewport.
- **Alternatives considered**:
  - *Measure the bar and move items one by one ("priority+" navigation)*: adapts to any label length, but needs a `ResizeObserver`, a measuring pass, and state; too much machinery for three fixed variants.
  - *`matchMedia` in React, as `Layout` already does for the sidebar*: works, but duplicates breakpoints in JavaScript and renders once with a guess.
  - *Move items into the **Sidebar Menu*** and *wrap the bar onto more rows*: rejected by the requester.

### 2. Render the menu's contents only while it is open, under their own test ids

- **Decision**: `NavOverflowMenu` mounts its panel only when open. Entries use `nav-menu-*` test ids (`nav-menu-login`, `nav-menu-register`, `nav-menu-sign-out`, `nav-menu-categories`, `nav-menu-admin-moderation`, …); the trigger is `nav-overflow-trigger` and the panel `nav-overflow-menu`.
- **Rationale**: The inline controls stay in the DOM when hidden by CSS. Reusing `sign-out` or `nav-login` inside the menu would give the existing page objects two matches for one test id. Distinct ids keep every existing locator unique.
- **Alternative considered**: render only one copy using a media query in React. Rejected with decision 1.

### 3. Follow the `NoteActionsMenu` interaction pattern

- **Decision**: Same behaviour as the existing `⋮` note menu: `aria-haspopup="menu"` and `aria-expanded` on the trigger, `role="menu"` / `role="menuitem"`, close on outside pointer-down, on Escape (returning focus to the trigger), and after choosing a link or action. The theme switch is embedded as the existing `ThemeToggle` and does not close the menu.
- **Rationale**: One menu behaviour across the app; no new dependency.
- **Alternative considered**: adopt a headless menu library. Out of proportion for one more menu.

### 4. Let the toolbar's right-hand group shrink and wrap

- **Decision**: Replace `shrink-0` with `min-w-0 max-w-full` on the right-hand group in both pages. Its existing `flex-wrap` then places the filter, New note, and the switcher on as many lines as needed, right-aligned.
- **Rationale**: Each control fits `288px` on its own (the widest, the filter, is about `180px`); only the forced single line overflowed.
- **Alternative considered**: icon-only switcher or a shorter filter on phones. Not needed to fit, and it would change how the controls read.

## Risks / Trade-offs

- [At `320px` a signed-in bar is tight: menu button, brand, Public / Private switch, and `⋮` come to roughly `275px` of the `288px` available] -> Verified by the `320px` scenarios; if it does not fit, tighten the brand's right margin rather than hide the switch.
- [Sign in is one tap further away on phones] -> Accepted with the overflow-menu choice; Register and Sign in are the first entries a visitor sees in the menu.
- [Two renderings of the same action (inline and in the menu) can drift] -> Both are produced from the same handlers and link targets in `Layout`; the menu receives them as props.
- [An **Administrator** between `640px` and `1279px` loses the always-visible administration links] -> They are one tap away, and unchanged from `1280px`.
- [Other screens may still scroll sideways at narrow widths] -> Out of scope and stated in the proposal; the requirement names the two listings.

## Migration Plan

Pure client-side change; ships with the web client build. Rollback is reverting the commit.

## Open Questions

None. No in-force ADR needs revisiting.
