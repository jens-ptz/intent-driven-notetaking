import type { CategoryGroup, CategoryView, NoteView, PublicNoteView } from '@notes/shared';
import { toNoteTypeView } from '../note-types/note-types.service';
import type { NoteWithRelations } from './notes.repository';

function mapCategories(note: NoteWithRelations): CategoryView[] {
  return note.categories
    .map(({ category }) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      group: category.group as CategoryGroup,
      sortOrder: category.sortOrder,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function toNoteView(note: NoteWithRelations): NoteView {
  return {
    id: note.id,
    title: note.title,
    abstract: note.abstract,
    text: note.text,
    noteType: toNoteTypeView(note.noteType),
    tags: note.tags.map(({ tag }) => ({ id: tag.id, name: tag.name })),
    categories: mapCategories(note),
    publicationState: note.publicationState,
    rejectionReason: note.rejectionReason,
    ownerId: note.ownerId,
    ownerUserName: note.owner.userName,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

/** What an anonymous visitor sees: no owner id, no moderation detail. */
export function toPublicNoteView(note: NoteWithRelations): PublicNoteView {
  return {
    id: note.id,
    title: note.title,
    abstract: note.abstract,
    text: note.text,
    noteType: toNoteTypeView(note.noteType),
    tags: note.tags.map(({ tag }) => ({ id: tag.id, name: tag.name })),
    categories: mapCategories(note),
    ownerUserName: note.owner.userName,
    publishedAt: (note.publishedAt ?? note.updatedAt).toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}
