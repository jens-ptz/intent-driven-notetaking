# note-types Specification

## Purpose

How **Administrators** curate **Note Types**, how usage locks a **Note Type** against modification or
deletion, and how visitors and **Owners** list and filter **Notes** by **Note Type**.

## ADDED Requirements

### Requirement: Manage Note Types - An Administrator creates, edits and soft-deletes unused Note Types

An **Administrator** SHALL create, edit and soft-delete live **Note Types** (name 1–64 chars, derived slug
`[a-z0-9-]+` unique among **Live Rows**, optional description up to 300 chars, integer `sortOrder`). Once
any **Note** (live or soft-deleted) references a **Note Type**, or for the default `standard` **Note Type**,
editing and deleting MUST be refused. A regular **Registered User** MUST NOT manage **Note Types**.

#### Scenario: An administrator creates an unused note type and edits it

```gherkin
Given Hans is signed in as an administrator
When Hans creates the note type "Timeline" with description "Chronological event notes"
Then the note type "Timeline" exists with slug "timeline"
When Hans edits the note type "Timeline" to "Chronology" with description "Historical timelines"
Then the note type "Chronology" exists with slug "chronology"
```

#### Scenario: Deleting an unused note type soft-deletes it and releases its slug

```gherkin
Given Hans is signed in as an administrator
And the note type "Timeline" exists with no notes
When Hans deletes the note type "Timeline"
Then "Timeline" is absent from the note types list
When Hans creates the note type "Timeline" with description "Recreated type"
Then the note type "Timeline" exists with slug "timeline"
```

#### Scenario: A note type used by a live note cannot be edited or deleted

```gherkin
Given Hans is signed in as an administrator
And Priya owns a note titled "Meditations" with note type "Quote"
When Hans tries to edit the note type "Quote" to "Citation"
Then note type modification is refused because the note type is in use
When Hans tries to delete the note type "Quote"
Then note type deletion is refused because the note type is in use
```

#### Scenario: A note type used only by a soft-deleted note remains locked

```gherkin
Given Hans is signed in as an administrator
And Priya owned a note titled "Old Quote" with note type "Quote" that she deleted
When Hans tries to edit the note type "Quote" to "Citation"
Then note type modification is refused because the note type is in use
When Hans tries to delete the note type "Quote"
Then note type deletion is refused because the note type is in use
```

#### Scenario: The default standard note type cannot be edited or deleted

```gherkin
Given Hans is signed in as an administrator
When Hans tries to edit the note type "Standard" to "Default"
Then note type modification is refused because the note type is in use
When Hans tries to delete the note type "Standard"
Then note type deletion is refused because the note type is in use
```

#### Scenario: A regular user cannot create a note type

```gherkin
Given Priya is signed in and holds the user role only
When Priya tries to create the note type "Timeline"
Then the attempt is refused
```

### Requirement: Read Note Types - Live Note Types are listed anonymously with published counts

The platform SHALL expose an anonymous list of every live **Note Type** ordered by `sortOrder` ascending
then name ascending, including each type's name, slug, description, `sortOrder`, and published **Note**
count (excluding private, pending, soft-deleted, and banned-owner **Notes**). Soft-deleted **Note Types**
MUST NOT appear.

#### Scenario: A visitor reads live note types with published counts

```gherkin
Given Priya owns a published note titled "Marcus Aurelius" with note type "Quote"
And Priya owns a private note titled "Draft Quote" with note type "Quote"
When a visitor with no account reads the note types list
Then the note types list includes "Standard" and "Quote"
And the note types list reports 1 published note for "Quote"
```

### Requirement: Filter Notes by Note Type - Visitors and Owners filter Notes by Note Type slug

The **Public Feed** and an **Owner**'s note list SHALL accept a `noteType` slug filter returning only live
**Notes** carrying that live **Note Type** while preserving visibility and ownership boundaries.

#### Scenario: A visitor filters the public feed by note type

```gherkin
Given Priya owns a published note titled "Marcus Aurelius" with note type "Quote"
And Priya owns a published note titled "General Essay" with note type "Standard"
When a visitor with no account filters the public feed by note type "quote"
Then "Marcus Aurelius" is listed
And "General Essay" is not listed
```
