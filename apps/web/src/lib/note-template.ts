// Mirrored locally so Vite/Rollup never imports runtime CommonJS from @notes/shared.
export const NOTE_TEMPLATE_CONTENT_MARKER = '{{content}}';

/**
 * Writes a Note Template around the text an author already has.
 *
 * - If the template marks a place with `{{content}}`, the author's text goes
 *   there; any further markers are dropped.
 * - Otherwise the author's text follows the template after a blank line, or
 *   the template stands alone when she has written nothing.
 *
 * Nothing else in the template is interpreted: it is ordinary markdown.
 */
export function composeTemplate(templateBody: string, ownText: string): string {
  const at = templateBody.indexOf(NOTE_TEMPLATE_CONTENT_MARKER);
  if (at >= 0) {
    const before = templateBody.slice(0, at);
    const after = templateBody
      .slice(at + NOTE_TEMPLATE_CONTENT_MARKER.length)
      .split(NOTE_TEMPLATE_CONTENT_MARKER)
      .join('');
    return `${before}${ownText}${after}`;
  }
  return ownText.trim() === '' ? templateBody : `${templateBody}\n\n${ownText}`;
}
