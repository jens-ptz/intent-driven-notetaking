# web-client

## ADDED Requirements

### Requirement: Lay Out Note Cards - Note cards are never squeezed below 300px to share a row

In the Cards view of every **Note** listing, a row SHALL hold only as many note cards as fit at `300px` or
wider each within the listing's available width, and MUST NOT hold more than 3. Below `300px` of available
width, the listing SHALL show one card per row filling that width without horizontal page scrolling.

#### Scenario: Desktop with the sidebar open shows two cards per row

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a desktop viewport
And the visitor switches the public notes view to "cards"
Then the public notes view shows 2 cards per row
And every public note card is at least 300 pixels wide
```

#### Scenario: Closing the sidebar makes room for three cards per row and never more

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a desktop viewport
And the visitor switches the public notes view to "cards"
And the visitor toggles the sidebar menu button
Then the public notes view shows 3 cards per row
And every public note card is at least 300 pixels wide
```

#### Scenario: Mobile shows one card per row

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a mobile viewport
And the visitor switches the public notes view to "cards"
Then the public notes view shows 1 cards per row
And every public note card is at least 300 pixels wide
```

#### Scenario: A viewport too narrow for 300 pixels shrinks the card instead of scrolling sideways

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a 320 pixel wide viewport
And the visitor switches the public notes view to "cards"
Then the public notes view shows 1 cards per row
And every public note card fits the page without horizontal scrolling
```

#### Scenario: The signed-in note list applies the same minimum card width

```gherkin
Given Priya owns a private note titled "Shopping list"
And Priya owns a private note titled "Draft essay"
And Priya owns a private note titled "Reading log"
When Priya opens her note list on a desktop viewport
And Priya switches her note list view to "cards"
Then her note list shows 2 cards per row
And every note card in her note list is at least 300 pixels wide
```
