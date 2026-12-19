# web-client

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Switch Universe - A Registered User switches between Public and Private universes

The header SHALL omit separate **Public feed** and **Tags** buttons. When signed in, it SHALL show a
**Public** / **Private** universe switch (with distinct header styling per universe) replacing **My notes**.
In the **Public** universe, the feed and **Sidebar Menu** show published **Notes** and public **Tags**.
In the **Private** universe, `/notes`, the sidebar **Tags** and **Notes** tabs, and tag filters show only
the signed-in **Owner**'s own **Notes** (private and published) and **Tags**.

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
When Priya switches to the sidebar notes tab
Then the sidebar notes list shows "Secret diary" and "Rust notes"
But the sidebar notes list does not show "Cooking"
```

#### Scenario: Filtering by tag in the private universe narrows the user's own notes and persists in view mode

```gherkin
Given Priya owns a private note titled "Secret diary" tagged "journal"
And Priya owns a published note titled "Rust notes" tagged "rust-lang"
When Priya opens her note list on a desktop viewport
And Priya selects the tag "journal" in the sidebar
Then her note list shows only "Secret diary"
When Priya switches to the sidebar notes tab
And Priya opens "Secret diary" from the private sidebar notes tab
Then the owner note detail page for "Secret diary" is shown
And the header is in the "private" universe
And the sidebar notes list shows "Secret diary"
But the sidebar notes list does not show "Rust notes"
```
