# platform-administration Specification

## MODIFIED Requirements

### Requirement: Administer Notes - An Administrator reaches every Note

An **Administrator** SHALL list, read, update and delete any live **Note** regardless of **Owner** or
**Publication State**. Admin updates MUST follow **Owner** rules: supplying **Tags** or **Categories**
replaces that set, and editing a published **Note** returns it to pending (`note-publication`). Admin
deletion MUST apply a **Soft Delete**.

#### Scenario: An administrator lists notes across owners

```gherkin
Given Priya owns a note titled "Rust notes"
And Marek owns a note titled "Marek's plan"
When Hans lists all notes as an administrator
Then he sees both "Rust notes" and "Marek's plan"
```

#### Scenario: An administrator reads someone else's private note

```gherkin
Given Priya owns a private note titled "Shopping list"
When Hans reads that note as an administrator
Then he sees its title and text
```

#### Scenario: An administrator edits someone else's note

```gherkin
Given Priya owns a note titled "Rust notes"
When Hans changes its title to "Rust notes (reviewed)"
Then Priya's note list shows "Rust notes (reviewed)"
```

#### Scenario: An administrator deletes someone else's note

```gherkin
Given Priya owns a note titled "Rust notes"
When Hans deletes that note as an administrator
Then it is absent from Priya's note list
And reading it reports it does not exist
```

#### Scenario: An administrator's edit of a published note returns it to moderation

```gherkin
Given Priya owns a published note titled "Rust notes"
When Hans changes its title to "Rust notes (reviewed)"
Then the note is pending publication
And "Rust notes (reviewed)" is absent from the public feed
```

#### Scenario: An administrator replaces a note's tags

```gherkin
Given Priya owns a note tagged "draft"
When Hans replaces its tags with "reviewed" as an administrator
Then the note carries only the tag "reviewed"
```

#### Scenario: An administrator replaces a note's categories

```gherkin
Given the category "Ethics" exists
And the category "Logic" exists
And Priya owns a note categorized as "Ethics"
When Hans replaces its categories with "Logic" as an administrator
Then the note carries only the category "Logic"
```

### Requirement: Guard Administration - Administration is closed to everyone else

Every administration operation—including managing **Categories** (creating, editing and deleting)—SHALL be
refused for an unauthenticated visitor and for a signed-in **Registered User** who does not hold the admin
**Role**. A refusal MUST NOT reveal any of the data the operation would have returned.

#### Scenario: A regular user is refused every administration operation

```gherkin
Given Priya is signed in and holds the user role only
When Priya tries to list all notes as an administrator
And Priya tries to open the moderation queue
And Priya tries to ban Marek's account
Then every attempt is refused as forbidden
```

#### Scenario: A regular user cannot create, edit or delete categories

```gherkin
Given the category "Ethics" exists
And Priya is signed in and holds the user role only
When Priya tries to create the category "Metaphysics"
And Priya tries to rename the category "Ethics" to "Morals"
And Priya tries to delete the category "Ethics"
Then every attempt is refused as forbidden
```

#### Scenario: A visitor is refused administration operations

```gherkin
Given no one is signed in
When the moderation queue is requested
Then the request is refused as unauthenticated
```

#### Scenario: A visitor cannot create categories

```gherkin
Given no one is signed in
When a visitor tries to create the category "Metaphysics"
Then the request is refused as unauthenticated
```
