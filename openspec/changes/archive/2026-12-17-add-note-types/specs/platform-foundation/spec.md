# platform-foundation Specification

## MODIFIED Requirements

### Requirement: Remove Record - Removal is always a Soft Delete

Every delete of an **Account**, a **Note**, a **Category** or an unused **Note Type** SHALL be recorded as
a **Soft Delete**. Soft-deleted records MUST be absent from every read path, including owner listings,
administrator listings, the **Category Index**, the **Note Types** list and the **Public Feed**. The
platform MUST NOT expose an operation that permanently removes an **Account**, a **Note**, a **Category**
or a **Note Type**.

#### Scenario: A deleted note is gone from every listing

```gherkin
Given Priya owns a note titled "Draft"
When Priya deletes that note
Then the note is absent from her note list
And reading that note reports it does not exist
```

#### Scenario: An administrator does not see soft-deleted notes either

```gherkin
Given Priya has deleted her note titled "Draft"
When Hans lists all notes as an administrator
Then the note titled "Draft" is absent from the results
```

#### Scenario: An administrator does not see soft-deleted categories either

```gherkin
Given the category "Aesthetics" exists
And Hans is signed in as an administrator
When Hans deletes the category "Aesthetics"
Then "Aesthetics" is absent from the administrator category list
```

#### Scenario: An administrator does not see soft-deleted note types either

```gherkin
Given Hans is signed in as an administrator
And the note type "Timeline" exists with no notes
When Hans deletes the note type "Timeline"
Then "Timeline" is absent from the administrator note type list
```

### Requirement: Identify Record - Records carry autoincrement integer identifiers

Every **Account**, **Note**, **Tag**, **Category** and **Note Type** SHALL be identified by an integer
assigned by the database in increasing order. Identifiers MUST NOT be reused after a **Soft Delete**.

#### Scenario: Successively created notes receive increasing identifiers

```gherkin
Given Priya is signed in
When Priya creates a note titled "First"
And Priya creates a note titled "Second"
Then the identifier of "Second" is greater than the identifier of "First"
```

## ADDED Requirements

### Requirement: Seed Note Types - Built-in Note Types are seeded idempotently

Platform initialization SHALL guarantee that the 13 built-in **Note Types** (`standard`, `person`,
`concept`, `quote`, `extract`, `image`, `video`, `audio`, `code`, `web-bookmark`, `chart`, `equation`,
`diagram`) exist after initializing an empty database. Re-running initialization MUST be idempotent: it
MUST NOT duplicate **Note Types**, overwrite **Administrator** edits, or resurrect a soft-deleted unused
**Note Type** (except keeping `standard` available).

#### Scenario: Built-in note types are present after a fresh initialization

```gherkin
Given an empty platform database
When the platform is initialized
Then 13 built-in note types exist
And the note types list includes "Standard", "Quote", "Web Bookmark" and "Diagram"
```

#### Scenario: Re-initializing does not duplicate note types or resurrect a deleted unused one

```gherkin
Given an initialized platform holding the seeded note types
And Hans is signed in as an administrator
When Hans deletes the note type "Chart"
And the platform is initialized again
Then 12 live note types exist
And "Chart" is absent from the note types list
```
