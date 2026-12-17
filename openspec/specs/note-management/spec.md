# note-management Specification

## Purpose

What an **Owner** may do with their own **Notes**, and the ownership boundary that separates one
**Registered User**'s notes from another's.

## Requirements

### Requirement: Create Note - A Registered User creates Notes

A signed-in **Registered User** SHALL create a **Note** with a title, body text, optional markdown abstract
(trimmed; blank → `null`; max 140 chars), and optional `noteTypeId` (defaulting to `standard`). Unknown or
soft-deleted `noteTypeId` values MUST be refused. The creator MUST become its immutable **Owner**, and the
**Note** MUST start private. Creation MUST be refused when the title is empty or over 200 chars, or when the
abstract exceeds 140 chars.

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

### Requirement: List Notes - A Registered User lists and reads only their own Notes

Listing **Notes** SHALL return only the **Notes** owned by the requesting **Registered User**, excluding
soft-deleted ones. Reading a **Note** owned by someone else MUST be refused as if the **Note** did not
exist, so that note identifiers cannot be probed to learn what other people have written.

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

### Requirement: Update Note - An Owner updates their own Note

An **Owner** SHALL change the title, body text, optional markdown abstract (max 140 chars; omit preserves,
`null`/blank clears), **Tags** and **Categories** of a **Note** they own. A **Note**'s **Note Type** is
fixed at creation and MUST NOT be changed on update. Updates over 140-char abstracts or by non-**Owners**
MUST be refused; **Administrator** updates are governed by `platform-administration`.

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

### Requirement: Delete Note - An Owner deletes their own Note

An **Owner** SHALL delete a **Note** they own, which MUST apply a **Soft Delete**. A deleted **Note**
MUST disappear from the **Owner**'s list, MUST be unreadable, and if it was published MUST leave the
**Public Feed**. Deletion by anyone other than the **Owner** or an **Administrator** MUST be refused.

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
