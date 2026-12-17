# note-management Specification

## MODIFIED Requirements

### Requirement: Create Note - A Registered User creates Notes

A signed-in **Registered User** SHALL create a **Note** with a title, body text, and an optional
`noteTypeId` (defaulting to the `standard` **Note Type** when omitted). Supplying a non-existent or
soft-deleted `noteTypeId` MUST be refused. The creator MUST become its immutable **Owner**, and the
**Note** MUST start in the private **Publication State**. Creation MUST be refused when the title is empty
or longer than 200 characters.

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

### Requirement: Update Note - An Owner updates their own Note

An **Owner** SHALL change the title, body text, **Tags** and **Categories** of a **Note** they own. A
**Note**'s **Note Type** is fixed at creation and MUST NOT be changed on update; attempting to supply a new
`noteTypeId` on update MUST be refused. An update by anyone other than the **Owner** MUST be refused; an
update by an **Administrator** is governed by `platform-administration`.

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
