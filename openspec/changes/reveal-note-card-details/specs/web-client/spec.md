# web-client

## ADDED Requirements

### Requirement: Reveal Card Details - A note card shows title and text, and its details only when pointed at

A note card SHALL show only its title, across the card's full width, and its text. When the pointer is
over the card, focus is inside it, or it is long-pressed on a touch screen, a band over the title SHALL show
**Publication State**, **Note Type** and menu with **Owner** and updated date beneath, and a band at the
bottom SHALL show the **Tags**. Showing them MUST NOT change the card's size, and a long press MUST NOT
open the **Note**.

#### Scenario: A card at rest shows only its title and text

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
Then the card for "Stoic Ethics" shows its title and its text
And the card for "Stoic Ethics" hides its publication state, note type, menu, owner, date and tags
```

#### Scenario: The title uses the full width of the card

```gherkin
Given Priya owns a note titled "A rather long title that would wrap early beside badges"
When Priya opens her note list in the cards view
Then the title of the card for "A rather long title that would wrap early beside badges" is as wide as the card's text
```

#### Scenario: Pointing at a card reveals its details in two bands

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya points at the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
And the card for "Stoic Ethics" shows its owner and its updated date under the top band
And the bottom band of the card for "Stoic Ethics" shows the tag "stoicism"
And the card for "Stoic Ethics" still shows its text
```

#### Scenario: Revealing the details does not change the card's size

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
And Priya owns a note titled "Seneca" tagged "stoicism"
When Priya opens her note list in the cards view
And Priya points at the card for "Stoic Ethics"
Then the card for "Stoic Ethics" has the size it had at rest
And the card for "Seneca" has not moved
```

#### Scenario: Moving the pointer away hides the details again

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya points at the card for "Stoic Ethics"
And Priya moves the pointer off the cards
Then the card for "Stoic Ethics" hides its publication state, note type, menu, owner, date and tags
```

#### Scenario: Keyboard focus inside a card reveals its details

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya moves keyboard focus to the title of the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
```

#### Scenario: The details stay while the card's menu is open

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya opens the action menu of the card for "Stoic Ethics"
And Priya moves the pointer off the cards
Then the action menu of the card for "Stoic Ethics" is still open
```

#### Scenario: A long press on a touch screen reveals the details without opening the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list on a touch screen
And Priya long-presses the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
And her note list is still shown
```

#### Scenario: A tap on a touch screen still opens the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list on a touch screen
And Priya taps the card for "Stoic Ethics"
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: A public card reveals type, owner, date and tags, and no menu

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
When a visitor opens the public feed
Then the public card for "Stoic Ethics" shows its title and its text
And the public card for "Stoic Ethics" hides its note type, owner, date and tags
When the visitor points at the public card for "Stoic Ethics"
Then the public card for "Stoic Ethics" shows its note type, its owner, its updated date and the tag "stoicism"
And the public card for "Stoic Ethics" has no publication state and no action menu button
```
