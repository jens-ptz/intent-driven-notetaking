# platform-foundation Specification

## ADDED Requirements

### Requirement: Seed Categories - Philosophy Categories are seeded idempotently

Platform initialization SHALL guarantee that the 22 curated philosophy **Categories** (Western historical
periods, contemporary branches and non-Western traditions) exist after initializing an empty database.
Re-running initialization MUST be idempotent: it MUST NOT duplicate **Categories**, overwrite
**Administrator** edits, or resurrect a soft-deleted **Category**.

#### Scenario: Philosophy categories are present after a fresh initialization

```gherkin
Given an empty platform database
When the platform is initialized
Then 22 philosophy categories exist
And the category index includes "Ancient Philosophy", "Ethics" and "Indian Philosophy"
```

#### Scenario: Re-initializing does not duplicate categories or resurrect a deleted one

```gherkin
Given an initialized platform holding the seeded categories
And Hans is signed in as an administrator
When Hans deletes the category "Aesthetics"
And the platform is initialized again
Then 21 live categories exist
And "Aesthetics" is absent from the category index
```

## MODIFIED Requirements

### Requirement: Remove Record - Removal is always a Soft Delete

Every delete of an **Account**, a **Note** or a **Category** SHALL be recorded as a **Soft Delete**.
Soft-deleted records MUST be absent from every read path, including owner listings, administrator listings,
the **Category Index** and the **Public Feed**. The platform MUST NOT expose an operation that permanently
removes an **Account**, a **Note** or a **Category**.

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

### Requirement: Identify Record - Records carry autoincrement integer identifiers

Every **Account**, **Note**, **Tag** and **Category** SHALL be identified by an integer assigned by the
database in increasing order. Identifiers MUST NOT be reused after a **Soft Delete**.

#### Scenario: Successively created notes receive increasing identifiers

```gherkin
Given Priya is signed in
When Priya creates a note titled "First"
And Priya creates a note titled "Second"
Then the identifier of "Second" is greater than the identifier of "First"
```
