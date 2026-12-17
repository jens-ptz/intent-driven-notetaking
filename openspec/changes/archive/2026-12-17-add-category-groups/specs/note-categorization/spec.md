# note-categorization Specification

## MODIFIED Requirements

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
