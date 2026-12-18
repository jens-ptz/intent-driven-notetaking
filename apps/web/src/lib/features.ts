/**
 * Client-side feature flags.
 *
 * Categories are hidden by default while focusing on tags for organization.
 * All backend data, endpoints, and existing note-category links remain intact.
 * Set `VITE_FEATURE_CATEGORIES=true` to re-enable Categories in the UI.
 */
export const FEATURES = {
  categories: import.meta.env.VITE_FEATURE_CATEGORIES === 'true',
} as const;
