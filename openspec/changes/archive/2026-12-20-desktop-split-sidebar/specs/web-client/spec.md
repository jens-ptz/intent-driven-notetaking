# web-client

## MODIFIED Requirements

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

### Requirement: Browse Sidebar Notes - A visitor browses matching Notes in the sidebar

On desktop viewports, the double-width **Sidebar Menu** SHALL display matching **Notes** directly to the
right of the **Tags** list (both visible simultaneously, with a shared selected-tags bar when narrowed).
On mobile viewports, it SHALL keep a single-column **Notes** tab beside **Tags**. Matching **Notes** MUST
sort by most recently updated first, page 20 at a time with a live title filter, open `/public/notes/:id`
while preserving the active **Tag** selection, and mark the current **Note**.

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

### Requirement: Switch Universe - A Registered User switches between Public and Private universes

The header SHALL omit separate **Public feed** and **Tags** buttons and, when signed in, show a
**Public** / **Private** universe switch with distinct header styling replacing **My notes**. In
**Public**, the feed and **Sidebar Menu** show published **Notes** and public **Tags**. In **Private**,
`/notes`, the sidebar **Tags** and **Notes** lists (side-by-side on desktop, tabbed on mobile), and tag
filters show only the **Owner**'s own **Notes** and **Tags**.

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
