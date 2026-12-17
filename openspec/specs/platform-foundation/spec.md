# platform-foundation Specification

## Purpose

The invariants every other capability depends on: the always-present **Seed Administrator**,
**Soft Delete** as the only removal semantic, and autoincrement integer identifiers.

## Requirements

### Requirement: Seed Administrator - Seed Administrator always exists

The platform SHALL guarantee that an **Administrator** **Account** with user name `hans.admin` and
password `p@assw0rt` is present in every initialized environment. Initialization MUST be idempotent:
running it against a database that already holds the **Seed Administrator** MUST NOT create a second
**Account** and MUST NOT alter the existing one.

#### Scenario: Seed Administrator is present after a fresh initialization

```gherkin
Given an empty platform database
When the platform is initialized
Then an administrator account named "hans.admin" exists
And that account holds the admin role
```

#### Scenario: Re-initializing does not duplicate the Seed Administrator

```gherkin
Given an initialized platform holding the seed administrator
When the platform is initialized again
Then exactly one account named "hans.admin" exists
```

#### Scenario: Seed Administrator signs in with the documented credentials

```gherkin
Given an initialized platform
When Hans signs in as "hans.admin" with the password "p@assw0rt"
Then he is signed in as an administrator
```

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

### Requirement: Seed Categories - Philosophy Categories are seeded idempotently

Platform initialization SHALL guarantee that the 22 curated philosophy **Categories** exist in an empty
database—10 in **Category Group** `SUBJECTS`, 6 in `REGIONS`, and 6 in `PERIODS` with chronological
`sortOrder` 1 to 6. Re-running initialization MUST be idempotent: it MUST NOT duplicate **Categories**,
overwrite **Administrator** edits, or resurrect a soft-deleted **Category**.

#### Scenario: Philosophy categories are present after a fresh initialization

```gherkin
Given an empty platform database
When the platform is initialized
Then 22 philosophy categories exist
And the category index includes "Ancient Philosophy", "Ethics" and "Indian Philosophy"
And "Ethics" belongs to group "SUBJECTS", "Indian Philosophy" to "REGIONS" and "Ancient Philosophy" to "PERIODS"
And the seeded periods are ordered chronologically from "Ancient Philosophy" to "Contemporary Philosophy"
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

### Requirement: Report Readiness - The API reports its readiness

The API SHALL expose an unauthenticated health check reporting whether the database is reachable, so
the **Acceptance Suite** can wait for a usable platform before running scenarios.

#### Scenario: Health check reports a reachable database

```gherkin
Given the API is running against an initialized database
When the health of the platform is checked
Then the platform reports itself healthy
```

#### Scenario: Health check reports an unreachable database

```gherkin
Given the API is running and the database is unreachable
When the health of the platform is checked
Then the platform reports itself unhealthy
```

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
