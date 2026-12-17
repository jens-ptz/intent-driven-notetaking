# note-tagging

Requirement headings gain a Group Term. Normalization, on-demand creation, whole-set replacement, tag
filtering and the Tag Index are unchanged in wording and in behaviour. `Read Tag Index` is shared with
`web-client`, which specifies the same operation from the browser.

## RENAMED Requirements

- FROM: `### Requirement: Tag input is normalized before lookup`
- TO: `### Requirement: Normalize Tag - Tag input is normalized before lookup`

- FROM: `### Requirement: Tags are created on demand and shared between Notes`
- TO: `### Requirement: Attach Tag - Tags are created on demand and shared between Notes`

- FROM: `### Requirement: Updating a Note replaces its whole Tag set`
- TO: `### Requirement: Replace Tags - Updating a Note replaces its whole Tag set`

- FROM: `### Requirement: Note lists can be filtered by Tag`
- TO: `### Requirement: Filter by Tag - Note lists can be filtered by Tag`

- FROM: `### Requirement: The Tag Index lists only Tags carried by a Note on the Public Feed`
- TO: `### Requirement: Read Tag Index - The Tag Index lists only Tags carried by a Note on the Public Feed`
