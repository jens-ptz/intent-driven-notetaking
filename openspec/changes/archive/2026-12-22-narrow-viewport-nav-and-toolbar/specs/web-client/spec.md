# web-client

## ADDED Requirements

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
When Hans opens the navigation overflow menu
Then the navigation overflow menu offers "Moderation", "Accounts", "All notes" and "Note types"
```

#### Scenario: A 1280 pixel viewport shows every navigation item inline with no overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
Then the page does not scroll horizontally
And the navigation bar shows "Moderation" inline
And the navigation bar shows "Sign out" inline
And no navigation overflow menu is offered
```
