# 0008 Prefix every requirement heading with a group term

Status: accepted
Date: 2026-12-17

## Context and Problem Statement

A requirement heading in a `spec.md` is not only a title. It is the identity key OpenSpec matches when a
change modifies, removes or renames a requirement; it becomes the `Rule:` name the extractor emits; and
`openspec-effective-paths.cjs` uses it to decide which scenarios an active change supersedes
(ADR-0007). Headings were free-form sentences, so a heading said nothing about which operation it
governs, requirements could not be cited by a short handle, and several capabilities specifying one
operation from different sides - the API rule and the browser rule for the Public Feed, for example -
could not be recognised as one family. Whatever shape headings take has to hold for every change that
follows, because each new requirement is written in it and each later delta must quote it exactly.

## Considered Options

- Prefix: `<Group Term> - <Intent Sentence>`, where the Group Term is a verb-first `<Verb> <Object>` in
  Title Case of one to three words, unique within its capability and reused verbatim across
  capabilities for the same operation.
- Object-first Group Terms (`Note Creation`) with the same prefix shape.
- Group Term as the whole heading, with the intent sentence moved into the requirement body.
- Keep free-form sentence headings.

## Decision Outcome

Chosen option: "verb-first prefix", because it gives every requirement a short, stable handle
(`<capability> + <Group Term>`) and makes cross-capability families visible while keeping the full
intent sentence in the heading, so nothing a reader relies on today disappears. Object-first terms
were rejected because inside one capability the object is nearly constant (`Note` four times in
`note-management`), so the verb is the word that distinguishes requirements. Making the Group Term the
whole heading would give the most stable identity keys, but it moves text out of every heading at
once and is a larger decision this one is a prerequisite for, so it is left to a later ADR that would
supersede this one. Keeping free-form headings leaves the original problem in place.

The separator is space, ASCII hyphen-minus, space. The convention is stated in the schema's `specs`
instruction, which every author reads, and in both spec templates, including the `spec-as-source`
template that overrides the schema's in this project.

### Consequences

- Good, because every requirement can be cited from tasks, ADRs and commits as
  `<capability> + <Group Term>`.
- Good, because a shared Group Term ties together the requirements that specify one operation in
  different capabilities.
- Bad, because headings stay identity keys that include prose, so rewording an intent sentence is
  still a rename that every open delta must follow.
- Bad, because each new requirement needs a Group Term choice, and nothing enforces the convention
  mechanically yet; a heading without one is caught only by review.
- Bad, because changing the convention later means renaming every requirement again, as this change
  does now.
