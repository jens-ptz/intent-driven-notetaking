# note-tagging Specification

## Purpose

How free-text tag input becomes a shared **Tag**, how **Tags** attach to and detach from **Notes**, and
how note lists are filtered by tag.

## Requirements

### Requirement: Normalize Tag - Tag input is normalized before lookup

Tag input SHALL be normalized by trimming surrounding whitespace, lowercasing, and collapsing each run
of internal whitespace into a single hyphen. A normalized name MUST consist of 1 to 32 characters drawn
from `a`-`z`, `0`-`9` and `-`, and MUST NOT equal a reserved pseudo-tag (`favorite` or `recent`); input
that normalizes to anything else MUST be refused. Two inputs that normalize to the same name MUST resolve
to one **Tag**.

#### Scenario: Differing inputs resolve to one Tag

```gherkin
Given Priya is signed in
When Priya tags a note with "  Rust Lang "
And Priya tags another note with "RUST-LANG"
Then both notes carry the tag "rust-lang"
And the platform holds a single tag named "rust-lang"
```

#### Scenario: A tag with unsupported characters is refused

```gherkin
Given Priya is signed in
When Priya tries to tag a note with "rust/lang!"
Then the note is refused because the tag is invalid
```

#### Scenario: An over-long tag is refused

```gherkin
Given Priya is signed in
When Priya tries to tag a note with a name of 33 characters
Then the note is refused because the tag is invalid
```

#### Scenario: The reserved pseudo-tag name favorite is refused as a regular tag

```gherkin
Given Priya is signed in
When Priya tries to tag a note with "Favorite"
Then the note is refused because the tag is invalid
```

#### Scenario: The reserved pseudo-tag name recent is refused as a regular tag

```gherkin
Given Priya is signed in
When Priya tries to tag a note with "Recent"
Then the note is refused because the tag is invalid
```

### Requirement: Attach Tag - Tags are created on demand and shared between Notes

Writing a **Note** SHALL attach the **Tag** matching each normalized name, creating the **Tag** when no
such name exists yet. A **Note** MUST carry 0..n **Tags** and a **Tag** MUST be attachable to 0..n
**Notes**. Attaching an existing name MUST reuse the existing **Tag** rather than create a duplicate.

#### Scenario: A note may carry no tags at all

```gherkin
Given Priya is signed in
When Priya creates a note with no tags
Then the note carries no tags
```

#### Scenario: Two owners share one tag

```gherkin
Given Priya owns a note tagged "rust-lang"
When Marek creates a note tagged "rust-lang"
Then both notes reference the same tag
```

### Requirement: Replace Tags - Updating a Note replaces its whole Tag set

Supplying tags when updating a **Note** SHALL replace that **Note**'s **Tags** with exactly the supplied
set. **Tags** left attached to no **Note** MUST be retained rather than removed, and MUST be reusable by
a later **Note** without changing identity.

#### Scenario: An update replaces rather than adds tags

```gherkin
Given Priya owns a note tagged "rust-lang" and "draft"
When Priya updates the note with the single tag "rust-lang"
Then the note carries only the tag "rust-lang"
```

#### Scenario: A tag left on no notes is retained

```gherkin
Given "draft" is the only tag on Priya's note
When Priya removes "draft" from that note
And Marek creates a note tagged "draft"
Then Marek's note references the same tag that Priya used
```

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

### Requirement: Manage Favorites - A Registered User marks readable Notes as personal favorites

A **Registered User** SHALL idempotently mark or unmark any live **Note** they can read as a personal
favorite without changing its content or **Publication State**. Favorites MUST be private per user,
exposed via `isFavorite`, and filterable via `favorite` in `tag` / `tags` queries on private and public
note lists (AND semantics). Anonymous visitors MUST see `isFavorite: false` and no notes for `favorite`.

#### Scenario: A user marks and unmarks their own note as a favorite

```gherkin
Given Priya owns a private note titled "Morning ideas"
When Priya marks "Morning ideas" as a favorite
Then reading "Morning ideas" shows it is a favorite for Priya
When Priya removes "Morning ideas" from her favorites
Then reading "Morning ideas" shows it is not a favorite for Priya
```

#### Scenario: A user favorites another owner's published note without triggering re-moderation

```gherkin
Given Marek owns a published note titled "Stoic Ethics"
And Priya is signed in
When Priya marks "Stoic Ethics" as a favorite
Then reading "Stoic Ethics" on the public feed shows it is a favorite for Priya
And "Stoic Ethics" remains published on the public feed
```

#### Scenario: Favorites are private to each user

```gherkin
Given Marek owns a published note titled "Stoic Ethics"
And Priya is signed in
When Priya marks "Stoic Ethics" as a favorite
Then Marek sees "Stoic Ethics" as not a favorite
And Marek filtering his public feed by "favorite" sees no notes
```

#### Scenario: A user cannot favorite another owner's private note

```gherkin
Given Marek owns a private note titled "Marek's diary"
And Priya is signed in
When Priya tries to mark "Marek's diary" as a favorite
Then the favorite request is refused as not found
```

#### Scenario: Filtering private and public notes by favorite combines with regular tags

```gherkin
Given Priya owns a private note titled "Kant draft" tagged "kant"
And Priya owns a private note titled "Kant archive" tagged "kant"
And Marek owns a published note titled "Public Kant" tagged "kant"
And Marek owns a published note titled "Public Hume" tagged "hume"
When Priya marks "Kant draft" as a favorite
And Priya marks "Public Kant" as a favorite
And Priya lists her notes filtered by the tags "favorite" and "kant"
Then she sees only "Kant draft"
When Priya browses the public feed filtered by the tags "favorite" and "kant"
Then she sees only "Public Kant"
```

#### Scenario: An anonymous visitor filtering the public feed by favorite sees no notes

```gherkin
Given Marek owns a published note titled "Stoic Ethics"
And Priya marked "Stoic Ethics" as a favorite
When a visitor with no account browses the public feed filtered by the tag "favorite"
Then the visitor is shown no notes
```

### Requirement: Track Recent Views - A Registered User filters their 20 most recently viewed Notes

Reading a live **Note** as a signed-in **Registered User** SHALL record the view without altering the
**Note** or its **Publication State**. Filtering by `recent` MUST return up to the 20 most recently
viewed live **Notes** for that user in the queried universe, ordered newest-viewed first, combinable with
regular **Tags** and `favorite` (AND semantics within the top 20). Views MUST be private per user and
empty for anonymous visitors.

#### Scenario: Viewing notes lists them most recently viewed first without triggering re-moderation

```gherkin
Given Priya owns a private note titled "First read"
And Priya owns a private note titled "Second read"
And Marek owns a published note titled "Public Ethics"
When Priya reads her note "First read"
And Priya reads her note "Second read"
And Priya reads "Public Ethics" on the public feed
And Priya lists her notes filtered by the tag "recent"
Then her listed notes in order are "Second read" then "First read"
When Priya browses the public feed filtered by the tag "recent"
Then she sees only "Public Ethics"
And "Public Ethics" remains published on the public feed
```

#### Scenario: Re-viewing an earlier note moves it to the top of recent

```gherkin
Given Priya owns a private note titled "Alpha note"
And Priya owns a private note titled "Beta note"
When Priya reads her note "Alpha note"
And Priya reads her note "Beta note"
And Priya reads her note "Alpha note"
And Priya lists her notes filtered by the tag "recent"
Then her listed notes in order are "Alpha note" then "Beta note"
```

#### Scenario: Recent views are capped at 20 notes

```gherkin
Given Priya owns 21 private notes
When Priya reads all 21 of her private notes in order
And Priya lists her notes filtered by the tag "recent"
Then she sees 20 notes with the latest read first and the earliest omitted
```

#### Scenario: Recent views are private to each user and empty for anonymous visitors

```gherkin
Given Marek owns a published note titled "Public Ethics"
And Priya is signed in
When Priya reads "Public Ethics" on the public feed
Then Marek filtering his public feed by "recent" sees no notes
When a visitor with no account browses the public feed filtered by the tag "recent"
Then the visitor is shown no notes
```

#### Scenario: Filtering by recent combines with regular tags and favorite

```gherkin
Given Priya owns a private note titled "Kant read" tagged "kant"
And Priya owns a private note titled "Kant unread" tagged "kant"
And Priya owns a private note titled "Hume read" tagged "hume"
When Priya reads her note "Kant read"
And Priya reads her note "Hume read"
And Priya marks "Kant read" as a favorite
And Priya lists her notes filtered by the tags "recent" and "kant"
Then she sees only "Kant read"
When Priya lists her notes filtered by the tags "recent" and "favorite"
Then she sees only "Kant read"
```
