# web-client

## ADDED Requirements

### Requirement: Toggle Admin Mode - An Administrator toggles administration features on or off from the header

The navigation bar SHALL offer an **Administrator** a switch turning administration UI on or off, defaulting
to off on non-admin pages and persisted across reloads until sign-out. When off, all administration navigation
MUST disappear as for a regular **Registered User**, leaving only the switch (inline from `640px`, in the
overflow menu below `640px`). Turning it off on `/admin/*` SHALL redirect to the active universe; opening
`/admin/*` directly SHALL turn it on. Non-admins MUST never see it.

#### Scenario: Admin mode starts off for an administrator on the note list

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
Then the admin mode switch is offered as off
And no administration navigation is offered
```

#### Scenario: Turning admin mode on reveals administration navigation and persists across reload

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
And Hans turns on admin mode
Then the admin mode switch is offered as on
And his note list is shown
And he is offered the moderation queue, the account list, all notes, categories, note types and favorites
When Hans reloads the page
Then the admin mode switch is offered as on
And the navigation bar shows "Moderation" inline
```

#### Scenario: Turning admin mode off from an administration screen returns to the active private universe

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
And Hans opens the administration area
And Hans turns off admin mode
Then his note list is shown
And the admin mode switch is offered as off
And no administration navigation is offered
```

#### Scenario: Turning admin mode off from an administration screen returns to the active public universe

```gherkin
Given Hans is signed in as an administrator
And 1 published notes exist
When Hans opens the public feed on a 1280 pixel wide viewport
And Hans opens the administration area
And Hans turns off admin mode
Then the public feed is shown
And the admin mode switch is offered as off
And no administration navigation is offered
```

#### Scenario: Opening an administration screen directly turns admin mode on automatically

```gherkin
Given Hans is signed in as an administrator
When Hans opens the administration area
Then the moderation queue screen is shown
And the admin mode switch is offered as on
And he is offered the moderation queue, the account list, all notes, categories, note types and favorites
```

#### Scenario: A regular user never sees the admin mode switch

```gherkin
Given Priya is signed in and holds the user role only
When Priya opens her note list on a 1280 pixel wide viewport
Then no admin mode switch is offered
And no administration navigation is offered to her
```

#### Scenario: A visitor never sees the admin mode switch

```gherkin
Given 1 published notes exist
When a visitor opens the landing page on a 1280 pixel wide viewport
Then no admin mode switch is offered
```

## MODIFIED Requirements

### Requirement: Fit Narrow Viewports - The navigation bar and notes toolbar never make the page scroll sideways

On the **Public Feed** and the note list, the page MUST NOT scroll horizontally at any viewport width from
`320px` upward, whoever is signed in. Navigation items that do not fit SHALL be reachable from one overflow
menu in the navigation bar. From `1280px` every item SHALL be shown inline and no overflow menu offered.

#### Scenario: A visitor on a 320 pixel viewport reaches sign-in and the theme switch from the overflow menu

```gherkin
Given 1 published notes exist
When a visitor opens the landing page on a 320 pixel wide viewport
Then the page does not scroll horizontally
When the visitor opens the navigation overflow menu
Then the navigation overflow menu offers "Sign in" and "Register"
And the navigation overflow menu offers the theme switch
When the visitor chooses "Sign in" from the navigation overflow menu
Then the sign-in page is shown
```

#### Scenario: A signed-in user on a 320 pixel viewport sees the whole note list and signs out from the overflow menu

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 320 pixel wide viewport
Then the page does not scroll horizontally
When Priya chooses "Sign out" from the navigation overflow menu
Then the public feed is shown
```

#### Scenario: A signed-in user on a mobile viewport does not scroll sideways

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 390 pixel wide viewport
Then the page does not scroll horizontally
```

#### Scenario: An administrator on a 320 pixel viewport reaches administration from the overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 320 pixel wide viewport
Then the page does not scroll horizontally
When Hans opens the navigation overflow menu
Then the navigation overflow menu offers the admin mode switch
And the navigation overflow menu does not offer administration links
When Hans turns on admin mode from the navigation overflow menu
Then the navigation overflow menu offers "Moderation", "Accounts", "All notes" and "Note types"
When Hans chooses "Moderation" from the navigation overflow menu
Then the moderation queue screen is shown
```

#### Scenario: An administrator on a 1024 pixel viewport keeps sign-out inline and finds administration in the overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1024 pixel wide viewport
Then the page does not scroll horizontally
And the navigation bar shows "Sign out" inline
And no navigation overflow menu is offered
When Hans turns on admin mode
And Hans opens the navigation overflow menu
Then the navigation overflow menu offers "Moderation", "Accounts", "All notes" and "Note types"
```

#### Scenario: A 1280 pixel viewport shows every navigation item inline with no overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
And Hans turns on admin mode
Then the page does not scroll horizontally
And the navigation bar shows "Moderation" inline
And the navigation bar shows "Sign out" inline
And no navigation overflow menu is offered
```
