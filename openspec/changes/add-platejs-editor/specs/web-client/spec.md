# web-client

## ADDED Requirements

### Requirement: Edit Rich Markdown - A Registered User edits Notes with a swappable Markdown++ rich-text editor

The note editor SHALL open in an isolated **Rich (Plate)** WYSIWYG surface by default with a `Rich (Plate)` /
`Markdown` source toggle, storing **Notes** as Markdown. It SHALL support Markdown++ blocks (checklists,
tables, multi-column layouts, KaTeX formulas, live Mermaid diagrams serialized as fenced `mermaid` blocks,
and image/audio/video embeds), a `/` slash-command menu, a floating selection toolbar, and an AI prompt bar
hook, while preserving reader sanitization.

#### Scenario: The editor opens in rich mode and switches to synchronized markdown source

```gherkin
Given Priya is signed in
When Priya opens the new note editor
Then the rich editor surface is active
When Priya switches the editor surface to "Markdown"
And Priya writes "# Heading" in the markdown source editor
And Priya switches the editor surface to "Rich (Plate)"
Then the rich editor displays the heading "Heading"
```

#### Scenario: Inserting a Mermaid diagram renders a live diagram and serializes as a fenced mermaid block

```gherkin
Given Priya is signed in
When Priya opens the new note editor
And Priya inserts a Mermaid diagram from the editor toolbar
Then the rich editor shows a Mermaid diagram block
When Priya switches the editor surface to "Markdown"
Then the markdown source contains "```mermaid"
```

#### Scenario: Typing a slash opens the block command menu and inserts a table

```gherkin
Given Priya is signed in
When Priya opens the new note editor
And Priya opens the slash command menu and chooses "Table"
Then the rich editor shows a table block
```

#### Scenario: An author saves a note authored in the rich editor and reads it back

```gherkin
Given Priya is signed in
When Priya creates a note titled "Plate Note" with rich body "Hello from Plate" in the browser
Then the note detail shows the title "Plate Note"
And the note detail body contains "Hello from Plate"
```

#### Scenario: The editor offers an inline AI prompt bar ready for provider integration

```gherkin
Given Priya is signed in
When Priya opens the new note editor
And Priya opens the editor AI prompt bar
Then the editor AI prompt bar is shown
```
