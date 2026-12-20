# web-client

## ADDED Requirements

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
