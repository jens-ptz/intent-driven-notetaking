# note-publication Specification

## Purpose

How a private **Note** reaches the **Public Feed**: the **Owner**'s **Publication Request**, the
**Administrator**'s decision, and the visibility rules the feed enforces on every read.

## Requirements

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

### Requirement: Decide Publication - An Administrator approves or rejects a Publication Request

An **Administrator** SHALL approve or reject any pending **Note**. Approval MUST move the **Note** to
published and MUST make it visible on the **Public Feed**. Rejection MUST return the **Note** to private,
MUST record the reason supplied by the **Administrator**, and the **Owner** MUST be able to read that
reason. A **Registered User** without the admin **Role** MUST NOT be able to approve or reject anything.

#### Scenario: An administrator approves a pending note

```gherkin
Given Priya's note "Rust notes" is pending publication
When Hans approves that note
Then the note is published
And "Rust notes" is listed on the public feed
```

#### Scenario: An administrator rejects a pending note with a reason

```gherkin
Given Priya's note "Rust notes" is pending publication
When Hans rejects that note with the reason "needs a summary"
Then the note is private again
And Priya can read the rejection reason "needs a summary"
```

#### Scenario: A regular user cannot approve a note

```gherkin
Given Priya's note "Rust notes" is pending publication
When Marek tries to approve that note
Then the attempt is refused
And the note is still pending publication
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

### Requirement: Withdraw Note - A published Note can be withdrawn

An **Owner** SHALL withdraw their own published **Note**, and an **Administrator** SHALL withdraw any
published **Note**. Withdrawal MUST return the **Publication State** to private and MUST remove the
**Note** from the **Public Feed** without deleting it.

#### Scenario: An owner withdraws their published note

```gherkin
Given Priya owns a published note titled "Rust notes"
When Priya withdraws it from publication
Then the note is private
And it is still in Priya's note list
And "Rust notes" is absent from the public feed
```

#### Scenario: An administrator withdraws someone else's published note

```gherkin
Given Priya owns a published note titled "Rust notes"
When Hans withdraws that note from publication
Then "Rust notes" is absent from the public feed
And the note is still in Priya's note list
```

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

### Requirement: Guard Location - A Note using a picture that carries a location is not published

A **Publication Request** for a **Note** embedding one of its **Owner**'s pictures marked as carrying a
location MUST be refused, and the refusal SHALL name those pictures. Saving a pending or published **Note**
so that it embeds such a picture MUST be refused in the same way. A private **Note** SHALL embed such
pictures without restriction.

#### Scenario: Publication is refused for a note with a picture carrying a location

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
And Priya owns a private note titled "Garden" embedding her asset "geotagged.jpg"
When Priya tries to request publication of that note
Then the request is refused because "geotagged.jpg" carries a location
And the note is still private
```

#### Scenario: Publication succeeds once the picture is replaced

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Garden" embedding her asset "geotagged.jpg"
When Priya changes the text of "Garden" to embed her asset "portrait.jpg"
And Priya requests publication of that note
Then the note is pending publication
```

#### Scenario: A published note cannot be saved with a picture carrying a location

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
And Priya owns a published note titled "Garden"
When Priya tries to change the text of "Garden" to embed her asset "geotagged.jpg"
Then the change is refused because "geotagged.jpg" carries a location
And "Garden" is still on the public feed
```

#### Scenario: A private note may use a picture carrying a location

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
When Priya creates a note titled "Garden" embedding her asset "geotagged.jpg"
Then Priya owns a note titled "Garden"
```
