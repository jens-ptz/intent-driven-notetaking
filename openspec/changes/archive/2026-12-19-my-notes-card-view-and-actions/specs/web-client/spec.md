# web-client

## MODIFIED Requirements

### Requirement: Read Public Feed - A visitor browses the Public Feed without signing in

Public **Note** listings SHALL show each **Note**'s title, **Note Type**, **Owner**, updated date,
sanitized abstract (or ≤ 140-char snippet), and linked **Tags**, with a persisted **List** / **Cards**
switcher (default **List**). Clicking a card outside interactive elements, selections, or modifier keys
SHALL open `/public/notes/:id`, showing title, updated date, optional abstract, sanitized markdown body,
**Categories**, and **Tags** without raw HTML or scripts.

#### Scenario: The landing page shows published notes

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account opens the landing page
Then "Rust notes" is shown in the public feed
```

#### Scenario: A visitor reads a note as rendered markdown

```gherkin
Given Priya owns a published note whose text is "# Ownership\nborrowing is *simple*"
When a visitor opens that note
Then "Ownership" is shown as a heading
And "simple" is shown in italics
```

#### Scenario: Markdown cannot smuggle a script into the page

```gherkin
Given Priya owns a published note whose text contains an embedded script tag
When a visitor opens that note
Then the script does not run
And its markup is not added to the page
```

#### Scenario: Public listings show the abstract or a 140-character snippet and the updated date

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
And Priya owns a published note titled "Long Essay" with a body of 200 characters
When a visitor with no account opens the landing page
Then "Stoic Ethics" shows the summary "A brief Stoic guide."
And "Stoic Ethics" shows its updated date
And "Long Essay" shows a snippet of at most 140 characters
```

#### Scenario: A visitor switches between list and card views and the choice persists

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account opens the landing page
Then the public notes view is in "list" mode
When the visitor switches the public notes view to "cards"
Then the public notes view is in "cards" mode
When the visitor reloads the page
Then the public notes view is in "cards" mode
```

#### Scenario: Opening a note with an abstract renders it on the public note page

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
When a visitor opens that note
Then the public note page shows the abstract "A brief Stoic guide."
```

#### Scenario: Clicking a public note card opens its detail page

```gherkin
Given Priya owns a published note titled "Rust notes" with abstract "Systems guide"
When a visitor with no account opens the landing page
And the visitor clicks the card body of "Rust notes"
Then the public note page for "Rust notes" is shown
```

### Requirement: Manage Notes - A Registered User works with their own Notes in the browser

The note list SHALL show only the signed-in **Registered User**'s **Notes** in the shared **List** /
**Cards** layout with a **Note Type** filter dropdown and view switcher, showing title, **Publication
State**, **Note Type**, updated date, abstract or ≤ 140-char snippet, and linked **Tags**. Clicking a
card or title SHALL open `/notes/:id` in view mode. A bottom-right `⋮` action menu SHALL offer **Edit**,
**Request publication** (when private), **Withdraw** (when published), and **Delete**.

#### Scenario: The note list shows publication state

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
When Priya opens her note list
Then "Shopping list" is shown as private
And "Rust notes" is shown as published
```

#### Scenario: A user deletes a note from the list

```gherkin
Given Priya owns a note titled "Shopping list"
When Priya deletes it from her note list
Then "Shopping list" is no longer listed
```

#### Scenario: A user filters their note list by note type and switches views

```gherkin
Given Priya owns a private note titled "Plain thought" of type "standard"
And Priya owns a private note titled "Seneca" of type "person"
When Priya opens her note list
And Priya switches her note list view to "cards"
Then her note list view is in "cards" mode
When Priya filters her note list by note type "Person"
Then her note list shows only "Seneca"
```

#### Scenario: Clicking a note card in the note list opens view mode

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya clicks the card of "Draft essay"
Then the owner note detail page for "Draft essay" is shown
```

#### Scenario: A user opens the editor from the note action menu

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya chooses "Edit" from the action menu of "Draft essay"
Then the note editor for "Draft essay" is shown
```

#### Scenario: A user requests publication and withdraws from the action menu

```gherkin
Given Priya owns a private note titled "Draft essay"
And Priya owns a published note titled "Rust notes"
When Priya opens her note list
And Priya chooses "Request publication" from the action menu of "Draft essay"
Then "Draft essay" is shown as pending publication
When Priya chooses "Withdraw" from the action menu of "Rust notes"
Then "Rust notes" is shown as private
```

## ADDED Requirements

### Requirement: View Owned Note - An Owner reads a Note in view mode and invokes its actions

The `/notes/:id` route SHALL require a session and show the **Owner**'s **Note** in a read-only card:
title, **Publication State**, **Note Type**, updated date, rejection reason (if any), optional sanitized
abstract, sanitized markdown body, and linked **Tags** (plus **Categories** when enabled). Its `⋮` menu
SHALL offer **Edit**, **Duplicate** (creating a private `"<title> copy"` ≤ 200 chars and opening its
editor), **Request publication**, **Withdraw**, and **Delete**.

#### Scenario: An owner reads their note in view mode

```gherkin
Given Priya owns a private note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
When Priya opens the owner note detail page for "Stoic Ethics"
Then the owner note detail page shows "Stoic Ethics" as private
And the owner note detail page shows the abstract "A brief Stoic guide."
```

#### Scenario: An owner duplicates a note from the detail view

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief guide."
When Priya opens the owner note detail page for "Stoic Ethics"
And Priya chooses "Duplicate" from the detail action menu
Then the note editor for "Stoic Ethics copy" is shown
And the editor shows the abstract "A brief guide."
And the editor shows the note as private
```

#### Scenario: An owner deletes a note from the detail view

```gherkin
Given Priya owns a private note titled "Temporary draft"
When Priya opens the owner note detail page for "Temporary draft"
And Priya chooses "Delete" from the detail action menu
Then her note list is shown
And "Temporary draft" is no longer listed
```
