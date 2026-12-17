export const SUMMARY_MAX_LENGTH = 140;

/**
 * Converts markdown body text into a single-line plain-text snippet of at most
 * `maxLength` characters (ending with an ellipsis when truncated).
 */
export function toPlainTextSnippet(markdown: string, maxLength = SUMMARY_MAX_LENGTH): string {
  const plain = markdown
    // Remove fenced code block delimiters while keeping content readable
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/^```[^\n]*\n?|\n?```$/g, ' '))
    // Images: ![alt](url) -> alt
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Links: [label](url) -> label
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Reference-style links: [label][ref] -> label
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    // Headings, blockquotes, unordered/ordered list prefixes
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, '')
    // Inline formatting: bold, italic, strikethrough, inline code
    .replace(/[`*_~]+/g, '')
    // Collapse whitespace & newlines
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** Formats an ISO-8601 timestamp as a compact human-readable date. */
export function formatNoteDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso.slice(0, 10);
  }
  return dateFormatter.format(parsed);
}
