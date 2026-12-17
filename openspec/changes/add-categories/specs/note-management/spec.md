# note-management Specification

## MODIFIED Requirements

### Requirement: Update Note - An Owner updates their own Note

An **Owner** SHALL change the title, body text, **Tags** and **Categories** of a **Note** they own. An
update by anyone other than the **Owner** MUST be refused; an update by an **Administrator** is governed by
`platform-administration`.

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
