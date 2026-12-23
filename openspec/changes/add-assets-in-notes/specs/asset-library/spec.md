# asset-library

## REMOVED Requirements

### Requirement: Read Asset Library - Only its owner lists and fetches an Asset

**Reason**: "Only its owner ... fetches" no longer holds once a **Note** can share an **Asset**, and a visitor with no **Account** is now told an unshared **Asset** does not exist instead of being told to sign in.

**Migration**: Replaced by a requirement with the same group term and a new intent sentence, which keeps the other four scenarios unchanged, and by `Share Asset`.

## ADDED Requirements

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
