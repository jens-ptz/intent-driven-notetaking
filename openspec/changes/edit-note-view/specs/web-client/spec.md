# web-client Specification

## MODIFIED Requirements

### Requirement: Manage Notes - A Registered User works with their own Notes in the browser

The note list SHALL show only the signed-in **Registered User**'s **Notes** with each one's
**Publication State**, and SHALL offer creating (opening `/notes/new`), opening and deleting a **Note**.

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

### Requirement: Edit Note - The editor writes markdown, Tags and Publication Requests

The editor SHALL offer **Edit** and **Preview** tabs, an optional 140-character markdown abstract with a
live remaining counter (`<N> left`), a **Note Type** dropdown defaulting to `Standard` on new **Notes**
(fixed once saved), a **Categories** dropdown with grouped checkboxes, a **Tags** chip list with type-ahead
completion for existing **Tags**, a dirty-state marker gating **Save** (active only when modified), and
**Publication Request** controls showing pending/rejected status.

#### Scenario: A user writes markdown and sees it previewed

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya switches to the preview tab
Then the preview shows "Ownership" as a heading
```

#### Scenario: A user enters an abstract and sees the remaining character count

```gherkin
Given Priya is editing a note
Then the abstract counter shows "140 left"
When Priya enters an abstract of 74 characters
Then the abstract counter shows "66 left"
When Priya saves the note
Then the editor shows the saved abstract
```

#### Scenario: A user chooses a note type on a new note and sees it fixed after saving

```gherkin
Given Priya is signed in
When Priya opens the new note editor
Then the note type selector defaults to "Standard"
When Priya selects the note type "Quote" and enters the title "Meditations"
And Priya saves the note
Then the editor shows the note type "Quote" as fixed
```

#### Scenario: A user tags a note from the editor

```gherkin
Given the tag "stoicism" exists on the platform
And Priya is editing a note
When Priya types "stoi" into the tag input
Then the tag suggestions offer "stoicism"
When Priya selects the tag suggestion "stoicism"
And Priya adds the tag "Rust Lang"
And Priya saves the note
Then the note is shown with the tags "stoicism" and "rust-lang"
```

#### Scenario: A user assigns categories to a note from the editor

```gherkin
Given the category "Ancient Philosophy" exists
And the category "Ethics" exists
And Priya is editing a note
When Priya opens the categories dropdown
And Priya checks the categories "Ancient Philosophy" and "Ethics"
And Priya saves the note
Then the note is shown with the categories "Ancient Philosophy" and "Ethics"
```

#### Scenario: The dirty marker and save button reflect unsaved modifications

```gherkin
Given Priya owns a private note titled "Rust notes"
When Priya opens that note in the editor
Then the note is not marked as modified
And the save button is disabled
When Priya types "# Updated" into the editor
Then the note is marked as modified
And the save button is enabled
When Priya saves the note
Then the note is not marked as modified
And the save button is disabled
```

#### Scenario: A user requests publication and sees the pending state

```gherkin
Given Priya owns a private note titled "Rust notes"
When Priya requests publication from the editor
Then the note is shown as pending publication
```

#### Scenario: A rejected note shows the administrator's reason

```gherkin
Given Hans rejected Priya's note "Rust notes" with the reason "needs a summary"
When Priya opens that note
Then she is shown the rejection reason "needs a summary"
```
