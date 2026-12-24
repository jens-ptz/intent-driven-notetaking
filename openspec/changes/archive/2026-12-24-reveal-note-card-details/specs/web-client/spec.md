# web-client

## ADDED Requirements

### Requirement: Reveal Card Details - A note card shows title and text, and its details only when pointed at

A note card SHALL show only its title, across the card's full width, and its text. When the pointer is
over the card, focus is inside it, or it is long-pressed on a touch screen, a band at the top SHALL show
**Publication State**, **Note Type** and menu, and a band at the bottom SHALL show **Owner**, updated date
and **Tags**. Showing them MUST NOT change the card's size, and a long press MUST NOT
open the **Note**.

#### Scenario: A card at rest shows only its title and text

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
Then the card for "Stoic Ethics" shows its title and its text
And the card for "Stoic Ethics" hides its publication state, note type, menu, owner, date and tags
```

#### Scenario: The title uses the full width of the card

```gherkin
Given Priya owns a note titled "A rather long title that would wrap early beside badges"
When Priya opens her note list in the cards view
Then the title of the card for "A rather long title that would wrap early beside badges" is as wide as the card's text
```

#### Scenario: Pointing at a card reveals its details in two bands

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya points at the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
And the bottom band of the card for "Stoic Ethics" shows its owner and its updated date
And the bottom band of the card for "Stoic Ethics" shows the tag "stoicism"
And the card for "Stoic Ethics" still shows its text
```

#### Scenario: Revealing the details does not change the card's size

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
And Priya owns a note titled "Seneca" tagged "stoicism"
When Priya opens her note list in the cards view
And Priya points at the card for "Stoic Ethics"
Then the card for "Stoic Ethics" has the size it had at rest
And the card for "Seneca" has not moved
```

#### Scenario: Moving the pointer away hides the details again

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya points at the card for "Stoic Ethics"
And Priya moves the pointer off the cards
Then the card for "Stoic Ethics" hides its publication state, note type, menu, owner, date and tags
```

#### Scenario: Keyboard focus inside a card reveals its details

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya moves keyboard focus to the title of the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
```

#### Scenario: The details stay while the card's menu is open

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list
And Priya opens the action menu of the card for "Stoic Ethics"
And Priya moves the pointer off the cards
Then the action menu of the card for "Stoic Ethics" is still open
```

#### Scenario: A long press on a touch screen reveals the details without opening the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list on a touch screen
And Priya long-presses the card for "Stoic Ethics"
Then the top band of the card for "Stoic Ethics" shows "private", its note type and the action menu button
And her note list is still shown
```

#### Scenario: A tap on a touch screen still opens the note

```gherkin
Given Priya owns a note titled "Stoic Ethics" tagged "stoicism"
When Priya opens her note list on a touch screen
And Priya taps the card for "Stoic Ethics"
Then the note page for "Stoic Ethics" is shown
```

#### Scenario: A public card reveals type, owner, date and tags, and no menu

```gherkin
Given Priya owns a published note titled "Stoic Ethics" tagged "stoicism"
When a visitor opens the public feed
Then the public card for "Stoic Ethics" shows its title and its text
And the public card for "Stoic Ethics" hides its note type, owner, date and tags
When the visitor points at the public card for "Stoic Ethics"
Then the public card for "Stoic Ethics" shows its note type, its owner, its updated date and the tag "stoicism"
And the public card for "Stoic Ethics" has no publication state and no action menu button
```

### Requirement: Limit Title - A title is at most 100 characters and a card shows two lines of it

The editor's title field MUST NOT accept more than 100 characters. A note card and an entry in the
sidebar's notes list SHALL show at most two lines of a title and cut the rest off, while the whole title
remains available on the **Note**'s own page.

#### Scenario: The editor's title field stops at 100 characters

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya types a title of 130 characters
Then the editor title holds 100 characters
```

#### Scenario: A card shows two lines of a long title

```gherkin
Given Priya owns a note with a title of 100 characters
When Priya opens her note list in the cards view
Then the card for that note shows at most two lines of its title
And the card for that note cuts the rest of its title off
```

#### Scenario: The sidebar's notes list shows two lines of a long title

```gherkin
Given Priya owns a note with a title of 100 characters
When Priya opens her note list in the cards view
Then the sidebar entry for that note shows at most two lines of its title
```

#### Scenario: The note's own page shows the whole title

```gherkin
Given Priya owns a note with a title of 100 characters
When Priya opens that note's page
Then the note page shows all 100 characters of the title
```

### Requirement: Preview Card Picture - A note card shows the Note's first picture or video still

A note card SHALL show, under the title and at most 100 pixels tall, the first thing its **Note** embeds
that can be shown small: a picture, a video **Asset**'s first frame, or a YouTube video's stored thumbnail,
without contacting another site for a video. Audio and anything the reader may not load MUST be skipped. In
the List view the title SHALL keep the full width and the medium SHALL fill a square at the left under it,
with the text to its right; audio SHALL appear there as a symbol.

#### Scenario: A card shows the note's first picture, no taller than 100 pixels

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her note list in the cards view
Then the card for "Seneca" shows a picture no taller than 100 pixels
```

#### Scenario: A card shows a still of a video from the library

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "still.webm"
And Priya owns a note titled "Loop" embedding her asset "still.webm" with the label "demo"
When Priya opens her note list in the cards view
Then the card for "Loop" shows a video still no taller than 100 pixels
```

#### Scenario: A card shows the stored thumbnail of a YouTube video without contacting YouTube

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note list in the cards view
Then the card for "Talk" shows a YouTube thumbnail no taller than 100 pixels
And the browser has requested nothing from YouTube
```

#### Scenario: A picture later in the note is shown when audio comes first

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Mixed" embedding her assets "clip.mp3" and "portrait.jpg"
When Priya opens her note list in the cards view
Then the card for "Mixed" shows a picture no taller than 100 pixels
```

#### Scenario: In the List view the medium is a square under the title with the text to its right

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her note list
Then the card for "Seneca" shows its medium in a square at the left
And the title of the card for "Seneca" spans the card above the square
And the text of the card for "Seneca" is to the right of the square
```

#### Scenario: In the List view audio is shown as a symbol in the square

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When Priya opens her note list
Then the card for "Nine" shows its medium in a square at the left
And the square of the card for "Nine" shows an audio symbol
```

#### Scenario: A note without a picture has none on its card

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
And Priya owns a note titled "Stoic Ethics" whose text is "Virtue is the only good."
When Priya opens her note list in the cards view
Then the card for "Nine" shows no picture
And the card for "Stoic Ethics" shows no picture
```

## MODIFIED Requirements

### Requirement: View Owned Note - An Owner reads a Note in view mode and invokes its actions

The `/notes/:id` route SHALL require a session and show the **Owner**'s **Note** in a read-only card:
title, **Publication State**, **Note Type**, updated date, any rejection reason, optional sanitized
abstract, sanitized markdown body, and linked **Tags** (plus **Categories** when enabled). Its `⋮`
menu, in the header right of the badges, SHALL offer **Edit**, **Duplicate** (a private
`"<title> copy"` ≤ 100 chars, opened in the editor), **Request publication**, **Withdraw**, and
**Delete**.

#### Scenario: An owner reads their note in view mode

```gherkin
Given Priya owns a private note titled "Stoic Ethics" with abstract "A brief *Stoic* guide."
When Priya opens the owner note detail page for "Stoic Ethics"
Then the owner note detail page shows "Stoic Ethics" as private
And the owner note detail page shows the abstract "A brief Stoic guide."
```

#### Scenario: An owner duplicates a note from the detail view

```gherkin
Given Priya owns a published note titled "Stoic Ethics" with abstract "A brief guide."
When Priya opens the owner note detail page for "Stoic Ethics"
And Priya chooses "Duplicate" from the detail action menu
Then the note editor for "Stoic Ethics copy" is shown
And the editor shows the abstract "A brief guide."
And the editor shows the note as private
```

#### Scenario: An owner deletes a note from the detail view

```gherkin
Given Priya owns a private note titled "Temporary draft"
When Priya opens the owner note detail page for "Temporary draft"
And Priya chooses "Delete" from the detail action menu
Then her note list is shown
And "Temporary draft" is no longer listed
```

#### Scenario: The action menu button of a note page sits in its header, right of the badges

```gherkin
Given Priya owns a private note titled "Draft essay"
When Priya opens her note "Draft essay"
Then the detail action menu button is in the header to the right of the badges
And the note page shows no footer
```

#### Scenario: The header keeps the action menu button on a narrow viewport

```gherkin
Given Priya owns a private note titled "A rather long title for a narrow phone screen"
When Priya opens her note "A rather long title for a narrow phone screen" on a 320 pixel wide viewport
Then the detail action menu button is in the header to the right of the badges
And the page does not scroll horizontally
```
