# web-client

## MODIFIED Requirements

### Requirement: Manage Notes - A Registered User works with their own Notes in the browser

The note list SHALL show only the **Registered User**'s **Notes** in the shared **List** / **Cards**
layout with a **Note Type** filter and view switcher, showing title, **Publication State**, **Note
Type**, updated date, abstract or ≤ 140-char snippet, and linked **Tags**. Clicking a card or title
SHALL open `/notes/:id` in view mode. A `⋮` menu in the card header, right of the badges, SHALL offer
**Edit**, **Request publication** (when private), **Withdraw** (when published), and **Delete**.

#### Scenario: The note list shows publication state

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
When Priya opens her note list
Then "Shopping list" is shown as private
And "Rust notes" is shown as published
```

#### Scenario: A user deletes a note from the list

```gherkin
Given Priya owns a note titled "Shopping list"
When Priya deletes it from her note list
Then "Shopping list" is no longer listed
```

#### Scenario: A user filters their note list by note type and switches views

```gherkin
Given Priya owns a private note titled "Plain thought" of type "standard"
And Priya owns a private note titled "Seneca" of type "person"
When Priya opens her note list
And Priya switches her note list view to "cards"
Then her note list view is in "cards" mode
When Priya filters her note list by note type "Person"
Then her note list shows only "Seneca"
```

#### Scenario: Clicking a note card in the note list opens view mode

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya clicks the card of "Draft essay"
Then the owner note detail page for "Draft essay" is shown
```

#### Scenario: A user opens the editor from the note action menu

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya chooses "Edit" from the action menu of "Draft essay"
Then the note editor for "Draft essay" is shown
```

#### Scenario: A user requests publication and withdraws from the action menu

```gherkin
Given Priya owns a private note titled "Draft essay"
And Priya owns a published note titled "Rust notes"
When Priya opens her note list
And Priya chooses "Request publication" from the action menu of "Draft essay"
Then "Draft essay" is shown as pending publication
When Priya chooses "Withdraw" from the action menu of "Rust notes"
Then "Rust notes" is shown as private
```

#### Scenario: The action menu button of a note card sits in its header, right of the badges

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
Then the action menu button of "Draft essay" is in the card header to the right of its badges
And the footer of "Draft essay" holds no action menu button
When Priya switches her note list to the cards view
Then the action menu button of "Draft essay" is in the card header to the right of its badges
```

### Requirement: View Owned Note - An Owner reads a Note in view mode and invokes its actions

The `/notes/:id` route SHALL require a session and show the **Owner**'s **Note** in a read-only card:
title, **Publication State**, **Note Type**, updated date, any rejection reason, optional sanitized
abstract, sanitized markdown body, and linked **Tags** (plus **Categories** when enabled). Its `⋮`
menu, in the header right of the badges, SHALL offer **Edit**, **Duplicate** (a private
`"<title> copy"` ≤ 200 chars, opened in the editor), **Request publication**, **Withdraw**, and
**Delete**.

#### Scenario: An owner reads their note in view mode

```gherkin
Given Priya owns a private note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
When Priya opens the owner note detail page for "Stoic Ethics"
Then the owner note detail page shows "Stoic Ethics" as private
And the owner note detail page shows the abstract "A brief Stoic guide."
```

#### Scenario: An owner duplicates a note from the detail view

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief guide."
When Priya opens the owner note detail page for "Stoic Ethics"
And Priya chooses "Duplicate" from the detail action menu
Then the note editor for "Stoic Ethics copy" is shown
And the editor shows the abstract "A brief guide."
And the editor shows the note as private
```

#### Scenario: An owner deletes a note from the detail view

```gherkin
Given Priya owns a private note titled "Temporary draft"
When Priya opens the owner note detail page for "Temporary draft"
And Priya chooses "Delete" from the detail action menu
Then her note list is shown
And "Temporary draft" is no longer listed
```

#### Scenario: The action menu button of a note page sits in its header, right of the badges

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note "Draft essay"
Then the detail action menu button is in the header to the right of the badges
And the note page shows no footer
```

#### Scenario: The header keeps the action menu button on a narrow viewport

```gherkin
Given Priya owns a private note titled "A rather long title for a narrow phone screen"
When Priya opens her note "A rather long title for a narrow phone screen" on a 320 pixel wide viewport
Then the detail action menu button is in the header to the right of the badges
And the page does not scroll horizontally
```
