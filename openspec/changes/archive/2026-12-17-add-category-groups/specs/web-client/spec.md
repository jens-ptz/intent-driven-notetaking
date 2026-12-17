# web-client Specification

## MODIFIED Requirements

### Requirement: Edit Note - The editor writes markdown, Tags and Publication Requests

Editing a **Note** SHALL offer a markdown editor with live preview, free-text **Tags**, a multi-select
**Category** picker grouped under **Subjects**, **Regions** and **Periods** (omitting empty groups, with no
option to create categories), and **Publication Request** submission. After submitting it SHALL show the
pending state, and after a rejection it SHALL show the **Administrator**'s reason.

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

### Requirement: Browse Sidebar Menu - A visitor browses Categories and Tags from a left overlay sidebar

The application SHALL offer a left **Sidebar Menu** overlaying the body, open on desktop and closed on
mobile, toggled by an animated hamburger-to-cross button. Its **Categories** tab MUST group live
**Categories** under **Subjects**, **Regions** and **Periods** (omitting empty groups; **Periods** ordered
chronologically); **Tags** MUST sort by count descending, page 20 at a time, and offer a live filter.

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
