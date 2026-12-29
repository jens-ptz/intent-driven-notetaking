# note-tagging Specification (Delta)

## MODIFIED Requirements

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

## ADDED Requirements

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
