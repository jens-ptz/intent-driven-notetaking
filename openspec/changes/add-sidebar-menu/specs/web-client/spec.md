# web-client Specification

## ADDED Requirements

### Requirement: Browse Sidebar Menu - A visitor browses Categories and Tags from a left overlay sidebar

The application SHALL offer a left **Sidebar Menu** overlaying the body, open by default on desktop and
closed on mobile, toggled by an animated hamburger-to-cross button. It MUST hold **Categories** (alphabetical
with counts) and **Tags** (count-descending, paged 20 at a time with "Show more", live filter on top). Mobile
MUST close on backdrop click, Escape or link click; desktop MUST stay open on link clicks and remember state.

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

On a **Tag Page**, the **Sidebar Menu** SHALL activate the **Tags** tab, show selected **Tags** as
removable chips with a **Clear all** button, and list only co-occurring **Tags** with counts relative to the
matched **Notes**. Selecting another **Tag** MUST narrow results in place (AND semantics) and reflect the
combination in `?with=`. Removing a chip MUST widen results; clearing all MUST return to the **Tag Index**.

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
Then the tag index page is shown
```
