# web-client

## ADDED Requirements

### Requirement: Browse Sidebar Notes - A visitor browses matching Notes in the sidebar

The **Sidebar Menu** SHALL offer a **Notes** tab beside **Tags** showing published **Notes** matching the
active **Tag** selection (or all published **Notes** when none is selected), sorted by most recently
updated first, paged 20 at a time with a live title filter. Opening a **Note** from the tab SHALL navigate
to `/public/notes/:id` while preserving the active **Tag** selection in the sidebar so the visitor can
step through matching **Notes**.

#### Scenario: The sidebar notes tab shows all published notes and filters them live

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the landing page on a desktop viewport
And the visitor switches to the sidebar notes tab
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
And the visitor switches to the sidebar notes tab
Then the sidebar notes list shows "Stoic Ethics" and "Stoic Logic"
But the sidebar notes list does not show "Kant Notes"
When the visitor opens "Stoic Ethics" from the sidebar notes tab
Then the public note page for "Stoic Ethics" is shown
And the sidebar notes list still shows "Stoic Ethics" and "Stoic Logic"
And "Stoic Ethics" is marked as the current note in the sidebar
```

#### Scenario: Clearing selected tags from the sidebar notes tab widens the list while reading a note

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
And Marek owns a published note titled "Kant Notes" tagged "kant"
When a visitor opens the tag page of "stoicism" on a desktop viewport
And the visitor switches to the sidebar notes tab
And the visitor opens "Stoic Ethics" from the sidebar notes tab
And the visitor clears selected tags in the sidebar notes tab
Then the public note page for "Stoic Ethics" is shown
And the sidebar notes list shows "Stoic Ethics" and "Kant Notes"
```

#### Scenario: Sidebar notes are paged 20 at a time with Show more

```gherkin
Given 21 published notes exist
When a visitor opens the landing page on a desktop viewport
And the visitor switches to the sidebar notes tab
Then the sidebar notes list shows 20 notes with a show more control
When the visitor clicks show more in the sidebar notes tab
Then the sidebar notes list shows 21 notes
```
