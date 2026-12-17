import { NOTE_TYPE_DESCRIPTION_MAX_LENGTH, NOTE_TYPE_NAME_MAX_LENGTH } from '@notes/shared';

export class InvalidNoteTypeError extends Error {
  constructor(message: string) {
    super(message);
  }
}

const ALLOWED_SLUG = /^[a-z0-9-]+$/;

export function normalizeNoteTypeName(rawName: string): { name: string; slug: string } {
  const name = rawName.trim();
  if (name.length < 1 || name.length > NOTE_TYPE_NAME_MAX_LENGTH) {
    throw new InvalidNoteTypeError(
      `Note type name must be between 1 and ${NOTE_TYPE_NAME_MAX_LENGTH} characters`,
    );
  }

  const slug = name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (slug.length < 1 || slug.length > NOTE_TYPE_NAME_MAX_LENGTH || !ALLOWED_SLUG.test(slug)) {
    throw new InvalidNoteTypeError(`"${rawName}" is not a valid note type name`);
  }

  return { name, slug };
}

export function normalizeNoteTypeDescription(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > NOTE_TYPE_DESCRIPTION_MAX_LENGTH) {
    throw new InvalidNoteTypeError(
      `Note type description must be at most ${NOTE_TYPE_DESCRIPTION_MAX_LENGTH} characters`,
    );
  }
  return trimmed;
}
