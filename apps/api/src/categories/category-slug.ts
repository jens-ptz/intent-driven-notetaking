import { CATEGORY_DESCRIPTION_MAX_LENGTH, CATEGORY_NAME_MAX_LENGTH } from '@notes/shared';

export class InvalidCategoryError extends Error {
  constructor(message: string) {
    super(message);
  }
}

const ALLOWED_SLUG = /^[a-z0-9-]+$/;

/**
 * Validates a category display name and derives its deterministic URL slug.
 *
 * Trim the name (1..64 chars), lowercase, turn runs of whitespace into single
 * hyphens, collapse consecutive hyphens and trim edge hyphens; the derived slug
 * must be 1..64 chars of [a-z0-9-].
 */
export function normalizeCategoryName(rawName: string): { name: string; slug: string } {
  const name = rawName.trim();
  if (name.length < 1 || name.length > CATEGORY_NAME_MAX_LENGTH) {
    throw new InvalidCategoryError(
      `Category name must be between 1 and ${CATEGORY_NAME_MAX_LENGTH} characters`,
    );
  }

  const slug = name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (slug.length < 1 || slug.length > CATEGORY_NAME_MAX_LENGTH || !ALLOWED_SLUG.test(slug)) {
    throw new InvalidCategoryError(`"${rawName}" is not a valid category name`);
  }

  return { name, slug };
}

export function deriveCategorySlug(rawName: string): string {
  return normalizeCategoryName(rawName).slug;
}

export function normalizeCategoryDescription(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > CATEGORY_DESCRIPTION_MAX_LENGTH) {
    throw new InvalidCategoryError(
      `Category description must be at most ${CATEGORY_DESCRIPTION_MAX_LENGTH} characters`,
    );
  }
  return trimmed;
}
