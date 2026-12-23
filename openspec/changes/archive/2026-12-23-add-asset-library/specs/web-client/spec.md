# web-client

## ADDED Requirements

### Requirement: Manage Asset Library - A Registered User manages their Asset Library in the browser

The Private universe SHALL offer a library screen, reachable from the header, where a **Registered User**
uploads one or several files, sees each **Asset** with name, kind and size, previews or plays it, renames
and deletes it, and restores it from "Recently deleted". A refused file MUST be reported in the page with
the reason. **Assets** MUST be shown only as media elements.

#### Scenario: A signed-in user reaches the library and uploads an image

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "portrait.jpg" to her library
Then the library shows "portrait.jpg" as an "image" with its size
And the library shows "portrait.jpg" as a picture
```

#### Scenario: Audio and video assets can be played from the library

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "clip.mp3" to her library
And Priya adds the sample file "loop.mp4" to her library
Then the library offers a player for "clip.mp3"
And the library offers a player for "loop.mp4"
```

#### Scenario: Several files added at once are each accepted or refused on their own

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample files "portrait.jpg" and "notes.txt" to her library together
Then the library shows "portrait.jpg" as an "image" with its size
And the library reports that "notes.txt" was refused because its file type is not allowed
```

#### Scenario: A file that is too large is refused with its size and the limit

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds a generated "image" file of 1048577 bytes named "huge.jpg" to her library
Then the library reports that "huge.jpg" was refused as larger than the 1 MB limit for images
And the library shows no assets
```

#### Scenario: An unsafe SVG is refused with the reason

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "script-element.svg" to her library
Then the library reports that "script-element.svg" was refused as an unsafe SVG
And the library shows no assets
```

#### Scenario: An owner renames an asset in the library

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "portrait.jpg" to her library
And Priya renames "portrait.jpg" to "Seneca bust" in the library
Then the library shows "Seneca bust" as an "image" with its size
```

#### Scenario: A deleted asset moves to Recently deleted and can be restored

```gherkin
Given Priya holds an account
When Priya opens her asset library from the header
And Priya adds the sample file "portrait.jpg" to her library
And Priya deletes "portrait.jpg" in the library
Then the library shows no assets
When Priya opens Recently deleted in the library
Then Recently deleted shows "portrait.jpg"
When Priya restores "portrait.jpg" in the library
Then the library shows "portrait.jpg" as an "image" with its size
```

#### Scenario: An asset opened directly in the browser runs no script

```gherkin
Given Priya holds an account
And a script-carrying SVG was placed in Priya's asset library bypassing the upload check
When Priya opens that asset directly in the browser
Then no script from the asset runs and it makes no request
```

#### Scenario: The library is reached from the overflow menu on a narrow viewport

```gherkin
Given Priya owns a private note titled "Shopping list"
When Priya opens her note list on a 320 pixel wide viewport
And Priya chooses "Library" from the navigation overflow menu
Then the asset library is shown
And the page does not scroll horizontally
```

#### Scenario: A visitor with no account is sent to sign in

```gherkin
When a visitor with no account navigates to the asset library
Then she is redirected to the sign-in page
```
