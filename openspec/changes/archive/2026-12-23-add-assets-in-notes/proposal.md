## Why

An **Owner** can now embed pictures, audio and video from their **Asset Library** in a **Note**, but only the owner can load them. Everyone else, a visitor reading a published **Note**, a collaborator on a shared **Note**, an **Administrator** reviewing a **Publication Request**, sees "Media not available". A published **Note** with media is therefore incomplete for every reader but its author, and an **Administrator** approves **Notes** without seeing what they contain.

This is the second of the two changes planned with the **Asset Library**: it makes an **Asset** as visible as the **Notes** that use it, and adds the safeguards that become necessary once a file can be public.

## What Changes

**An Asset is as visible as the Notes that use it**

- An **Asset** embedded in a **Note** can be loaded by everyone who can read that **Note**: anyone at all for a published **Note**, collaborators for a shared **Note**, an **Administrator** for any **Note** they can review. Nothing is configured per **Asset**; visibility follows the **Notes**.
- When the last **Note** that makes an **Asset** readable to someone is withdrawn, unshared, edited to no longer embed it, or deleted, that reader loses the **Asset** again, immediately.
- A **Note** can only make its own **Owner**'s **Assets** readable. Writing the address of someone else's **Asset** into a **Note** shares nothing; readers see "Media not available". **BREAKING** for nobody: today such an address shows the notice to everyone as well.
- A reader who is not the owner learns the kind and type of the file and receives its bytes, nothing more: not its name, not the owner's library.
- An **Asset** nobody may read keeps answering "does not exist", now also to a visitor with no **Account** (today such a visitor is told to sign in).

**An Asset in use cannot be deleted**

- Deleting an **Asset** that a live **Note** of its owner embeds is refused, and the refusal names the **Notes**. The owner removes it from those **Notes** first.
- The library shows for each **Asset** how many **Notes** use it.

**Pictures that carry a location stay private**

- On upload the library checks whether a picture carries a location (GPS data embedded by a camera or phone) and marks it. Nothing is removed or altered; the stored file stays exactly what was uploaded.
- A **Note** that embeds a marked picture cannot be submitted for publication. The refusal names the pictures. A pending or published **Note** cannot be saved with such a picture either.
- Private and shared use of such pictures is unrestricted.

**Getting an Asset into a Note**

- The library offers "Copy embed code" for each **Asset**: the image form with the **Asset**'s name as label, ready to paste into a **Note**.

**Decisions taken with the requester**

- Derived visibility, as visible as the **Notes** that use it, rather than a setting per **Asset** (decided when the library was planned).
- A **Note** shares only its **Owner**'s **Assets** (decided when the library was planned).
- Pictures carrying a location are marked and block publication; they are neither refused at upload nor altered.
- The six example **Note Templates** (self-hosted and linked, for the Image, Audio and Video **Note Types**) are entered in the requester's development database after apply, using files from the requester's own library and stable public files. They are not part of the seed data.

**Assumptions recorded**

- "Uses" means the **Note**'s text or abstract contains the image form with the **Asset**'s address. Which **Assets** a **Note** uses is worked out each time the **Note** is saved; **Notes** that exist when this change is deployed are worked out once.
- A deleted **Note** uses nothing. A **Note** whose **Owner** is banned or deleted shares nothing with the public, exactly as it is absent from the **Public Feed**.
- When ownership of a **Note** is transferred, the former owner's **Assets** stop being shared through it: the new **Owner** and the readers see "Media not available" until the new **Owner** replaces the media. Moving **Assets** along with a **Note** is not offered.
- A collaborator who may edit a shared **Note** can embed the **Owner**'s **Assets** that are already in the text, not their own.
- Location detection covers JPEG, PNG and WebP pictures, in the two common places cameras write it (EXIF and XMP). Audio, video, GIF and SVG are not checked. Pictures already in a library are checked once when this change is deployed.
- An **Asset** in "Recently deleted" is never shared; since deletion is refused while a **Note** uses it, this arises only when an **Account** is deleted.
- Shared **Asset** responses keep the headers that forbid scripts and type sniffing, and are revalidated on every request, so a withdrawal takes effect at once.

**Not in this change**

- A media picker, pasting, or dragging a file into the editor.
- Thumbnails or resizing; a main **Asset** for the Image, Audio and Video **Note Types**.
- Removing location data for the user, or checking audio and video for it.
- Example **Note Templates** as seed data for every installation.
- Moving **Assets** between libraries, also on ownership transfer.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `asset-library`:
  - `Read Asset Library` (removed and added again with a new intent sentence): its owner lists an **Asset Library**; an **Asset** nobody else may read answers "does not exist" to everyone, including a visitor with no **Account**.
  - `Share Asset` (added): an **Asset** is readable by whoever can read a live **Note** of its owner that embeds it, with only kind, type and bytes disclosed.
  - `Protect Asset In Use` (added): deleting an **Asset** that a live **Note** uses is refused, naming the **Notes**; the library reports how many **Notes** use each **Asset**.
  - `Mark Location` (added): a picture carrying a location is marked on upload.
- `note-publication`:
  - `Guard Location` (added): a **Note** embedding a picture marked as carrying a location cannot be submitted for publication, nor saved while pending or published.
- `web-client`:
  - `Play Media In Note` (removed) and `Show Media In Note` (added in its place): a visitor reading a published **Note** sees and hears the owner's **Assets**; the notice remains for **Assets** the reader may not read.
  - `Use Assets In Notes` (added): the library offers "Copy embed code", shows how many **Notes** use an **Asset**, explains a refused deletion, and marks pictures carrying a location; the editor explains a refused **Publication Request**; an **Administrator** sees the media of a **Note** under review.

## Impact

- **Database**: a new table recording which **Notes** use which **Assets**, a new column marking pictures that carry a location, and a one-off fill of both for existing data (one migration plus a start-up step).
- **API** (`apps/api`): the two **Asset** read endpoints accept readers without a session and decide access from the **Notes**; saving, deleting and transferring a **Note** maintain the usage records; deleting an **Asset** checks them; upload detects a location; requesting publication and saving a pending or published **Note** check the mark. The session guard gains a mode in which a session is used when present but not required.
- **Shared** (`packages/shared`): the reduced description readers receive, the usage count and location mark on the owner's view, and error codes for the two new refusals.
- **Web client** (`apps/web`): library additions (copy embed code, usage count, location mark, deletion refusal), the publication refusal in the editor, and the media lookup renewing a session once before giving up.
- **Acceptance Suite** (`acceptance-tests`): new API and browser scenarios, a sample picture carrying a location, and the changed expectation for a visitor reading a published **Note**.
- **Security**: for the first time **Asset** bytes are served to readers with no **Account**. Access is decided per request from the **Notes**; the response headers and the SVG rules of the library keep applying.
- **Decisions recorded**: deriving read access to an **Asset** from the **Notes** that use it, kept in a usage table, is proposed as ADR-0013. The optional-session mode stays within ADR-0003.
- **Docs and glossary**: the new table and column in `docs/erd.svg`; the definitions of **Asset** and **Asset Library** in `glossary/business.md` lose "visible only to that user".
- **After apply**: six example **Note Templates** in the requester's development database. The requester uploads one short video beforehand; the two existing templates "Simple Image" and "Simple Audio" are renamed to fit the set.
