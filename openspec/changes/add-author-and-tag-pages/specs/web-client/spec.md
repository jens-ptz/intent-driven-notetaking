# web-client

Adds the browser side of public browsing: the **Owner Page**, the **Tag Page**, the **Tag Index**, and
the links that lead to them from every publicly shown **Note**. The visibility rules these pages rely on
are specified by `note-publication` and `note-tagging` and are not restated here.

## ADDED Requirements

### Requirement: A visitor browses an Owner Page

The application SHALL show an **Owner Page** to a visitor holding no **Account**: the **Owner**'s user
name and every **Note** of theirs on the **Public Feed**, each opening that **Note**. Wherever a published
**Note** is shown publicly - in the **Public Feed**, on the **Note**'s own page, and in the entries of an
**Owner Page** or **Tag Page** - its **Owner**'s user name MUST link to that **Owner Page**.

The **Owner Page** MUST be the same for every viewer, so an **Owner** viewing their own sees only their
published **Notes**. Opening the **Owner Page** of a user name with no **Note** on the **Public Feed**
MUST show that the page does not exist.

#### Scenario: A visitor reaches the owner from a note

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor opens "Rust notes" and follows the link to its owner
Then the owner page of Priya is shown
And the owner page shows "Rust notes"
```

#### Scenario: A visitor reaches the owner from the public feed

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor follows the owner link of "Rust notes" in the public feed
Then the owner page of Priya is shown
```

#### Scenario: The owner page shows only that owner's published notes

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
And Marek owns a published note titled "Cooking"
When a visitor opens the owner page of Priya
Then the owner page shows "Rust notes"
But the owner page shows neither "Shopping list" nor "Cooking"
```

#### Scenario: A note opens from the owner page

```gherkin
Given Priya owns a published note whose text is "# Ownership\nborrowing is *simple*"
When a visitor opens that note from the owner page of Priya
Then "Ownership" is shown as a heading
```

#### Scenario: An owner sees the same owner page as a visitor

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
And Priya is signed in
When Priya opens the owner page of Priya
Then the owner page shows "Rust notes"
But the owner page does not show "Shopping list"
```

#### Scenario: An owner with nothing published has no owner page

```gherkin
Given Priya owns a private note titled "Shopping list"
When a visitor tries to open the owner page of Priya
Then the visitor is told the page does not exist
```

### Requirement: A visitor browses a Tag Page

The application SHALL show a **Tag Page** to a visitor holding no **Account**: the **Tag**'s name and
every **Note** on the **Public Feed** that carries it, whoever owns it, each opening that **Note**. On a
published **Note**'s own page every **Tag** it carries MUST link to that **Tag**'s **Tag Page**. A **Tag
Page** with no **Note** to show MUST say so rather than report an error.

#### Scenario: A visitor reaches a tag page from a note

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor opens "Rust notes" and follows its tag "rust-lang"
Then the tag page of "rust-lang" is shown
And the tag page shows "Rust notes"
```

#### Scenario: The tag page gathers notes from every owner

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
And Marek owns a published note titled "Borrow checker" tagged "rust-lang"
And Marek owns a published note titled "Cooking" tagged "food"
When a visitor opens the tag page of "rust-lang"
Then the tag page shows "Rust notes" and "Borrow checker"
But the tag page does not show "Cooking"
```

#### Scenario: A tag page entry leads to its owner

```gherkin
Given Priya owns a published note titled "Rust notes" tagged "rust-lang"
When a visitor follows the owner link of "Rust notes" on the tag page of "rust-lang"
Then the owner page of Priya is shown
```

#### Scenario: A tag with no published note shows an empty tag page

```gherkin
Given Priya owns a private note titled "Diary" tagged "diary"
When a visitor opens the tag page of "diary"
Then the tag page reports that no published note carries the tag
```

### Requirement: A visitor browses the Tag Index

The application SHALL offer the **Tag Index** in its navigation to every visitor, signed in or not, and
each **Tag** listed there MUST link to its **Tag Page**.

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
