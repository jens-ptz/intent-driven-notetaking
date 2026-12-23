# web-client

## ADDED Requirements

### Requirement: Embed YouTube Video - A Note plays a YouTube video only after the reader asks

Wherever a **Note**'s text is shown in full, the image form with the address of a YouTube video SHALL show
a placeholder with the label, a play control, and a link to the video on YouTube. Nothing MUST be requested
from YouTube before the reader uses the play control; then YouTube's privacy-enhanced player SHALL replace
the placeholder and keep a start time given in the address. A short SHALL be shown upright. A note-card
abstract SHALL show the label only.

#### Scenario: A YouTube address shows a placeholder and contacts nobody

```gherkin
Given Priya holds an account
And Priya owns a note titled "Clip" whose text is "![Red Bull](https://youtube.com/shorts/ClIFfe7mKlQ?si=p1Q7iNH6Ft3WxfhA)"
When Priya opens her note "Clip"
Then the note shows a YouTube placeholder labelled "Red Bull"
And the placeholder links to "https://www.youtube.com/shorts/ClIFfe7mKlQ"
And the note shows no picture labelled "Red Bull"
And the browser has requested nothing from YouTube
```

#### Scenario: Pressing play loads the privacy-enhanced player

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose text is "![Stoics](https://www.youtube.com/watch?v=dQw4w9WgXcQ)"
When Priya opens her note "Talk"
And Priya plays the YouTube video labelled "Stoics"
Then the note shows a YouTube player for the video "dQw4w9WgXcQ" labelled "Stoics"
And that player is loaded from "www.youtube-nocookie.com"
```

#### Scenario: The usual forms of a YouTube address are recognised

```gherkin
Given Priya holds an account
And Priya owns a note titled "Forms" whose text is "![a](https://youtu.be/dQw4w9WgXcQ) ![b](https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1) ![c](https://www.youtube.com/embed/dQw4w9WgXcQ)"
When Priya opens her note "Forms"
Then the note shows a YouTube placeholder labelled "a"
And the note shows a YouTube placeholder labelled "b"
And the note shows a YouTube placeholder labelled "c"
```

#### Scenario: A short is upright and other videos are landscape

```gherkin
Given Priya holds an account
And Priya owns a note titled "Shapes" whose text is "![short](https://youtube.com/shorts/ClIFfe7mKlQ) ![wide](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note "Shapes"
Then the YouTube placeholder labelled "short" is taller than wide
And the YouTube placeholder labelled "wide" is wider than tall
```

#### Scenario: A start time in the address is kept

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ?t=90)"
When Priya opens her note "Talk"
And Priya plays the YouTube video labelled "Stoics"
Then the YouTube player labelled "Stoics" starts at second 90
```

#### Scenario: A YouTube address that names no video stays as it was

```gherkin
Given Priya holds an account
And Priya owns a note titled "Channel" whose text is "![channel](https://www.youtube.com/@somechannel)"
When Priya opens her note "Channel"
Then the note shows a picture labelled "channel"
And the note shows no YouTube placeholder
```

#### Scenario: The editor preview shows the placeholder

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya types "![Stoics](https://youtu.be/dQw4w9WgXcQ)" into the editor
Then the preview shows a YouTube placeholder labelled "Stoics"
```

#### Scenario: A note card shows a YouTube video in an abstract as its label only

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose abstract is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note list in the cards view
Then the card for "Talk" shows the text "Stoics"
And the card for "Talk" shows no YouTube placeholder
```

### Requirement: Preview YouTube Video - The editor fetches a title and thumbnail and the placeholder shows them

While a **Note** is edited, the editor SHALL obtain a **Video Preview** for each YouTube video in its text
and, when the label of that image form is empty, fill in the video's title; a label the author wrote MUST
NOT be changed. The placeholder SHALL show the stored thumbnail, loaded from the platform and not from
YouTube, in place of its text. Without a **Video Preview** the placeholder SHALL keep its text.

#### Scenario: The editor fills an empty label with the video's title

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When Priya opens the new note editor
And Priya types "![](https://youtu.be/dQw4w9WgXcQ)" into the editor
Then the editor text becomes "![Stoic Ethics in Ten Minutes](https://youtu.be/dQw4w9WgXcQ)"
```

#### Scenario: A label the author wrote is kept

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When Priya opens the new note editor
And Priya types "![My favourite talk](https://youtu.be/dQw4w9WgXcQ)" into the editor
Then the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And the editor text is still "![My favourite talk](https://youtu.be/dQw4w9WgXcQ)"
```

#### Scenario: The placeholder shows the stored thumbnail without contacting YouTube

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And the platform holds a preview of the YouTube video "dQw4w9WgXcQ"
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note "Talk"
Then the YouTube placeholder labelled "Stoics" shows a thumbnail served by the platform
And the YouTube placeholder labelled "Stoics" shows no text about loading from YouTube
And the browser has requested nothing from YouTube
```

#### Scenario: Without a preview the placeholder keeps its text

```gherkin
Given Priya holds an account
And Priya owns a note titled "Talk" whose text is "![Stoics](https://youtu.be/dQw4w9WgXcQ)"
When Priya opens her note "Talk"
Then the note shows a YouTube placeholder labelled "Stoics"
And the YouTube placeholder labelled "Stoics" says that playing loads the video from YouTube
And the YouTube placeholder labelled "Stoics" shows no thumbnail
```

#### Scenario: A video YouTube does not know gets no title

```gherkin
Given Priya holds an account
When Priya opens the new note editor
And Priya types "![](https://youtu.be/AAAAAAAAAAA)" into the editor
Then the editor has asked for a preview of the YouTube video "AAAAAAAAAAA"
And the editor text is still "![](https://youtu.be/AAAAAAAAAAA)"
```
