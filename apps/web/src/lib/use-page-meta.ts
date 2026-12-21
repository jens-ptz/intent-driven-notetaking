import { useEffect } from 'react';

const SITE_TITLE = 'Notes';

export interface PageMetaOptions {
  /** Page-specific title; rendered as `<title> · Notes` (or `Notes` when omitted). */
  title?: string;
  /** Plain-text meta description; removed when omitted or blank. */
  description?: string;
  /** Root-relative canonical path (e.g. `/public/notes/25-causation`); resolved against `window.location.origin`. */
  canonicalPath?: string;
  /** When true, emits `<meta name="robots" content="noindex, follow">`. */
  noindex?: boolean;
}

function upsertMeta(name: string, content: string | undefined): void {
  const selector = `meta[name="${name}"][data-managed-meta="true"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  const trimmed = content?.trim();
  if (!trimmed) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('content', trimmed);
    return;
  }
  const meta = document.createElement('meta');
  meta.setAttribute('name', name);
  meta.setAttribute('content', trimmed);
  meta.setAttribute('data-managed-meta', 'true');
  document.head.appendChild(meta);
}

function upsertCanonical(canonicalPath: string | undefined): void {
  const selector = 'link[rel="canonical"][data-managed-meta="true"]';
  const existing = document.head.querySelector<HTMLLinkElement>(selector);
  if (!canonicalPath) {
    existing?.remove();
    return;
  }
  const href = `${window.location.origin}${canonicalPath}`;
  if (existing) {
    existing.setAttribute('href', href);
    return;
  }
  const link = document.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  link.setAttribute('data-managed-meta', 'true');
  document.head.appendChild(link);
}

/**
 * Keeps `document.title`, `<link rel="canonical">`, `<meta name="description">`,
 * and `<meta name="robots">` synchronized with the active route in the SPA.
 */
export function usePageMeta({
  title,
  description,
  canonicalPath,
  noindex = false,
}: PageMetaOptions): void {
  useEffect(() => {
    const trimmedTitle = title?.trim();
    document.title = trimmedTitle ? `${trimmedTitle} · ${SITE_TITLE}` : SITE_TITLE;
    upsertMeta('description', description);
    upsertCanonical(canonicalPath);
    upsertMeta('robots', noindex ? 'noindex, follow' : undefined);

    return () => {
      document.title = SITE_TITLE;
      upsertMeta('description', undefined);
      upsertCanonical(undefined);
      upsertMeta('robots', undefined);
    };
  }, [title, description, canonicalPath, noindex]);
}
