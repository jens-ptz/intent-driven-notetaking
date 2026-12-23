# web-client

## ADDED Requirements

### Requirement: Edit By Double Click - Double-clicking a displayed Note opens its editor for a user who may edit

On a **Note**'s display page in the Private universe, a double-click on the **Note** SHALL open its editor
when the user has the right to edit it. For a user without that right a double-click MUST NOT open the
editor. A double-click on a link, a control or a media player MUST be left to that element.

#### Scenario: An owner double-clicks the text and the editor opens

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens her note "Stoic Ethics"
And Priya double-clicks the text of the note
Then the note editor for "Stoic Ethics" is shown
```

#### Scenario: A reader without the right to edit stays on the note

```gherkin
Given Marek owns a private note titled "Shared essay"
And Marek grants Priya rights "READ" on "Shared essay"
When Priya opens her note "Shared essay"
And Priya double-clicks the text of the note
Then the note page for "Shared essay" is shown
```

#### Scenario: Double-clicking a control is left to the control

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens her note "Stoic Ethics"
And Priya double-clicks the action menu button of the note
Then the note page for "Stoic Ethics" is shown
```
