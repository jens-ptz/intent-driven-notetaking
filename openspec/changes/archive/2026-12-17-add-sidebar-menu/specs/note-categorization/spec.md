# note-categorization Specification

## MODIFIED Requirements

### Requirement: Read Category Index - The Category Index lists every live Category

The platform SHALL offer an anonymous **Category Index** listing in name order every live **Category** with
its display name, **Category Slug**, description and count of **Notes** on the **Public Feed** carrying it
(0 when none are published yet; private, pending, deleted and banned-owner **Notes** MUST NOT be counted).
Soft-deleted **Categories** MUST NOT appear in the **Category Index**.

#### Scenario: A visitor reads all live categories in name order

```gherkin
Given the category "Metaphysics" exists
And the category "Ancient Philosophy" exists
When a visitor with no account reads the category index
Then the category index lists "Ancient Philosophy" before "Metaphysics"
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
