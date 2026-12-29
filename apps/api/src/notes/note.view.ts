import type {
  CategoryGroup,
  CategoryView,
  NoteAccessView,
  NoteRight,
  NoteView,
  PublicNoteView,
} from '@notes/shared';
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

function ownerAccessOf(note: NoteWithRelations) {
  const owner = note.access.find((entry) => entry.isOwner);
  if (!owner) {
    throw new Error(`Note ${note.id} is missing its owner NoteAccess row`);
  }
  return owner;
}

export function toNoteView(
  note: NoteWithRelations,
  viewerUserId?: number,
  isFavorite?: boolean,
  recent?: { isRecent: boolean; lastViewedAt: Date | null },
): NoteView {
  const owner = ownerAccessOf(note);
  const viewer =
    viewerUserId === undefined
      ? undefined
      : note.access.find((entry) => entry.userId === viewerUserId);
  return {
    id: note.id,
    title: note.title,
    abstract: note.abstract,
    text: note.text,
    noteType: toNoteTypeView(note.noteType),
    tags: note.tags.map(({ tag }) => ({ id: tag.id, name: tag.name })),
    categories: mapCategories(note),
    publicationState: note.publicationState,
    editorialStatus: note.editorialStatus,
    rejectionReason: note.rejectionReason,
    ownerId: owner.userId,
    ownerUserName: owner.user.userName,
    isOwner: viewer?.isOwner ?? false,
    myRights: (viewer?.rights ?? []) as NoteRight[],
    ...(isFavorite === undefined ? {} : { isFavorite }),
    ...(recent
      ? {
          isRecent: recent.isRecent,
          lastViewedAt: recent.lastViewedAt ? recent.lastViewedAt.toISOString() : null,
        }
      : {}),
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

/** What an anonymous visitor sees: no owner id, no moderation detail. */
export function toPublicNoteView(
  note: NoteWithRelations,
  isFavorite = false,
  recent?: { isRecent: boolean; lastViewedAt: Date | null },
): PublicNoteView {
  const owner = ownerAccessOf(note);
  return {
    id: note.id,
    title: note.title,
    abstract: note.abstract,
    text: note.text,
    noteType: toNoteTypeView(note.noteType),
    tags: note.tags.map(({ tag }) => ({ id: tag.id, name: tag.name })),
    categories: mapCategories(note),
    ownerUserName: owner.user.userName,
    isFavorite,
    isRecent: recent?.isRecent ?? false,
    lastViewedAt: recent?.lastViewedAt ? recent.lastViewedAt.toISOString() : null,
    publishedAt: (note.publishedAt ?? note.updatedAt).toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

export function toNoteAccessViews(note: NoteWithRelations): NoteAccessView[] {
  return note.access
    .filter((entry) => entry.user.deletedAt === null)
    .map((entry) => ({
      userId: entry.userId,
      userName: entry.user.userName,
      isOwner: entry.isOwner,
      rights: [...entry.rights] as NoteRight[],
    }))
    .sort((a, b) => Number(b.isOwner) - Number(a.isOwner) || a.userName.localeCompare(b.userName));
}
