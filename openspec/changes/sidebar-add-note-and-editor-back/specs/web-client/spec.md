# web-client

## ADDED Requirements

### Requirement: Start Note - A Registered User starts a Note from a floating button over the sidebar notes list

In the Private universe, the **Sidebar Menu** SHALL show a round add-note button floating over the lower
part of its notes list, on desktop and in the mobile drawer, staying in place while the list scrolls.
Clicking it SHALL open the note creation page. It MUST NOT be shown to visitors or in the Public universe.

#### Scenario: A signed-in user starts a note from the sidebar on desktop

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a desktop viewport
Then the sidebar notes list offers a round add note button at its lower right
When Priya clicks the add note button in the sidebar
Then the new note editor is shown
```

#### Scenario: The add note button stays in place while the sidebar notes list scrolls

```gherkin
Given Priya owns 25 private notes
When Priya opens her note list on a desktop viewport
And Priya scrolls the sidebar notes list to its end
Then the sidebar notes list offers a round add note button at its lower right
And the add note button does not cover the last sidebar note
```

#### Scenario: A signed-in user starts a note from the mobile drawer and the drawer closes

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 390 pixel wide viewport
And Priya opens the sidebar notes tab
And Priya clicks the add note button in the sidebar
Then the new note editor is shown
And the sidebar menu is closed
```

#### Scenario: The add note button is not offered in the public universe

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a desktop viewport
And Priya switches to the "public" universe
Then the sidebar notes list offers no add note button
```

#### Scenario: The add note button is not offered to a visitor

```gherkin
Given 1 published notes exist
When a visitor opens the landing page on a desktop viewport
Then the sidebar notes list offers no add note button
```

### Requirement: Leave Editor - The editor leads back to the Note and never discards unsaved changes silently

The note editor SHALL offer a back control leading to the **Note**'s display page, or to the note list for a
**Note** not yet saved. With unsaved changes it MUST first ask, in the page, whether to discard them, and
SHALL leave only when the user confirms; otherwise the editor keeps everything typed.

#### Scenario: Going back from an unchanged editor shows the note

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya chooses "Edit" from the action menu of "Draft essay"
And Priya goes back from the editor
Then the owner note detail page for "Draft essay" is shown
```

#### Scenario: Going back with unsaved changes asks first and keeps them when the user stays

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya goes back from the editor
Then she is asked whether to discard her unsaved changes
When Priya chooses to keep editing
Then the editor still holds the text "# Ownership"
```

#### Scenario: Discarding unsaved changes shows the note as it was saved

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya goes back from the editor
And Priya chooses to discard her changes
Then the owner note detail page for "Draft note" is shown
And the owner note does not show the text "Ownership"
```

#### Scenario: Going back from a note not yet saved shows the note list

```gherkin
When Priya opens the new note editor
And Priya goes back from the editor
Then her note list is shown
```
