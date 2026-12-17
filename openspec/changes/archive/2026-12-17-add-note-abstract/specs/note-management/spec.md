# note-management Specification

## MODIFIED Requirements

### Requirement: Create Note - A Registered User creates Notes

A signed-in **Registered User** SHALL create a **Note** with a title, body text and an optional markdown
abstract (trimmed; blank normalizes to `null`; max 140 characters). The creator MUST become its immutable
**Owner**, and the **Note** MUST start in the private **Publication State**. Creation MUST be refused when
the title is empty or over 200 characters, or when the abstract exceeds 140 characters.

#### Scenario: A user creates a note

```gherkin
Given Priya is signed in
When Priya creates a note titled "Rust notes" with the text "ownership and borrowing"
Then the note appears in her note list
And the note is private
And Priya is its owner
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

### Requirement: Update Note - An Owner updates their own Note

An **Owner** SHALL change the title, body text, optional markdown abstract (at most 140 characters), **Tags**
and **Categories** of a **Note** they own. Omitting the abstract on update MUST preserve the stored
abstract; supplying `null` or a blank string MUST clear it to `null`; supplying more than 140 characters
MUST be refused. An update by anyone other than the **Owner** MUST be refused; an update by an
**Administrator** is governed by `platform-administration`.

#### Scenario: An owner edits their note

```gherkin
Given Priya owns a note titled "Rust notes"
When Priya changes its text to "lifetimes and borrowing"
Then reading the note shows the text "lifetimes and borrowing"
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
