# note-tagging

Adds the **Tag Index**, the public list of **Tags**. A **Tag** is shared between **Owners** and may come
from a private **Note**, so the index is defined by what is on the **Public Feed**, not by which **Tags**
exist. Listing the **Notes** under one **Tag** is the existing "Note lists can be filtered by Tag"
requirement and is not changed here.

## ADDED Requirements

### Requirement: The Tag Index lists only Tags carried by a Note on the Public Feed

The platform SHALL offer, to a visitor holding no **Account** and no session, a **Tag Index** listing in
name order every **Tag** carried by at least one **Note** on the **Public Feed**. A **Tag** carried only
by private or pending **Notes**, only by **Notes** whose **Owner** is banned or deleted, or by no
**Note** at all MUST NOT appear in the **Tag Index**.

Filtering the **Public Feed** by such a **Tag** MUST return the same empty result as filtering by a name
no **Tag** matches, so that neither the **Tag Index** nor the filter reveals a **Tag** that exists only
on unpublished **Notes**.

#### Scenario: A visitor reads the tags of published notes

```gherkin
Given a published note tagged "rust-lang" and a published note tagged "cooking"
When a visitor with no account reads the tag index
Then the tag index lists "cooking" before "rust-lang"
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
