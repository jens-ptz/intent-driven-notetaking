import type { MouseEvent } from 'react';

/** Mirrors the API's maximum Note title length (kept local because @notes/shared is CJS). */
export const TITLE_MAX_LENGTH = 200;

const DUPLICATE_SUFFIX = ' copy';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, [role="menu"], [role="menuitem"], [data-card-no-nav]';

/**
 * Builds the title for a duplicated note (`"<title> copy"`), trimming the base
 * title cleanly when appending the suffix would exceed `maxLength`.
 */
export function formatDuplicateTitle(title: string, maxLength = TITLE_MAX_LENGTH): string {
  const trimmed = title.trim();
  if (trimmed.length + DUPLICATE_SUFFIX.length <= maxLength) {
    return `${trimmed}${DUPLICATE_SUFFIX}`;
  }
  const head = trimmed.slice(0, Math.max(0, maxLength - DUPLICATE_SUFFIX.length)).trimEnd();
  return `${head}${DUPLICATE_SUFFIX}`;
}

/**
 * Returns true when a click on a Note card should navigate to the note's detail
 * page. Preserves inner links/buttons/menus, active text selections, and
 * modifier-key or non-primary mouse clicks.
 */
export function shouldNavigateOnCardClick(event: MouseEvent<HTMLElement>): boolean {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false;
  }

  const selection = window.getSelection?.()?.toString().trim();
  if (selection && selection.length > 0) {
    return false;
  }

  const target = event.target as Element | null;
  if (target?.closest(INTERACTIVE_SELECTOR)) {
    return false;
  }

  return true;
}
