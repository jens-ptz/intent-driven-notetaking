export const SUMMARY_MAX_LENGTH = 300;

const HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  '#39': "'",
};

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/gi, (match, name: string) => {
    return HTML_ENTITIES[name.toLowerCase()] ?? match;
  });
}

/**
 * Converts markdown / Plate.js MDX body text into a single-line plain-text
 * snippet of at most `maxLength` characters (ending with an ellipsis when
 * truncated). Strips HTML/MDX markup, table syntax, Mermaid diagrams, and
 * math delimiters while preserving readable prose.
 */
export function toPlainTextSnippet(markdown: string, maxLength = SUMMARY_MAX_LENGTH): string {
  const plain = decodeHtmlEntities(
    markdown
      // Remove Plate empty-paragraph zero-width spaces
      .replace(/\u200B/g, '')
      // Remove HTML comments
      .replace(/<!--[\s\S]*?-->/g, ' ')
      // Omit <script> and <style> blocks completely
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<(script|style)\b[^>]*\/?>/gi, ' ')
      // Omit Mermaid diagram blocks; unwrap other fenced code blocks while keeping content readable
      .replace(
        /(`{3,}|~{3,})([^\n]*)\n?([\s\S]*?)\1/g,
        (_match, _fence: string, info: string, body: string) =>
          info.trim().toLowerCase() === 'mermaid' ? ' ' : ` ${body} `,
      )
      // Remove non-prose media, embed, file, image, and form-input HTML/MDX tags
      .replace(/<(audio|video|media_embed|file|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<(audio|video|media_embed|file|iframe|img|input|source|track)\b[^>]*\/?>/gi, ' ')
      // Unwrap inline phrasing HTML/MDX tags without splitting mid-word formatting (e.g. H<sub>2</sub>O)
      .replace(
        /<\/?(?:u|mark|sub|sup|span|kbd|a|b|i|em|strong|code|s|del|ins|small|abbr|cite|q|comment|suggestion)\b[^>]*\/?>/gi,
        '',
      )
      // Unwrap remaining HTML/MDX block/layout/table/list tags with spaces so cells/columns stay separated
      .replace(/<\/?[a-zA-Z][a-zA-Z0-9_-]*(?:\s[^<>]*)?\/?>/g, ' ')
      // Images: ![alt](url) -> alt
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      // Links: [label](url) -> label
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      // Reference-style links: [label][ref] -> label
      .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
      // GFM table separator rows (e.g. | --- | :---: |)
      .replace(/^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*(?::?-{3,}:?\s*\|?)?\s*$/gm, ' ')
      // GFM table pipe delimiters
      .replace(/\|/g, ' ')
      // Horizontal rules
      .replace(/^\s*(?:[-*_]\s*){3,}$/gm, ' ')
      // Headings, blockquotes, unordered/ordered list prefixes
      .replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, '')
      // Markdown task-list checkboxes: [ ] or [x]
      .replace(/^\s*\[(?: |x|X)\]\s+/gm, '')
      // Block LaTeX equations: $$ ... $$ -> inner expression
      .replace(/\$\$([\s\S]*?)\$\$/g, ' $1 ')
      // Inline paired LaTeX equations: $...$ (leaving literal currency like $100 intact)
      .replace(/(?<!\\)\$(?!\s)((?:[^$\n]|\\\$)+?)(?<!\s)\$(?!\d)/g, '$1')
      // Inline formatting: bold, italic, strikethrough, inline code
      .replace(/[`*_~]+/g, ''),
  )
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
