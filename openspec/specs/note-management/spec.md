# note-management Specification

## Purpose

What an **Owner** may do with their own **Notes**, and the ownership boundary that separates one
**Registered User**'s notes from another's.

## Requirements

### Requirement: Create Note - A Registered User creates Notes

A signed-in **Registered User** SHALL create a **Note** with a title, body text, optional markdown abstract
(trimmed; blank -> `null`; max 140 chars), and optional `noteTypeId` (defaulting to `standard`). Unknown or
soft-deleted `noteTypeId` values MUST be refused. The creator MUST become its initial **Owner** with all
five rights (`READ`, `EDIT`, `DELETE`, `SHARE`, `TRANSFER_OWNERSHIP`), and the **Note** MUST start private.
Creation MUST be refused when the title is empty or over 100 chars, or when the abstract exceeds 140 chars.

#### Scenario: A user creates a note

```gherkin
Given Priya is signed in
When Priya creates a note titled "Rust notes" with the text "ownership and borrowing"
Then the note appears in her note list
And the note is private
And Priya is its owner
And the note has note type "Standard"
```

#### Scenario: Creation is refused without a title

```gherkin
Given Priya is signed in
When Priya tries to create a note with an empty title
Then creation is refused because the title is required
```

#### Scenario: A user creates a note with an optional markdown abstract

```gherkin
Given Priya is signed in
When Priya creates a note titled "Stoic Ethics" with abstract "A brief *Stoic* guide to virtue." and text "Full essay on virtue."
Then reading the note shows the abstract "A brief *Stoic* guide to virtue."
```

#### Scenario: Creation is refused when the abstract exceeds 140 characters

```gherkin
Given Priya is signed in
When Priya tries to create a note titled "Too long" with an abstract of 141 characters
Then creation is refused because the abstract exceeds 140 characters
```

#### Scenario: A user creates a note with a specific note type

```gherkin
Given Priya is signed in
When Priya creates a note titled "Plato" with note type "Person" and text "Athenian philosopher"
Then reading the note shows the note type "Person"
```

#### Scenario: Creation is refused with an unknown note type

```gherkin
Given Priya is signed in
When Priya tries to create a note titled "Invalid" with an unknown note type
Then creation is refused because the note type is invalid
```

#### Scenario: Creation is refused when the title exceeds 100 characters

```gherkin
Given Priya is signed in
When Priya tries to create a note with a title of 101 characters
Then creation is refused because the title is too long
```

#### Scenario: A title of exactly 100 characters is accepted

```gherkin
Given Priya is signed in
When Priya creates a note with a title of 100 characters
Then Priya owns a note with a title of 100 characters
```

### Requirement: List Notes - A Registered User lists and reads only their own Notes

Listing **Notes** SHALL return live **Notes** for which the requesting **Registered User** holds `READ`
access (owned and shared by default, filterable via `access=owned|shared|all`), exposing `isOwner` and
`myRights` alongside `ownerId` and `ownerUserName`. Reading a **Note** with no access MUST be refused as if
the **Note** did not exist, preventing identifier probing.

#### Scenario: The note list holds only the requester's notes

```gherkin
Given Priya owns a note titled "Rust notes"
And Marek owns a note titled "Marek's plan"
When Priya lists her notes
Then she sees "Rust notes"
And she does not see "Marek's plan"
```

#### Scenario: Reading someone else's note reports it does not exist

```gherkin
Given Marek owns a private note titled "Marek's plan"
When Priya tries to read that note
Then she is told the note does not exist
```

#### Scenario: A shared note appears in the recipient's note list and can be filtered by access scope

```gherkin
Given Priya owns a note titled "Rust notes"
And Marek owns a private note titled "Shared research"
And Marek grants Priya reader access to "Shared research"
When Priya lists her notes
Then she sees "Rust notes"
And she sees "Shared research"
When Priya lists her notes with access filter "owned"
Then she sees "Rust notes"
And she does not see "Shared research"
When Priya lists her notes with access filter "shared"
Then she sees "Shared research"
And she does not see "Rust notes"
```

### Requirement: Update Note - An Owner updates their own Note

A **Registered User** holding `EDIT` on a **Note** (its **Owner** or a permitted collaborator) SHALL change
the title, body text, optional markdown abstract (max 140 chars; omit preserves, `null`/blank clears),
**Tags** and **Categories**. A **Note**'s **Note Type** is fixed at creation and MUST NOT change on update.
Updates over 140-char abstracts or without `EDIT` MUST be refused; **Administrator** updates are governed
by `platform-administration`.

#### Scenario: An owner edits their note

```gherkin
Given Priya owns a note titled "Rust notes"
When Priya changes its text to "lifetimes and borrowing"
Then reading the note shows the text "lifetimes and borrowing"
```

#### Scenario: Changing a note's type after creation is refused

```gherkin
Given Priya owns a note titled "Meditations" with note type "Standard"
When Priya tries to change its note type to "Quote"
Then the change is refused because a note's type cannot be changed after creation
And reading the note still shows the note type "Standard"
```

#### Scenario: A non-owner cannot edit a note

```gherkin
Given Marek owns a note titled "Marek's plan"
When Priya tries to change that note's text
Then the change is refused
And reading it as Marek shows the original text
```

#### Scenario: An owner updates and clears a note's abstract

```gherkin
Given Priya owns a note titled "Rust notes" with abstract "Memory safety without GC."
When Priya changes its text to "lifetimes and borrowing"
Then reading the note still shows the abstract "Memory safety without GC."
When Priya clears its abstract
Then reading the note shows no abstract
```

#### Scenario: Updating a note with an abstract longer than 140 characters is refused

```gherkin
Given Priya owns a note titled "Rust notes"
When Priya tries to change its abstract to 141 characters
Then the change is refused because the abstract exceeds 140 characters
```

#### Scenario: A collaborator with edit right updates a shared note while a reader is refused

```gherkin
Given Marek owns a private note titled "Team notes"
And Marek grants Priya collaborator access to "Team notes"
When Priya changes the text of "Team notes" to "updated by collaborator"
Then reading "Team notes" as Marek shows the text "updated by collaborator"
When Marek grants Priya reader access to "Team notes"
And Priya tries to change the text of "Team notes" to "should fail"
Then the change is refused
And reading "Team notes" as Marek shows the text "updated by collaborator"
```

### Requirement: Delete Note - An Owner deletes their own Note

A **Registered User** holding `DELETE` on a **Note** (its **Owner** or a permitted collaborator) SHALL
delete it via **Soft Delete**. A deleted **Note** MUST disappear from every accessible note list, MUST be
unreadable, and if published MUST leave the **Public Feed**. Deletion without `DELETE` (outside
**Administrator** powers) MUST be refused.

#### Scenario: An owner deletes their note

```gherkin
Given Priya owns a note titled "Rust notes"
When Priya deletes it
Then it is absent from her note list
And reading it reports it does not exist
```

#### Scenario: Deleting a published note removes it from the Public Feed

```gherkin
Given Priya owns a published note titled "Rust notes"
When Priya deletes it
Then "Rust notes" is absent from the public feed
```

#### Scenario: A non-owner cannot delete a note

```gherkin
Given Marek owns a note titled "Marek's plan"
When Priya tries to delete that note
Then the deletion is refused
And the note is still in Marek's note list
```

#### Scenario: A collaborator with delete right deletes a shared note while a read-edit user is refused

```gherkin
Given Marek owns a private note titled "Draft plan"
And Marek grants Priya rights "READ,EDIT" on "Draft plan"
When Priya tries to delete "Draft plan"
Then the deletion is refused
And "Draft plan" is still in Marek's note list
When Marek grants Priya collaborator access to "Draft plan"
And Priya deletes "Draft plan"
Then "Draft plan" is absent from Marek's note list
```

### Requirement: Manage Note Access - An Owner or permitted collaborator shares a Note and manages rights

Any **Registered User** holding `READ` SHALL list a **Note**'s access entries. A user holding `SHARE` SHALL
grant or update rights for another live, non-banned user via presets (`reader`, `collaborator`) or a rights
subset (`EDIT`/`DELETE`/`SHARE` imply `READ`). Callers MUST NOT grant rights they lack, grant
`TRANSFER_OWNERSHIP`, or alter/revoke the **Owner**. Non-owners SHALL revoke their own access to leave.

#### Scenario: An owner grants collaborator access and a collaborator shares a subset of rights

```gherkin
Given Priya owns a private note titled "Philosophy outline"
And Marek holds an account
And Hans holds an account
When Priya grants Marek collaborator access to "Philosophy outline"
And Marek grants Hans reader access to "Philosophy outline"
Then listing access for "Philosophy outline" as Hans includes Priya as owner, Marek as collaborator, and Hans as reader
```

#### Scenario: A non-owner cannot modify or revoke the owner and cannot escalate rights

```gherkin
Given Priya owns a private note titled "Philosophy outline"
And Marek holds an account
And Priya grants Marek rights "READ,SHARE" on "Philosophy outline"
When Marek tries to grant Hans collaborator access to "Philosophy outline"
Then the access change is refused
When Marek tries to revoke Priya's access on "Philosophy outline"
Then the access change is refused
```

#### Scenario: An owner revokes access and a collaborator leaves a shared note

```gherkin
Given Priya owns a private note titled "Philosophy outline"
And Marek holds an account
And Priya grants Marek collaborator access to "Philosophy outline"
When Marek removes his own access from "Philosophy outline"
Then "Philosophy outline" is absent from Marek's note list
When Priya grants Marek reader access to "Philosophy outline"
And Priya revokes Marek's access from "Philosophy outline"
Then "Philosophy outline" is absent from Marek's note list
```

### Requirement: Transfer Ownership - An Owner transfers Note ownership to another Registered User

An **Owner** (holding `TRANSFER_OWNERSHIP`) SHALL transfer ownership of a live **Note** to another live,
non-banned **Registered User**. The transfer MUST atomically promote the target user to **Owner** with all
five rights and demote the former **Owner** to collaborator (`READ`, `EDIT`, `DELETE`, `SHARE`, not owner).
Non-owners and transfers to deleted or banned **Accounts** MUST be refused.

#### Scenario: An owner transfers ownership and becomes a collaborator

```gherkin
Given Priya owns a private note titled "Stoic Ethics"
And Marek holds an account
When Priya transfers ownership of "Stoic Ethics" to Marek
Then listing access for "Stoic Ethics" as Marek shows Marek as owner and Priya as collaborator
When Priya tries to transfer ownership of "Stoic Ethics" back to Priya
Then the ownership transfer is refused
```

#### Scenario: A collaborator cannot transfer ownership and transferring to a banned user is refused

```gherkin
Given Priya owns a private note titled "Stoic Ethics"
And Marek holds an account
And Priya grants Marek collaborator access to "Stoic Ethics"
When Marek tries to transfer ownership of "Stoic Ethics" to Marek
Then the ownership transfer is refused
When Hans bans Marek's account
And Priya tries to transfer ownership of "Stoic Ethics" to Marek
Then the ownership transfer is refused
```

### Requirement: Manage Editorial Status - Owners and Collaborators track and filter Note editorial maturity

Every **Note** SHALL carry an **Editorial Status** (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, or
`DONE`), defaulting to `DRAFT` on creation (with optional override) and backfilled to `DONE` for pre-existing
**Notes**. Users with `EDIT` right SHALL update it; `READ`-only users MUST be refused. Changing only
**Editorial Status** MUST NOT re-moderate a published **Note**, `GET /api/v1/notes` SHALL filter by `?status=`,
and public responses MUST omit **Editorial Status**.

#### Scenario: A newly created note defaults to draft editorial status

```gherkin
Given Priya is signed in
When Priya creates a note titled "Kantian Ethics"
Then reading the note shows the editorial status "DRAFT"
```

#### Scenario: A note can be created with an explicit editorial status

```gherkin
Given Priya is signed in
When Priya creates a note titled "Finished Sketch" with editorial status "IN_PROGRESS"
Then reading the note shows the editorial status "IN_PROGRESS"
```

#### Scenario: An owner and an editing collaborator can update editorial status while a reader cannot

```gherkin
Given Priya owns a private note titled "Shared Essay"
And Priya has granted Marek collaborator access to "Shared Essay"
And Priya has granted Nadia reader access to "Shared Essay"
When Marek changes the editorial status of "Shared Essay" to "IN_REVIEW"
Then reading the note shows the editorial status "IN_REVIEW"
When Nadia tries to change the editorial status of "Shared Essay" to "DONE"
Then the change is refused
```

#### Scenario: Changing only editorial status on a published note does not trigger re-moderation

```gherkin
Given Priya owns a published note titled "Public Kant"
When Priya changes the editorial status of "Public Kant" to "NEEDS_REVIEW"
Then reading the note shows the editorial status "NEEDS_REVIEW"
And "Public Kant" remains published
And the public feed does not expose editorial status on "Public Kant"
```

#### Scenario: Notes can be filtered by one or more editorial statuses

```gherkin
Given Priya owns a private note titled "Draft Note" with editorial status "DRAFT"
And Priya owns a private note titled "Review Note" with editorial status "NEEDS_REVIEW"
And Priya owns a private note titled "Done Note" with editorial status "DONE"
When Priya lists her notes filtered by editorial status "draft,needs-review"
Then she sees "Draft Note"
And she sees "Review Note"
And she does not see "Done Note"
When Priya lists her notes filtered by editorial status "none"
Then she does not see "Draft Note"
And she does not see "Done Note"
```
