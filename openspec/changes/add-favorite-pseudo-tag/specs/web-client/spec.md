# web-client Specification (Delta)

## MODIFIED Requirements

### Requirement: Guard Administration - The admin area is gated on the admin Role

The application SHALL offer an administration area holding the **Moderation Queue**, an **Account** list
supporting **Ban**, unban and delete, a browser over every **Note**, a **Categories** management screen, a
**Note Types** management screen, and an all-users **Favorites** screen. It MUST be reachable only by a
**Registered User** holding the admin **Role**; anyone else MUST be refused rather than shown an empty or
broken screen.

#### Scenario: An administrator works the moderation queue

```gherkin
Given Priya's note "Rust notes" is pending publication
When Hans opens the moderation queue and approves "Rust notes"
Then "Rust notes" is shown in the public feed
```

#### Scenario: An administrator bans an account from the user list

```gherkin
Given Priya holds a live account
When Hans bans Priya from the account list
Then Priya is shown as banned in the account list
```

#### Scenario: A regular user is refused the admin area

```gherkin
Given Priya is signed in and holds the user role only
When Priya navigates to the administration area
Then she is refused access
And no administration navigation is offered to her
```

#### Scenario: The administration area offers every administrator screen

```gherkin
Given Hans is signed in as an administrator
When Hans opens the administration area
Then he is offered the moderation queue, the account list, all notes, categories, note types and favorites
```

## ADDED Requirements

### Requirement: Toggle and Filter Favorites - Signed-in users toggle hearts, filter by favorite, and admins view all favorites

When signed in, **Note** cards and detail views SHALL show a heart button (filled red when favorited,
outline otherwise) toggling favorite immediately without opening the **Note**. The **Sidebar Menu** Tags
pane SHALL pin `favorite` with the user's count in **Public** and **Private**, combinable via
`?tags=favorite,...`. Anonymous visitors MUST see neither. **Administrators** SHALL view all favorites at
`/admin/favorites`.

#### Scenario: A signed-in user toggles a note's red heart and filters by the favorite pseudo-tag

```gherkin
Given Priya owns a private note titled "Morning ideas" tagged "journal"
And Priya owns a private note titled "Other draft" tagged "journal"
When Priya opens her note list on a desktop viewport
Then the heart button on "Morning ideas" is not filled red
When Priya clicks the heart button on "Morning ideas"
Then the heart button on "Morning ideas" is filled red
And the sidebar shows the favorite pseudo-tag with count 1
When Priya selects the favorite pseudo-tag in the sidebar
Then her note list shows only "Morning ideas"
When Priya clicks the heart button on "Morning ideas"
Then her note list reports no matching notes
```

#### Scenario: A signed-in user favorites a public note and combines favorite with another tag

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Marek owns a published note titled "Public Hume" tagged "hume"
When Priya signs in and opens the public feed on a desktop viewport
And Priya clicks the heart button on "Public Kant"
And Priya clicks the heart button on "Public Hume"
And Priya selects the favorite pseudo-tag in the sidebar
And Priya selects the tag "kant" in the sidebar
Then the public feed shows "Public Kant"
But the public feed does not show "Public Hume"
```

#### Scenario: An anonymous visitor sees no heart button and no favorite pseudo-tag

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Priya marked "Public Kant" as a favorite
When a visitor with no account opens the landing page on a desktop viewport
Then no heart button is shown on "Public Kant"
And the sidebar does not show the favorite pseudo-tag
```

#### Scenario: An administrator inspects all users' favorites from the administration area

```gherkin
Given Marek owns a published note titled "Public Kant" tagged "kant"
And Priya marked "Public Kant" as a favorite
When Hans opens the admin favorites screen
Then the admin favorites screen lists "Public Kant" favorited by Priya
```
