# web-client Specification (Delta)

## ADDED Requirements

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

## MODIFIED Requirements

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
