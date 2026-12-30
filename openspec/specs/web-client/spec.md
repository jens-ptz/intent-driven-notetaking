# web-client Specification

## Purpose

The browser-observable behaviour of the React single-page application. These scenarios are executed
through a real browser; the API-level rules they rely on are specified by the other capabilities and are
not restated here.

## Requirements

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

### Requirement: Sign In - A visitor registers and signs in from the browser

The application SHALL offer registration and sign-in forms, sign the **Registered User** in on success,
and show a message explaining the refusal on failure without clearing what was typed into the identifier
field. Signing out SHALL return the browser to the anonymous **Public Feed**.

#### Scenario: A visitor registers and lands signed in

```gherkin
Given no account uses the email "priya@example.com"
When Priya completes the registration form with valid details
Then she is signed in
And her note list is shown
```

#### Scenario: Signing in with the wrong password shows an error

```gherkin
Given Priya holds an account
When Priya submits the sign-in form with a wrong password
Then she is shown a sign-in error
And she is not signed in
```

#### Scenario: Signing out returns to the public feed

```gherkin
Given Priya is signed in
When Priya signs out
Then the public feed is shown
And no note list is offered
```

### Requirement: Maintain Session - The browser silently refreshes an expired Access Token Cookie

When a protected API request (other than `/auth/login`, `/auth/logout`, or `/auth/refresh`) receives
unauthenticated, the browser client SHALL perform a single shared refresh request. If refresh succeeds, it
SHALL retry the original request once so the **Registered User** remains signed in. If refresh fails, it
SHALL clear the cached session so protected routes redirect to sign-in.

#### Scenario: The browser stays signed in when only the access token is gone

```gherkin
Given Priya is signed in with a refresh token in the browser
And Priya's access token cookie is removed from the browser
When Priya opens her note list
Then she is signed in
And her note list is shown
```

#### Scenario: The browser redirects to sign-in when refresh fails

```gherkin
Given Priya is signed in with a refresh token in the browser
And Priya opens her note list
When both session cookies are removed from the browser
And Priya opens a note from her list
Then she is redirected to the sign-in page
```

### Requirement: Manage Notes - A Registered User works with their own Notes in the browser

The note list SHALL show only the **Registered User**'s **Notes** in the shared **List** / **Cards**
layout with a **Note Type** filter and view switcher, showing title, **Publication State**, **Note
Type**, updated date, abstract or ≤ 140-char snippet, and linked **Tags**. Clicking a card or title
SHALL open `/notes/:id` in view mode. A `⋮` menu in the card header, right of the badges, SHALL offer
**Edit**, **Request publication** (when private), **Withdraw** (when published), and **Delete**.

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

#### Scenario: The action menu button of a note card sits in its header, right of the badges

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
Then the action menu button of "Draft essay" is in the card header to the right of its badges
And the footer of "Draft essay" holds no action menu button
When Priya switches her note list to the cards view
Then the action menu button of "Draft essay" is in the card header to the right of its badges
```

### Requirement: View Owned Note - An Owner reads a Note in view mode and invokes its actions

The `/notes/:id` route SHALL require a session and show the **Owner**'s **Note** in a read-only card:
title, **Publication State**, **Note Type**, updated date, any rejection reason, optional sanitized
abstract, sanitized markdown body, and linked **Tags** (plus **Categories** when enabled). Its `⋮`
menu, in the header right of the badges, SHALL offer **Edit**, **Duplicate** (a private
`"<title> copy"` ≤ 100 chars, opened in the editor), **Request publication**, **Withdraw**, and
**Delete**.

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

#### Scenario: The action menu button of a note page sits in its header, right of the badges

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note "Draft essay"
Then the detail action menu button is in the header to the right of the badges
And the note page shows no footer
```

#### Scenario: The header keeps the action menu button on a narrow viewport

```gherkin
Given Priya owns a private note titled "A rather long title for a narrow phone screen"
When Priya opens her note "A rather long title for a narrow phone screen" on a 320 pixel wide viewport
Then the detail action menu button is in the header to the right of the badges
And the page does not scroll horizontally
```

### Requirement: Edit Note - The editor writes markdown, Tags and Publication Requests

The editor SHALL offer **Edit**/**Preview** tabs, an optional 140-char markdown abstract with a live
remaining counter (`<N> left`), a **Note Type** dropdown defaulting to `Standard` on new **Notes** (fixed
once saved), a **Categories** checkbox dropdown grouped by **Subjects**, **Regions** and **Periods** (hiding
empty groups), a **Tags** chip list with **Tag Index** type-ahead, a dirty marker gating **Save**, and
**Publication Request** controls.

#### Scenario: A user writes markdown and sees it previewed

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya switches to the preview tab
Then the preview shows "Ownership" as a heading
```

#### Scenario: A user enters an abstract and sees the remaining character count

```gherkin
Given Priya is editing a note
Then the abstract counter shows "140 left"
When Priya enters an abstract of 74 characters
Then the abstract counter shows "66 left"
When Priya saves the note
Then the editor shows the saved abstract
```

#### Scenario: A user selects a note type when creating a new note and sees it fixed afterwards

```gherkin
Given Priya is signed in
When Priya opens the new note editor
Then the note type selector defaults to "Standard"
When Priya selects the note type "Quote" and enters the title "Meditations"
And Priya saves the note
Then the editor shows the note type "Quote" as fixed
```

#### Scenario: A user tags a note from the editor

```gherkin
Given Marek owns a published note titled "Meditations" tagged "stoicism"
And Priya is editing a note
When Priya types "stoi" into the tag input
Then the tag suggestions offer "stoicism"
When Priya selects the tag suggestion "stoicism"
And Priya adds the tag "Rust Lang"
And Priya saves the note
Then the note is shown with the tags "stoicism" and "rust-lang"
```

#### Scenario: A user assigns categories to a note from the editor

```gherkin
Given the category "Ancient Philosophy" exists
And the category "Ethics" exists
And Priya is editing a note
When Priya opens the categories dropdown
And Priya checks the categories "Ancient Philosophy" and "Ethics"
And Priya saves the note
Then the note is shown with the categories "Ancient Philosophy" and "Ethics"
```

#### Scenario: The dirty marker and save button reflect unsaved modifications

```gherkin
Given Priya owns a private note titled "Rust notes"
When Priya opens that note in the editor
Then the note is not marked as modified
And the save button is disabled
When Priya types "# Updated" into the editor
Then the note is marked as modified
And the save button is enabled
When Priya saves the note
Then the note is not marked as modified
And the save button is disabled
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
supporting **Ban**, unban and delete, a browser over every **Note**, a **Categories** management screen, a
**Note Types** management screen, and an all-users **Favorites** screen. It MUST be reachable only by a
**Registered User** holding the admin **Role**; anyone else MUST be refused rather than shown an empty or
broken screen.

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
Then he is offered the moderation queue, the account list, all notes, categories, note types and favorites
```

### Requirement: Read Owner Page - A visitor browses an Owner Page

The application SHALL show an **Owner Page** to a visitor holding no **Account**: the **Owner**'s user
name and every **Note** of theirs on the **Public Feed**, each opening that **Note**. Wherever a published
**Note** is shown publicly - in the **Public Feed**, on the **Note**'s own page, and in the entries of an
**Owner Page** or **Tag Page** - its **Owner**'s user name MUST link to that **Owner Page**.

The **Owner Page** MUST be the same for every viewer, so an **Owner** viewing their own sees only their
published **Notes**. Opening the **Owner Page** of a user name with no **Note** on the **Public Feed**
MUST show that the page does not exist.

#### Scenario: A visitor reaches the owner from a note

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor opens "Rust notes" and follows the link to its owner
Then the owner page of Priya is shown
And the owner page shows "Rust notes"
```

#### Scenario: A visitor reaches the owner from the public feed

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor follows the owner link of "Rust notes" in the public feed
Then the owner page of Priya is shown
```

#### Scenario: The owner page shows only that owner's published notes

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
And Marek owns a published note titled "Cooking"
When a visitor opens the owner page of Priya
Then the owner page shows "Rust notes"
But the owner page shows neither "Shopping list" nor "Cooking"
```

#### Scenario: A note opens from the owner page

```gherkin
Given Priya owns a published note whose text is "# Ownership\nborrowing is *simple*"
When a visitor opens that note from the owner page of Priya
Then "Ownership" is shown as a heading
```

#### Scenario: An owner sees the same owner page as a visitor

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
And Priya is signed in
When Priya opens the owner page of Priya
Then the owner page shows "Rust notes"
But the owner page does not show "Shopping list"
```

#### Scenario: An owner with nothing published has no owner page

```gherkin
Given Priya owns a private note titled "Shopping list"
When a visitor tries to open the owner page of Priya
Then the visitor is told the page does not exist
```

### Requirement: Read Tag Page - A visitor browses a Tag Page

The application SHALL show a **Tag Page** to a visitor holding no **Account**: the **Tag**'s name and
every **Note** on the **Public Feed** that carries it, whoever owns it, each opening that **Note**. On a
published **Note**'s own page every **Tag** it carries MUST link to that **Tag**'s **Tag Page**. A **Tag
Page** with no **Note** to show MUST say so rather than report an error.

#### Scenario: A visitor reaches a tag page from a note

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor opens "Rust notes" and follows its tag "rust-lang"
Then the tag page of "rust-lang" is shown
And the tag page shows "Rust notes"
```

#### Scenario: The tag page gathers notes from every owner

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
And Marek owns a published note titled "Borrow checker" tagged "rust-lang"
And Marek owns a published note titled "Cooking" tagged "food"
When a visitor opens the tag page of "rust-lang"
Then the tag page shows "Rust notes" and "Borrow checker"
But the tag page does not show "Cooking"
```

#### Scenario: A tag page entry leads to its owner

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor follows the owner link of "Rust notes" on the tag page of "rust-lang"
Then the owner page of Priya is shown
```

#### Scenario: A tag with no published note shows an empty tag page

```gherkin
Given Priya owns a private note titled "Diary" tagged "diary"
When a visitor opens the tag page of "diary"
Then the tag page reports that no published note carries the tag
```

### Requirement: Read Tag Index - A visitor browses the Tag Index

The application SHALL serve the **Tag Index** at `/tags` to every visitor, signed in or not (without a
separate header **Tags** button), listing every **Tag** that carries a published **Note**, and each
**Tag** listed there MUST link to its **Tag Page**.

#### Scenario: The tag index is offered to a visitor with no account

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor with no account opens the tag index from the navigation
Then "rust-lang" is offered in the tag index
```

#### Scenario: A visitor reaches a tag page from the tag index

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor follows "rust-lang" in the tag index
Then the tag page of "rust-lang" is shown
And the tag page shows "Rust notes"
```

#### Scenario: A private tag is not offered in the tag index

```gherkin
Given Priya owns a private note titled "Diary" tagged "diary"
And Marek owns a published note titled "Cooking" tagged "food"
When a visitor with no account opens the tag index from the navigation
Then "food" is offered in the tag index
But "diary" is not offered in the tag index
```

### Requirement: Manage Categories - An Administrator manages Categories in the browser

The administration area SHALL offer a **Categories** screen where an **Administrator** sees all live
**Categories** with their **Category Group** and description, and can create a **Category** in a chosen
**Category Group**, edit its name, **Category Group** and description, and delete it. Non-admin access MUST
be refused.

#### Scenario: An administrator creates a category from the categories screen

```gherkin
Given Hans is signed in as an administrator
When Hans opens the categories administration screen and creates "Epistemology" with description "Theory of knowledge"
Then "Epistemology" is shown in the categories administration list
```

#### Scenario: An administrator creates a category in a chosen group from the categories screen

```gherkin
Given Hans is signed in as an administrator
When Hans opens the categories administration screen and creates "Indian Philosophy" in group "Regions" with description "Classical Indian traditions"
Then "Indian Philosophy" is shown under group "Regions" in the categories administration list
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

The application SHALL offer the **Category Index** in its navigation to every visitor, grouping live
**Categories** under **Subjects**, **Regions** and **Periods** (omitting empty groups), displaying each
description and linking each entry to its **Category Page**.

#### Scenario: The category index is offered to a visitor with no account

```gherkin
Given the category "Ancient Philosophy" exists with description "Pre-Socratics through late antiquity"
When a visitor with no account opens the category index from the navigation
Then "Ancient Philosophy" is offered in the category index
```

#### Scenario: The category index groups categories into Subjects, Regions and Periods

```gherkin
Given Hans is signed in as an administrator
And Hans creates the category "Ethics" in group "SUBJECTS" with description "Moral philosophy"
And Hans creates the category "Indian Philosophy" in group "REGIONS" with description "Classical Indian traditions"
And Hans creates the category "Ancient Philosophy" in group "PERIODS" with sort order 1
When a visitor with no account opens the category index from the navigation
Then the category index shows "Ethics" under "Subjects"
And the category index shows "Indian Philosophy" under "Regions"
And the category index shows "Ancient Philosophy" under "Periods"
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

### Requirement: Browse Sidebar Menu - A visitor browses Categories and Tags from a left overlay sidebar

The application SHALL offer a left **Sidebar Menu** that acts as a double-width split push menu on desktop
(open by default) and a single-column tabbed overlay drawer on mobile (closed by default), toggled by an
animated hamburger-to-cross button. **Categories** (when enabled) MUST group under **Subjects**, **Regions**
and **Periods** (omitting empty groups; **Periods** ordered chronologically); **Tags** MUST sort by count
descending, page 20 at a time, and offer a live filter.

#### Scenario: Desktop opens the sidebar by default and toggles it with the menu button

```gherkin
Given the category "Ancient Philosophy" exists
When a visitor opens the landing page on a desktop viewport
Then the sidebar menu is open and the menu button shows a cross
When the visitor toggles the sidebar menu button
Then the sidebar menu is closed and the menu button shows three lines
When the visitor reloads the page
Then the sidebar menu is still closed
```

#### Scenario: Mobile closes the sidebar by default and closes the drawer on link click

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Virtue" categorized as "Ethics"
When a visitor opens the landing page on a mobile viewport
Then the sidebar menu is closed
When the visitor toggles the sidebar menu button
Then the sidebar menu is open with a backdrop
When the visitor follows the category "Ethics" in the sidebar
Then the category page of "Ethics" is shown
And the sidebar menu is closed
```

#### Scenario: Sidebar categories are grouped under Subjects, Regions and Periods in order

```gherkin
Given Hans is signed in as an administrator
And Hans creates the category "Metaphysics" in group "SUBJECTS" with description "Being and reality"
And Hans creates the category "Indian Philosophy" in group "REGIONS" with description "Indian traditions"
And Hans creates the category "Medieval Philosophy" in group "PERIODS" with sort order 2
And Hans creates the category "Ancient Philosophy" in group "PERIODS" with sort order 1
When a visitor opens the landing page on a desktop viewport
Then the sidebar shows category group headings "Subjects", "Regions" and "Periods" in that order
And the sidebar group "Subjects" lists "Metaphysics"
And the sidebar group "Regions" lists "Indian Philosophy"
And the sidebar group "Periods" lists "Ancient Philosophy" before "Medieval Philosophy"
```

#### Scenario: A visitor switches between Categories and Tags tabs and filters tags live

```gherkin
Given the category "Ethics" exists
And Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the landing page on a desktop viewport
Then the sidebar categories tab shows "Ethics"
When the visitor switches to the sidebar tags tab
And the visitor filters sidebar tags by "stoic"
Then the sidebar tags list shows "stoicism"
But the sidebar tags list does not show "kant"
When the visitor filters sidebar tags by "nonexistent"
Then the sidebar tags list reports no matching tags
```

#### Scenario: Pressing Enter in the tag filter navigates to the first matching tag

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the landing page on a desktop viewport
And the visitor switches to the sidebar tags tab
And the visitor filters sidebar tags by "stoic" and presses Enter
Then the tag page of "stoicism" is shown
And the tag page shows "Stoic Ethics"
```

#### Scenario: Sidebar tags are sorted by published count and paged with Show more

```gherkin
Given 21 distinct published tags exist where "popular-tag" appears on 2 published notes
When a visitor opens the landing page on a desktop viewport
And the visitor switches to the sidebar tags tab
Then "popular-tag" is the first tag in the sidebar with count 2
And the sidebar tags list shows 20 tags with a show more control
When the visitor clicks show more in the sidebar tags tab
Then the sidebar tags list shows 21 tags
```

### Requirement: Combine Tag Filters - A visitor narrows a Tag Page by combining Tags in the sidebar

On tag-filtered public listings (`/public/notes?tags=...`), the **Sidebar Menu** SHALL activate the
**Tags** tab, show selected **Tags** as removable chips with a **Clear all** button, and list only
co-occurring **Tags** with counts relative to the matched **Notes**. Selecting another **Tag** MUST narrow
results in place (AND semantics) and reflect the combination in `?tags=`. Removing a chip MUST widen
results; clearing all MUST widen to all published **Notes** at `/public/notes`.

#### Scenario: Combining tags narrows the tag page and updates co-occurring sidebar tags

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Stoic Logic" tagged "stoicism" and "logic"
When a visitor opens the tag page of "stoicism" on a desktop viewport
Then the sidebar tags tab is active with selected chip "stoicism"
When the visitor selects the tag "ethics" in the sidebar
Then the tag page shows "Stoic Ethics"
But the tag page does not show "Stoic Logic"
And the sidebar tags tab shows selected chips "stoicism" and "ethics"
And the sidebar tags list does not show "logic"
```

#### Scenario: Removing a tag chip widens results and clearing all returns to the tag index

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Stoic Logic" tagged "stoicism" and "logic"
When a visitor opens the combined tag page for "stoicism" with "ethics" on a desktop viewport
And the visitor removes the tag chip "ethics" in the sidebar
Then the tag page shows "Stoic Ethics" and "Stoic Logic"
When the visitor clears all selected tags in the sidebar
Then the browser URL has path "/public/notes" with no tag filter
And "Stoic Ethics" is shown in the public feed
And "Stoic Logic" is shown in the public feed
```

### Requirement: Browse Sidebar Notes - A visitor browses matching Notes in the sidebar

On desktop viewports, the double-width **Sidebar Menu** SHALL display matching **Notes** beside **Tags**;
on mobile, it SHALL keep a **Notes** tab. Items MUST sort by most recently updated first, page 20 at a time
with a live title filter, open slugged **Note** URLs (`/public/notes/<id>-<slug>` or `/notes/<id>-<slug>`)
while preserving `?tags=...` in the URL, use up to two lines for the title, and reveal **Note Type** and
date only on hover/focus (second-line overlay) or while selected.

#### Scenario: Desktop shows the notes list to the right of the tags list in a double-width sidebar

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the tag page of "stoicism" on a desktop viewport
Then the desktop sidebar shows the notes list to the right of the tags list in a double-width menu
And the sidebar notes list shows "Stoic Ethics"
```

#### Scenario: The sidebar notes tab shows all published notes and filters them live

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the landing page on a desktop viewport
Then the sidebar notes list shows "Stoic Ethics" and "Kant Notes"
When the visitor filters sidebar notes by "stoic"
Then the sidebar notes list shows "Stoic Ethics"
But the sidebar notes list does not show "Kant Notes"
When the visitor filters sidebar notes by "nonexistent"
Then the sidebar notes list reports no matching notes
```

#### Scenario: The sidebar notes tab matches the current tag selection and persists while reading a note

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Priya owns a published note titled "Stoic Logic" tagged "stoicism" and "logic"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the tag page of "stoicism" on a desktop viewport
Then the sidebar notes list shows "Stoic Ethics" and "Stoic Logic"
But the sidebar notes list does not show "Kant Notes"
When the visitor opens "Stoic Ethics" from the sidebar notes list
Then the public note page for "Stoic Ethics" is shown
And the sidebar notes list still shows "Stoic Ethics" and "Stoic Logic"
And "Stoic Ethics" is marked as the current note in the sidebar
```

#### Scenario: Clearing selected tags from the sidebar notes tab widens the list while reading a note

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the tag page of "stoicism" on a desktop viewport
And the visitor opens "Stoic Ethics" from the sidebar notes list
And the visitor clears all selected tags in the sidebar
Then the public note page for "Stoic Ethics" is shown
And the sidebar notes list shows "Stoic Ethics" and "Kant Notes"
```

#### Scenario: Sidebar notes are paged 20 at a time with Show more

```gherkin
Given 21 published notes exist
When a visitor opens the landing page on a desktop viewport
Then the sidebar notes list shows 20 notes with a show more control
When the visitor clicks show more in the sidebar notes list
Then the sidebar notes list shows 21 notes
```

#### Scenario: Mobile keeps a narrow tabbed drawer with Tags and Notes tabs

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
When a visitor opens the landing page on a mobile viewport
And the visitor toggles the sidebar menu button
And the visitor switches to the sidebar notes tab
Then the sidebar notes list shows "Stoic Ethics"
```

#### Scenario: Sidebar note items show two-line titles and reveal type and date only on hover or selection

```gherkin
Given Priya owns a published note titled "Epistemological break and the philosophy of science" with note type "Concept"
And Marek owns a published note titled "Kant Notes" with note type "Quote"
When a visitor opens the landing page on a desktop viewport
Then the sidebar note "Kant Notes" hides its metadata until hovered
When the visitor hovers over the sidebar note "Kant Notes"
Then the sidebar note "Kant Notes" overlays its type "Quote" and date on the second line
When the visitor opens "Kant Notes" from the sidebar notes list
Then the sidebar note "Kant Notes" shows its type "Quote" and date while selected
And the sidebar note "Epistemological break and the philosophy of science" hides its metadata until hovered
```

### Requirement: Switch Universe - A Registered User switches between Public and Private universes

The header SHALL omit separate **Public feed** and **Tags** buttons and, when signed in, show a
**Public** / **Private** universe switch with distinct styling replacing **My notes**. **Public** shows
published **Notes** at `/public/notes` (and `/`); **Private** shows only the **Owner**'s **Notes** and
**Tags** at `/notes` and in the **Sidebar Menu**. Switching universes MUST preserve active `?tags=...`
filters between `/public/notes` and `/notes`.

#### Scenario: An anonymous visitor sees no public feed button, tags button, or universe switch

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor with no account opens the landing page
Then the header does not show a public feed link or a tags link
And the header does not show the universe switch
And the header is in the "public" universe
```

#### Scenario: A signed-in user switches between the public and private universes

```gherkin
Given Priya owns a private note titled "Secret diary" and a published note titled "Rust notes"
And Marek owns a published note titled "Marek guide"
When Priya opens her note list
Then the header is in the "private" universe
When Priya switches to the "public" universe
Then the header is in the "public" universe
And "Marek guide" is shown in the public feed
When Priya switches to the "private" universe
Then the header is in the "private" universe
And her note list is shown
```

#### Scenario: The private universe sidebar shows only the signed-in user's own tags and notes

```gherkin
Given Priya owns a private note titled "Secret diary" tagged "journal"
And Priya owns a published note titled "Rust notes" tagged "rust-lang"
And Marek owns a published note titled "Cooking" tagged "food"
When Priya opens her note list on a desktop viewport
Then the sidebar tags list shows "journal"
And the sidebar tags list shows "rust-lang"
But the sidebar tags list does not show "food"
And the sidebar notes list shows "Secret diary" and "Rust notes"
But the sidebar notes list does not show "Cooking"
```

#### Scenario: Filtering by tag in the private universe narrows the user's own notes and persists in view mode

```gherkin
Given Priya owns a private note titled "Secret diary" tagged "journal"
And Priya owns a published note titled "Rust notes" tagged "rust-lang"
When Priya opens her note list on a desktop viewport
And Priya selects the tag "journal" in the sidebar
Then her note list shows only "Secret diary"
And the sidebar notes list shows "Secret diary"
But the sidebar notes list does not show "Rust notes"
When Priya opens "Secret diary" from the private sidebar notes list
Then the owner note detail page for "Secret diary" is shown
And the header is in the "private" universe
And the sidebar notes list shows "Secret diary"
But the sidebar notes list does not show "Rust notes"
```

#### Scenario: Switching universes preserves the active tag selection

```gherkin
Given Priya owns a private note titled "Kant private" tagged "kant"
And Marek owns a published note titled "Kant public" tagged "kant"
When Priya opens her note list on a desktop viewport
And Priya selects the tag "kant" in the sidebar
Then the browser URL has path "/notes" and tag "kant"
When Priya switches to the "public" universe
Then the browser URL has path "/public/notes" and tag "kant"
And "Kant public" is shown in the public feed
When Priya switches to the "private" universe
Then the browser URL has path "/notes" and tag "kant"
And her note list shows only "Kant private"
```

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

### Requirement: Animate Page Transitions - Navigating views, Tags, and Notes blends cleanly

The web client SHALL animate main view changes with a quick blend-out / blend-in opacity transition
(keeping the header and **Sidebar Menu** steady), triggered whenever the route or active **Tag** filter
changes — including adding or removing **Tags** and selecting a **Note** from a list or the **Sidebar
Menu**. Rapid consecutive navigations MUST settle cleanly on the latest destination, and
`prefers-reduced-motion: reduce` MUST swap immediately without animation.

#### Scenario: Adding and removing tags transitions the page smoothly

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Stoic Logic" tagged "stoicism" and "logic"
When a visitor opens the tag page of "stoicism" on a desktop viewport
And the visitor selects the tag "ethics" in the sidebar
Then the page transition completes for the combined tag view "stoicism" and "ethics"
When the visitor removes the tag chip "ethics" in the sidebar
Then the page transition completes for the tag view "stoicism"
```

#### Scenario: Selecting a note from the note list or sidebar transitions the page smoothly

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the landing page on a desktop viewport
And the visitor clicks the card body of "Stoic Ethics"
Then the page transition completes on the public note page for "Stoic Ethics"
When the visitor opens "Kant Notes" from the sidebar notes list
Then the page transition completes on the public note page for "Kant Notes"
```

#### Scenario: Reduced motion swaps pages immediately without animating

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And the browser prefers reduced motion
When a visitor opens the landing page on a desktop viewport
And the visitor clicks the card body of "Stoic Ethics"
Then the public note page for "Stoic Ethics" is shown with reduced-motion instant swap
```

### Requirement: Navigate Unified Note URLs - Public and Private routes use symmetric, slugged, tag-preserving URLs

The web client SHALL serve public **Note** listings at `/public/notes` (keeping `/` as the **Public
Feed**) and private listings at `/notes`, both filtering via `?tags=a,b`. **Note** detail and edit links
MUST use `<id>-<slug>` segments while still resolving bare numeric IDs, and carry `?tags=...` across
navigation. Legacy `/tags/:name` routes MUST redirect to `/public/notes?tags=...`. Internal `/tags/:name`
links inside sanitized Markdown MUST resolve within the active universe.

#### Scenario: Opening a note produces a slugged URL that preserves selected tags across reloads

```gherkin
Given Priya owns a published note titled "What is beauty?" tagged "kant" and "aristotle"
And Marek owns a published note titled "Other topic" tagged "logic"
When a visitor opens the combined tag page for "kant" with "aristotle" on a desktop viewport
Then the browser URL has path "/public/notes" and tags "kant" and "aristotle"
When the visitor opens "What is beauty?" from the sidebar notes list
Then the browser URL has slugged public note path for "What is beauty?" and tags "kant" and "aristotle"
When the visitor reloads the page
Then the public note page for "What is beauty?" is shown
And the sidebar tags tab shows selected chips "kant" and "aristotle"
```

#### Scenario: Legacy tag URLs and bare numeric note URLs continue to work

```gherkin
Given Priya owns a published note titled "What is beauty?" tagged "kant" and "aristotle"
When a visitor navigates directly to the legacy tag URL "/tags/kant?with=aristotle"
Then the browser URL has path "/public/notes" and tags "kant" and "aristotle"
And the public feed shows "What is beauty?"
When the visitor navigates directly to the bare numeric public note URL for "What is beauty?"
Then the public note page for "What is beauty?" is shown
```

#### Scenario: Internal tag links inside rendered markdown stay inside the active universe

```gherkin
Given Priya owns a published note titled "Aristotle" whose text is "Influenced [Kant](/tags/kant)"
And Priya owns a private note titled "Kant draft" tagged "kant"
And Marek owns a published note titled "Kant public" tagged "kant"
When a visitor opens "Aristotle" and clicks the markdown link "Kant"
Then the browser URL has path "/public/notes" and tag "kant"
And "Kant public" is shown in the public feed
When Priya opens her note "Aristotle" in view mode and clicks the markdown link "Kant"
Then the browser URL has path "/notes" and tag "kant"
And her note list shows only "Kant draft"
```

### Requirement: Lay Out Note Cards - Note cards are never squeezed below 300px to share a row

In the Cards view of every **Note** listing, a row SHALL hold only as many note cards as fit at `300px` or
wider each within the listing's available width, and MUST NOT hold more than 3. Below `300px` of available
width, the listing SHALL show one card per row filling that width, and no card SHALL extend past the page.

#### Scenario: Desktop with the sidebar open shows two cards per row

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a desktop viewport
And the visitor switches the public notes view to "cards"
Then the public notes view shows 2 cards per row
And every public note card is at least 300 pixels wide
```

#### Scenario: Closing the sidebar makes room for three cards per row and never more

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a desktop viewport
And the visitor switches the public notes view to "cards"
And the visitor toggles the sidebar menu button
Then the public notes view shows 3 cards per row
And every public note card is at least 300 pixels wide
```

#### Scenario: Mobile shows one card per row

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a mobile viewport
And the visitor switches the public notes view to "cards"
Then the public notes view shows 1 cards per row
And every public note card is at least 300 pixels wide
```

#### Scenario: A viewport too narrow for 300 pixels shrinks the card to fit the page

```gherkin
Given 4 published notes exist
When a visitor opens the landing page on a 320 pixel wide viewport
And the visitor switches the public notes view to "cards"
Then the public notes view shows 1 cards per row
And no public note card extends past the page
```

#### Scenario: The signed-in note list applies the same minimum card width

```gherkin
Given Priya owns a private note titled "Shopping list"
And Priya owns a private note titled "Draft essay"
And Priya owns a private note titled "Reading log"
When Priya opens her note list on a desktop viewport
And Priya switches her note list view to "cards"
Then her note list shows 2 cards per row
And every note card in her note list is at least 300 pixels wide
```

### Requirement: Fit Narrow Viewports - The navigation bar and notes toolbar never make the page scroll sideways

On the **Public Feed** and the note list, the page MUST NOT scroll horizontally at any viewport width from
`320px` upward, whoever is signed in. Navigation items that do not fit SHALL be reachable from one overflow
menu in the navigation bar. From `1280px` every item SHALL be shown inline and no overflow menu offered.

#### Scenario: A visitor on a 320 pixel viewport reaches sign-in and the theme switch from the overflow menu

```gherkin
Given 1 published notes exist
When a visitor opens the landing page on a 320 pixel wide viewport
Then the page does not scroll horizontally
When the visitor opens the navigation overflow menu
Then the navigation overflow menu offers "Sign in" and "Register"
And the navigation overflow menu offers the theme switch
When the visitor chooses "Sign in" from the navigation overflow menu
Then the sign-in page is shown
```

#### Scenario: A signed-in user on a 320 pixel viewport sees the whole note list and signs out from the overflow menu

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 320 pixel wide viewport
Then the page does not scroll horizontally
When Priya chooses "Sign out" from the navigation overflow menu
Then the public feed is shown
```

#### Scenario: A signed-in user on a mobile viewport does not scroll sideways

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 390 pixel wide viewport
Then the page does not scroll horizontally
```

#### Scenario: An administrator on a 320 pixel viewport reaches administration from the overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 320 pixel wide viewport
Then the page does not scroll horizontally
When Hans opens the navigation overflow menu
Then the navigation overflow menu offers the admin mode switch
And the navigation overflow menu does not offer administration links
When Hans turns on admin mode from the navigation overflow menu
Then the navigation overflow menu offers "Moderation", "Accounts", "All notes" and "Note types"
When Hans chooses "Moderation" from the navigation overflow menu
Then the moderation queue screen is shown
```

#### Scenario: An administrator on a 1024 pixel viewport keeps sign-out inline and finds administration in the overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1024 pixel wide viewport
Then the page does not scroll horizontally
And the navigation bar shows "Sign out" inline
And no navigation overflow menu is offered
When Hans turns on admin mode
And Hans opens the navigation overflow menu
Then the navigation overflow menu offers "Moderation", "Accounts", "All notes" and "Note types"
```

#### Scenario: A 1280 pixel viewport shows every navigation item inline with no overflow menu

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
And Hans turns on admin mode
Then the page does not scroll horizontally
And the navigation bar shows "Moderation" inline
And the navigation bar shows "Sign out" inline
And no navigation overflow menu is offered
```

### Requirement: Start Note - A Registered User starts a Note from a floating button over the sidebar notes list

In the Private universe, the **Sidebar Menu** SHALL show a round add-note button floating over the lower
part of its notes list, on desktop and in the mobile drawer, staying in place while the list scrolls. Its
plus sign SHALL turn on hover unless reduced motion is preferred. Clicking it SHALL open the note creation
page. It MUST NOT be shown to visitors or in the Public universe.

#### Scenario: A signed-in user starts a note from the sidebar on desktop

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a desktop viewport
Then the sidebar notes list offers a round add note button at its lower right
When Priya clicks the add note button in the sidebar
Then the new note editor is shown
```

#### Scenario: The add note button stays in place while the sidebar notes list scrolls

```gherkin
Given Priya owns 25 private notes
When Priya opens her note list on a desktop viewport
And Priya scrolls the sidebar notes list to its end
Then the sidebar notes list offers a round add note button at its lower right
And the add note button does not cover the last sidebar note
```

#### Scenario: A signed-in user starts a note from the mobile drawer and the drawer closes

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 390 pixel wide viewport
And Priya opens the sidebar notes tab
And Priya clicks the add note button in the sidebar
Then the new note editor is shown
And the sidebar menu is closed
```

#### Scenario: The add note button turns its plus sign on hover

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a desktop viewport
And Priya hovers over the add note button in the sidebar
Then the plus sign of the add note button is turned
```

#### Scenario: The plus sign stays still when reduced motion is preferred

```gherkin
Given Priya owns a private note titled "Shopping list"
And the browser prefers reduced motion
When Priya opens her note list on a desktop viewport
And Priya hovers over the add note button in the sidebar
Then the plus sign of the add note button is not turned
```

#### Scenario: The add note button is not offered in the public universe

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a desktop viewport
And Priya switches to the "public" universe
Then the sidebar notes list offers no add note button
```

#### Scenario: The add note button is not offered to a visitor

```gherkin
Given 1 published notes exist
When a visitor opens the landing page on a desktop viewport
Then the sidebar notes list offers no add note button
```

### Requirement: Leave Editor - The editor leads back to the Note and never discards unsaved changes silently

The note editor SHALL offer a back control leading to the **Note**'s display page, or to the note list for a
**Note** not yet saved. While there are unsaved changes, every navigation away from the editor MUST be held
and the user asked, in the page, whether to discard them: discarding SHALL continue to where the user was
going, keeping SHALL stay with everything typed. Without unsaved changes no question is asked.

#### Scenario: Going back from an unchanged editor shows the note

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya chooses "Edit" from the action menu of "Draft essay"
And Priya goes back from the editor
Then the owner note detail page for "Draft essay" is shown
```

#### Scenario: Going back with unsaved changes asks first and keeps them when the user stays

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya goes back from the editor
Then she is asked whether to discard her unsaved changes
When Priya chooses to keep editing
Then the editor still holds the text "# Ownership"
```

#### Scenario: Discarding unsaved changes shows the note as it was saved

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya goes back from the editor
And Priya chooses to discard her changes
Then the owner note detail page for "Draft note" is shown
And the owner note does not show the text "Ownership"
```

#### Scenario: Going back from a note not yet saved shows the note list

```gherkin
When Priya opens the new note editor
And Priya goes back from the editor
Then her note list is shown
```

#### Scenario: Leaving by another link with unsaved changes asks first and keeps them when the user stays

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya switches to the "public" universe
Then she is asked whether to discard her unsaved changes
When Priya chooses to keep editing
Then the editor still holds the text "# Ownership"
```

#### Scenario: Discarding continues to where the user was going

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya switches to the "public" universe
And Priya chooses to discard her changes
Then the public feed is shown
```

#### Scenario: The browser back button with unsaved changes asks first

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note list
And Priya chooses "Edit" from the action menu of "Draft essay"
And Priya types "# Ownership" into the editor
And Priya presses the browser back button
Then she is asked whether to discard her unsaved changes
When Priya chooses to keep editing
Then the editor still holds the text "# Ownership"
```

#### Scenario: Starting another note from the sidebar with unsaved changes asks first

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya clicks the add note button in the sidebar
Then she is asked whether to discard her unsaved changes
```

#### Scenario: Leaving without unsaved changes asks nothing

```gherkin
Given Priya is editing a note
When Priya switches to the "public" universe
Then the public feed is shown
```

#### Scenario: Leaving after saving asks nothing

```gherkin
Given Priya is editing a note
When Priya types "# Ownership" into the editor
And Priya saves the note
And Priya switches to the "public" universe
Then the public feed is shown
```

### Requirement: Manage Note Templates - An Administrator manages Note Templates from the note types screen

The note types administration screen SHALL show, for each **Note Type**, its **Note Templates**, and let an
**Administrator** add, edit and delete them and set the position that orders them, including on rows locked
by usage and on the default `standard` type. The screen SHALL show how many templates each **Note Type** has.

#### Scenario: An administrator adds, edits and deletes a template in the browser

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans opens the templates of the note type "Person"
And Hans adds the template "Biography" with the body "## AuthorName"
Then the note type "Person" lists the template "Biography"
And the note type "Person" shows 1 template in the administration list
When Hans edits the template "Biography" to "Life" with the body "## Life of AuthorName"
Then the note type "Person" lists the template "Life"
When Hans deletes the template "Life"
Then the note type "Person" lists no templates
```

#### Scenario: Templates can be managed on a note type shown as locked

```gherkin
Given Priya owns a note titled "Meditations" with note type "Quote"
And Hans is signed in as an administrator
When Hans opens the note types administration screen
Then "Quote" is shown as locked in the note types administration list
When Hans opens the templates of the note type "Quote"
And Hans adds the template "Attributed quote" with the body "> First point"
Then the note type "Quote" lists the template "Attributed quote"
```

#### Scenario: An administrator sets the position that orders a note type's templates

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans opens the templates of the note type "Person"
And Hans adds the template "Short profile" with the body "AuthorName in brief" at position 2
And Hans adds the template "Biography" with the body "## AuthorName" at position 1
Then the note type "Person" lists the templates "Biography" and "Short profile" in that order
When Hans moves the template "Short profile" to position 0
Then the note type "Person" lists the templates "Short profile" and "Biography" in that order
```

#### Scenario: A template added without a position goes to the end

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans opens the templates of the note type "Person"
And Hans adds the template "Short profile" with the body "AuthorName in brief"
And Hans adds the template "Biography" with the body "## AuthorName"
Then the note type "Person" lists the templates "Short profile" and "Biography" in that order
```

### Requirement: Apply Note Template - A Registered User starts a Note from a Note Template

The new-note editor SHALL offer the chosen **Note Type**'s **Note Templates** in a dropdown defaulting to
"No template", shown only when that type has templates. Picking one SHALL write it into the body, placing
existing body text at its `{{content}}` marker or, without a marker, after it. Title and abstract MUST stay
untouched.

#### Scenario: Picking a template fills an empty note body

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName\n\n- First point"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
Then the template picker offers "No template" and "Biography"
And the editor body is empty
When Priya picks the template "Biography"
Then the editor body is "## AuthorName\n\n- First point"
```

#### Scenario: No template picker is shown for a note type without templates

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
Then no template picker is shown
When Priya chooses the note type "Person" in the editor
Then the template picker offers "No template" and "Biography"
```

#### Scenario: Existing text is placed at the template's content marker

```gherkin
Given the note type "Person" has the template "Framed" with body "## AuthorName\n\n{{content}}\n\n## Sources"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya types "Born in Cordoba." into the editor
And Priya picks the template "Framed"
Then the editor body is "## AuthorName\n\nBorn in Cordoba.\n\n## Sources"
```

#### Scenario: Existing text is appended when the template has no content marker

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya types "Born in Cordoba." into the editor
And Priya picks the template "Biography"
Then the editor body is "## AuthorName\n\nBorn in Cordoba."
```

#### Scenario: The content marker disappears when there is no existing text

```gherkin
Given the note type "Person" has the template "Framed" with body "## AuthorName\n\n{{content}}\n\n## Sources"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya picks the template "Framed"
Then the editor body is "## AuthorName\n\n\n\n## Sources"
```

#### Scenario: Switching templates starts again from the author's own text

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
And the note type "Person" has the template "Short profile" with body "AuthorName in brief"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya types "Born in Cordoba." into the editor
And Priya picks the template "Biography"
And Priya picks the template "Short profile"
Then the editor body is "AuthorName in brief\n\nBorn in Cordoba."
When Priya picks the template "No template"
Then the editor body is "Born in Cordoba."
```

#### Scenario: Text edited after applying a template counts as the author's own

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
And the note type "Person" has the template "Short profile" with body "AuthorName in brief"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya picks the template "Biography"
And Priya types "## Seneca" into the editor
And Priya picks the template "Short profile"
Then the editor body is "AuthorName in brief\n\n## Seneca"
```

#### Scenario: Changing the note type resets the template choice

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
And the note type "Quote" has the template "Attributed quote" with body "> First point"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya picks the template "Biography"
And Priya chooses the note type "Quote" in the editor
Then the template picker offers "No template" and "Attributed quote"
And the editor body is empty
```

#### Scenario: A note saved from a template keeps the template text

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya titles the note "Seneca"
And Priya picks the template "Biography"
And Priya saves the note
Then reading the note "Seneca" shows the text "## AuthorName"
```

#### Scenario: A template leaves the title and abstract untouched

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya titles the note "Seneca"
And Priya picks the template "Biography"
Then the editor title is "Seneca"
```

### Requirement: Manage Asset Library - A Registered User manages their Asset Library in the browser

The Private universe SHALL offer a library screen, reachable from the header, where a **Registered User**
uploads one or several files, sees each **Asset** with name, kind and size, previews or plays it, renames
and deletes it, and restores it from "Recently deleted". A refused file MUST be reported in the page with
the reason. **Assets** MUST be shown only as media elements.

#### Scenario: A signed-in user reaches the library and uploads an image

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "portrait.jpg" to her library
Then the library shows "portrait.jpg" as an "image" with its size
And the library shows "portrait.jpg" as a picture
```

#### Scenario: Audio and video assets can be played from the library

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "clip.mp3" to her library
And Priya adds the sample file "loop.mp4" to her library
Then the library offers a player for "clip.mp3"
And the library offers a player for "loop.mp4"
```

#### Scenario: Several files added at once are each accepted or refused on their own

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample files "portrait.jpg" and "notes.txt" to her library together
Then the library shows "portrait.jpg" as an "image" with its size
And the library reports that "notes.txt" was refused because its file type is not allowed
```

#### Scenario: A file that is too large is refused with its size and the limit

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds a generated "image" file of 1048577 bytes named "huge.jpg" to her library
Then the library reports that "huge.jpg" was refused as larger than the 1 MB limit for images
And the library shows no assets
```

#### Scenario: An unsafe SVG is refused with the reason

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "script-element.svg" to her library
Then the library reports that "script-element.svg" was refused as an unsafe SVG
And the library shows no assets
```

#### Scenario: An owner renames an asset in the library

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "portrait.jpg" to her library
And Priya renames "portrait.jpg" to "Seneca bust" in the library
Then the library shows "Seneca bust" as an "image" with its size
```

#### Scenario: A deleted asset moves to Recently deleted and can be restored

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "portrait.jpg" to her library
And Priya deletes "portrait.jpg" in the library
Then the library shows no assets
When Priya opens Recently deleted in the library
Then Recently deleted shows "portrait.jpg"
When Priya restores "portrait.jpg" in the library
Then the library shows "portrait.jpg" as an "image" with its size
```

#### Scenario: An asset opened directly in the browser runs no script

```gherkin
Given Priya holds an account
And a script-carrying SVG was placed in Priya's asset library bypassing the upload check
When Priya opens that asset directly in the browser
Then no script from the asset runs and it makes no request
```

#### Scenario: The library is reached from the overflow menu on a narrow viewport

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 320 pixel wide viewport
And Priya chooses "Library" from the navigation overflow menu
Then the asset library is shown
And the page does not scroll horizontally
```

#### Scenario: A visitor with no account is sent to sign in

```gherkin
When a visitor with no account navigates to the asset library
Then she is redirected to the sign-in page
```

### Requirement: Show Media In Note - A Note shows embedded pictures, audio and video to its readers

Wherever a **Note**'s text is shown in full, media written in the image form SHALL appear as a picture, an
audio player, or a video player: by its recorded kind for an **Asset**, by the ending of the address for a
file on another site. A player for another site MUST load nothing before the reader starts it. An **Asset**
the reader may not read, or a deleted one, MUST be replaced by a "Media not available" notice. A note-card
abstract SHALL show audio and video as their label only.

#### Scenario: An owner hears an audio asset in her own note

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When Priya opens her note "Nine"
Then the note shows an audio player labelled "jiu"
And that player plays Priya's asset "clip.mp3"
```

#### Scenario: A video asset is shown as a video player

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "loop.mp4"
And Priya owns a note titled "Loop" embedding her asset "loop.mp4" with the label "demo"
When Priya opens her note "Loop"
Then the note shows a video player labelled "demo"
```

#### Scenario: An image asset is still shown as a picture

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her note "Seneca"
Then the note shows a picture labelled "portrait"
And the note shows no player
```

#### Scenario: Audio and video on another site are recognised by the ending of the address

```gherkin
Given Priya holds an account
And Priya owns a note titled "Lecture" whose text is "![talk](https://media.example/talks/Stoics.MP3?session=4) ![film](https://media.example/film.webm)"
When Priya opens her note "Lecture"
Then the note shows an audio player labelled "talk"
And the note shows a video player labelled "film"
```

#### Scenario: A player for another site loads nothing until the reader starts it

```gherkin
Given Priya holds an account
And Priya owns a note titled "Lecture" whose text is "![talk](https://media.example/talks/stoics.mp3)"
When Priya opens her note "Lecture"
Then the note shows an audio player labelled "talk"
And the browser has requested nothing from "media.example"
```

#### Scenario: A file on another site without a media ending stays a picture

```gherkin
Given Priya holds an account
And Priya owns a note titled "Chart" whose text is "![chart](https://media.example/render?id=7)"
When Priya opens her note "Chart"
Then the note shows a picture labelled "chart"
And the note shows no player
```

#### Scenario: A visitor reading a published note hears the owner's asset

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a published note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When a visitor opens the published note "Nine"
Then the note shows an audio player labelled "jiu"
And that player plays Priya's asset "clip.mp3"
```

#### Scenario: A reader is told that an asset the note cannot share is not available

```gherkin
Given Priya holds an account
And Marek holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Marek owns a published note titled "Borrowed" embedding Priya's asset "clip.mp3" with the label "jiu"
When a visitor opens the published note "Borrowed"
Then the note says the media labelled "jiu" is not available
And the note shows no player
```

#### Scenario: A deleted asset is not available until it is restored

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya deletes her asset "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When Priya opens her note "Nine"
Then the note says the media labelled "jiu" is not available
When Priya restores her asset "clip.mp3"
And Priya opens her note "Nine"
Then the note shows an audio player labelled "jiu"
```

#### Scenario: The editor preview shows the player

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
When Priya starts a new note and types text embedding her asset "clip.mp3" with the label "jiu"
Then the preview shows an audio player labelled "jiu"
```

#### Scenario: A note card shows embedded audio in an abstract as its label only

```gherkin
Given Priya holds an account
And Priya owns a note titled "Lecture" whose abstract is "![talk](https://media.example/talks/stoics.mp3)"
When Priya opens her note list in the cards view
Then the card for "Lecture" shows the text "talk"
And the card for "Lecture" shows no player
```

### Requirement: Use Assets In Notes - The browser supports embedding, protecting and reviewing Assets

The library SHALL offer "Copy embed code" for each **Asset**, show how many **Notes** use it, mark a
picture carrying a location, and explain a refused deletion by naming the **Notes**. The editor SHALL
explain a refused **Publication Request** by naming the pictures that carry a location. An
**Administrator** reviewing a **Note** SHALL see its media.

#### Scenario: The embed code copied from the library plays in a note

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
When Priya opens her asset library from the header
And Priya copies the embed code of "clip.mp3" in the library
And Priya starts a new note and pastes the copied embed code as its text
Then the preview shows an audio player labelled "clip.mp3"
```

#### Scenario: The library shows how many notes use an asset

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her asset library from the header
Then the library shows "portrait.jpg" as used in 1 note
```

#### Scenario: Deleting an asset in use is explained in the library

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her asset library from the header
And Priya deletes "portrait.jpg" in the library
Then the library explains that "portrait.jpg" is used in "Seneca"
And the library shows "portrait.jpg" as a picture
```

#### Scenario: A picture carrying a location is marked in the library

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "geotagged.jpg"
And Priya's asset library holds the sample file "portrait.jpg"
When Priya opens her asset library from the header
Then the library marks "geotagged.jpg" as carrying a location
And the library does not mark "portrait.jpg" as carrying a location
```

#### Scenario: The editor explains why publication is refused

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "geotagged.jpg"
And Priya owns a note titled "Garden" embedding her asset "geotagged.jpg" with the label "garden"
When Priya requests publication of "Garden" from the editor
Then the editor explains that "geotagged.jpg" carries a location
And the note is shown as private
```

#### Scenario: An administrator sees the media of a note under review

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
And Priya requests publication of that note
When Hans opens "Seneca" from the moderation queue
Then the note shows a picture labelled "portrait"
```

### Requirement: Embed YouTube Video - A Note plays a YouTube video only after the reader asks

Wherever a **Note**'s text is shown in full, the image form with the address of a YouTube video SHALL show
a placeholder with the label, a play control, and a link to the video on YouTube. Nothing MUST be requested
from YouTube before the reader uses the play control; then YouTube's privacy-enhanced player SHALL replace
the placeholder and keep a start time given in the address. A short SHALL be shown upright. A note-card
abstract SHALL show the label only.

#### Scenario: A YouTube address shows a placeholder and contacts nobody

```gherkin
Given Priya holds an account
And Priya owns a note titled "Clip" whose text is "![Red Bull](https://youtube.com/shorts/ClIFfe7mKlQ?si=p1Q7iNH6Ft3WxfhA)"
When Priya opens her note "Clip"
Then the note shows a YouTube placeholder labelled "Red Bull"
And the placeholder links to "https://www.youtube.com/shorts/ClIFfe7mKlQ"
And the note shows no picture labelled "Red Bull"
And the browser has requested nothing from YouTube
```

#### Scenario: Pressing play loads the privacy-enhanced player

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose text is "![Stoics](https://www.youtube.com/watch?v=dQw4w9WgXcQ)"
When Priya opens her note "Talk"
And Priya plays the YouTube video labelled "Stoics"
Then the note shows a YouTube player for the video "dQw4w9WgXcQ" labelled "Stoics"
And that player is loaded from "www.youtube-nocookie.com"
```

#### Scenario: The usual forms of a YouTube address are recognised

```gherkin
Given Priya holds an account
And Priya owns a note titled "Forms" whose text is "![a](https://youtu.be/dQw4w9WgXcQ) ![b](https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1) ![c](https://www.youtube.com/embed/dQw4w9WgXcQ)"
When Priya opens her note "Forms"
Then the note shows a YouTube placeholder labelled "a"
And the note shows a YouTube placeholder labelled "b"
And the note shows a YouTube placeholder labelled "c"
```

#### Scenario: A short is upright and other videos are landscape

```gherkin
Given Priya holds an account
And Priya owns a note titled "Shapes" whose text is "![short](https://youtube.com/shorts/ClIFfe7mKlQ) ![wide](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note "Shapes"
Then the YouTube placeholder labelled "short" is taller than wide
And the YouTube placeholder labelled "wide" is wider than tall
```

#### Scenario: A start time in the address is kept

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ?t=90)"
When Priya opens her note "Talk"
And Priya plays the YouTube video labelled "Stoics"
Then the YouTube player labelled "Stoics" starts at second 90
```

#### Scenario: A YouTube address that names no video stays as it was

```gherkin
Given Priya holds an account
And Priya owns a note titled "Channel" whose text is "![channel](https://www.youtube.com/@somechannel)"
When Priya opens her note "Channel"
Then the note shows a picture labelled "channel"
And the note shows no YouTube placeholder
```

#### Scenario: The editor preview shows the placeholder

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya types "![Stoics](https://youtu.be/dQw4w9WgXcQ)" into the editor
Then the preview shows a YouTube placeholder labelled "Stoics"
```

#### Scenario: A note card shows a YouTube video in an abstract as its label only

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose abstract is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note list in the cards view
Then the card for "Talk" shows the text "Stoics"
And the card for "Talk" shows no YouTube placeholder
```

### Requirement: Preview YouTube Video - The editor fetches a title and thumbnail and the placeholder shows them

While a **Note** is edited, the editor SHALL obtain a **Video Preview** for each YouTube video in its text
and, when the label of that image form is empty, fill in the video's title; a label the author wrote MUST
NOT be changed. The placeholder SHALL show the stored thumbnail, loaded from the platform and not from
YouTube, in place of its text. Without a **Video Preview** the placeholder SHALL keep its text.

#### Scenario: The editor fills an empty label with the video's title

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When Priya opens the new note editor
And Priya types "![](https://youtu.be/dQw4w9WgXcQ)" into the editor
Then the editor text becomes "![Stoic Ethics in Ten Minutes](https://youtu.be/dQw4w9WgXcQ)"
```

#### Scenario: A label the author wrote is kept

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When Priya opens the new note editor
And Priya types "![My favourite talk](https://youtu.be/dQw4w9WgXcQ)" into the editor
Then the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And the editor text is still "![My favourite talk](https://youtu.be/dQw4w9WgXcQ)"
```

#### Scenario: The placeholder shows the stored thumbnail without contacting YouTube

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note "Talk"
Then the YouTube placeholder labelled "Stoics" shows a thumbnail served by the platform
And the YouTube placeholder labelled "Stoics" shows no text about loading from YouTube
And the browser has requested nothing from YouTube
```

#### Scenario: Without a preview the placeholder keeps its text

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note "Talk"
Then the note shows a YouTube placeholder labelled "Stoics"
And the YouTube placeholder labelled "Stoics" says that playing loads the video from YouTube
And the YouTube placeholder labelled "Stoics" shows no thumbnail
```

#### Scenario: A video YouTube does not know gets no title

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya types "![](https://youtu.be/AAAAAAAAAAA)" into the editor
Then the editor has asked for a preview of the YouTube video "AAAAAAAAAAA"
And the editor text is still "![](https://youtu.be/AAAAAAAAAAA)"
```

### Requirement: Use Editor Commands - The editor's command bar cancels, deletes and views with a question first

The editor's command bar SHALL offer **Cancel**, **Delete** and **View**. Cancel SHALL lead to the
**Note**'s display page, asking first when there are unsaved changes. Delete MUST always ask first, then
delete the **Note** and show the note list filtered by the selected **Tags**. View SHALL lead to the
display page, asking first to save unsaved changes. A **Note** not yet saved has no Delete; a user
without the right to delete MUST NOT be offered it.

#### Scenario: Cancel without changes shows the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya chooses "Cancel" in the editor command bar
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: Cancel with changes asks, and discarding shows the unchanged note

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Something else entirely." into the editor
And Priya chooses "Cancel" in the editor command bar
Then the editor asks whether to discard the changes
When Priya discards the changes
Then the note page for "Stoic Ethics" is shown
And the note page shows the text "Virtue is the only good."
```

#### Scenario: Cancel with changes can be declined

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Something else entirely." into the editor
And Priya chooses "Cancel" in the editor command bar
And Priya keeps editing
Then the editor text is still "Something else entirely."
```

#### Scenario: Delete asks, deletes, and shows the list for the selected tags

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
And Priya owns a note titled "Seneca" tagged "stoicism"
And Priya owns a note titled "Shopping list" tagged "errands"
When Priya opens her note list
And Priya selects the tag "stoicism" in the sidebar
And Priya opens the editor for "Stoic Ethics" from the note list
And Priya chooses "Delete" in the editor command bar
Then the editor asks whether to delete "Stoic Ethics"
When Priya confirms the deletion
Then her note list for the tag "stoicism" is shown
And her note list shows "Seneca"
And "Stoic Ethics" is no longer listed
And "Shopping list" is no longer listed
```

#### Scenario: Delete warns that unsaved changes are lost and can be declined

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Something else entirely." into the editor
And Priya chooses "Delete" in the editor command bar
Then the editor asks whether to delete "Stoic Ethics"
And the question says that unsaved changes will be lost
When Priya declines the deletion
Then the editor text is still "Something else entirely."
And Priya still owns a note titled "Stoic Ethics"
```

#### Scenario: View without changes shows the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya chooses "View" in the editor command bar
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: View with changes asks to save, saves, and shows the new text

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Virtue is sufficient for happiness." into the editor
And Priya chooses "View" in the editor command bar
Then the editor asks whether to save the changes
When Priya saves and views
Then the note page for "Stoic Ethics" is shown
And the note page shows the text "Virtue is sufficient for happiness."
```

#### Scenario: View with changes can be declined

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens the editor for "Stoic Ethics"
And Priya types "Virtue is sufficient for happiness." into the editor
And Priya chooses "View" in the editor command bar
And Priya keeps editing instead of viewing
Then the editor text is still "Virtue is sufficient for happiness."
And reading the note "Stoic Ethics" shows the text "Virtue is the only good."
```

#### Scenario: A note not yet saved has no Delete, and Cancel leads to the list

```gherkin
Given Priya holds an account
When Priya opens the new note editor
Then the editor command bar offers no "Delete"
And the editor command bar does not allow "View"
When Priya chooses "Cancel" in the editor command bar
Then her note list is shown
```

#### Scenario: View saves a new note and shows it

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya titles the note "Fresh thought"
And Priya types "First line." into the editor
And Priya chooses "View" in the editor command bar
And Priya saves and views
Then the note page for "Fresh thought" is shown
And the note page shows the text "First line."
```

#### Scenario: A user who may edit but not delete is not offered Delete

```gherkin
Given Marek owns a private note titled "Shared essay"
And Marek grants Priya rights "READ,EDIT" on "Shared essay"
When Priya opens the editor for "Shared essay"
Then the editor command bar offers no "Delete"
And the editor command bar offers "Cancel"
And the editor command bar offers "View"
```

### Requirement: Edit By Double Click - Double-clicking a displayed Note opens its editor for a user who may edit

On a **Note**'s display page in the Private universe, a double-click on the **Note** SHALL open its editor
when the user has the right to edit it. For a user without that right a double-click MUST NOT open the
editor. A double-click on a link, a control or a media player MUST be left to that element.

#### Scenario: An owner double-clicks the text and the editor opens

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens her note "Stoic Ethics"
And Priya double-clicks the text of the note
Then the note editor for "Stoic Ethics" is shown
```

#### Scenario: A reader without the right to edit stays on the note

```gherkin
Given Marek owns a private note titled "Shared essay"
And Marek grants Priya rights "READ" on "Shared essay"
When Priya opens her note "Shared essay"
And Priya double-clicks the text of the note
Then the note page for "Shared essay" is shown
```

#### Scenario: Double-clicking a control is left to the control

```gherkin
Given Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens her note "Stoic Ethics"
And Priya double-clicks the action menu button of the note
Then the note page for "Stoic Ethics" is shown
```

### Requirement: Reveal Card Details - A note card shows title and text, and its details only when pointed at

A note card SHALL show only its title, across the card's full width, and its text. When the pointer is
over the card, focus is inside it, or it is long-pressed on a touch screen, a band at the top SHALL show
**Publication State**, **Note Type** and menu, and a band at the bottom SHALL show **Owner**, updated date
and **Tags**. Showing them MUST NOT change the card's size, and a long press MUST NOT
open the **Note**.

#### Scenario: A card at rest shows only its title and text

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
Then the card for "Stoic Ethics" shows its title and its text
And the card for "Stoic Ethics" hides its publication state, note type, menu, owner, date and tags
```

#### Scenario: The title uses the full width of the card

```gherkin
Given Priya owns a note titled "A rather long title that would wrap early beside badges"
When Priya opens her note list in the cards view
Then the title of the card for "A rather long title that would wrap early beside badges" is as wide as the card's text
```

#### Scenario: Pointing at a card reveals its details in two bands

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya points at the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
And the bottom band of the card for "Stoic Ethics" shows its owner and its updated date
And the bottom band of the card for "Stoic Ethics" shows the tag "stoicism"
And the card for "Stoic Ethics" still shows its text
```

#### Scenario: Revealing the details does not change the card's size

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
And Priya owns a note titled "Seneca" tagged "stoicism"
When Priya opens her note list in the cards view
And Priya points at the card for "Stoic Ethics"
Then the card for "Stoic Ethics" has the size it had at rest
And the card for "Seneca" has not moved
```

#### Scenario: Moving the pointer away hides the details again

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya points at the card for "Stoic Ethics"
And Priya moves the pointer off the cards
Then the card for "Stoic Ethics" hides its publication state, note type, menu, owner, date and tags
```

#### Scenario: Keyboard focus inside a card reveals its details

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya moves keyboard focus to the title of the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
```

#### Scenario: The details stay while the card's menu is open

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya opens the action menu of the card for "Stoic Ethics"
And Priya moves the pointer off the cards
Then the action menu of the card for "Stoic Ethics" is still open
```

#### Scenario: A long press on a touch screen reveals the details without opening the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list on a touch screen
And Priya long-presses the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
And her note list is still shown
```

#### Scenario: A tap on a touch screen still opens the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list on a touch screen
And Priya taps the card for "Stoic Ethics"
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: A public card reveals type, owner, date and tags, and no menu

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
When a visitor opens the public feed
Then the public card for "Stoic Ethics" shows its title and its text
And the public card for "Stoic Ethics" hides its note type, owner, date and tags
When the visitor points at the public card for "Stoic Ethics"
Then the public card for "Stoic Ethics" shows its note type, its owner, its updated date and the tag "stoicism"
And the public card for "Stoic Ethics" has no publication state and no action menu button
```

### Requirement: Limit Title - A title is at most 100 characters and a card shows two lines of it

The editor's title field MUST NOT accept more than 100 characters. A note card and an entry in the
sidebar's notes list SHALL show at most two lines of a title and cut the rest off, while the whole title
remains available on the **Note**'s own page.

#### Scenario: The editor's title field stops at 100 characters

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya types a title of 130 characters
Then the editor title holds 100 characters
```

#### Scenario: A card shows two lines of a long title

```gherkin
Given Priya owns a note with a title of 100 characters
When Priya opens her note list in the cards view
Then the card for that note shows at most two lines of its title
And the card for that note cuts the rest of its title off
```

#### Scenario: The sidebar's notes list shows two lines of a long title

```gherkin
Given Priya owns a note with a title of 100 characters
When Priya opens her note list in the cards view
Then the sidebar entry for that note shows at most two lines of its title
```

#### Scenario: The note's own page shows the whole title

```gherkin
Given Priya owns a note with a title of 100 characters
When Priya opens that note's page
Then the note page shows all 100 characters of the title
```

### Requirement: Preview Card Picture - A note card shows the Note's first picture or video still

A note card SHALL show, under the title and at most 100 pixels tall, the first embedded picture, video
**Asset** still, or stored YouTube thumbnail in document order—recognizing both Markdown `![label](url)` and
Plate.js `<img src>`, `<video src>`, `<audio src>`, and `<media_embed src>` tags without contacting outside
video hosts. Audio and unreadable media MUST be skipped in Cards view. In List view the title SHALL keep full
width and the medium SHALL fill a left square with text beside it, showing audio as a symbol.

#### Scenario: A card shows the note's first picture, no taller than 100 pixels

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her note list in the cards view
Then the card for "Seneca" shows a picture no taller than 100 pixels
```

#### Scenario: A card shows a still of a video from the library

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "still.webm"
And Priya owns a note titled "Loop" embedding her asset "still.webm" with the label "demo"
When Priya opens her note list in the cards view
Then the card for "Loop" shows a video still no taller than 100 pixels
```

#### Scenario: A card shows the stored thumbnail of a YouTube video without contacting YouTube

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note list in the cards view
Then the card for "Talk" shows a YouTube thumbnail no taller than 100 pixels
And the browser has requested nothing from YouTube
```

#### Scenario: A picture later in the note is shown when audio comes first

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Mixed" embedding her assets "clip.mp3" and "portrait.jpg"
When Priya opens her note list in the cards view
Then the card for "Mixed" shows a picture no taller than 100 pixels
```

#### Scenario: In the List view the medium is a square under the title with the text to its right

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her note list
Then the card for "Seneca" shows its medium in a square at the left
And the title of the card for "Seneca" spans the card above the square
And the text of the card for "Seneca" is to the right of the square
```

#### Scenario: In the List view audio is shown as a symbol in the square

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When Priya opens her note list
Then the card for "Nine" shows its medium in a square at the left
And the square of the card for "Nine" shows an audio symbol
```

#### Scenario: A note without a picture has none on its card

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
And Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens her note list in the cards view
Then the card for "Nine" shows no picture
And the card for "Stoic Ethics" shows no picture
```

#### Scenario: A card shows a still of a video asset embedded with a Plate video tag

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "still.webm"
And Priya owns a note titled "Plate Loop" embedding her asset "still.webm" with a Plate "video" tag
When Priya opens her note list in the cards view
Then the card for "Plate Loop" shows a video still no taller than 100 pixels
```

#### Scenario: In the List view an audio asset embedded with a Plate audio tag shows an audio symbol

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Plate Audio" embedding her asset "clip.mp3" with a Plate "audio" tag
When Priya opens her note list
Then the card for "Plate Audio" shows its medium in a square at the left
And the square of the card for "Plate Audio" shows an audio symbol
```

#### Scenario: A card shows the stored thumbnail of a YouTube video embedded with a Plate media tag

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And Priya owns a note titled "Plate Talk" whose text is "<media_embed src=\"https://youtu.be/dQw4w9WgXcQ\" />"
When Priya opens her note list in the cards view
Then the card for "Plate Talk" shows a YouTube thumbnail no taller than 100 pixels
And the browser has requested nothing from YouTube
```

### Requirement: Toggle and Filter Favorites - Signed-in users toggle hearts, filter by favorite, and admins view all favorites

When signed in, **Note** cards and detail views SHALL show a heart button (filled red when favorited,
outline otherwise) toggling favorite immediately without opening the **Note**. The **Sidebar Menu** Tags
pane SHALL pin `favorite` with the user's count in **Public** and **Private**, combinable via
`?tags=favorite,...`. Anonymous visitors MUST see neither. **Administrators** SHALL view all favorites at
`/admin/favorites`.

#### Scenario: A signed-in user toggles a note's red heart and filters by the favorite pseudo-tag

```gherkin
Given Priya owns a private note titled "Morning ideas" tagged "journal"
And Priya owns a private note titled "Other draft" tagged "journal"
When Priya opens her note list on a desktop viewport
Then the heart button on "Morning ideas" is not filled red
When Priya clicks the heart button on "Morning ideas"
Then the heart button on "Morning ideas" is filled red
And the sidebar shows the favorite pseudo-tag with count 1
When Priya selects the favorite pseudo-tag in the sidebar
Then her note list shows only "Morning ideas"
When Priya clicks the heart button on "Morning ideas"
Then her note list reports no matching notes
```

#### Scenario: A signed-in user favorites a public note and combines favorite with another tag

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Marek owns a published note titled "Public Hume" tagged "hume"
When Priya signs in and opens the public feed on a desktop viewport
And Priya clicks the heart button on "Public Kant"
And Priya clicks the heart button on "Public Hume"
And Priya selects the favorite pseudo-tag in the sidebar
And Priya selects the tag "kant" in the sidebar
Then the public feed shows "Public Kant"
But the public feed does not show "Public Hume"
```

#### Scenario: An anonymous visitor sees no heart button and no favorite pseudo-tag

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Priya marked "Public Kant" as a favorite
When a visitor with no account opens the landing page on a desktop viewport
Then no heart button is shown on "Public Kant"
And the sidebar does not show the favorite pseudo-tag
```

#### Scenario: An administrator inspects all users' favorites from the administration area

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Priya marked "Public Kant" as a favorite
When Hans opens the admin favorites screen
Then the admin favorites screen lists "Public Kant" favorited by Priya
```

### Requirement: Return To List - Readers return from a Note detail view to the matching list view

When viewing a **Note** in either **Public** or **Private** universe, the page SHALL show a back-to-notes
link above the **Note** card and the **Sidebar Menu** Notes section SHALL offer a list-view link while a
**Note** is open. Both links MUST navigate to the corresponding list view carrying the active **Tag**
selection (or the unfiltered list when no **Tags** are selected) and close the **Sidebar Menu** on mobile.

#### Scenario: A visitor returns from a public note to the tag-filtered public list

```gherkin
Given Marek owns a published note titled "Stoic Ethics" tagged "stoicism" and "ethics"
And Marek owns a published note titled "Stoic Logic" tagged "stoicism"
And Marek owns a published note titled "Hume Guide" tagged "hume"
When a visitor opens the combined tag page for "stoicism" with "ethics" on a desktop viewport
And the visitor opens "Stoic Ethics" from the public feed
And the visitor follows the back-to-notes link on the note page
Then the public feed shows "Stoic Ethics"
And the public feed does not show "Stoic Logic"
And the public feed does not show "Hume Guide"
And the sidebar tags tab has selected chips "stoicism" and "ethics"
```

#### Scenario: A signed-in user returns from a private note using the sidebar list link

```gherkin
Given Priya owns a private note titled "Kant draft" tagged "kant"
And Priya owns a private note titled "Kant notes" tagged "kant"
And Priya owns a private note titled "Hume draft" tagged "hume"
When Priya opens her note list on a desktop viewport
And Priya selects the tag "kant" in the sidebar
And Priya opens "Kant draft" from the sidebar notes list
And Priya follows the list link in the sidebar notes header
Then her note list shows "Kant draft"
And her note list shows "Kant notes"
And "Hume draft" is no longer listed
```

#### Scenario: A reader returns from an unfiltered note to the unfiltered note list

```gherkin
Given Priya owns a private note titled "Kant draft" tagged "kant"
And Priya owns a private note titled "Hume draft" tagged "hume"
When Priya opens her note "Kant draft"
And Priya follows the back-to-notes link on the note page
Then her note list shows "Kant draft"
And her note list shows "Hume draft"
```

#### Scenario: Returning to a filtered list from the sidebar on mobile closes the drawer

```gherkin
Given Marek owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Hume Guide" tagged "hume"
When a visitor opens the tag page of "stoicism" on a mobile viewport
And the visitor opens "Stoic Ethics" from the public feed
And the visitor opens the sidebar notes tab and follows the sidebar list link
Then the sidebar menu is closed
And the public feed shows "Stoic Ethics"
And the public feed does not show "Hume Guide"
```

### Requirement: Browse Recent Notes - Signed-in users filter by the pinned recent pseudo-tag

When signed in, the **Sidebar Menu** Tags pane SHALL pin `recent` directly below `favorite` with the
user's universe-scoped count (`0` to `20`) in both **Public** and **Private** universes, combinable with
other **Tags** via `?tags=recent,...` and ordered newest-viewed first. **Note** cards MUST NOT display a
`recent` tag badge. Anonymous visitors MUST NOT see `recent` in the **Sidebar Menu**.

#### Scenario: A signed-in user opens private notes and filters them by the recent pseudo-tag

```gherkin
Given Priya owns a private note titled "First draft" tagged "journal"
And Priya owns a private note titled "Second draft" tagged "journal"
And Priya owns a private note titled "Unread draft" tagged "journal"
When Priya opens her note "First draft"
And Priya opens her note "Second draft"
And Priya opens her note list on a desktop viewport
Then the sidebar shows the recent pseudo-tag below favorite with count 2
When Priya selects the recent pseudo-tag in the sidebar
Then her note list shows "Second draft" before "First draft"
And "Unread draft" is no longer listed
```

#### Scenario: A signed-in user filters public notes by recent combined with another tag

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Marek owns a published note titled "Public Hume" tagged "hume"
And Marek owns a published note titled "Unread Kant" tagged "kant"
When Priya signs in and views "Public Kant" and "Public Hume" on the public feed
And Priya opens the public feed on a desktop viewport
And Priya selects the recent pseudo-tag in the sidebar
And Priya selects the tag "kant" in the sidebar
Then the public feed shows "Public Kant"
But the public feed does not show "Public Hume"
And the public feed does not show "Unread Kant"
```

#### Scenario: An anonymous visitor does not see the recent pseudo-tag in the sidebar

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
When a visitor with no account opens the landing page on a desktop viewport
Then the sidebar does not show the recent pseudo-tag
```

### Requirement: Toggle Admin Mode - An Administrator toggles administration features on or off from the header

The navigation bar SHALL offer an **Administrator** a switch turning administration UI on or off, defaulting
to off on non-admin pages and persisted across reloads until sign-out. When off, all administration navigation
MUST disappear as for a regular **Registered User**, leaving only the switch (inline from `640px`, in the
overflow menu below `640px`). Turning it off on `/admin/*` SHALL redirect to the active universe; opening
`/admin/*` directly SHALL turn it on. Non-admins MUST never see it.

#### Scenario: Admin mode starts off for an administrator on the note list

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
Then the admin mode switch is offered as off
And no administration navigation is offered
```

#### Scenario: Turning admin mode on reveals administration navigation and persists across reload

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
And Hans turns on admin mode
Then the admin mode switch is offered as on
And his note list is shown
And he is offered the moderation queue, the account list, all notes, categories, note types and favorites
When Hans reloads the page
Then the admin mode switch is offered as on
And the navigation bar shows "Moderation" inline
```

#### Scenario: Turning admin mode off from an administration screen returns to the active private universe

```gherkin
Given Hans is signed in as an administrator
When Hans opens his note list on a 1280 pixel wide viewport
And Hans opens the administration area
And Hans turns off admin mode
Then his note list is shown
And the admin mode switch is offered as off
And no administration navigation is offered
```

#### Scenario: Turning admin mode off from an administration screen returns to the active public universe

```gherkin
Given Hans is signed in as an administrator
And 1 published notes exist
When Hans opens the public feed on a 1280 pixel wide viewport
And Hans opens the administration area
And Hans turns off admin mode
Then the public feed is shown
And the admin mode switch is offered as off
And no administration navigation is offered
```

#### Scenario: Opening an administration screen directly turns admin mode on automatically

```gherkin
Given Hans is signed in as an administrator
When Hans opens the administration area
Then the moderation queue screen is shown
And the admin mode switch is offered as on
And he is offered the moderation queue, the account list, all notes, categories, note types and favorites
```

#### Scenario: A regular user never sees the admin mode switch

```gherkin
Given Priya is signed in and holds the user role only
When Priya opens her note list on a 1280 pixel wide viewport
Then no admin mode switch is offered
And no administration navigation is offered to her
```

#### Scenario: A visitor never sees the admin mode switch

```gherkin
Given 1 published notes exist
When a visitor opens the landing page on a 1280 pixel wide viewport
Then no admin mode switch is offered
```

### Requirement: Filter and Update Editorial Status - Signed-in users view, edit, and filter Notes by Editorial Status

In the Private universe, **Note** cards SHALL show an **Editorial Status** badge for non-`Done` states and
omit it for `Done`. The detail page SHALL show all five statuses with one-click editing for editors; the
editor SHALL select it (default `Draft` on new **Notes**). The `/notes` toolbar SHALL offer a collapsible
checkbox filter (`All`, `None`, `Not done`, per-row `only`) synced with `?status=` and the **Sidebar Menu**.

#### Scenario: Card previews show non-done editorial statuses and hide done

```gherkin
Given Priya owns a private note titled "Rough Outline" with editorial status "DRAFT"
And Priya owns a private note titled "Needs Check" with editorial status "NEEDS_REVIEW"
And Priya owns a private note titled "Polished Essay" with editorial status "DONE"
When Priya opens her note list on a desktop viewport
Then the note card for "Rough Outline" shows the editorial status "Draft"
And the note card for "Needs Check" shows the editorial status "Needs review"
And the note card for "Polished Essay" shows no editorial status badge
```

#### Scenario: The detail page shows all statuses including done and lets an editor change status in one click

```gherkin
Given Priya owns a private note titled "Working Essay" with editorial status "IN_REVIEW"
When Priya opens her note "Working Essay"
Then the note detail shows the editorial status "In review"
When Priya changes the note's editorial status on the detail page to "Done"
Then the note detail shows the editorial status "Done"
When Priya opens her note list on a desktop viewport
Then the note card for "Working Essay" shows no editorial status badge
```

#### Scenario: An author picks the editorial status in the note editor

```gherkin
Given Priya is signed in
When Priya creates a note titled "Editor Draft" with text "Body text" and editorial status "In progress" in the browser
Then the note detail shows the editorial status "In progress"
```

#### Scenario: The collapsible status filter supports single-status, not-done, none, and all selection

```gherkin
Given Priya owns a private note titled "Draft Card" with editorial status "DRAFT"
And Priya owns a private note titled "Review Card" with editorial status "NEEDS_REVIEW"
And Priya owns a private note titled "Done Card" with editorial status "DONE"
When Priya opens her note list on a desktop viewport
And Priya selects only the editorial status "Needs review" in the status filter
Then her note list shows "Review Card"
And her note list does not show "Draft Card"
And her note list does not show "Done Card"
When Priya chooses "Not done" in the status filter
Then her note list shows "Draft Card"
And her note list shows "Review Card"
And her note list does not show "Done Card"
When Priya chooses "None" in the status filter
Then her note list does not show "Draft Card"
And her note list does not show "Review Card"
When Priya chooses "All" in the status filter
Then her note list shows "Draft Card"
And her note list shows "Review Card"
And her note list shows "Done Card"
```

### Requirement: Clean Card Snippet - Note cards strip Plate.js HTML, table, and diagram artifacts into readable text

When a **Note** has no explicit abstract, its card snippet on the **Public Feed** and private **Note**
listings SHALL show clean plain text free of Markdown and Plate.js HTML/MDX markup. It SHALL unwrap layout,
table, list, and inline tags while preserving readable inner text; remove media/file/input tags, GFM table
pipes and separators, task checkboxes, HTML comments, and zero-width spaces; omit ```` ```mermaid ```` and
`<script>`/`<style>` blocks; keep normal code block text; and strip paired `$`/`$$` math delimiters.

#### Scenario: A card unwraps column layouts and inline HTML marks while keeping readable text

```gherkin
Given Priya holds an account
And Priya owns a note titled "Layout Note" whose body is:
  """
  ## Overview

  <column_group>
  <column width="50%">
  Left <u>underlined</u> point
  </column>
  <column width="50%">
  Right <mark>highlighted</mark> point
  </column>
  </column_group>
  """
When Priya opens her note list
Then the card for "Layout Note" shows the snippet "Overview Left underlined point Right highlighted point"
```

#### Scenario: A card strips GFM table syntax and HTML cell lists while keeping cell text

```gherkin
Given Priya holds an account
And Priya owns a note titled "Comparison Table" whose body is:
  """
  | Thinker | Key Idea |
  | --- | --- |
  | Kant | <ul><li><input type="checkbox" checked disabled /> Duty</li><li>Autonomy</li></ul> |
  | Mill | Utility<br/>Happiness |
  """
When Priya opens her note list
Then the card for "Comparison Table" shows the snippet "Thinker Key Idea Kant Duty Autonomy Mill Utility Happiness"
```

#### Scenario: A card omits Mermaid diagram syntax and unwraps LaTeX formula delimiters

```gherkin
Given Priya holds an account
And Priya owns a note titled "Logic & Math" whose body is:
  """
  Budget is $100 and energy follows $E = mc^2$.

  ```mermaid
  graph TD
    A[Premise] --> B[Conclusion]
  ```

  $$
  a^2 + b^2 = c^2
  $$
  """
When Priya opens her note list
Then the card for "Logic & Math" shows the snippet "Budget is $100 and energy follows E = mc^2. a^2 + b^2 = c^2"
```

#### Scenario: A card removes Plate media tags and scripts from its snippet

```gherkin
Given Priya holds an account
And Priya owns a note titled "Media Summary" whose body is:
  """
  Intro paragraph.

  <video src="/api/v1/assets/00000000-0000-4000-8000-000000000001/content" />

  <audio src="/api/v1/assets/00000000-0000-4000-8000-000000000002/content" />

  <script>alert('xss')</script>

  Closing line.
  """
When Priya opens her note list
Then the card for "Media Summary" shows the snippet "Intro paragraph. Closing line."
```
