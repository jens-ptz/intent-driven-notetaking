# web-client

## MODIFIED Requirements

### Requirement: Browse Sidebar Notes - A visitor browses matching Notes in the sidebar

On desktop viewports, the double-width **Sidebar Menu** SHALL display matching **Notes** beside **Tags**;
on mobile, it SHALL keep a **Notes** tab. Items MUST sort by most recently updated first, page 20 at a time
with a live title filter, open `/public/notes/:id` while preserving **Tag** selection, use up to two lines
for the title, and reveal **Note Type** and date only on hover/focus (second-line overlay) or while
selected.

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
