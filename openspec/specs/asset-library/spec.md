# asset-library Specification

## Purpose

How a **Registered User** keeps a personal **Asset Library** of images, audio and video: which files are
accepted, how an SVG is checked, who may read an **Asset**, and how a deleted **Asset** is restored or
finally loses its bytes.

## Requirements

### Requirement: Upload Asset - A Registered User adds a media file to their Asset Library

A signed-in **Registered User** SHALL upload image (max `1 MB`), audio (max `2 MB`) and video (max `5 MB`)
files, stored byte-for-byte (`1 MB` = 1,048,576 bytes, limits inclusive). Kind and type MUST come from the
content, never the name. An oversized file, another type, or an upload taking the user's live **Assets**
past `500 MB` MUST be refused. A file the user already holds SHALL return the existing **Asset**.

#### Scenario: An image, an audio file and a video are accepted with their kind

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya uploads the sample file "clip.mp3"
And Priya uploads the sample file "loop.mp4"
Then her asset library lists "portrait.jpg" as an "image"
And her asset library lists "clip.mp3" as an "audio"
And her asset library lists "loop.mp4" as a "video"
```

#### Scenario: The kind comes from the content, not from the file name

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg" under the name "song.mp3"
Then her asset library lists "song.mp3" as an "image"
```

#### Scenario: The stored bytes are exactly the uploaded bytes

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
Then fetching "portrait.jpg" returns exactly the bytes of the sample file "portrait.jpg" as "image/jpeg"
```

#### Scenario: A file that is not an accepted media type is refused

```gherkin
Given Priya holds an account
When Priya tries to upload the sample file "notes.txt"
Then the upload is refused because the file type is not allowed
And her asset library is empty
```

#### Scenario: A file over the limit for its kind is refused and a file at the limit is accepted

```gherkin
Given Priya holds an account
When Priya tries to upload a generated "image" file of 1048577 bytes
Then the upload is refused as too large for the limit of 1048576 bytes
When Priya tries to upload a generated "audio" file of 2097153 bytes
Then the upload is refused as too large for the limit of 2097152 bytes
When Priya tries to upload a generated "video" file of 5242881 bytes
Then the upload is refused as too large for the limit of 5242880 bytes
When Priya uploads a generated "image" file of 1048576 bytes
Then her asset library holds 1 asset
```

#### Scenario: Uploading the same file again returns the existing asset

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya uploads the sample file "portrait.jpg" under the name "copy.jpg"
Then her asset library holds 1 asset
And her asset library lists "portrait.jpg" as an "image"
```

#### Scenario: Two users may each hold the same file

```gherkin
Given Priya holds an account
And Marek holds an account
When Priya uploads the sample file "portrait.jpg"
And Marek uploads the sample file "portrait.jpg"
Then Priya's asset library holds 1 asset
And Marek's asset library holds 1 asset
```

#### Scenario: An upload that would exceed the library total is refused

```gherkin
Given Priya's asset library already holds 524287000 bytes
When Priya tries to upload the sample file "portrait.jpg"
Then the upload is refused because her asset library is full
```

#### Scenario: A visitor with no account cannot upload

```gherkin
When a visitor with no account tries to upload the sample file "portrait.jpg"
Then the visitor is told to sign in
```

### Requirement: Validate SVG - An SVG is accepted only as a plain drawing

An SVG upload SHALL be accepted as an image when it contains only allow-listed drawing elements and
attributes. It MUST be refused, never cleaned, when it contains a script, an event attribute, a
script-carrying link, embedded HTML, a reference to another server, or an XML entity definition, and the
refusal SHALL say which.

#### Scenario: A plain SVG drawing is accepted as an image

```gherkin
Given Priya holds an account
When Priya uploads the sample file "drawing.svg"
Then her asset library lists "drawing.svg" as an "image"
And fetching "drawing.svg" returns exactly the bytes of the sample file "drawing.svg" as "image/svg+xml"
```

#### Scenario: An SVG carrying active content is refused

```gherkin
Given Priya holds an account
When Priya tries to upload the sample file "script-element.svg"
Then the upload is refused as an unsafe SVG because of "script"
When Priya tries to upload the sample file "event-attribute.svg"
Then the upload is refused as an unsafe SVG because of "event attribute"
When Priya tries to upload the sample file "javascript-link.svg"
Then the upload is refused as an unsafe SVG because of "link"
And her asset library is empty
```

#### Scenario: An SVG embedding HTML or reaching another server is refused

```gherkin
Given Priya holds an account
When Priya tries to upload the sample file "foreign-object.svg"
Then the upload is refused as an unsafe SVG because of "foreignObject"
When Priya tries to upload the sample file "external-image.svg"
Then the upload is refused as an unsafe SVG because of "external reference"
When Priya tries to upload the sample file "style-import.svg"
Then the upload is refused as an unsafe SVG because of "external reference"
```

#### Scenario: An SVG declaring XML entities is refused

```gherkin
Given Priya holds an account
When Priya tries to upload the sample file "entity-bomb.svg"
Then the upload is refused as an unsafe SVG because of "entity"
```

### Requirement: Read Asset Library - Only its owner lists and fetches an Asset

A **Registered User** SHALL list their own live **Assets** with name, kind, type and size, and fetch an
**Asset**'s bytes, including a requested byte range. Every response carrying **Asset** bytes MUST forbid
script execution and type sniffing. Another user MUST be told the **Asset** does not exist; an anonymous
visitor MUST be refused.

#### Scenario: A user sees only their own assets

```gherkin
Given Priya holds an account
And Marek holds an account
When Priya uploads the sample file "portrait.jpg"
And Marek uploads the sample file "clip.mp3"
Then Priya's asset library holds 1 asset
And her asset library lists "portrait.jpg" as an "image"
```

#### Scenario: Another user cannot fetch an asset and learns nothing about it

```gherkin
Given Priya holds an account
And Marek holds an account
When Priya uploads the sample file "portrait.jpg"
And Marek tries to fetch Priya's asset "portrait.jpg"
Then Marek is told the asset does not exist
```

#### Scenario: A visitor with no account cannot fetch an asset

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And a visitor with no account tries to fetch Priya's asset "portrait.jpg"
Then the visitor is told to sign in
```

#### Scenario: A byte range of an audio asset can be fetched

```gherkin
Given Priya holds an account
When Priya uploads the sample file "clip.mp3"
And Priya fetches bytes 100 to 199 of "clip.mp3"
Then she receives 100 bytes as partial content matching the sample file "clip.mp3"
```

#### Scenario: Asset responses forbid scripts and type sniffing

```gherkin
Given Priya holds an account
When Priya uploads the sample file "drawing.svg"
Then fetching "drawing.svg" answers with headers that forbid scripts and type sniffing
```

### Requirement: Rename Asset - The owner changes an Asset's name and nothing else

The owner SHALL rename an **Asset** to a name of 1–120 characters after trimming. The **Asset**'s bytes,
kind and type MUST NOT change. Another user MUST be told the **Asset** does not exist.

#### Scenario: An owner renames an asset and its content is untouched

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya renames her asset "portrait.jpg" to "Seneca bust"
Then her asset library lists "Seneca bust" as an "image"
And fetching "Seneca bust" returns exactly the bytes of the sample file "portrait.jpg" as "image/jpeg"
```

#### Scenario: An empty name is refused

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya tries to rename her asset "portrait.jpg" to "   "
Then the rename is refused as invalid
```

#### Scenario: Another user cannot rename an asset

```gherkin
Given Priya holds an account
And Marek holds an account
When Priya uploads the sample file "portrait.jpg"
And Marek tries to rename Priya's asset "portrait.jpg" to "Mine"
Then Marek is told the asset does not exist
```

### Requirement: Remove Asset - A deleted Asset can be restored for 15 days, then its bytes are removed

Deleting an **Asset** SHALL move it out of the library into the owner's recently deleted list, from which
the owner SHALL restore it for 15 days. Uploading the same file again within that time SHALL restore it.
After 15 days it MUST NOT be restorable or listed, and the clean-up MUST remove its bytes while keeping
its record.

#### Scenario: A deleted asset leaves the library and can be restored

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya deletes her asset "portrait.jpg"
Then her asset library is empty
And her recently deleted assets list "portrait.jpg"
When Priya restores her asset "portrait.jpg"
Then her asset library lists "portrait.jpg" as an "image"
And her recently deleted assets are empty
```

#### Scenario: Uploading a recently deleted file again restores it

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya deletes her asset "portrait.jpg"
And Priya uploads the sample file "portrait.jpg"
Then her asset library holds 1 asset
And her recently deleted assets are empty
```

#### Scenario: After 15 days a deleted asset can no longer be restored

```gherkin
Given Priya holds an account
And Priya uploaded the sample file "portrait.jpg" and deleted it 16 days ago
Then her recently deleted assets are empty
When Priya tries to restore her asset "portrait.jpg"
Then the restore is refused because the asset is gone for good
```

#### Scenario: The clean-up removes the bytes of assets deleted more than 15 days ago and keeps the rest

```gherkin
Given Priya holds an account
And Priya uploaded the sample file "portrait.jpg" and deleted it 16 days ago
And Priya uploaded the sample file "clip.mp3" and deleted it 14 days ago
When the asset clean-up runs
Then the bytes of Priya's asset "portrait.jpg" are removed and its record remains
And the bytes of Priya's asset "clip.mp3" are still stored
```

#### Scenario: Uploading a file again after its bytes were removed creates a new asset

```gherkin
Given Priya holds an account
And Priya uploaded the sample file "portrait.jpg" and deleted it 16 days ago
When the asset clean-up runs
And Priya uploads the sample file "portrait.jpg"
Then her asset library holds 1 asset
```

#### Scenario: Another user cannot delete an asset

```gherkin
Given Priya holds an account
And Marek holds an account
When Priya uploads the sample file "portrait.jpg"
And Marek tries to delete Priya's asset "portrait.jpg"
Then Marek is told the asset does not exist
And Priya's asset library holds 1 asset
```

#### Scenario: Deleting an account deletes its assets

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And Priya deletes her account
Then no live asset of Priya remains
```
