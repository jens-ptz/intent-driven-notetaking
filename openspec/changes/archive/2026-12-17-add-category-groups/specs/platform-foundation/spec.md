# platform-foundation Specification

## MODIFIED Requirements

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
