# note-tagging Specification (Delta)

## MODIFIED Requirements

### Requirement: Normalize Tag - Tag input is normalized before lookup

Tag input SHALL be normalized by trimming surrounding whitespace, lowercasing, and collapsing each run
of internal whitespace into a single hyphen. A normalized name MUST consist of 1 to 32 characters drawn
from `a`-`z`, `0`-`9` and `-`, and MUST NOT equal the reserved pseudo-tag `favorite`; input that
normalizes to anything else MUST be refused. Two inputs that normalize to the same name MUST resolve to
one **Tag**.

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

## ADDED Requirements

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
