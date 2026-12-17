# web-client Specification

## MODIFIED Requirements

### Requirement: Guard Administration - The admin area is gated on the admin Role

The application SHALL offer an administration area holding the **Moderation Queue**, an **Account** list
supporting **Ban**, unban and delete, a browser over every **Note**, a **Categories** management screen, and
a **Note Types** management screen. It MUST be reachable only by a **Registered User** holding the admin
**Role**; anyone else MUST be refused rather than shown an empty or broken screen.

#### Scenario: An administrator works the moderation queue

```gherkin
Given Priya's note "Rust notes" is pending publication
When Hans opens the moderation queue and approves "Rust notes"
Then "Rust notes" is shown in the public feed
```

#### Scenario: An administrator bans an account from the user list

```gherkin
Given Priya holds a live account
When Hans bans Priya from the account list
Then Priya is shown as banned in the account list
```

#### Scenario: A regular user is refused the admin area

```gherkin
Given Priya is signed in and holds the user role only
When Priya navigates to the administration area
Then she is refused access
And no administration navigation is offered to her
```

#### Scenario: The administration area offers every administrator screen

```gherkin
Given Hans is signed in as an administrator
When Hans opens the administration area
Then he is offered the moderation queue, the account list, all notes, categories and note types
```

### Requirement: Edit Note - The editor writes markdown, Tags and Publication Requests

Creating a new **Note** SHALL offer a **Note Type** dropdown defaulting to `Standard`; once created, the
**Note**'s **Note Type** MUST be shown as fixed and MUST NOT be editable. Editing a **Note** SHALL offer a
markdown editor with preview, free-text **Tags**, a selector of live **Categories** (with no option to
create new ones), and a way to submit a **Publication Request**. After submitting, it SHALL show the pending
state, and after rejection it SHALL show the **Administrator**'s reason.

#### Scenario: A user writes markdown and sees it previewed

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
Then the preview shows "Ownership" as a heading
```

#### Scenario: A user tags a note from the editor

```gherkin
Given Priya is editing a note
When Priya enters the tags "Rust Lang" and "draft"
And Priya saves the note
Then the note is shown with the tags "rust-lang" and "draft"
```

#### Scenario: A user assigns categories to a note from the editor

```gherkin
Given the category "Ancient Philosophy" exists
And the category "Ethics" exists
And Priya is editing a note
When Priya selects the categories "Ancient Philosophy" and "Ethics"
And Priya saves the note
Then the note is shown with the categories "Ancient Philosophy" and "Ethics"
```

#### Scenario: A user selects a note type when creating a new note and sees it fixed afterwards

```gherkin
Given Priya is signed in
When Priya starts a new note titled "Meditations" with note type "Quote" and saves it
Then the editor shows the note type "Quote" as fixed
```

#### Scenario: A user requests publication and sees the pending state

```gherkin
Given Priya owns a private note titled "Rust notes"
When Priya requests publication from the editor
Then the note is shown as pending publication
```

#### Scenario: A rejected note shows the administrator's reason

```gherkin
Given Hans rejected Priya's note "Rust notes" with the reason "needs a summary"
When Priya opens that note
Then she is shown the rejection reason "needs a summary"
```

## ADDED Requirements

### Requirement: Manage Note Types - An Administrator manages Note Types from the admin screen

The application SHALL offer an administrator screen (`/admin/note-types`) listing all live **Note Types**
with their name, slug, description, usage count, and lock status. **Administrators** SHALL create new **Note
Types** and edit or delete unused non-default **Note Types**; rows locked by usage or the default `standard`
type MUST clearly indicate their locked status and MUST NOT allow editing or deletion.

#### Scenario: An administrator creates, edits, and deletes an unused note type in the browser

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans creates the note type "Timeline" with description "Chronological events"
Then "Timeline" is shown in the note types administration list
When Hans edits the note type "Timeline" to "Chronology" with description "Historical timelines"
Then "Chronology" is shown in the note types administration list
When Hans deletes the note type "Chronology"
Then "Chronology" is no longer shown in the note types administration list
```

#### Scenario: A note type in use is shown as locked without edit or delete actions

```gherkin
Given Priya owns a note titled "Meditations" with note type "Quote"
And Hans is signed in as an administrator
When Hans opens the note types administration screen
Then "Quote" is shown as locked in the note types administration list
```

### Requirement: Display Note Type - Visitors see Note Types and filter the Public Feed by Note Type

Public **Note** cards and the public **Note** detail page SHALL display each **Note**'s **Note Type** badge,
and the **Public Feed** SHALL offer a **Note Type** filter control so visitors can narrow the feed to a
chosen **Note Type**.

#### Scenario: A visitor sees a note's type badge and filters the public feed by note type

```gherkin
Given Priya owns a published note titled "Marcus Aurelius" with note type "Quote"
And Priya owns a published note titled "General Essay" with note type "Standard"
When a visitor opens the public feed
Then "Marcus Aurelius" shows the note type badge "Quote"
When the visitor filters the public feed by note type "Quote"
Then the public feed shows "Marcus Aurelius"
But the public feed does not show "General Essay"
```
