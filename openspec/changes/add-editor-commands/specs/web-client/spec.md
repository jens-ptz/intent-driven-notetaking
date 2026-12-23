# web-client

## ADDED Requirements

### Requirement: Use Editor Commands - The editor's command bar cancels, deletes and views with a question first

The editor's command bar SHALL offer **Cancel**, **Delete** and **View**. Cancel SHALL lead to the
**Note**'s display page, asking first when there are unsaved changes. Delete MUST always ask first, then
delete the **Note** and show the note list filtered by the selected **Tags**. View SHALL lead to the
display page, asking first to save unsaved changes. A **Note** not yet saved has no Delete; a user
without the right to delete MUST NOT be offered it.

#### Scenario: Cancel without changes shows the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya chooses "Cancel" in the editor command bar
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: Cancel with changes asks, and discarding shows the unchanged note

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Something else entirely." into the editor
And Priya chooses "Cancel" in the editor command bar
Then the editor asks whether to discard the changes
When Priya discards the changes
Then the note page for "Stoic Ethics" is shown
And the note page shows the text "Virtue is the only good."
```

#### Scenario: Cancel with changes can be declined

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Something else entirely." into the editor
And Priya chooses "Cancel" in the editor command bar
And Priya keeps editing
Then the editor text is still "Something else entirely."
```

#### Scenario: Delete asks, deletes, and shows the list for the selected tags

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
And Priya owns a note titled "Seneca" tagged "stoicism"
And Priya owns a note titled "Shopping list" tagged "errands"
When Priya opens her note list
And Priya selects the tag "stoicism" in the sidebar
And Priya opens the editor for "Stoic Ethics" from the note list
And Priya chooses "Delete" in the editor command bar
Then the editor asks whether to delete "Stoic Ethics"
When Priya confirms the deletion
Then her note list for the tag "stoicism" is shown
And her note list shows "Seneca"
And "Stoic Ethics" is no longer listed
And "Shopping list" is no longer listed
```

#### Scenario: Delete warns that unsaved changes are lost and can be declined

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Something else entirely." into the editor
And Priya chooses "Delete" in the editor command bar
Then the editor asks whether to delete "Stoic Ethics"
And the question says that unsaved changes will be lost
When Priya declines the deletion
Then the editor text is still "Something else entirely."
And Priya still owns a note titled "Stoic Ethics"
```

#### Scenario: View without changes shows the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya chooses "View" in the editor command bar
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: View with changes asks to save, saves, and shows the new text

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Virtue is sufficient for happiness." into the editor
And Priya chooses "View" in the editor command bar
Then the editor asks whether to save the changes
When Priya saves and views
Then the note page for "Stoic Ethics" is shown
And the note page shows the text "Virtue is sufficient for happiness."
```

#### Scenario: View with changes can be declined

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Virtue is sufficient for happiness." into the editor
And Priya chooses "View" in the editor command bar
And Priya keeps editing instead of viewing
Then the editor text is still "Virtue is sufficient for happiness."
And reading the note "Stoic Ethics" shows the text "Virtue is the only good."
```

#### Scenario: A note not yet saved has no Delete, and Cancel leads to the list

```gherkin
Given Priya holds an account
When Priya opens the new note editor
Then the editor command bar offers no "Delete"
And the editor command bar does not allow "View"
When Priya chooses "Cancel" in the editor command bar
Then her note list is shown
```

#### Scenario: View saves a new note and shows it

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya titles the note "Fresh thought"
And Priya types "First line." into the editor
And Priya chooses "View" in the editor command bar
And Priya saves and views
Then the note page for "Fresh thought" is shown
And the note page shows the text "First line."
```

#### Scenario: A user who may edit but not delete is not offered Delete

```gherkin
Given Marek owns a private note titled "Shared essay"
And Marek grants Priya rights "READ,EDIT" on "Shared essay"
When Priya opens the editor for "Shared essay"
Then the editor command bar offers no "Delete"
And the editor command bar offers "Cancel"
And the editor command bar offers "View"
```
