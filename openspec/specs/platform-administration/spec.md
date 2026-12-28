# platform-administration Specification

## Purpose

What holding the admin **Role** grants: reach across every **Note**, the **Moderation Queue** as a
worklist, and **Ban** / unban / delete over every **Account**.

## Requirements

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

### Requirement: List Moderation Queue - The Moderation Queue lists work awaiting a decision

An **Administrator** SHALL retrieve the **Moderation Queue**, holding exactly those **Notes** whose
**Publication State** is pending, oldest request first. Private, published and soft-deleted **Notes**
MUST be absent from it.

#### Scenario: The queue holds only pending notes

```gherkin
Given Priya's note "Rust notes" is pending publication
And Priya owns a private note titled "Shopping list"
And Marek owns a published note titled "Marek's plan"
When Hans opens the moderation queue
Then it holds "Rust notes"
And it does not hold "Shopping list" or "Marek's plan"
```

#### Scenario: The queue is ordered oldest request first

```gherkin
Given Priya requested publication of "Rust notes" before Marek requested publication of "Marek's plan"
When Hans opens the moderation queue
Then "Rust notes" is listed before "Marek's plan"
```

### Requirement: Ban Account - An Administrator bans and unbans Accounts

An **Administrator** SHALL apply a reversible **Ban** to any other **Account** and SHALL lift it again.
A **Ban** MUST block the banned **Registered User** from signing in and from every authenticated
operation, and MUST hide their published **Notes** from the **Public Feed** without deleting anything.
Lifting the **Ban** MUST restore both. An **Administrator** MUST NOT be able to ban their own
**Account**.

#### Scenario: A banned user loses access

```gherkin
Given Priya holds a live account
When Hans bans Priya's account
Then Priya cannot sign in
```

#### Scenario: Unbanning restores access

```gherkin
Given Priya's account is banned
When Hans unbans Priya's account
Then Priya can sign in with her existing password
```

#### Scenario: An administrator cannot ban themselves

```gherkin
Given Hans is signed in as an administrator
When Hans tries to ban his own account
Then the attempt is refused
And Hans can still sign in
```

### Requirement: Delete Account - An Administrator deletes Accounts

An **Administrator** SHALL delete any other **Account**, with the same cascade as self-deletion: every
**Note** owned by that **Account** is soft-deleted and leaves the **Public Feed**, and the released
email and user name become available again. An **Administrator** MUST NOT be able to delete their own
**Account** through the administration surface; self-deletion remains available under `user-accounts`.

#### Scenario: An administrator deletes a user and their notes

```gherkin
Given Priya owns a published note titled "Rust notes"
When Hans deletes Priya's account as an administrator
Then Priya cannot sign in
And "Rust notes" is absent from the public feed
```

#### Scenario: An administrator cannot delete their own account from the administration surface

```gherkin
Given Hans is signed in as an administrator
When Hans tries to delete his own account as an administrator
Then the attempt is refused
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

### Requirement: Browse All Favorites - An Administrator inspects favorites across all Accounts

An **Administrator** SHALL retrieve every live favorite across all live **Accounts** and live **Notes**
(including each **Note**'s title, **Owner**, **Publication State**, favoriting user name, and timestamp),
optionally filtered by favoriting user name. Favorites belonging to soft-deleted **Accounts** or
soft-deleted **Notes** MUST be excluded. Regular **Registered Users** and anonymous visitors MUST be
refused.

#### Scenario: An administrator lists favorites across every account and filters by user

```gherkin
Given Priya owns a private note titled "Priya draft"
And Marek owns a published note titled "Marek guide"
And Priya marked "Marek guide" as a favorite
And Marek marked "Marek guide" as a favorite
When Hans lists all favorites as an administrator
Then the admin favorites list includes "Marek guide" favorited by Priya
And the admin favorites list includes "Marek guide" favorited by Marek
When Hans lists all favorites filtered by "priya" as an administrator
Then the admin favorites list includes "Marek guide" favorited by Priya
And the admin favorites list does not include favorites by Marek
```

#### Scenario: Regular users and visitors are refused the admin favorites list

```gherkin
Given Priya is signed in and holds the user role only
When Priya tries to list all favorites as an administrator
Then the attempt is refused as forbidden
When an unauthenticated visitor tries to list all favorites as an administrator
Then the attempt is refused as unauthenticated
```
