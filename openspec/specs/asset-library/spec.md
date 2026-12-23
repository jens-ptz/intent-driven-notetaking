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

### Requirement: Read Asset Library - Its owner lists a library and an unshared Asset exists for nobody else

A **Registered User** SHALL list their own live **Assets** with name, kind, type and size, and fetch an
**Asset**'s bytes, including a requested byte range. Every response carrying **Asset** bytes MUST forbid
script execution and type sniffing. Unless a **Note** shares the **Asset** with them, another user and a
visitor with no **Account** MUST both be told the **Asset** does not exist.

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

#### Scenario: A visitor with no account cannot fetch an unshared asset

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
And a visitor with no account tries to fetch Priya's asset "portrait.jpg"
Then the visitor is told the asset does not exist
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

### Requirement: Share Asset - An Asset is readable by whoever can read a Note that uses it

An **Asset** SHALL be readable by everyone who can read a live **Note** of the **Asset**'s owner whose
text or abstract embeds it: anyone for a published **Note**, collaborators for a shared one, an
**Administrator** for any. A **Note** MUST NOT share another user's **Asset**. Access MUST end as soon as
no such **Note** remains. A reader who is not the owner SHALL learn only the kind and type.

#### Scenario: A visitor fetches an asset used in a published note

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a published note titled "Seneca" embedding her asset "portrait.jpg"
When a visitor with no account fetches Priya's asset "portrait.jpg"
Then the visitor receives exactly the bytes of the sample file "portrait.jpg" as "image/jpeg"
And the response forbids scripts and type sniffing
```

#### Scenario: An asset used only in a private note stays hidden

```gherkin
Given Priya holds an account
And Marek holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Draft" embedding her asset "portrait.jpg"
When Marek tries to fetch Priya's asset "portrait.jpg"
Then Marek is told the asset does not exist
```

#### Scenario: A collaborator fetches an asset used in a note shared with them

```gherkin
Given Marek holds an account
And Priya holds an account
And Marek uploads the sample file "clip.mp3"
And Marek owns a private note titled "Shared essay" embedding his asset "clip.mp3"
And Marek grants Priya collaborator access to "Shared essay"
When Priya fetches Marek's asset "clip.mp3"
Then Priya receives exactly the bytes of the sample file "clip.mp3" as "audio/mpeg"
```

#### Scenario: An administrator fetches an asset used in a note awaiting review

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Seneca" embedding her asset "portrait.jpg"
And Priya requests publication of that note
When Hans fetches Priya's asset "portrait.jpg"
Then Hans receives exactly the bytes of the sample file "portrait.jpg" as "image/jpeg"
```

#### Scenario: Withdrawing the note ends the sharing

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a published note titled "Seneca" embedding her asset "portrait.jpg"
When Priya withdraws that note from publication
And a visitor with no account tries to fetch Priya's asset "portrait.jpg"
Then the visitor is told the asset does not exist
```

#### Scenario: Removing the asset from the note ends the sharing

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Seneca" embedding her asset "portrait.jpg"
And Marek holds an account
And Priya grants Marek collaborator access to "Seneca"
When Priya changes the text of "Seneca" to "No picture any more"
And Marek tries to fetch Priya's asset "portrait.jpg"
Then Marek is told the asset does not exist
```

#### Scenario: Deleting the note ends the sharing

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a published note titled "Seneca" embedding her asset "portrait.jpg"
When Priya deletes her note "Seneca"
And a visitor with no account tries to fetch Priya's asset "portrait.jpg"
Then the visitor is told the asset does not exist
```

#### Scenario: A note does not share another user's asset

```gherkin
Given Priya holds an account
And Marek holds an account
And Priya uploads the sample file "portrait.jpg"
And Marek owns a published note titled "Borrowed" embedding Priya's asset "portrait.jpg"
When a visitor with no account tries to fetch Priya's asset "portrait.jpg"
Then the visitor is told the asset does not exist
```

#### Scenario: Transferring the note ends the sharing of the former owner's asset

```gherkin
Given Priya holds an account
And Marek holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a published note titled "Seneca" embedding her asset "portrait.jpg"
When Priya transfers ownership of "Seneca" to Marek
And a visitor with no account tries to fetch Priya's asset "portrait.jpg"
Then the visitor is told the asset does not exist
```

#### Scenario: A reader learns the kind and type but not the name

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg" under the name "Holiday at home"
And Priya owns a published note titled "Seneca" embedding her asset "Holiday at home"
When a visitor with no account asks for the description of Priya's asset "Holiday at home"
Then the description gives the kind "image" and the type "image/jpeg"
And the description does not contain "Holiday at home"
```

### Requirement: Protect Asset In Use - An Asset that a Note uses cannot be deleted

Deleting an **Asset** that a live **Note** of its owner embeds MUST be refused, and the refusal SHALL name
those **Notes**. The owner's library SHALL report for each **Asset** how many live **Notes** use it. Once
no live **Note** uses the **Asset**, deleting it SHALL succeed as before.

#### Scenario: Deleting an asset in use is refused and names the note

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Seneca" embedding her asset "portrait.jpg"
When Priya tries to delete her asset "portrait.jpg"
Then the deletion is refused because the asset is used in "Seneca"
And her asset library lists "portrait.jpg" as an "image"
```

#### Scenario: The library reports how many notes use an asset

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya uploads the sample file "clip.mp3"
And Priya owns a private note titled "Seneca" embedding her asset "portrait.jpg"
And Priya owns a private note titled "Stoics" embedding her asset "portrait.jpg"
Then her asset library reports "portrait.jpg" as used in 2 notes
And her asset library reports "clip.mp3" as used in 0 notes
```

#### Scenario: An asset can be deleted once no note uses it

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Seneca" embedding her asset "portrait.jpg"
When Priya changes the text of "Seneca" to "No picture any more"
And Priya deletes her asset "portrait.jpg"
Then her recently deleted assets list "portrait.jpg"
```

#### Scenario: A deleted note does not keep an asset in use

```gherkin
Given Priya holds an account
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Seneca" embedding her asset "portrait.jpg"
When Priya deletes her note "Seneca"
And Priya deletes her asset "portrait.jpg"
Then her recently deleted assets list "portrait.jpg"
```

### Requirement: Mark Location - A picture carrying a location is marked on upload

On upload the library SHALL determine whether a JPEG, PNG or WebP picture carries an embedded location and
record it on the **Asset**, visible to the owner. The stored bytes MUST stay exactly the uploaded bytes.
A picture without a location, and every audio or video file, MUST NOT be marked.

#### Scenario: A picture with an embedded location is marked and stored unchanged

```gherkin
Given Priya holds an account
When Priya uploads the sample file "geotagged.jpg"
Then her asset library marks "geotagged.jpg" as carrying a location
And fetching "geotagged.jpg" returns exactly the bytes of the sample file "geotagged.jpg" as "image/jpeg"
```

#### Scenario: A picture without a location is not marked

```gherkin
Given Priya holds an account
When Priya uploads the sample file "portrait.jpg"
Then her asset library does not mark "portrait.jpg" as carrying a location
```

#### Scenario: Audio is never marked

```gherkin
Given Priya holds an account
When Priya uploads the sample file "clip.mp3"
Then her asset library does not mark "clip.mp3" as carrying a location
```
