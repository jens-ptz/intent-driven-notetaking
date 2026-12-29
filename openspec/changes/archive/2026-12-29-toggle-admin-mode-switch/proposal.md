## Why

An **Administrator** who uses the platform for everyday reading and note-taking currently sees all administration navigation links (`Moderation`, `Accounts`, `All notes`, `Manage categories`, `Note types`, `Favorites`) permanently in the header (or overflow menu below `xl`). Adding a header switch lets an **Administrator** toggle administration features on only when needed and otherwise experience the same clean interface as a regular **Registered User**, leaving only the switch itself to turn administration features back on.

## What Changes

- Add an **Administrator**-only header switch (`Admin`) that defaults to OFF on normal pages (`/` and `/notes`) and persists its state in `localStorage` (`admin-mode`) while signed in (cleared on sign-out).
- When the switch is OFF, hide all administration UI — both the inline administration navigation bar (`nav-admin`) and the `Admin` section of the navigation overflow menu — and revert the overflow menu trigger breakpoint to regular-user visibility (`md:hidden` instead of `xl:hidden`), leaving only the `Admin` switch (inline from `sm` upward, and inside the overflow menu below `sm` so `320px` viewports never scroll horizontally).
- When the switch is turned ON, stay on the current page and reveal all administration navigation links (inline from `xl` upward, in the overflow menu below `xl`).
- When the switch is turned OFF while viewing any `/admin/*` screen, hide the administration UI and redirect the **Administrator** back to their active universe (`/` for Public or `/notes` for Private).
- When an **Administrator** navigates directly to an `/admin/*` URL (for example via a bookmark or direct link) while the switch is OFF, automatically turn the switch ON so the administration screen and navigation work seamlessly.
- Never render the `Admin` switch or any administration UI for non-admin **Registered Users** or anonymous visitors.

## Capabilities

### New Capabilities

<!-- None: this change extends the existing web-client capability. -->

### Modified Capabilities

- `web-client`: Add the **Administrator**-only header switch (`Toggle Admin Mode`) with default-OFF behavior, `localStorage` persistence, redirect on turning OFF from `/admin/*`, auto-ON on direct `/admin/*` navigation, and update `Fit Narrow Viewports` administrator scenarios to reflect default-OFF admin mode.

## Impact

- `apps/web/src/components/Layout.tsx`: Add admin mode state (`localStorage` key `admin-mode`), auto-ON effect for `/admin/*` routes, redirect to active universe when toggled OFF from `/admin/*`, clear on sign-out, render the compact `Admin` switch inline (`sm+`), and gate `nav-admin` and overflow menu visibility on `isAdmin && adminMode`.
- `apps/web/src/components/NavOverflowMenu.tsx`: Support rendering the `Admin` switch inside the overflow menu on `< sm` viewports (matching the theme switch pattern) without closing the menu when toggled ON so `320px` users can immediately access revealed admin links.
- `acceptance-tests/`: Add browser page-object helpers and step definitions in `acceptance-tests/support/pages/index.js` and `acceptance-tests/step-definitions/web-client.steps.js` covering all new and updated `web-client` scenarios.
- No backend API, database schema, or permission guard changes: API authorization (`Role` checks) and SPA `/admin/*` route guards remain unchanged.
