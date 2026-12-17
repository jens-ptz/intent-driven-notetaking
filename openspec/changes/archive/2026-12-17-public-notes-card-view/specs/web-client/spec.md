# web-client Specification

## MODIFIED Requirements

### Requirement: Read Public Feed - A visitor browses the Public Feed without signing in

Public **Note** listings SHALL show each **Note**'s title, **Note Type**, **Owner**, last-update date,
sanitized markdown abstract (or a ≤ 140-char plain-text snippet when absent), and linked **Tags**, with a
**List** / **Cards** switcher (default **List**, persisted in `localStorage`). Opening a **Note** SHALL show
its title, last-update date, optional sanitized abstract, rendered markdown body, **Categories**, and
**Tags** without executing raw HTML or scripts.

#### Scenario: The landing page shows published notes

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account opens the landing page
Then "Rust notes" is shown in the public feed
```

#### Scenario: A visitor reads a note as rendered markdown

```gherkin
Given Priya owns a published note whose text is "# Ownership\nborrowing is *simple*"
When a visitor opens that note
Then "Ownership" is shown as a heading
And "simple" is shown in italics
```

#### Scenario: Markdown cannot smuggle a script into the page

```gherkin
Given Priya owns a published note whose text contains an embedded script tag
When a visitor opens that note
Then the script does not run
And its markup is not added to the page
```

#### Scenario: Public listings show the abstract or a 140-character snippet and the updated date

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
And Priya owns a published note titled "Long Essay" with a body of 200 characters
When a visitor with no account opens the landing page
Then "Stoic Ethics" shows the summary "A brief Stoic guide."
And "Stoic Ethics" shows its updated date
And "Long Essay" shows a snippet of at most 140 characters
```

#### Scenario: A visitor switches between list and card views and the choice persists

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account opens the landing page
Then the public notes view is in "list" mode
When the visitor switches the public notes view to "cards"
Then the public notes view is in "cards" mode
When the visitor reloads the page
Then the public notes view is in "cards" mode
```

#### Scenario: Opening a note with an abstract renders it on the public note page

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
When a visitor opens that note
Then the public note page shows the abstract "A brief Stoic guide."
```
