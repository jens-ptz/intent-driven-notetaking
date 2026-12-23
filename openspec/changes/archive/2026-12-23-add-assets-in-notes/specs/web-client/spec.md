# web-client

## REMOVED Requirements

### Requirement: Play Media In Note - A Note shows embedded audio and video as players

**Reason**: Its scenario "A visitor reading a published note is told the owner's asset is not available" states the opposite of the new behaviour: readers of a published **Note** now see and hear its **Owner**'s **Assets**.

**Migration**: Replaced by `Show Media In Note`, which turns that one around, adds the case of an **Asset** a **Note** cannot share, and in the deleted-**Asset** scenario deletes the **Asset** before the **Note** embeds it, because an **Asset** in use can no longer be deleted. The other eight scenarios are unchanged.

## ADDED Requirements

### Requirement: Show Media In Note - A Note shows embedded pictures, audio and video to its readers

Wherever a **Note**'s text is shown in full, media written in the image form SHALL appear as a picture, an
audio player, or a video player: by its recorded kind for an **Asset**, by the ending of the address for a
file on another site. A player for another site MUST load nothing before the reader starts it. An **Asset**
the reader may not read, or a deleted one, MUST be replaced by a "Media not available" notice. A note-card
abstract SHALL show audio and video as their label only.

#### Scenario: An owner hears an audio asset in her own note

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When Priya opens her note "Nine"
Then the note shows an audio player labelled "jiu"
And that player plays Priya's asset "clip.mp3"
```

#### Scenario: A video asset is shown as a video player

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "loop.mp4"
And Priya owns a note titled "Loop" embedding her asset "loop.mp4" with the label "demo"
When Priya opens her note "Loop"
Then the note shows a video player labelled "demo"
```

#### Scenario: An image asset is still shown as a picture

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her note "Seneca"
Then the note shows a picture labelled "portrait"
And the note shows no player
```

#### Scenario: Audio and video on another site are recognised by the ending of the address

```gherkin
Given Priya holds an account
And Priya owns a note titled "Lecture" whose text is "![talk](https://media.example/talks/Stoics.MP3?session=4) ![film](https://media.example/film.webm)"
When Priya opens her note "Lecture"
Then the note shows an audio player labelled "talk"
And the note shows a video player labelled "film"
```

#### Scenario: A player for another site loads nothing until the reader starts it

```gherkin
Given Priya holds an account
And Priya owns a note titled "Lecture" whose text is "![talk](https://media.example/talks/stoics.mp3)"
When Priya opens her note "Lecture"
Then the note shows an audio player labelled "talk"
And the browser has requested nothing from "media.example"
```

#### Scenario: A file on another site without a media ending stays a picture

```gherkin
Given Priya holds an account
And Priya owns a note titled "Chart" whose text is "![chart](https://media.example/render?id=7)"
When Priya opens her note "Chart"
Then the note shows a picture labelled "chart"
And the note shows no player
```

#### Scenario: A visitor reading a published note hears the owner's asset

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya owns a published note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When a visitor opens the published note "Nine"
Then the note shows an audio player labelled "jiu"
And that player plays Priya's asset "clip.mp3"
```

#### Scenario: A reader is told that an asset the note cannot share is not available

```gherkin
Given Priya holds an account
And Marek holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Marek owns a published note titled "Borrowed" embedding Priya's asset "clip.mp3" with the label "jiu"
When a visitor opens the published note "Borrowed"
Then the note says the media labelled "jiu" is not available
And the note shows no player
```

#### Scenario: A deleted asset is not available until it is restored

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
And Priya deletes her asset "clip.mp3"
And Priya owns a note titled "Nine" embedding her asset "clip.mp3" with the label "jiu"
When Priya opens her note "Nine"
Then the note says the media labelled "jiu" is not available
When Priya restores her asset "clip.mp3"
And Priya opens her note "Nine"
Then the note shows an audio player labelled "jiu"
```

#### Scenario: The editor preview shows the player

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
When Priya starts a new note and types text embedding her asset "clip.mp3" with the label "jiu"
Then the preview shows an audio player labelled "jiu"
```

#### Scenario: A note card shows embedded audio in an abstract as its label only

```gherkin
Given Priya holds an account
And Priya owns a note titled "Lecture" whose abstract is "![talk](https://media.example/talks/stoics.mp3)"
When Priya opens her note list in the cards view
Then the card for "Lecture" shows the text "talk"
And the card for "Lecture" shows no player
```

### Requirement: Use Assets In Notes - The browser supports embedding, protecting and reviewing Assets

The library SHALL offer "Copy embed code" for each **Asset**, show how many **Notes** use it, mark a
picture carrying a location, and explain a refused deletion by naming the **Notes**. The editor SHALL
explain a refused **Publication Request** by naming the pictures that carry a location. An
**Administrator** reviewing a **Note** SHALL see its media.

#### Scenario: The embed code copied from the library plays in a note

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "clip.mp3"
When Priya opens her asset library from the header
And Priya copies the embed code of "clip.mp3" in the library
And Priya starts a new note and pastes the copied embed code as its text
Then the preview shows an audio player labelled "clip.mp3"
```

#### Scenario: The library shows how many notes use an asset

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her asset library from the header
Then the library shows "portrait.jpg" as used in 1 note
```

#### Scenario: Deleting an asset in use is explained in the library

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
When Priya opens her asset library from the header
And Priya deletes "portrait.jpg" in the library
Then the library explains that "portrait.jpg" is used in "Seneca"
And the library shows "portrait.jpg" as a picture
```

#### Scenario: A picture carrying a location is marked in the library

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "geotagged.jpg"
And Priya's asset library holds the sample file "portrait.jpg"
When Priya opens her asset library from the header
Then the library marks "geotagged.jpg" as carrying a location
And the library does not mark "portrait.jpg" as carrying a location
```

#### Scenario: The editor explains why publication is refused

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "geotagged.jpg"
And Priya owns a note titled "Garden" embedding her asset "geotagged.jpg" with the label "garden"
When Priya requests publication of "Garden" from the editor
Then the editor explains that "geotagged.jpg" carries a location
And the note is shown as private
```

#### Scenario: An administrator sees the media of a note under review

```gherkin
Given Priya holds an account
And Priya's asset library holds the sample file "portrait.jpg"
And Priya owns a note titled "Seneca" embedding her asset "portrait.jpg" with the label "portrait"
And Priya requests publication of that note
When Hans opens "Seneca" from the moderation queue
Then the note shows a picture labelled "portrait"
```
