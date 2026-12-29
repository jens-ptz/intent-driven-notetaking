# web-client

## ADDED Requirements

### Requirement: Filter and Update Editorial Status - Signed-in users view, edit, and filter Notes by Editorial Status

In the Private universe, **Note** cards SHALL show an **Editorial Status** badge for non-`Done` states and
omit it for `Done`. The detail page SHALL show all five statuses with one-click editing for editors; the
editor SHALL select it (default `Draft` on new **Notes**). The `/notes` toolbar SHALL offer a collapsible
checkbox filter (`All`, `None`, `Not done`, per-row `only`) synced with `?status=` and the **Sidebar Menu**.

#### Scenario: Card previews show non-done editorial statuses and hide done

```gherkin
Given Priya owns a private note titled "Rough Outline" with editorial status "DRAFT"
And Priya owns a private note titled "Needs Check" with editorial status "NEEDS_REVIEW"
And Priya owns a private note titled "Polished Essay" with editorial status "DONE"
When Priya opens her note list on a desktop viewport
Then the note card for "Rough Outline" shows the editorial status "Draft"
And the note card for "Needs Check" shows the editorial status "Needs review"
And the note card for "Polished Essay" shows no editorial status badge
```

#### Scenario: The detail page shows all statuses including done and lets an editor change status in one click

```gherkin
Given Priya owns a private note titled "Working Essay" with editorial status "IN_REVIEW"
When Priya opens her note "Working Essay"
Then the note detail shows the editorial status "In review"
When Priya changes the note's editorial status on the detail page to "Done"
Then the note detail shows the editorial status "Done"
When Priya opens her note list on a desktop viewport
Then the note card for "Working Essay" shows no editorial status badge
```

#### Scenario: An author picks the editorial status in the note editor

```gherkin
Given Priya is signed in
When Priya creates a note titled "Editor Draft" with text "Body text" and editorial status "In progress" in the browser
Then the note detail shows the editorial status "In progress"
```

#### Scenario: The collapsible status filter supports single-status, not-done, none, and all selection

```gherkin
Given Priya owns a private note titled "Draft Card" with editorial status "DRAFT"
And Priya owns a private note titled "Review Card" with editorial status "NEEDS_REVIEW"
And Priya owns a private note titled "Done Card" with editorial status "DONE"
When Priya opens her note list on a desktop viewport
And Priya selects only the editorial status "Needs review" in the status filter
Then her note list shows "Review Card"
And her note list does not show "Draft Card"
And her note list does not show "Done Card"
When Priya chooses "Not done" in the status filter
Then her note list shows "Draft Card"
And her note list shows "Review Card"
And her note list does not show "Done Card"
When Priya chooses "None" in the status filter
Then her note list does not show "Draft Card"
And her note list does not show "Review Card"
When Priya chooses "All" in the status filter
Then her note list shows "Draft Card"
And her note list shows "Review Card"
And her note list shows "Done Card"
```
