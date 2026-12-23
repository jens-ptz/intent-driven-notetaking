# video-previews Specification

## Purpose

How the platform obtains a **Video Preview**, the title and thumbnail of a YouTube video: fetched once
from YouTube when a signed-in **Registered User**'s editor asks, stored per video, and read by anyone from
the platform without contacting YouTube.

## Requirements

### Requirement: Fetch Video Preview - A signed-in user's request fetches a YouTube video's title and thumbnail once

When a signed-in **Registered User** asks for the **Video Preview** of a YouTube video, the platform SHALL
fetch the video's title and thumbnail from YouTube, store them, and answer with the title. A stored
**Video Preview** MUST be answered without asking YouTube again. An identifier that is not a YouTube video
id MUST be refused without asking YouTube. A visitor with no **Account** MUST NOT cause a fetch.

#### Scenario: A signed-in user obtains the title and the platform stores the thumbnail

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When Priya asks for the preview of the YouTube video "dQw4w9WgXcQ"
Then the preview gives the title "Stoic Ethics in Ten Minutes"
And the platform serves a JPEG thumbnail for the YouTube video "dQw4w9WgXcQ"
```

#### Scenario: A stored preview is answered without asking YouTube again

```gherkin
Given Priya holds an account
And Marek holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When Priya asks for the preview of the YouTube video "dQw4w9WgXcQ"
And Marek asks for the preview of the YouTube video "dQw4w9WgXcQ"
Then the preview gives the title "Stoic Ethics in Ten Minutes"
And YouTube was asked about the video "dQw4w9WgXcQ" 1 time
```

#### Scenario: A video YouTube does not know has no preview

```gherkin
Given Priya holds an account
When Priya asks for the preview of the YouTube video "AAAAAAAAAAA"
Then Priya is told the video has no preview
```

#### Scenario: Something that is not a video id is refused without asking YouTube

```gherkin
Given Priya holds an account
When Priya asks for the preview of the YouTube video "too.short"
Then the request is refused as invalid
And YouTube was asked nothing
```

#### Scenario: A visitor cannot make the platform fetch

```gherkin
Given YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When a visitor with no account asks for the preview of the YouTube video "dQw4w9WgXcQ"
Then the visitor is told to sign in
And YouTube was asked nothing
```

#### Scenario: A thumbnail that is not a picture is not stored but the title is kept

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes" with a thumbnail that is not a picture
When Priya asks for the preview of the YouTube video "dQw4w9WgXcQ"
Then the preview gives the title "Stoic Ethics in Ten Minutes"
And the platform serves no thumbnail for the YouTube video "dQw4w9WgXcQ"
```

### Requirement: Read Video Preview - Anyone reads a stored Video Preview from the platform

Anyone, with or without an **Account**, SHALL read the title and the thumbnail of a stored **Video
Preview** from the platform. Reading MUST NOT ask YouTube anything. A video without a stored **Video
Preview** MUST be answered as not found. The thumbnail MUST be served as a picture that browsers do not
reinterpret.

#### Scenario: A visitor reads a stored preview

```gherkin
Given Priya holds an account
And YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
And Priya asks for the preview of the YouTube video "dQw4w9WgXcQ"
When a visitor with no account reads the preview of the YouTube video "dQw4w9WgXcQ"
Then the preview gives the title "Stoic Ethics in Ten Minutes"
And the platform serves a JPEG thumbnail for the YouTube video "dQw4w9WgXcQ"
And YouTube was asked about the video "dQw4w9WgXcQ" 1 time
```

#### Scenario: Reading a preview that was never fetched finds nothing and asks nobody

```gherkin
Given YouTube knows the video "dQw4w9WgXcQ" titled "Stoic Ethics in Ten Minutes"
When a visitor with no account reads the preview of the YouTube video "dQw4w9WgXcQ"
Then the visitor is told the preview does not exist
And YouTube was asked nothing
```
