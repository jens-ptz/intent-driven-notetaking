## Context

Two components render the `⋮` actions menu of a **Note**, both through the shared `NoteActionsMenu`:

- `apps/web/src/pages/NoteDetailPage.tsx` shows one **Note**. Its header holds the title on the left and, on the right, a group with the **Publication State** badge and the **Note Type** badge. The menu is rendered in the footer, right of the **Tags** and **Categories**.
- `apps/web/src/components/NoteCardList.tsx` renders the cards of every note list. Its header has the same shape: title left, a badge group right (the caller's badges through `renderHeaderBadges`, then the **Note Type**). The caller's menu arrives through `renderActions` and is rendered in the card footer, right of the **Tags**. Only the owner's note list (`NoteListPage`) passes `renderActions`; the public lists do not.

A card is clickable as a whole; `shouldNavigateOnCardClick` already ignores clicks that land on interactive elements, which is how the menu works inside a card today.

### Component view (lightweight C4-inspired, ASCII)

```text
 before                                      after
+------------------------------------+      +------------------------------------+
| Title              [state] [type]  |      | Title          [state] [type] [⋮]  |
| by owner · Updated ...             |      | by owner · Updated ...             |
+------------------------------------+      +------------------------------------+
| abstract / text                    |      | abstract / text                    |
+------------------------------------+      +------------------------------------+
| tags, categories               [⋮] |      | tags, categories                   |
+------------------------------------+      +------------------------------------+
                                             (footer only when it has content)

 NoteDetailPage ---- header group: PublicationBadge, Badge, NoteActionsMenu
 NoteCardList   ---- header group: renderHeaderBadges(note), Badge, renderActions(note)
 NoteListPage   ---- passes renderActions (unchanged)
```

- **Boundary**: web client only, two files.
- **Finding**: `NoteActionsMenu` opened its popup upwards, which suited the footer. From the header that put the popup behind the navigation bar, so it now opens downwards (decision 4).
- **Open questions**: none.

## Goals / Non-Goals

**Goals**

- The actions button is in the header, right-most in the badge group, on the note page and on the owner's cards in both views.
- No empty footer is left behind.
- Nothing scrolls sideways from 320 pixels.

**Non-Goals**

- Changing the menu, its entries or its behaviour.
- Changing public pages.

## Decisions

### 1. The button joins the existing badge group

In both components the menu is rendered as the last child of the header's badge group, so "right of the badges" follows from document order and the group's existing flex layout, with no positioning of its own. The group keeps `shrink-0` and wrapping, so the badges and button stay together. On the note page the title is given room to shrink down to 16rem before the group moves below it, so a long title wraps its own text first; a card's title already behaved that way.

Alternative considered: absolutely positioning the button in the header's top-right corner. It would overlap a long title and needs its own reserved space.

### 2. Footers render only when they have content

`NoteDetailPage` renders its footer only when the **Note** has **Tags** or (with the feature enabled) **Categories**. In `NoteCardList`, `showFooter` no longer depends on `renderActions`, only on **Tags**.

### 3. Identifiers stay

The trigger keeps `note-detail-actions` and `note-row-actions`, and the menu keeps `note-actions-menu`, so the existing scenarios and page objects that open the menu need no change. The new scenarios compare the bounding boxes of the button and the badges, and check which region contains the button.

### 4. The menu opens downwards

The popup of `NoteActionsMenu` is anchored below its trigger, right-aligned, instead of above it. Both places that use the menu are now headers, so there is one direction and no setting for it. On a card low in the list the popup extends past the card and the page scrolls to it as for any other content.

## Risks / Trade-offs

- **The popup could be clipped or open off-screen** → it did, upwards behind the navigation bar, which an existing scenario caught; resolved by decision 4 and checked visually at 320 and 1280 pixels.
- **A card header gets one more element**, leaving less room for the title → the title wraps; the button is small.
- **Cards without Tags become shorter** → intended; the grid already handles cards of different heights.

## Migration Plan

Deploy the web client. Rollback restores the previous placement.

## Open Questions

- None.
