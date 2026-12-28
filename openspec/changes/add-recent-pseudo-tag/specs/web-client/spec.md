# web-client Specification (Delta)

## ADDED Requirements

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
