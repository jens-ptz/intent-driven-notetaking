## Context

This change renames all 39 requirement headings across the eight capabilities from
`### Requirement: <Intent Sentence>` to `### Requirement: <Group Term> - <Intent Sentence>`, relaxes one
lint rule that a RENAMED-only delta trips, records the convention where future specs are drafted, and
adds two glossary terms. The proposal fixes the convention and the full mapping; this design covers how
the rename travels from eight delta specs into the main specs without changing what the **Acceptance
Suite** runs, and where the convention has to be written down so it actually reaches the next author.

Facts established by reading the repository, not assumed:

- A requirement heading is an identity key in four places: OpenSpec's MODIFIED / REMOVED / RENAMED
  matching, the extractor's `Rule:` name, `openspec-effective-paths.cjs` composition, and gherkin-lint
  output. Nothing else - no ADR, README, step definition or file under `docs/` - quotes a heading.
- RENAMED `FROM:`/`TO:` bullets extract to blank lines, and composition treats only MODIFIED and
  REMOVED as superseding. A RENAMED-only delta therefore contributes no rules and supersedes nothing:
  while this change is active the suite runs exactly what it runs without it (121 scenarios today).
- `lint:specs` already fails on the eight RENAMED-only deltas with `no-files-without-scenarios`.
- **`spec-as-source` is active** (`openspec/config.yaml` requires it for specs and tasks), and that
  skill states that its own `references/spec.md` overrides the schema's `templates/spec.md`. A
  convention recorded only in the schema template, as the proposal says, would not reach the template
  authors actually draft from. The schema's `specs` instruction is shown by `openspec instructions specs`
  regardless of which template is used.
- `add-author-and-tag-pages` was proposed, applied and archived while this change was pending, and
  added five requirements this change then had to be extended to cover (`627d2f6`). The same can
  happen again before this change is archived.

The in-force ADRs are 0001 to 0007, none superseded. Only ADR-0007 (one **Acceptance Suite** executing
every specification scenario) touches this change, and the design keeps to it: no scenario is added,
removed or changed, and the suite's result is the gate.

Diagram: plain Mermaid, lightweight C4-style dynamic view, matching the previous designs. Only the
flow this change alters is drawn.

### Dynamic view - where a requirement heading travels

```mermaid
flowchart LR
  author([Author or agent<br/>drafting a spec])
  instr["Schema specs instruction<br/>openspec instructions specs"]
  tmplSkill["spec-as-source<br/>references/spec.md<br/>(template in use)"]
  tmplSchema["Schema templates/spec.md<br/>(used without spec-as-source)"]
  delta["Change delta<br/>specs/&lt;cap&gt;/spec.md"]
  main["Main spec<br/>openspec/specs/&lt;cap&gt;/spec.md"]
  extract["extract-gherkin.cjs"]
  rule["Rule: &lt;Group Term&gt; - &lt;Intent Sentence&gt;"]
  compose["openspec-effective-paths.cjs<br/>MODIFIED/REMOVED match on heading"]
  lint["gherkin-lint"]
  suite["Acceptance Suite<br/>+ HTML report"]

  author --> instr & tmplSkill & tmplSchema --> delta
  delta -->|"archive sync applies RENAMED"| main
  main --> extract --> rule --> suite
  delta --> extract
  rule --> compose --> suite
  extract --> lint
```

- Authors see the convention through the instruction and whichever template is active; this change
  writes it into all three.
- The only runtime effect is the text of each `Rule:` name, visible in reports and lint output.
- Composition keys on headings, so the rename must land in the main specs in one step, never half
  applied.

## Goals / Non-Goals

**Goals:**

- Every requirement heading in `openspec/specs/` carries a **Group Term** after archive, and no
  heading is left behind - including any requirement another change adds before this one archives.
- The **Acceptance Suite** runs the same scenarios with the same results before, during and after.
- The next spec written in this repository is born with a **Group Term**, whichever template its
  author drafts from.
- `lint:specs` passes on the main specs and on RENAMED-only deltas.

**Non-Goals:**

- Splitting the four requirements that bundle several operations (listed as follow-ups in the
  proposal).
- Moving the **Intent Sentence** out of the heading.
- Rewriting the archived changes; they keep the headings they were written with.
- Enforcing the convention mechanically (a lint rule or validator check). See Open Questions.

## Decisions

### D1 - The rename reaches the main specs only through the archive sync

The eight deltas stay RENAMED-only, and the main specs change once, when the change is archived and
its deltas are synced. Apply does not edit `openspec/specs/`.

*Alternative:* renaming the main specs during apply and archiving with nothing left to sync. Rejected:
during that window the deltas' `FROM:` headings would no longer exist, so the change would stop
validating, and any other change written meanwhile would have to target headings that are neither
the old nor the officially new ones.

### D2 - Coverage is re-checked immediately before archive

Apply ends with a check that every heading in every main spec has exactly one `FROM:` in this change,
and every `FROM:` matches a heading. If another change has added, renamed or removed a requirement in
the meantime, this change's deltas are brought up to date before archiving, as was done in `627d2f6`.

*Alternative:* relying on `openspec validate`. Rejected: it catches a `FROM:` that no longer matches,
but not a new heading that nothing renames, which is exactly the gap that already happened once.

### D3 - The archive sync is verified mechanically, not by reading it

After the sync and before the change moves to the archive, a check compares each main spec with its
pre-sync version: every `FROM:` heading is gone, every `TO:` heading is present, the heading count is
unchanged, and the files are identical once requirement heading lines are removed. The full
**Acceptance Suite** then runs, and must report the same scenario count with every scenario passing.

*Alternative:* reviewing the diff by eye. Rejected: 39 one-line changes across eight files are easy to
skim past, and the sync is an agent-driven merge.

### D4 - The convention is written in three places, the instruction first

1. **The schema's `specs` instruction** (`openspec/schemas/intent-driven/schema.yaml`): states the
   heading format, the Group Term rules (verb-first `<Verb> <Object>`, Title Case, one to three words,
   unique within a capability, reused verbatim across capabilities for the same operation) and the
   separator. It is the authoritative carrier because every specs artifact is drafted after reading
   it.
2. **`.claude/skills/spec-as-source/references/spec.md`**: the requirement placeholder becomes
   `<Group Term> - <Intent Sentence>`. This is the template in use here. **This file is not named in
   the proposal**; the proposal assumed the schema template was the one in use.
3. **The schema's `templates/spec.md`**: the same placeholder change, for the case where
   `spec-as-source` is not active.

*Alternative:* only the schema files, as the proposal says. Rejected because of the override above.
*Alternative:* only the instruction. Workable, but a template placeholder that contradicts the
instruction invites the wrong shape.

### D5 - Work is split by zone, Code Zone first

| Zone | Files | Commit |
| --- | --- | --- |
| **Code Zone** | `acceptance-tests/.gherkin-lintrc`, `glossary/technical.md`, `.claude/skills/spec-as-source/references/spec.md` | one commit, before any specs-zone edit |
| **Specs Zone** | `openspec/schemas/intent-driven/schema.yaml`, `openspec/schemas/intent-driven/templates/spec.md` | its own commit |
| **Specs Zone**, at archive | the eight main specs, via sync | the archive commit |

The lint change goes first because `lint:specs` is red on `main` today, for as long as this change is
active, and it is the only check this change can turn from red to green. `.claude/` is outside
`openspec/`, so the skill template belongs with the code-zone commit.

### D6 - The lint rule is turned off, with its reason, beside the others

`no-files-without-scenarios` moves to the deliberately-off block in `.gherkin-lintrc` with a comment
naming the case (a RENAMED-only or REMOVED-only delta legitimately has no scenarios), as the proposal
decided. `no-empty-file` stays on, so a delta that extracts to nothing at all is still caught.

## Risks / Trade-offs

- [Another change adds or renames a requirement before this one archives, leaving a heading without
  a **Group Term**] -> D2's coverage check, run last in apply and again by the archive step.
- [The agent-driven sync renames a heading wrongly, or touches a body] -> D3's mechanical check
  before the change moves, and the suite run.
- [An open change written against the old headings breaks after archive] -> None is open besides
  this one. After archive, MODIFIED and REMOVED deltas must quote the new headings; D4 makes the new
  shape the one authors see.
- [Turning off `no-files-without-scenarios` lets an accidentally empty capability spec through] ->
  `no-empty-file` stays on, and `openspec validate` independently requires every requirement to have
  a scenario.
- [The skill template drifts from the upstream template repository it came from] -> Accepted; the
  skill already lives in this repository's tree and is not tracked by `skills-lock.json`. See Open
  Questions.
- [Longer headings] -> The longest is 100 characters, within the 103 to 105 the specs already wrap at.

## Migration Plan

No application code, no data, no deployment. In order:

1. Code-zone commit (D5): lint rule, two glossary terms, skill template.
2. Specs-zone commit: schema instruction and schema template.
3. Coverage check (D2), then archive with sync, then the sync check and full suite run (D3).

Rollback before archive is reverting the two commits. After archive it is a new change with the
inverse RENAMED deltas; nothing outside `openspec/` depends on the headings.

## Open Questions

- Should the convention be enforced by a check (for example a lint step that fails on a requirement
  heading without ` - `)? Not part of this change; D4 only documents it.
- `.claude/skills/spec-as-source` originates in the template repository this project was started
  from. Whether to propose the same template change upstream is outside this repository's decision.
- No in-force ADR needs revisiting.
