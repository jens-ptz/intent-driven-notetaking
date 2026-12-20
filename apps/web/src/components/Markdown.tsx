import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

function isExternalHref(href?: string): boolean {
  if (!href) return false;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  try {
    const url = new URL(href, origin || 'http://localhost');
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }
    return origin ? url.origin !== origin : /^https?:\/\//i.test(href);
  } catch {
    return false;
  }
}

const markdownComponents: Components = {
  a({ node: _node, href, children, ...props }) {
    const external = isExternalHref(href);
    return (
      <a
        {...props}
        href={href}
        target={external ? '_new' : props.target}
        rel={external ? 'noopener noreferrer' : props.rel}
      >
        {children}
      </a>
    );
  },
};

/**
 * Renders a note body.
 *
 * `rehype-raw` is deliberately not installed anywhere in this repository, and
 * `rehype-sanitize` runs with its default schema, so author-supplied HTML and
 * scripts can never reach the page (ADR-0006). Sanitization happens here at
 * render time, so the stored note stays exactly what its author typed.
 */
export function Markdown({ children }: { children: string }): JSX.Element {
  return (
    <div data-testid="markdown" className="prose prose-neutral max-w-none dark:prose-invert">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={markdownComponents}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
