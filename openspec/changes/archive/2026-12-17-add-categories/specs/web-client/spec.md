# web-client Specification

## MODIFIED Requirements

### Requirement: Read Public Feed - A visitor browses the Public Feed without signing in

The landing page SHALL show the **Public Feed** to a visitor holding no **Account**, and opening an entry
SHALL show that **Note**'s title, rendered markdown body, **Categories** and **Tags**. Markdown MUST be
rendered without executing author-supplied scripts or embedded HTML, because the body of a published
**Note** is attacker-controlled content served to anonymous visitors.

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

### Requirement: Edit Note - The editor writes markdown, Tags and Publication Requests

Editing a **Note** SHALL offer a markdown editor with a live preview of the rendered result, a way to enter
**Tags** as free text, a multi-select picker of existing live **Categories** (with no option to create new
ones), and a way to submit a **Publication Request**. After submitting, the application SHALL show that the
**Note** is pending, and after a rejection it SHALL show the reason the **Administrator** gave.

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

### Requirement: Guard Administration - The admin area is gated on the admin Role

The application SHALL offer an administration area holding the **Moderation Queue**, an **Account** list
supporting **Ban**, unban and delete, a browser over every **Note**, and a **Categories** management screen.
It MUST be reachable only by a **Registered User** holding the admin **Role**; anyone else MUST be refused
rather than shown an empty or broken screen.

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
Then he is offered the moderation queue, the account list, all notes and categories
```

## ADDED Requirements

### Requirement: Manage Categories - An Administrator manages Categories in the browser

The administration area SHALL offer a **Categories** management screen where an **Administrator** sees all
live **Categories** with their descriptions and can create a new **Category**, edit an existing
**Category**'s name and description, and delete a **Category**. Navigating directly to the **Categories**
management screen without the admin **Role** MUST be refused.

#### Scenario: An administrator creates a category from the categories screen

```gherkin
Given Hans is signed in as an administrator
When Hans opens the categories administration screen and creates "Epistemology" with description "Theory of knowledge"
Then "Epistemology" is shown in the categories administration list
```

#### Scenario: An administrator edits a category from the categories screen

```gherkin
Given the category "Moral Philosophy" exists
And Hans is signed in as an administrator
When Hans opens the categories administration screen and renames "Moral Philosophy" to "Ethics" with description "Normative ethics"
Then "Ethics" is shown in the categories administration list
And "Moral Philosophy" is no longer shown in the categories administration list
```

#### Scenario: An administrator deletes a category from the categories screen

```gherkin
Given the category "Aesthetics" exists
And Hans is signed in as an administrator
When Hans opens the categories administration screen and deletes "Aesthetics"
Then "Aesthetics" is no longer shown in the categories administration list
```

### Requirement: Read Category Index - A visitor browses the Category Index

The application SHALL offer the **Category Index** in its navigation to every visitor, signed in or not,
listing every live **Category** with its description and linking each entry to its **Category Page**.

#### Scenario: The category index is offered to a visitor with no account

```gherkin
Given the category "Ancient Philosophy" exists with description "Pre-Socratics through late antiquity"
When a visitor with no account opens the category index from the navigation
Then "Ancient Philosophy" is offered in the category index
```

#### Scenario: A visitor reaches a category page from the category index

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
When a visitor with no account opens the category index from the navigation
And a visitor follows "Ethics" in the category index
Then the category page of "Ethics" is shown
And the category page shows "Virtue"
```

### Requirement: Read Category Page - A visitor browses a Category Page

The application SHALL show a **Category Page** anonymously: the **Category**'s name, description and every
**Note** on the **Public Feed** carrying it, each opening that **Note**. Published **Note** pages MUST link
each **Category** to its **Category Page**. A live **Category** with no published **Notes** MUST show an
empty state; an unknown or deleted **Category** MUST report that it does not exist.

#### Scenario: A visitor reaches a category page from a note

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
When a visitor opens "Virtue" and follows its category "Ethics"
Then the category page of "Ethics" is shown
And the category page shows "Virtue"
```

#### Scenario: The category page gathers published notes from every owner

```gherkin
Given the category "Ethics" exists
And the category "Logic" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
And Marek owns a published note titled "Duty" categorized as "Ethics"
And Marek owns a published note titled "Syllogisms" categorized as "Logic"
When a visitor opens the category page of "ethics"
Then the category page shows "Virtue" and "Duty"
But the category page does not show "Syllogisms"
```

#### Scenario: A live category with no published notes shows an empty category page

```gherkin
Given the category "Aesthetics" exists with no notes
When a visitor opens the category page of "aesthetics"
Then the category page of "Aesthetics" is shown
And the category page reports that no published note carries the category
```

#### Scenario: An unknown category page tells the visitor it does not exist

```gherkin
Given no category uses the slug "astrology"
When a visitor opens the category page of "astrology"
Then the category page reports that the category does not exist
```
