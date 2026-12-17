Ordering follows `spec-as-source`, adapted to a change with no behaviour: it adds, removes and changes
no scenario, so there is no step definition to take from red to green. The acceptance-first gate is
instead that the **Acceptance Suite** runs the same 121 scenarios, all passing, before and after every
task, and that `lint:specs` goes from red to green.

Zone discipline (design D5): **Code Zone** edits are committed first and on their own, then the
**Specs Zone** edits. `tasks.md` is exempt and may be ticked from either zone. Apply never edits
`openspec/specs/`; the 39 renames reach the main specs only through the archive sync (design D1).

## 1. Preparation - `acceptance-tests/` already exists, so there is no first-time setup

- [x] 1.1 Confirm the starting point: on `main`, `git status` clean, this change's proposal, specs, design and ADR review committed, `pnpm test:acceptance` reports 121 scenarios all passing, and `pnpm lint:specs` fails only with `no-files-without-scenarios` on this change's eight deltas
- [x] 1.2 Record the baseline the archive will be compared against: `npx cucumber-js --dry-run` scenario and step counts, and the list of extracted `Rule:` names under `.extracted/specs/`

## 2. Code Zone - one commit

- [x] 2.1 In `acceptance-tests/.gherkin-lintrc`, move `no-files-without-scenarios` into the deliberately-off block with a comment naming the case: a RENAMED-only or REMOVED-only delta legitimately has no scenarios. Leave `no-empty-file` on (design D6). `pnpm lint:specs` now exits 0
- [x] 2.2 Add **Group Term** and **Intent Sentence** to `glossary/technical.md`, in the existing table format with definition, use-when and avoid columns
- [x] 2.3 In `.claude/skills/spec-as-source/references/spec.md`, make the requirement placeholder `<Group Term> - <Intent Sentence>` (design D4, the template this project drafts from)
- [x] 2.4 Re-run the suite: still 121 scenarios, all passing. Commit 2.1 to 2.3 together, with nothing under `openspec/` in the commit

## 3. Specs Zone - one commit

- [x] 3.1 In the `specs` instruction of `openspec/schemas/intent-driven/schema.yaml`, under "Format requirements", state the heading format `### Requirement: <Group Term> - <Intent Sentence>`, the separator (space, hyphen-minus, space), and the Group Term rules: verb-first `<Verb> <Object>`, Title Case, one to three words, unique within its capability, reused verbatim across capabilities for the same operation. Note that MODIFIED, REMOVED and RENAMED deltas quote the whole heading, Group Term included
- [x] 3.2 In `openspec/schemas/intent-driven/templates/spec.md`, make the requirement placeholder `<Group Term> - <Intent Sentence>`
- [x] 3.3 Confirm `openspec instructions specs --change add-requirement-group-terms --json` now returns the convention in its `instruction` field, and `openspec validate add-requirement-group-terms` still passes. Commit 3.1 and 3.2 together

## 4. Completion

- [x] 4.1 Run the coverage check (design D2): every `### Requirement:` heading in each of the eight main specs has exactly one `FROM:` in this change, and every `FROM:` matches a heading. If another change has added, renamed or removed a requirement since `627d2f6`, extend this change's deltas and proposal to match, and commit that in the Specs Zone before continuing
- [x] 4.2 Run the full suite one last time: 121 scenarios, all passing, zero pending or undefined steps, HTML report written; `pnpm lint:specs` exits 0
- [x] 4.3 Run `openspec validate add-requirement-group-terms --type change` before archive; it must pass. Under `--strict` only the fenced-Gherkin format warnings shared by every change in this repository are acceptable

The archive step then carries out design D3, which cannot be ticked here because it happens during the
sync: each main spec, compared with its pre-sync version, has lost every `FROM:` heading, gained every
`TO:` heading, kept its heading count, and is otherwise identical once requirement heading lines are
removed; the suite still reports the counts recorded in 1.2, and the extracted `Rule:` names are the
1.2 list with Group Terms added.
