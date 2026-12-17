## Why

The **Public Feed** is one flat list. A visitor reading a published **Note** sees who owns it and which
**Tags** it carries, but neither is a link, so there is no way to get from one **Note** to the other
**Notes** by the same **Owner** or under the same **Tag**. With 111 published **Notes** from several
**Owners** on the development platform, the feed has stopped being browsable. The API can already filter
the feed by **Tag**, but no screen uses it, and it cannot filter by **Owner** at all.

## What Changes

**Three new public pages**, all readable by a visitor holding no **Account**, all listing only what the
**Public Feed** would list (published, not soft-deleted, **Owner** neither banned nor deleted):

- **Owner Page** - one per **Owner** who has at least one **Note** on the **Public Feed**. It shows the
  **Owner**'s user name and lists all of their **Notes** that are on the **Public Feed**. It shows nothing
  else about the **Account**: no first name, last name, email or roles. It is addressed by user name.
- **Tag Page** - one per **Tag**. It shows the **Tag**'s name and lists every **Note** on the **Public
  Feed** that carries it.
- **Tag Index** - the list of every **Tag** carried by at least one **Note** on the **Public Feed**, each
  entry linking to its **Tag Page**.

**Links on every published Note.** Wherever a published **Note** is shown to the public - a **Public
Feed** entry, the **Note**'s own page, and the entries of an **Owner Page** or **Tag Page** - the
**Owner**'s user name links to the **Owner Page**. On the **Note**'s own page each **Tag** links to its
**Tag Page**.

**Nothing private leaks through the new pages.**

- An **Owner** with no **Note** on the **Public Feed** has no **Owner Page**. Asking for one gives the
  same "not found" answer as asking for a user name nobody holds, so the pages cannot be used to
  discover which user names are registered, banned or deleted.
- A **Tag** carried only by private or pending **Notes**, or by no **Note**, is absent from the **Tag
  Index**, and its **Tag Page** gives the same empty answer as a name no **Tag** matches. This keeps
  the existing rule that an unknown tag filter returns an empty result rather than an error.
- The **Owner Page** is the same for every viewer. An **Owner** looking at their own **Owner Page** sees
  only their published **Notes**; their private and pending ones stay in their own note list.

**The existing Tags screen is replaced by the Tag Index.** An unspecified screen was added to the
working tree before this change: it lists every **Tag** on the platform, including those used only on
private **Notes**, to any **Registered User**. **BREAKING** for that screen and its endpoint (never
specified, never committed): the list becomes public and shrinks to **Tags** with a published **Note**.

**Three new business terms** - **Owner Page**, **Tag Page** and **Tag Index** - are added to
`glossary/business.md` during apply, because the glossary lives in the **Code Zone**. The request used
"article" and "user"; this change uses the existing terms **Note** and **Owner**.

**Not in this change**

- Filtering or searching inside a page, and combining an **Owner** with a **Tag**.
- Counts of **Notes** per **Tag** or per **Owner**.
- Any change to who may read, write or publish a **Note**, or to the moderation rules.
- Paging controls. The new pages show their whole list, as the existing list screens do.

## Capabilities

### New Capabilities

None. The new pages are further views of the **Public Feed**, so their rules belong with the
capabilities that already own the feed, the **Tags** and the browser.

### Modified Capabilities

- `note-publication`: adds the rule for listing one **Owner**'s **Notes** on the **Public Feed** without
  an **Account**, including which **Owners** have an **Owner Page** and what it reveals about them.
- `note-tagging`: adds the **Tag Index** - which **Tags** are publicly listed and which are not. The
  per-**Tag** listing itself is the existing "Note lists can be filtered by Tag" requirement and is not
  changed.
- `web-client`: adds the browser behaviour of the **Owner Page**, **Tag Page** and **Tag Index**, and the
  **Owner** and **Tag** links on every publicly shown **Note**.

All three are additions of new requirements. No existing requirement is modified, removed or renamed,
so this change does not collide with the heading renames proposed in `add-requirement-group-terms`.
Whichever of the two is applied second adopts the other's heading convention for its new requirements.

## Impact

- **API** (`apps/api`): one new public read for an **Owner**'s published **Notes** by user name; the
  tag list endpoint becomes public and restricted to **Tags** with a published **Note**. The feed's
  existing tag filter serves the **Tag Page** unchanged.
- **Web client** (`apps/web`): three routes, the link changes on the feed and note pages, and the
  navigation entry for the **Tag Index** moves to the part of the top bar anonymous visitors see.
- **Shared types** (`packages/shared`): none expected; the existing public note view already carries
  the **Owner**'s user name and the **Tags**.
- **Acceptance Suite**: new scenarios and step definitions for the three capabilities; new page objects
  for the three pages.
- **Glossary**: three business terms.
- **Data**: no schema change and no migration.
- **Existing unspecified code**: the Tags screen and its endpoint named above are committed on `main`
  without a specification. This change replaces them; nothing else on `main` is unspecified behaviour
  this change depends on.
