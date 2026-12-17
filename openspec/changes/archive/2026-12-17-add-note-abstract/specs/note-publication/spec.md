# note-publication Specification

## MODIFIED Requirements

### Requirement: Re-moderate Note - Editing a published Note returns it to moderation

Changing the title, abstract, body text, **Tags** or **Categories** of a published **Note** SHALL return it
to the pending **Publication State** and remove it from the **Public Feed** until an **Administrator**
approves it again, so moderation always applies to what is public. An **Administrator** renaming or
soft-deleting a **Category** itself MUST NOT change any **Note**'s **Publication State**.

#### Scenario: An owner edits a published note

```gherkin
Given Priya owns a published note titled "Rust notes"
When Priya changes its text to "a different article entirely"
Then the note is pending publication
And "Rust notes" is absent from the public feed
```

#### Scenario: The re-approved note returns to the Public Feed

```gherkin
Given Priya's published note "Rust notes" went back to pending after she edited it
When Hans approves that note
Then "Rust notes" is listed on the public feed again
```

#### Scenario: An owner changing a published note's categories returns it to moderation

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue"
When Priya updates the note with only the category "Ethics"
Then the note is pending publication
And "Virtue" is absent from the public feed
```

#### Scenario: An owner changing a published note's abstract returns it to moderation

```gherkin
Given Priya owns a published note titled "Virtue"
When Priya updates the note with only the abstract "Revised *summary* of virtue ethics."
Then the note is pending publication
And "Virtue" is absent from the public feed
```

#### Scenario: Admin renaming a category keeps published notes on the public feed

```gherkin
Given the category "Moral Philosophy" exists
And Priya owns a published note titled "Virtue" categorized as "Moral Philosophy"
And Hans is signed in as an administrator
When Hans renames the category "Moral Philosophy" to "Ethics" with description "Normative ethics"
Then "Virtue" is still listed on the public feed
```

### Requirement: Read Public Feed - The Public Feed is readable without an Account

The **Public Feed** and each published **Note** on it SHALL be readable by a visitor holding no **Account**
and no session. The feed MUST list exactly those **Notes** that are published, not soft-deleted, and whose
**Owner** is neither banned nor deleted. Each published **Note** MUST include its optional abstract (or
`null` when absent) and its live **Categories** alongside its title, text and **Tags**.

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
