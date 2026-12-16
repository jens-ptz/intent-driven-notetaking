# note-publication

Adds the second public reading of published **Notes**: all of one **Owner**'s, by user name. It inherits
the **Public Feed**'s visibility rule unchanged, and adds one rule of its own - an **Owner** with nothing
on the **Public Feed** is indistinguishable from a user name nobody holds.

## ADDED Requirements

### Requirement: An Owner's published Notes are listed without an Account

The platform SHALL list, to a visitor holding no **Account** and no session, the **Notes** of one
**Owner** identified by user name. The listing MUST contain exactly that **Owner**'s **Notes** that are
on the **Public Feed** - published, not soft-deleted, and owned by an **Owner** who is neither banned
nor deleted - and MUST identify the **Owner** by user name only, revealing no first name, last name,
email or **Role**.

A user name that has no **Note** on the **Public Feed** MUST be answered as not found, and that answer
MUST be the same whether the user name belongs to an **Owner** with only private or pending **Notes**,
to a banned **Account**, to a deleted **Account**, or to nobody. Without this rule the listing would
tell an anonymous visitor which user names are registered and which **Accounts** are banned.

#### Scenario: A visitor lists one owner's published notes

```gherkin
Given Priya owns a published note titled "Rust notes"
And Marek owns a published note titled "Cooking"
When a visitor with no account lists the published notes of Priya
Then "Rust notes" is listed
And "Cooking" is not listed
```

#### Scenario: An owner's private notes are left out

```gherkin
Given Priya owns a private note titled "Shopping list" and a published note titled "Rust notes"
When a visitor with no account lists the published notes of Priya
Then "Rust notes" is listed
And "Shopping list" is not listed
```

#### Scenario: The owner is identified by user name only

```gherkin
Given Priya owns a published note titled "Rust notes"
When a visitor with no account lists the published notes of Priya
Then the listing names its owner by user name
And the listing reveals no other detail of the owner's account
```

#### Scenario: An owner with nothing published is not found

```gherkin
Given Priya owns a private note titled "Shopping list"
When a visitor with no account tries to list the published notes of Priya
Then the visitor is told no such owner exists
```

#### Scenario: A banned owner is not found

```gherkin
Given Priya is banned and owns a published note titled "Rust notes"
When a visitor with no account tries to list the published notes of Priya
Then the visitor is told no such owner exists
```

#### Scenario: A user name nobody holds is not found

```gherkin
Given no account uses the user name "nobody"
When a visitor with no account tries to list the published notes of the user name "nobody"
Then the visitor is told no such owner exists
```
