## 1. Acceptance Tests First (Red Phase)

- [ ] 1.1 Add browser page-object helpers in `acceptance-tests/support/pages/index.js` (`NavigationPage`: inline `adminModeToggle()`, `overflowAdminModeToggle()`, `toggleAdminMode()`, `toggleOverflowAdminMode()`, `adminModeState()`, and `hasAdminLinksInOverflow()`) and step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for default-OFF admin mode, toggling ON/OFF inline and from the overflow menu, reload persistence, redirect to active universe on OFF from `/admin/*`, auto-ON on direct `/admin/*` navigation, and non-admin/visitor invisibility; run the new and modified `web-client` scenarios and confirm they fail for the right reason.

## 2. Web Client Implementation (`apps/web`)

- [ ] 2.1 Update `apps/web/src/components/NavOverflowMenu.tsx` to support rendering an **Administrator**-only `Admin` mode switch inside a `sm:hidden` section (`data-testid="nav-menu-admin-mode-toggle"`, `aria-pressed`) without closing the menu when toggled ON, and to close the menu automatically on route navigation.
- [ ] 2.2 Update `apps/web/src/components/Layout.tsx` to add `adminMode` state backed by `localStorage` (`admin-mode`, default `false`, cleared on sign-out), derive `showAdminUi = isAdmin && adminMode` to gate inline `nav-admin`, overflow `Admin` links, and overflow trigger visibility (`showAdminUi ? 'xl:hidden' : user ? 'md:hidden' : 'sm:hidden'`), render the inline `Admin` switch (`data-testid="admin-mode-toggle"`, `hidden sm:inline-flex`), auto-enable on `[isAdmin, isAdminRoute]` without re-triggering on toggle-OFF, redirect to the active universe (`/` or `/notes`) when toggled OFF from `/admin/*`, and keep all inline items within `1280px` with zero horizontal overflow.

## 3. Verification

- [ ] 3.1 Build `apps/web` cleanly and run the full `web` **Acceptance Suite** (`VITE_FEATURE_CATEGORIES=true`, `DB_PORT=5434`) until 100% of scenarios pass with zero pending or undefined steps and zero horizontal overflow from `320px` to `1280px`.
- [ ] 3.2 Run `openspec validate toggle-admin-mode-switch --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.
