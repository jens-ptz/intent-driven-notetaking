# note-publication

## MODIFIED Requirements

### Requirement: Request Publication - An Owner requests publication

An **Owner** SHALL request publication of a **Note** they own, moving its **Publication State** from
private to pending. A pending **Note** MUST NOT appear on the **Public Feed**. Requesting publication of
a **Note** owned by someone else — including by a collaborator without ownership — MUST be refused, and
requesting publication of a **Note** already pending or published MUST be refused as redundant.

#### Scenario: An owner submits a private note for publication

```gherkin
Given Priya owns a private note titled "Rust notes"
When Priya requests publication of that note
Then the note is pending publication
```

#### Scenario: A pending note is not on the Public Feed

```gherkin
Given Priya's note "Rust notes" is pending publication
When a visitor browses the public feed
Then "Rust notes" is not listed
```

#### Scenario: A non-owner cannot request publication

```gherkin
Given Marek owns a private note titled "Marek's plan"
When Priya tries to request publication of that note
Then the request is refused
And the note is still private
```

#### Scenario: Requesting publication twice is refused

```gherkin
Given Priya's note "Rust notes" is pending publication
When Priya requests publication of that note again
Then the request is refused as redundant
```

#### Scenario: A collaborator cannot request publication of a shared note

```gherkin
Given Marek owns a private note titled "Shared essay"
And Marek grants Priya collaborator access to "Shared essay"
When Priya tries to request publication of that note
Then the request is refused
And the note is still private
```

### Requirement: Re-moderate Note - Editing a published Note returns it to moderation

Changing the title, abstract, body text, **Tags** or **Categories** of a published **Note** — whether by
its **Owner**, a collaborator holding `EDIT`, or an **Administrator** — SHALL return it to the pending
**Publication State** and remove it from the **Public Feed** until approved again. An **Administrator**
renaming or soft-deleting a **Category** MUST NOT change any **Note**'s **Publication State**.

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

#### Scenario: A collaborator editing a published note returns it to moderation

```gherkin
Given Priya owns a published note titled "Stoic Ethics"
And Marek holds an account
And Priya grants Marek collaborator access to "Stoic Ethics"
When Marek changes the text of "Stoic Ethics" to "collaborator revision"
Then "Stoic Ethics" is pending publication
And "Stoic Ethics" is absent from the public feed
```

### Requirement: Read Owner Page - An Owner's published Notes are listed without an Account

The platform SHALL list anonymously the published **Notes** currently owned by one **Owner** (identified by
user name only, excluding banned or deleted **Owners**). When ownership of a published **Note** transfers,
it MUST appear on the new **Owner**'s **Owner Page** instead of the former **Owner**'s. Any user name with
no published **Note** MUST return not found identically across private-only, banned, deleted, or unknown
names.

#### Scenario: A visitor lists one owner's published notes

```gherkin
Given Priya owns a published note titled "Rust notes"
And Marek owns a published note titled "Cooking"
When a visitor with no account lists the published notes of Priya
Then "Rust notes" is listed
And "Cooking" is not listed
```

#### Scenario: An owner's private notes are left out

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
When a visitor with no account lists the published notes of Priya
Then "Rust notes" is listed
And "Shopping list" is not listed
```

#### Scenario: The owner is identified by user name only

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account lists the published notes of Priya
Then the listing names its owner by user name
And the listing reveals no other detail of the owner's account
```

#### Scenario: An owner with nothing published is not found

```gherkin
Given Priya owns a private note titled "Shopping list"
When a visitor with no account tries to list the published notes of Priya
Then the visitor is told no such owner exists
```

#### Scenario: A banned owner is not found

```gherkin
Given Priya is banned and owns a published note titled "Rust notes"
When a visitor with no account tries to list the published notes of Priya
Then the visitor is told no such owner exists
```

#### Scenario: A user name nobody holds is not found

```gherkin
Given no account uses the user name "nobody"
When a visitor with no account tries to list the published notes of the user name "nobody"
Then the visitor is told no such owner exists
```

#### Scenario: Transferring ownership moves a published note to the new owner's owner page

```gherkin
Given Priya owns a published note titled "Stoic Ethics"
And Marek holds an account
When Priya transfers ownership of "Stoic Ethics" to Marek
And a visitor with no account lists the published notes of Marek
Then "Stoic Ethics" is listed
When a visitor with no account tries to list the published notes of Priya
Then the visitor is told no such owner exists
```
