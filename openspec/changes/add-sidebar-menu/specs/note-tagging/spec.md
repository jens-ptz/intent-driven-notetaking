# note-tagging Specification

## MODIFIED Requirements

### Requirement: Filter by Tag - Note lists can be filtered by Tag

Both a **Registered User**'s own note list and the **Public Feed** SHALL accept a tag filter and return only
the **Notes** carrying that **Tag**. The **Public Feed** SHALL also accept multiple **Tags** and return only
the **Notes** carrying every requested **Tag** (AND semantics). Filtering by an unknown or unindexed **Tag**
MUST return an empty result rather than an error.

#### Scenario: A user filters their own notes by tag

```gherkin
Given Priya owns a note tagged "rust-lang" and a note tagged "cooking"
When Priya lists her notes filtered by the tag "rust-lang"
Then she sees only the note tagged "rust-lang"
```

#### Scenario: The Public Feed is filtered by tag

```gherkin
Given a published note tagged "rust-lang" and a published note tagged "cooking"
When a visitor browses the public feed filtered by the tag "rust-lang"
Then only the note tagged "rust-lang" is listed
```

#### Scenario: The Public Feed is filtered by multiple tags using AND semantics

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Stoic Logic" tagged "stoicism"
When a visitor browses the public feed filtered by the tags "stoicism" and "ethics"
Then only the note titled "Stoic Ethics" is listed
```

#### Scenario: Filtering by an unknown tag returns nothing

```gherkin
Given Priya owns a note tagged "rust-lang"
When Priya lists her notes filtered by the tag "gardening"
Then she sees no notes
```

### Requirement: Read Tag Index - The Tag Index lists only Tags carried by a Note on the Public Feed

The platform SHALL offer an anonymous **Tag Index** listing in name order every **Tag** carried by at least
one **Note** on the **Public Feed**, together with its count of **Notes** on the **Public Feed**. **Tags**
carried only by unpublished, deleted or banned-owner **Notes**, or by no **Note**, MUST NOT appear, and
filtering the **Public Feed** by such a **Tag** MUST return an empty result.

#### Scenario: A visitor reads the tags of published notes

```gherkin
Given a published note tagged "rust-lang" and a published note tagged "cooking"
When a visitor with no account reads the tag index
Then the tag index lists "cooking" before "rust-lang"
```

#### Scenario: Tag index counts include only notes on the Public Feed

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Priya owns a private note titled "Private stoicism" tagged "stoicism"
And Marek owns a published note titled "Marcus Aurelius" tagged "stoicism"
When a visitor with no account reads the tag index
Then the tag index reports 2 published notes for "stoicism"
```

#### Scenario: A tag used only on a private note is not indexed

```gherkin
Given Priya owns a private note tagged "diary"
When a visitor with no account reads the tag index
Then "diary" is absent from the tag index
```

#### Scenario: A tag used only on a pending note is not indexed

```gherkin
Given Priya owns a note tagged "rust-lang" that is pending publication
When a visitor with no account reads the tag index
Then "rust-lang" is absent from the tag index
```

#### Scenario: A tag attached to no note is not indexed

```gherkin
Given the tag "draft" is attached to no note
When a visitor with no account reads the tag index
Then "draft" is absent from the tag index
```

#### Scenario: A banned owner's tags leave the index

```gherkin
Given Priya is banned and owns a published note tagged "rust-lang"
When a visitor with no account reads the tag index
Then "rust-lang" is absent from the tag index
```

#### Scenario: Filtering by a private tag looks the same as an unknown tag

```gherkin
Given Priya owns a private note tagged "diary"
When a visitor browses the public feed filtered by the tag "diary"
Then the visitor is shown no notes
```
