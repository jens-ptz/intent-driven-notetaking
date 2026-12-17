# note-categorization Specification

## Purpose

How **Administrators** curate a flat domain taxonomy of **Categories**, how live **Categories** attach to
and detach from **Notes**, how note lists are filtered by **Category Slug**, and how visitors browse the
**Category Index** and **Category Pages**.

## Requirements

### Requirement: Normalize Category - Category input is validated and mapped to a unique live slug

A **Category** MUST have a trimmed display name (1 to 64 characters) and an optional trimmed description (up
to 300 characters). Its **Category Slug** MUST be derived by lowercasing the trimmed name, turning whitespace
runs into single hyphens, collapsing hyphens and trimming edge hyphens; the slug MUST be 1 to 64 characters
from `a`-`z`, `0`-`9` and `-`, or else the input MUST be refused. Two live **Categories** MUST NOT share a
**Category Slug**.

#### Scenario: Duplicate live category names are refused

```gherkin
Given the category "Ethics" exists
And Hans is signed in as an administrator
When Hans tries to create the category "  ethics  "
Then category creation is refused because the category already exists
```

#### Scenario: An invalid or over-long category name is refused

```gherkin
Given Hans is signed in as an administrator
When Hans tries to create the category "Ethics / Logic!"
Then category creation is refused because the category is invalid
When Hans tries to create a category with a name of 65 characters
Then category creation is refused because the category is invalid
```

### Requirement: Manage Categories - An Administrator creates, edits and soft-deletes Categories

An **Administrator** SHALL create, edit and delete live **Categories**, assigning each a **Category Group**
(`SUBJECTS`, `REGIONS` or `PERIODS`, defaulting to `SUBJECTS`) and optional `sortOrder` (default `0`).
Invalid groups MUST be refused. Editing SHALL update name, **Category Slug**, description, **Category
Group** and `sortOrder` while preserving **Note** links. Deleting SHALL apply a **Soft Delete** without
changing **Notes**' **Publication State** and MUST release the **Category Slug**.

#### Scenario: An administrator creates a category with a description

```gherkin
Given Hans is signed in as an administrator
When Hans creates the category "Ancient Philosophy" with description "Pre-Socratics through late antiquity"
Then the category "Ancient Philosophy" exists with slug "ancient-philosophy"
And its description is "Pre-Socratics through late antiquity"
And its category group is "SUBJECTS"
```

#### Scenario: An administrator creates a category in a specific group with sort order

```gherkin
Given Hans is signed in as an administrator
When Hans creates the category "Indian Philosophy" in group "REGIONS" with description "Classical Indian traditions"
Then the category "Indian Philosophy" exists with slug "indian-philosophy"
And its category group is "REGIONS"
```

#### Scenario: An invalid category group is refused

```gherkin
Given Hans is signed in as an administrator
When Hans tries to create the category "Epistemology" in group "UNKNOWN"
Then category creation is refused because the category is invalid
```

#### Scenario: An administrator edits a category and notes reflect the new name

```gherkin
Given the category "Moral Philosophy" exists
And Priya owns a note categorized as "Moral Philosophy"
And Hans is signed in as an administrator
When Hans renames the category "Moral Philosophy" to "Ethics" with description "Normative and applied ethics"
Then Priya's note carries the category "Ethics"
And the category "Ethics" exists with slug "ethics"
```

#### Scenario: An administrator moves a category to another group

```gherkin
Given the category "Ancient Philosophy" exists
And Hans is signed in as an administrator
When Hans moves the category "Ancient Philosophy" to group "PERIODS" with sort order 1
Then the category "Ancient Philosophy" belongs to group "PERIODS" with sort order 1
```

#### Scenario: Deleting a category hides it without affecting existing notes and releases its slug

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
And Hans is signed in as an administrator
When Hans deletes the category "Ethics"
Then "Virtue" is still listed on the public feed
And Priya's note "Virtue" carries no categories
When Hans creates the category "Ethics" with description "Restored category"
Then the category "Ethics" exists with slug "ethics"
```

### Requirement: Attach Category - Notes carry zero or more existing live Categories

Writing a **Note** SHALL attach the existing live **Categories** matching the supplied identifiers. A **Note**
MUST carry `0..n` **Categories** and a **Category** MUST be attachable to `0..n` **Notes**. Supplying an
identifier that does not match a live **Category** (unknown or soft-deleted) MUST be refused, because
**Registered Users** cannot create **Categories**.

#### Scenario: A note may carry no categories at all

```gherkin
Given Priya is signed in
When Priya creates a note with no categories
Then the note carries no categories
```

#### Scenario: A user attaches multiple existing categories to a note

```gherkin
Given the category "Ancient Philosophy" exists
And the category "Ethics" exists
And Priya is signed in
When Priya creates a note titled "Nicomachean Ethics" categorized as "Ancient Philosophy" and "Ethics"
Then the note carries the categories "Ancient Philosophy" and "Ethics"
```

#### Scenario: Attaching an unknown category is refused

```gherkin
Given Priya is signed in
When Priya tries to create a note with an unknown category
Then note writing is refused because the category is invalid
```

#### Scenario: Attaching a soft-deleted category is refused

```gherkin
Given the category "Ethics" existed and was deleted by Hans
And Priya is signed in
When Priya tries to create a note using that deleted category
Then note writing is refused because the category is invalid
```

### Requirement: Replace Categories - Updating a Note replaces its whole Category set

Supplying categories when updating a **Note** SHALL replace that **Note**'s **Categories** with exactly the
supplied set. Omitting categories when updating a **Note** MUST leave its existing **Categories** unchanged.

#### Scenario: An update replaces rather than adds categories

```gherkin
Given the category "Ancient Philosophy" exists
And the category "Ethics" exists
And Priya owns a note categorized as "Ancient Philosophy" and "Ethics"
When Priya updates the note with only the category "Ethics"
Then the note carries only the category "Ethics"
```

#### Scenario: Clearing categories removes them from the note

```gherkin
Given the category "Ethics" exists
And Priya owns a note categorized as "Ethics"
When Priya updates the note with no categories
Then the note carries no categories
```

### Requirement: Filter by Category - Note lists can be filtered by Category

Both a **Registered User**'s own note list and the **Public Feed** SHALL accept a **Category Slug** filter
and return only the **Notes** carrying that live **Category**. Filtering by a **Category Slug** that no live
**Category** matches MUST return an empty result rather than an error.

#### Scenario: A user filters their own notes by category

```gherkin
Given the category "Ethics" exists
And the category "Logic" exists
And Priya owns a note titled "Virtue" categorized as "Ethics"
And Priya owns a note titled "Syllogisms" categorized as "Logic"
When Priya lists her notes filtered by the category "ethics"
Then she sees only the note titled "Virtue"
```

#### Scenario: The Public Feed is filtered by category

```gherkin
Given the category "Ethics" exists
And the category "Logic" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
And Marek owns a published note titled "Syllogisms" categorized as "Logic"
When a visitor browses the public feed filtered by the category "ethics"
Then only the note titled "Virtue" is listed
```

#### Scenario: Filtering by an unknown category returns nothing

```gherkin
Given the category "Ethics" exists
And Priya owns a note titled "Virtue" categorized as "Ethics"
When Priya lists her notes filtered by the category "astrology"
Then she sees no notes
```

### Requirement: Read Category Index - The Category Index lists every live Category

The platform SHALL offer an anonymous **Category Index** listing every live **Category** with its display
name, **Category Slug**, description, **Category Group**, `sortOrder` and published **Note** count (0 when
none; unpublished, deleted and banned-owner **Notes** MUST NOT be counted). Live **Categories** MUST order
by `sortOrder` ascending then name ascending. Soft-deleted **Categories** MUST NOT appear.

#### Scenario: A visitor reads all live categories in name order

```gherkin
Given the category "Metaphysics" exists
And the category "Ancient Philosophy" exists
When a visitor with no account reads the category index
Then the category index lists "Ancient Philosophy" before "Metaphysics"
```

#### Scenario: Categories with explicit sort order follow sort order before name

```gherkin
Given Hans is signed in as an administrator
And Hans creates the category "Medieval Philosophy" in group "PERIODS" with sort order 2
And Hans creates the category "Ancient Philosophy" in group "PERIODS" with sort order 1
And Hans creates the category "19th-Century Philosophy" in group "PERIODS" with sort order 5
When a visitor with no account reads the category index
Then the category index lists "Ancient Philosophy" before "Medieval Philosophy"
And the category index lists "Medieval Philosophy" before "19th-Century Philosophy"
```

#### Scenario: A live category with no published notes is still listed in the category index

```gherkin
Given the category "Aesthetics" exists with no notes
When a visitor with no account reads the category index
Then "Aesthetics" is listed in the category index
And the category index reports 0 published notes for "Aesthetics"
```

#### Scenario: A soft-deleted category leaves the category index

```gherkin
Given the category "Aesthetics" existed and was deleted by Hans
When a visitor with no account reads the category index
Then "Aesthetics" is absent from the category index
```

#### Scenario: Category index counts include only notes on the Public Feed

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
And Priya owns a private note titled "Private draft" categorized as "Ethics"
And Marek is banned and owns a published note titled "Hidden" categorized as "Ethics"
When a visitor with no account reads the category index
Then the category index reports 1 published note for "Ethics"
```

### Requirement: Read Category Page - A live Category's published Notes are listed without an Account

The platform SHALL offer an anonymous **Category Page** read by **Category Slug**, returning that live
**Category** and every **Note** on the **Public Feed** carrying it (published, live, **Owner** neither
banned nor deleted). A live **Category** with no published **Notes** MUST succeed with an empty list; an
unknown or soft-deleted **Category Slug** MUST be answered as not found.

#### Scenario: A visitor reads a category page with its published notes

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
And Marek owns a published note titled "Duty" categorized as "Ethics"
When a visitor with no account reads the category page for "ethics"
Then the category page is for "Ethics"
And "Virtue" is listed
And "Duty" is listed
```

#### Scenario: Private and pending notes are omitted from the category page

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
And Priya owns a private note titled "Private ethics" categorized as "Ethics"
And Priya owns a pending note titled "Pending ethics" categorized as "Ethics"
When a visitor with no account reads the category page for "ethics"
Then "Virtue" is listed
And "Private ethics" is not listed
And "Pending ethics" is not listed
```

#### Scenario: A banned owner's published notes leave the category page

```gherkin
Given the category "Ethics" exists
And Priya is banned and owns a published note titled "Virtue" categorized as "Ethics"
When a visitor with no account reads the category page for "ethics"
Then "Virtue" is not listed
```

#### Scenario: A live category with no published notes returns an empty list

```gherkin
Given the category "Aesthetics" exists with no notes
When a visitor with no account reads the category page for "aesthetics"
Then the category page is for "Aesthetics"
And the category page lists no notes
```

#### Scenario: An unknown or deleted category slug is not found

```gherkin
Given the category "Aesthetics" existed and was deleted by Hans
When a visitor with no account tries to read the category page for "aesthetics"
Then the visitor is told no such category exists
When a visitor with no account tries to read the category page for "astrology"
Then the visitor is told no such category exists
```
