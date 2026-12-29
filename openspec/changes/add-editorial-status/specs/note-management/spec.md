# note-management

## ADDED Requirements

### Requirement: Manage Editorial Status - Owners and Collaborators track and filter Note editorial maturity

Every **Note** SHALL carry an **Editorial Status** (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, or
`DONE`), defaulting to `DRAFT` on creation (with optional override) and backfilled to `DONE` for pre-existing
**Notes**. Users with `EDIT` right SHALL update it; `READ`-only users MUST be refused. Changing only
**Editorial Status** MUST NOT re-moderate a published **Note**, `GET /api/v1/notes` SHALL filter by `?status=`,
and public responses MUST omit **Editorial Status**.

#### Scenario: A newly created note defaults to draft editorial status

```gherkin
Given Priya is signed in
When Priya creates a note titled "Kantian Ethics"
Then reading the note shows the editorial status "DRAFT"
```

#### Scenario: A note can be created with an explicit editorial status

```gherkin
Given Priya is signed in
When Priya creates a note titled "Finished Sketch" with editorial status "IN_PROGRESS"
Then reading the note shows the editorial status "IN_PROGRESS"
```

#### Scenario: An owner and an editing collaborator can update editorial status while a reader cannot

```gherkin
Given Priya owns a private note titled "Shared Essay"
And Priya has granted Marek collaborator access to "Shared Essay"
And Priya has granted Nadia reader access to "Shared Essay"
When Marek changes the editorial status of "Shared Essay" to "IN_REVIEW"
Then reading the note shows the editorial status "IN_REVIEW"
When Nadia tries to change the editorial status of "Shared Essay" to "DONE"
Then the change is refused
```

#### Scenario: Changing only editorial status on a published note does not trigger re-moderation

```gherkin
Given Priya owns a published note titled "Public Kant"
When Priya changes the editorial status of "Public Kant" to "NEEDS_REVIEW"
Then reading the note shows the editorial status "NEEDS_REVIEW"
And "Public Kant" remains published
And the public feed does not expose editorial status on "Public Kant"
```

#### Scenario: Notes can be filtered by one or more editorial statuses

```gherkin
Given Priya owns a private note titled "Draft Note" with editorial status "DRAFT"
And Priya owns a private note titled "Review Note" with editorial status "NEEDS_REVIEW"
And Priya owns a private note titled "Done Note" with editorial status "DONE"
When Priya lists her notes filtered by editorial status "draft,needs-review"
Then she sees "Draft Note"
And she sees "Review Note"
And she does not see "Done Note"
When Priya lists her notes filtered by editorial status "none"
Then she does not see "Draft Note"
And she does not see "Done Note"
```
