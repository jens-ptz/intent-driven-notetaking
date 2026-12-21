import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import { Link, useLocation } from 'react-router-dom';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import type { Universe } from '@/components/Layout';
import { notesListPath } from '@/lib/note-url';
import { parseSelectedTags } from '@/lib/tag-selection';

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

/**
 * Resolves root-relative internal paths for React Router `<Link>`, translating
 * `/tags/:name` (with optional `?with=...`) into the currently active universe.
 */
function resolveInternalRoute(href: string, universe: Universe): string | undefined {
  if (!href.startsWith('/') || href.startsWith('//')) {
    return undefined;
  }
  try {
    const url = new URL(href, 'http://localhost');
    const tagMatch = /^\/tags\/([^/]+)$/.exec(url.pathname);
    if (tagMatch && tagMatch[1]) {
      const primary = decodeURIComponent(tagMatch[1]);
      const tags = parseSelectedTags(primary, url.searchParams);
      return notesListPath(universe, tags);
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}

/**
 * Renders a note body.
 *
 * `rehype-raw` is deliberately not installed anywhere in this repository, and
 * `rehype-sanitize` runs with its default schema, so author-supplied HTML and
 * scripts can never reach the page (ADR-0006). Sanitization happens here at
 * render time, so the stored note stays exactly what its author typed.
 */
export function Markdown({ children }: { children: string }): JSX.Element {
  const { pathname } = useLocation();
  const universe: Universe =
    pathname === '/notes' || pathname.startsWith('/notes/') ? 'private' : 'public';

  const components = useMemo<Components>(
    () => ({
      a({ node: _node, href, children: linkChildren, ...props }) {
        if (href) {
          if (isExternalHref(href)) {
            return (
              <a {...props} href={href} target="_new" rel="noopener noreferrer">
                {linkChildren}
              </a>
            );
          }
          const internalTo = resolveInternalRoute(href, universe);
          if (internalTo) {
            return (
              <Link to={internalTo} className={props.className} title={props.title}>
                {linkChildren}
              </Link>
            );
          }
        }
        return (
          <a {...props} href={href}>
            {linkChildren}
          </a>
        );
      },
    }),
    [universe],
  );

  return (
    <div data-testid="markdown" className="prose prose-neutral max-w-none dark:prose-invert">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
