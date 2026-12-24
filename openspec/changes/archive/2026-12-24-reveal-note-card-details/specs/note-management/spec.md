# note-management

## MODIFIED Requirements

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
