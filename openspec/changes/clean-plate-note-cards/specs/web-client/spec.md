# web-client

## ADDED Requirements

### Requirement: Clean Card Snippet - Note cards strip Plate.js HTML, table, and diagram artifacts into readable text

When a **Note** has no explicit abstract, its card snippet on the **Public Feed** and private **Note**
listings SHALL show clean plain text free of Markdown and Plate.js HTML/MDX markup. It SHALL unwrap layout,
table, list, and inline tags while preserving readable inner text; remove media/file/input tags, GFM table
pipes and separators, task checkboxes, HTML comments, and zero-width spaces; omit ```` ```mermaid ```` and
`<script>`/`<style>` blocks; keep normal code block text; and strip paired `$`/`$$` math delimiters.

#### Scenario: A card unwraps column layouts and inline HTML marks while keeping readable text

```gherkin
Given Priya holds an account
And Priya owns a note titled "Layout Note" whose body is:
  """
  ## Overview

  <column_group>
  <column width="50%">
  Left <u>underlined</u> point
  </column>
  <column width="50%">
  Right <mark>highlighted</mark> point
  </column>
  </column_group>
  """
When Priya opens her note list
Then the card for "Layout Note" shows the snippet "Overview Left underlined point Right highlighted point"
```

#### Scenario: A card strips GFM table syntax and HTML cell lists while keeping cell text

```gherkin
Given Priya holds an account
And Priya owns a note titled "Comparison Table" whose body is:
  """
  | Thinker | Key Idea |
  | --- | --- |
  | Kant | <ul><li><input type="checkbox" checked disabled /> Duty</li><li>Autonomy</li></ul> |
  | Mill | Utility<br/>Happiness |
  """
When Priya opens her note list
Then the card for "Comparison Table" shows the snippet "Thinker Key Idea Kant Duty Autonomy Mill Utility Happiness"
```

#### Scenario: A card omits Mermaid diagram syntax and unwraps LaTeX formula delimiters

```gherkin
Given Priya holds an account
And Priya owns a note titled "Logic & Math" whose body is:
  """
  Budget is $100 and energy follows $E = mc^2$.

  ```mermaid
  graph TD
    A[Premise] --> B[Conclusion]
  ```

  $$
  a^2 + b^2 = c^2
  $$
  """
When Priya opens her note list
Then the card for "Logic & Math" shows the snippet "Budget is $100 and energy follows E = mc^2. a^2 + b^2 = c^2"
```

#### Scenario: A card removes Plate media tags and scripts from its snippet

```gherkin
Given Priya holds an account
And Priya owns a note titled "Media Summary" whose body is:
  """
  Intro paragraph.

  <video src="/api/v1/assets/00000000-0000-4000-8000-000000000001/content" />

  <audio src="/api/v1/assets/00000000-0000-4000-8000-000000000002/content" />

  <script>alert('xss')</script>

  Closing line.
  """
When Priya opens her note list
Then the card for "Media Summary" shows the snippet "Intro paragraph. Closing line."
```

## MODIFIED Requirements

### Requirement: Preview Card Picture - A note card shows the Note's first picture or video still

A note card SHALL show, under the title and at most 100 pixels tall, the first embedded picture, video
**Asset** still, or stored YouTube thumbnail in document order—recognizing both Markdown `![label](url)` and
Plate.js `<img src>`, `<video src>`, `<audio src>`, and `<media_embed src>` tags without contacting outside
video hosts. Audio and unreadable media MUST be skipped in Cards view. In List view the title SHALL keep full
width and the medium SHALL fill a left square with text beside it, showing audio as a symbol.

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

#### Scenario: A card shows a still of a video asset embedded with a Plate video tag

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "still.webm"
And Priya owns a note titled "Plate Loop" embedding her asset "still.webm" with a Plate "video" tag
When Priya opens her note list in the cards view
Then the card for "Plate Loop" shows a video still no taller than 100 pixels
```

#### Scenario: In the List view an audio asset embedded with a Plate audio tag shows an audio symbol

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Plate Audio" embedding her asset "clip.mp3" with a Plate "audio" tag
When Priya opens her note list
Then the card for "Plate Audio" shows its medium in a square at the left
And the square of the card for "Plate Audio" shows an audio symbol
```

#### Scenario: A card shows the stored thumbnail of a YouTube video embedded with a Plate media tag

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And Priya owns a note titled "Plate Talk" whose text is "<media_embed src=\"https://youtu.be/dQw4w9WgXcQ\" />"
When Priya opens her note list in the cards view
Then the card for "Plate Talk" shows a YouTube thumbnail no taller than 100 pixels
And the browser has requested nothing from YouTube
```
