# note-types

## ADDED Requirements

### Requirement: Manage Note Templates - An Administrator creates, edits and deletes the Note Templates of a Note Type

An **Administrator** SHALL create, edit and soft-delete **Note Templates** (name 1–64 chars unique within
the **Note Type** among **Live Rows**, markdown body 1–10,000 chars, integer `sortOrder`) on any live **Note
Type**, including one locked by usage and the default `standard` type. Deleting a **Note Type** MUST remove
its **Note Templates**. A regular **Registered User** MUST NOT manage **Note Templates**.

#### Scenario: An administrator creates, edits and deletes a template

```gherkin
Given Hans is signed in as an administrator
When Hans adds the template "Biography" with body "## AuthorName" to the note type "Person"
Then the note type "Person" has the template "Biography" with body "## AuthorName"
When Hans edits the template "Biography" of the note type "Person" to "Life" with body "## Life of AuthorName"
Then the note type "Person" has the template "Life" with body "## Life of AuthorName"
When Hans deletes the template "Life" of the note type "Person"
Then the note type "Person" has no templates
```

#### Scenario: Templates stay manageable on a note type locked by usage

```gherkin
Given Priya owns a note titled "Meditations" with note type "Quote"
And Hans is signed in as an administrator
When Hans adds the template "Attributed quote" with body "> First point" to the note type "Quote"
Then the note type "Quote" has the template "Attributed quote" with body "> First point"
```

#### Scenario: Templates can be added to the default standard note type

```gherkin
Given Hans is signed in as an administrator
When Hans adds the template "Outline" with body "## First point" to the note type "Standard"
Then the note type "Standard" has the template "Outline" with body "## First point"
```

#### Scenario: A template name must be unique within its note type but may repeat across note types

```gherkin
Given Hans is signed in as an administrator
And the note type "Person" has the template "Outline" with body "## AuthorName"
When Hans tries to add the template "Outline" with body "## Other" to the note type "Person"
Then the template is refused because its name is already taken in that note type
When Hans adds the template "Outline" with body "## First point" to the note type "Concept"
Then the note type "Concept" has the template "Outline" with body "## First point"
```

#### Scenario: A template needs a name and a body

```gherkin
Given Hans is signed in as an administrator
When Hans tries to add the template "" with body "## AuthorName" to the note type "Person"
Then the template is refused as invalid
When Hans tries to add the template "Biography" with body "" to the note type "Person"
Then the template is refused as invalid
```

#### Scenario: Deleting a template leaves notes written from it unchanged

```gherkin
Given Hans is signed in as an administrator
And the note type "Person" has the template "Biography" with body "## AuthorName"
And Priya owns a note titled "Seneca" with note type "Person" and text "## AuthorName"
When Hans deletes the template "Biography" of the note type "Person"
Then reading the note "Seneca" shows the text "## AuthorName"
```

#### Scenario: Deleting a note type removes its templates

```gherkin
Given Hans is signed in as an administrator
And the note type "Timeline" exists with no notes
And the note type "Timeline" has the template "Events" with body "- First point"
When Hans deletes the note type "Timeline"
Then no live template named "Events" remains
```

#### Scenario: A regular user cannot manage templates

```gherkin
Given Priya is signed in and holds the user role only
When Priya tries to add the template "Biography" with body "## AuthorName" to the note type "Person"
Then the attempt is refused
```

### Requirement: Read Note Templates - A Registered User lists the Note Templates of a Note Type

A signed-in **Registered User** SHALL list the live **Note Templates** of a live **Note Type**, each with
its name and body, ordered by `sortOrder` then name. A **Note Type** without templates yields an empty list.
An anonymous visitor MUST be refused.

#### Scenario: A signed-in user lists a note type's templates in order

```gherkin
Given the note type "Person" has the template "Short profile" with body "AuthorName in brief" at position 2
And the note type "Person" has the template "Biography" with body "## AuthorName" at position 1
When Priya lists the templates of the note type "Person"
Then she sees the templates "Biography" and "Short profile" in that order
```

#### Scenario: A note type without templates lists none

```gherkin
Given Priya holds an account
When Priya lists the templates of the note type "Concept"
Then she sees no templates
```

#### Scenario: A visitor with no account cannot list templates

```gherkin
When a visitor with no account lists the templates of the note type "Person"
Then the visitor is told to sign in
```
