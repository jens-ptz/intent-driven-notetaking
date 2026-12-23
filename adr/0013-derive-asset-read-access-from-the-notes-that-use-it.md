# 0013 Derive asset read access from the notes that use it

Status: accepted
Date: 2026-12-23

## Context

An **Asset** in a user's **Asset Library** can be embedded in a **Note** by writing its address in the image form. Until now only the owner can load an **Asset**, so every other reader of a **Note**, a visitor reading a published **Note**, a collaborator, an **Administrator** reviewing it, sees a placeholder instead of the media.

**Notes** already have a complete model of who may read them: publication (ADR-0005), per-user rights in `note_access` (ADR-0010), and the **Administrator** role. The platform has to decide how an **Asset** becomes readable to those readers, and where that decision is kept, because it determines what an anonymous visitor can fetch, how quickly a withdrawal takes effect, and whether there is a second visibility model to keep in step with the first.

## Considered Options

- A visibility setting on each **Asset** (private, shared, public), managed by the owner.
- Explicit attachment: the author attaches **Assets** to a **Note** in a separate step, and attachment grants access.
- Derive access from the **Notes** whose text embeds the **Asset**, found by searching **Note** text on each request.
- Derive access from the **Notes** whose text embeds the **Asset**, recorded in a usage table that is rewritten whenever a **Note** is saved.

## Decision

Chosen option: derive access from the **Notes** that use the **Asset**, recorded in a usage table.

- An **Asset** has no visibility of its own. It is readable by its owner, and by everyone who can read a live **Note** of that same owner whose text or abstract embeds it. Nobody else is told it exists.
- A **Note** can make only its own **Owner**'s **Assets** readable. Embedding another user's **Asset** shares nothing.
- Which **Assets** a **Note** uses is recorded in `note_assets` and rewritten in the same transaction as every change to the **Note**'s text, abstract or owner. The assets module reads the table; the notes module keeps it true.
- Access is decided on every request and responses are revalidated every time, so withdrawing, unsharing, editing or deleting a **Note** ends access immediately.
- The same table answers whether an **Asset** is in use, which is what refuses its deletion.

A setting per **Asset** was rejected because it creates a second visibility model: a public **Asset** in a private **Note** or a private **Asset** in a published **Note** would both be possible and both be wrong. Explicit attachment was rejected because the text and the attachment list can disagree. Searching text per request was rejected because it cannot be indexed, repeats the ownership and liveness rules in every query, and makes each media request cost a scan of the notes.

## Consequences

- Good, because there is one visibility model: what a reader may see of a **Note** includes its media, with nothing to configure and nothing to forget.
- Good, because the owner-only rule prevents one user from publishing another user's file by guessing or copying its address.
- Good, because "is this **Asset** in use, and where" is a cheap, exact question.
- Bad, because every code path that changes a **Note**'s text, abstract, owner or liveness must maintain the usage table; a path that forgets shares an **Asset** too long or not at all. A repair step that recomputes the table exists for that reason.
- Bad, because an **Asset** cannot be shared on its own, without a **Note** around it.
- Bad, because transferring a **Note** to another user breaks its media until the new owner replaces it.
- Bad, because access is checked and responses revalidated on every use, which rules out serving **Assets** from a shared cache or a CDN as they are.
- This decision should be revisited if **Assets** need to be shared outside **Notes**, if **Notes** gain co-owners, or if media traffic makes per-request checks a measurable cost.
