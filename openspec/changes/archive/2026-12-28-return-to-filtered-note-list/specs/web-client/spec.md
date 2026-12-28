# web-client Specification (Delta)

## ADDED Requirements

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
