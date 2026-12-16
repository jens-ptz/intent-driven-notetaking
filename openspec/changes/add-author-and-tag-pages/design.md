## Context

The platform has exactly one anonymous read path today: the **Public Feed** and the single published
**Note** behind each entry, both served by `PublicNotesController` under `/api/v1/public/notes`. Its
visibility rule lives in one place, `NotesRepository.listPublic` (and its single-note twin
`findPublicById`): published, not soft-deleted, **Owner** neither banned nor deleted. The feed already
accepts a `tag` filter that no screen uses.

Two things on `main` are relevant and were found by reading the code, not assumed:

- `GET /api/v1/tags` and the `/tags` screen exist without a specification. The endpoint is
  authenticated and returns every **Tag**, including those attached only to private **Notes** or to no
  **Note**. This change replaces both.
- The web client reads every page of a list (`requestAll` in `apps/web/src/api/client.ts`), so list
  screens show whole lists. The new pages follow that, and no paging control is designed here.

The in-force ADRs are 0001 to 0007; none is superseded. This design stays inside all of them: the
API/SPA split (0001), the per-request account reload for authenticated routes (0003), soft delete with
uniqueness scoped to **Live Rows** (0004), the moderated publication state machine (0005), sanitized
markdown (0006) and the single **Acceptance Suite** (0007).

Diagrams are plain Mermaid and lightweight C4, matching the previous change's design. Only the levels
that changed are drawn; the container view is unchanged and not repeated.

### Component view - the anonymous read path after this change

```mermaid
flowchart TB
  visitor([Visitor<br/>no account])

  subgraph spa[Web SPA container]
    feed["Public Feed page<br/>/"]
    notePage["Public note page<br/>/public/notes/:id"]
    ownerPage["Owner Page<br/>/users/:userName"]
    tagPage["Tag Page<br/>/tags/:name"]
    tagIndex["Tag Index<br/>/tags"]
    list["PublicNoteList<br/>entry: title link + owner link"]
  end

  subgraph api[API container - routes marked @Public]
    notesCtl["PublicNotesController<br/>GET /public/notes?tag=<br/>GET /public/notes/:id"]
    ownersCtl["PublicOwnersController (new)<br/>GET /public/owners/:userName/notes"]
    tagsCtl["PublicTagsController (new)<br/>GET /public/tags"]
    rule["publicNoteWhere()<br/>the one visibility predicate"]
  end

  db[(PostgreSQL)]

  visitor --> feed & notePage & ownerPage & tagPage & tagIndex
  feed & ownerPage & tagPage --> list
  feed --> notesCtl
  notePage --> notesCtl
  tagPage -->|"tag filter (existing)"| notesCtl
  ownerPage --> ownersCtl
  tagIndex --> tagsCtl
  notesCtl & ownersCtl & tagsCtl --> rule --> db
```

### Dynamic view - following a Note to its Owner Page

```mermaid
sequenceDiagram
  actor V as Visitor
  participant SPA as Web SPA
  participant API as API
  participant DB as PostgreSQL

  V->>SPA: open a published note, click the owner's user name
  SPA->>API: GET /public/owners/priya/notes
  API->>DB: notes where publicNoteWhere() and owner.userName = "priya"
  alt at least one note
    DB-->>API: notes
    API-->>SPA: 200 page of public note views
    SPA-->>V: Owner Page listing them
  else none (private only, banned, deleted, or no such user name)
    DB-->>API: empty
    API-->>SPA: 404
    SPA-->>V: "this page does not exist"
  end
```

- The three new reads are further views of the **Public Feed**; they add controllers, not a new
  boundary, container or data store.
- Every anonymous read goes through one predicate, so a **Ban** or a state change hides a **Note** from
  all of them at once.
- The **Tag Page** needs no new endpoint; it is the feed with its existing `tag` filter.
- Assumption: user names contain only letters, digits, dot, underscore and hyphen (enforced at
  registration), so they are safe as a URL path segment without further encoding rules.

## Goals / Non-Goals

**Goals:**

- Let a visitor move from any published **Note** to its **Owner**'s other **Notes** and to the other
  **Notes** under each of its **Tags**.
- Keep one definition of "publicly visible", shared by the feed, the **Owner Page**, the **Tag Page**
  and the **Tag Index**.
- Make sure the new pages reveal nothing the **Public Feed** does not already reveal: no **Account**
  details, no private **Tag** names, no hint of which user names exist or are banned.

**Non-Goals:**

- Search, sorting options, per-**Tag** or per-**Owner** counts, combined filters.
- Paging controls in the browser.
- A profile for the **Owner** (names, biography, avatar).
- Any schema change. The existing `note_tags(tag_id)` index and the unique user name among **Live Rows**
  are enough.

## Decisions

### D1 - One visibility predicate, extracted and reused

`listPublic` and `findPublicById` each spell out the same `where` clause today. It is extracted into a
single `publicNoteWhere()` in `NotesRepository`, and the feed, the single-note read, the per-**Owner**
listing and the **Tag Index** all build on it.

*Alternative:* writing the clause a third and fourth time. Rejected because the whole privacy argument
of this change rests on the four reads agreeing, and four copies drift.

### D2 - The Owner listing is its own resource and answers 404 from the result, not from the Account

`GET /api/v1/public/owners/:userName/notes` returns the usual page of public note views, ordered like
the feed (most recently published first), and responds 404 when the page total is zero. The handler
runs one query - **Notes** matching `publicNoteWhere()` whose **Owner** has that user name - and never
looks the **Account** up separately.

Because "not found" is derived from the absence of visible **Notes**, the five cases the specification
requires to be indistinguishable (private only, pending only, banned, deleted, nobody) take the same
code path and return the same body. The user name is matched exactly as stored. A deleted **Account**
releases its user name (ADR-0004), and the `owner.deletedAt IS NULL` term in the predicate means a
reused user name resolves to the live holder only.

The response carries no owner object. The public note view already holds `ownerUserName` and
deliberately omits the owner id; nothing is added to it.

*Alternatives:* an `owner` filter on the feed (`/public/notes?owner=`) would be less code but must
return an empty list rather than 404 to stay consistent with the `tag` filter, which contradicts the
requested rule that an **Owner** without published **Notes** has no page. Addressing the **Owner** by
numeric id would be stable across user-name reuse, but the public views expose no owner id on purpose,
and this would start exposing one.

### D3 - The Tag Index moves under the public prefix and is defined by the predicate

`GET /api/v1/public/tags` returns, in name order, the **Tags** for which at least one **Note**
matching `publicNoteWhere()` exists (`tag.notes.some.note`). It is unpaginated, as the current
endpoint is. The unspecified authenticated `GET /api/v1/tags` and its controller are removed; nothing
else calls them.

Keeping the route prefix convention from the previous design (`/public/...` for anonymous reads) means
the guard configuration still mirrors the URL structure.

*Alternative:* keeping `/tags` and marking it `@Public`. Rejected: it would be the only anonymous route
outside `/public`, and the old response (every **Tag**) would be one missed filter away from public.

### D4 - The Tag Page reuses the feed's tag filter unchanged

The **Tag Page** calls `GET /public/notes?tag=<name>`. An unknown name and a name used only on
unpublished **Notes** both already produce an empty page, which is what the specification asks for, so
the API needs no change for this page - only a scenario pinning the private-tag case.

The page takes the **Tag** name from the URL and shows it as typed after **Tag Normalization** is not
re-applied in the browser: links are always generated from stored, already normalized names.

### D5 - Web routes and one shared list component

| Route | Page | Data |
| --- | --- | --- |
| `/users/:userName` | **Owner Page** | `GET /public/owners/:userName/notes` |
| `/tags` | **Tag Index** | `GET /public/tags` |
| `/tags/:name` | **Tag Page** | `GET /public/notes?tag=:name` |

`/tags` stops being wrapped in the signed-in route guard, and its navigation entry moves next to
"Public feed" so anonymous visitors see it.

The feed, the **Owner Page** and the **Tag Page** render the same entry (title linking to the **Note**,
user name linking to the **Owner Page**), so the entry markup moves out of `PublicFeedPage` into one
`PublicNoteList` component. The existing `TagList` component gains an optional link target so the
public note page and the **Tag Index** render linked badges while the editor keeps plain ones.

The existing `data-testid` hooks on the feed (`feed-item`, `feed-item-title`) stay on the same
elements, so the current feed scenarios are untouched.

### D6 - Scenarios run in the existing profiles

The new `note-publication` and `note-tagging` scenarios run in the API profile; the `web-client`
scenarios run in the browser profile, selected by path as ADR-0007 fixes. New fixture steps create a
published **Note** with a **Tag** through the API (create, request publication, approve as the **Seed
Administrator**), the same way existing fixtures publish a **Note**.

## Risks / Trade-offs

- [A user-name URL is not a stable identity: after an **Account** is deleted and its user name reused,
  an old link opens the new holder's **Owner Page**] -> Accepted. The deleted **Owner**'s **Notes** are
  soft-deleted with the **Account**, so the old content is gone either way and nothing of the previous
  holder is shown.
- [An **Owner Page** disappears while its **Owner**'s only published **Note** is back in moderation
  after an edit (ADR-0005)] -> Accepted as a direct consequence of "the page exists only while
  something is public". The **Owner** still sees the **Note** in their own list.
- [The **Tag Index** is unpaginated and grows with the number of published **Tags**] -> Bounded by the
  tag name space in practice (108 **Tags** today); revisit if it passes a few thousand.
- [A fifth anonymous read added later could bypass the predicate] -> D1 gives it one obvious function
  to call, and the banned-owner and private-only scenarios exist for each of the three new reads.
- [Response timing could still distinguish cases] -> D2 uses one query for all not-found cases, so
  there is no early return to time.

## Migration Plan

No schema change and no data migration. Deploy is a normal API and web build. Rollback is reverting
the commits; no stored data depends on the new routes.

The removed `GET /api/v1/tags` has one caller, the `/tags` screen replaced in the same change, so API
and web must ship together.

## Open Questions

- `add-requirement-group-terms` proposes renaming every requirement heading. This change only adds
  requirements, so there is no conflict, but whichever is applied second should bring the six new
  headings (or the 34 renamed ones) into one convention. Not decided here.
- `NotesRepository.listPublic` carries a comment citing "ADR-0008", which does not exist. No in-force
  ADR needs revisiting; the comment should be corrected when D1 touches that function.
