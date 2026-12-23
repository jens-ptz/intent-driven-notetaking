## Context

`apps/web/src/pages/NoteDetailPage.tsx` shows one **Note** to a signed-in user who may read it: the **Owner**, a collaborator, or a reader. The loaded **Note** carries the current user's rights (`myRights`). Its `⋮` menu's Edit navigates to `noteEditPath(note, selectedTags)`.

### Component view (lightweight C4-inspired, ASCII)

```text
 NoteDetailPage
 +------------------------------------------------+
 | <article onDoubleClick>                        |
 |   header: title, badges, [⋮]   <- left alone   |
 |   abstract, text                <- opens editor|
 |     links, players              <- left alone  |
 |   footer: tags, categories      <- left alone  |
 +------------------------------------------------+
        | user has EDIT and the target is not interactive
        v
   navigate(noteEditPath(note, selectedTags))
```

- **Boundary**: one handler in one page of the web client.
- **Assumption**: `myRights` is present on the **Note** this page loads, as the editor's Delete button already relies on.
- **Open questions**: none.

## Goals / Non-Goals

**Goals**

- A double-click on a displayed **Note** opens its editor for a user who may edit.

**Non-Goals**

- The gesture on cards, lists or public pages; a setting for it.

## Decisions

### 1. One handler on the article, deciding by the element under the pointer

The page's `<article>` gets an `onDoubleClick`. It does nothing unless `myRights` includes `EDIT`, and nothing when the double-clicked element is, or lies inside, a link, a button, a form field, an audio, video or frame element, a menu, or an embedded media block. Otherwise it clears the word the browser has just selected and navigates exactly where the menu's Edit goes.

Alternative considered: a handler on the text only. The title and the abstract are as natural to double-click as the body, and one handler with an exclusion list is simpler than several.

### 2. No change for users without the right

Without `EDIT` the handler returns before doing anything, so a reader's double-click still selects a word.

## Risks / Trade-offs

- **Selecting a word by double-click is lost for users who may edit** → stated in the proposal; dragging still selects.
- **An accidental double-click opens the editor** → nothing is changed by opening it, and Cancel or the back control returns at once.

## Migration Plan

Deploy the web client. Rollback removes the handler.

## Open Questions

- None.
