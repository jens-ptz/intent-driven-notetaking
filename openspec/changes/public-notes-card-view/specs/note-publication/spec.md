# note-publication Specification

## MODIFIED Requirements

### Requirement: Read Public Feed - The Public Feed is readable without an Account

The **Public Feed** and each published **Note** on it SHALL be readable by a visitor holding no **Account**
and no session. The feed MUST list exactly those **Notes** that are published, not soft-deleted, and whose
**Owner** is neither banned nor deleted. Each published **Note** MUST include its optional abstract (or
`null` when absent), its **Note Type**, `updatedAt` timestamp, and its live **Categories** alongside its
title, text and **Tags**.

#### Scenario: A visitor with no account browses the feed

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account browses the public feed
Then "Rust notes" is listed
```

#### Scenario: A visitor reads a published note

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account opens "Rust notes"
Then the visitor sees its title, text and tags
```

#### Scenario: A visitor sees a published note's abstract on the feed and detail view

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief *Stoic* guide to virtue."
When a visitor with no account browses the public feed
Then the feed entry for "Stoic Ethics" carries the abstract "A brief *Stoic* guide to virtue."
When a visitor with no account opens "Stoic Ethics"
Then the visitor sees the abstract "A brief *Stoic* guide to virtue."
```

#### Scenario: A visitor sees a published note's updated timestamp

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account browses the public feed
Then the feed entry for "Rust notes" carries an updated timestamp
```

#### Scenario: A visitor sees a published note's note type

```gherkin
Given Priya owns a published note titled "Marcus Aurelius" with note type "Quote"
When a visitor with no account opens "Marcus Aurelius"
Then the visitor sees its note type "Quote"
```

#### Scenario: A visitor sees a published note's categories

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
When a visitor with no account opens "Virtue"
Then the visitor sees its category "Ethics"
```

#### Scenario: Private notes are never on the feed

```gherkin
Given Priya owns a private note titled "Shopping list"
When a visitor browses the public feed
Then "Shopping list" is not listed
```

#### Scenario: A banned owner's published notes leave the feed

```gherkin
Given Priya owns a published note titled "Rust notes"
When Hans bans Priya's account
Then "Rust notes" is absent from the public feed
```

#### Scenario: Unbanning restores the owner's published notes

```gherkin
Given Priya is banned and owns a published note titled "Rust notes"
When Hans unbans Priya's account
Then "Rust notes" is listed on the public feed again
```

#### Scenario: A visitor cannot read a note that is not published

```gherkin
Given Priya owns a private note titled "Shopping list"
When a visitor with no account tries to open "Shopping list"
Then the visitor is told the note does not exist
```
