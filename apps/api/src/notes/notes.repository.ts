import { Injectable } from '@nestjs/common';
import { Note, Prisma, PublicationState } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type NoteWithRelations = Prisma.NoteGetPayload<{
  include: {
    tags: { include: { tag: true } };
    categories: { where: { category: { deletedAt: null } }; include: { category: true } };
    noteType: true;
    owner: true;
  };
}>;

const withRelations = {
  tags: { include: { tag: true } },
  categories: { where: { category: { deletedAt: null } }, include: { category: true } },
  noteType: true,
  owner: true,
} satisfies Prisma.NoteInclude;

/**
 * The one definition of "on the Public Feed": published, not deleted, and the
 * owner neither banned nor deleted. Every anonymous read builds on it - the
 * feed, a single public note, an owner's published notes and the tag index -
 * so a ban or a state change hides a note from all of them at once, with
 * nothing to undo on unban (design D8 of add-notetaking-platform).
 */
export function publicNoteWhere(): Prisma.NoteWhereInput {
  return {
    deletedAt: null,
    publicationState: PublicationState.PUBLISHED,
    owner: { bannedAt: null, deletedAt: null },
  };
}

/**
 * Every query states `deletedAt: null` itself (ADR-0004). A new read path that
 * forgets it leaks deleted content, which is why platform-foundation asserts
 * absence on each of them.
 */
@Injectable()
export class NotesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findLiveById(id: number): Promise<NoteWithRelations | null> {
    return this.prisma.note.findFirst({
      where: { id, deletedAt: null },
      include: withRelations,
    });
  }

  findLiveOwnedBy(id: number, ownerId: number): Promise<NoteWithRelations | null> {
    return this.prisma.note.findFirst({
      where: { id, ownerId, deletedAt: null },
      include: withRelations,
    });
  }

  listOwnedBy(
    ownerId: number,
    options: { skip: number; take: number; tag?: string; category?: string; noteType?: string },
  ): Promise<[NoteWithRelations[], number]> {
    const where: Prisma.NoteWhereInput = {
      ownerId,
      deletedAt: null,
      ...(options.tag ? { tags: { some: { tag: { name: options.tag } } } } : {}),
      ...(options.category
        ? { categories: { some: { category: { slug: options.category, deletedAt: null } } } }
        : {}),
      ...(options.noteType
        ? { noteType: { slug: options.noteType, deletedAt: null } }
        : {}),
    };
    return this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        include: withRelations,
        orderBy: { id: 'asc' },
        skip: options.skip,
        take: options.take,
      }),
      this.prisma.note.count({ where }),
    ]);
  }

  listAll(options: {
    skip: number;
    take: number;
    tag?: string;
    category?: string;
    noteType?: string;
    state?: PublicationState;
  }): Promise<[NoteWithRelations[], number]> {
    const where: Prisma.NoteWhereInput = {
      deletedAt: null,
      ...(options.state ? { publicationState: options.state } : {}),
      ...(options.tag ? { tags: { some: { tag: { name: options.tag } } } } : {}),
      ...(options.category
        ? { categories: { some: { category: { slug: options.category, deletedAt: null } } } }
        : {}),
      ...(options.noteType
        ? { noteType: { slug: options.noteType, deletedAt: null } }
        : {}),
    };
    return this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        include: withRelations,
        orderBy: { id: 'asc' },
        skip: options.skip,
        take: options.take,
      }),
      this.prisma.note.count({ where }),
    ]);
  }

  /**
   * The public feed, optionally narrowed to one tag, one live category slug, or
   * one owner's user name. The owner is matched on the note's own owner
   * relation, never looked up on its own, so an owner with nothing public and a
   * user name nobody holds give the same empty result.
   */
  listPublic(options: {
    skip: number;
    take: number;
    tag?: string;
    tags?: string[];
    category?: string;
    noteType?: string;
    ownerUserName?: string;
  }): Promise<[NoteWithRelations[], number]> {
    const base = publicNoteWhere();
    const tagList = [
      ...(options.tag ? [options.tag] : []),
      ...(options.tags ?? []),
    ];
    const where: Prisma.NoteWhereInput = {
      ...base,
      ...(options.ownerUserName
        ? { owner: { ...(base.owner as Prisma.UserWhereInput), userName: options.ownerUserName } }
        : {}),
      ...(tagList.length > 0
        ? { AND: tagList.map((name) => ({ tags: { some: { tag: { name } } } })) }
        : {}),
      ...(options.category
        ? { categories: { some: { category: { slug: options.category, deletedAt: null } } } }
        : {}),
      ...(options.noteType
        ? { noteType: { slug: options.noteType, deletedAt: null } }
        : {}),
    };
    return this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        include: withRelations,
        orderBy: { publishedAt: 'desc' },
        skip: options.skip,
        take: options.take,
      }),
      this.prisma.note.count({ where }),
    ]);
  }

  findPublicById(id: number): Promise<NoteWithRelations | null> {
    return this.prisma.note.findFirst({
      where: { id, ...publicNoteWhere() },
      include: withRelations,
    });
  }

  listPending(options: { skip: number; take: number }): Promise<[NoteWithRelations[], number]> {
    const where: Prisma.NoteWhereInput = {
      deletedAt: null,
      publicationState: PublicationState.PENDING,
    };
    return this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        include: withRelations,
        // Oldest request first, so the queue is a worklist rather than a pile.
        orderBy: { updatedAt: 'asc' },
        skip: options.skip,
        take: options.take,
      }),
      this.prisma.note.count({ where }),
    ]);
  }

  create(data: {
    title: string;
    abstract: string | null;
    text: string;
    ownerId: number;
    noteTypeId: number;
    tagIds: number[];
    categoryIds: number[];
  }): Promise<NoteWithRelations> {
    return this.prisma.note.create({
      data: {
        title: data.title,
        abstract: data.abstract,
        text: data.text,
        ownerId: data.ownerId,
        noteTypeId: data.noteTypeId,
        tags: { create: data.tagIds.map((tagId) => ({ tagId })) },
        categories: { create: data.categoryIds.map((categoryId) => ({ categoryId })) },
      },
      include: withRelations,
    });
  }

  /** Replaces the whole tag/category set when given; leaves each alone when omitted. */
  async update(
    id: number,
    data: Prisma.NoteUpdateInput,
    tagIds?: number[],
    categoryIds?: number[],
  ): Promise<NoteWithRelations> {
    if (tagIds !== undefined) {
      await this.prisma.noteTag.deleteMany({ where: { noteId: id } });
      await this.prisma.noteTag.createMany({
        data: tagIds.map((tagId) => ({ noteId: id, tagId })),
      });
    }
    if (categoryIds !== undefined) {
      await this.prisma.noteCategory.deleteMany({ where: { noteId: id } });
      await this.prisma.noteCategory.createMany({
        data: categoryIds.map((categoryId) => ({ noteId: id, categoryId })),
      });
    }
    return this.prisma.note.update({ where: { id }, data, include: withRelations });
  }

  async softDelete(id: number): Promise<void> {
    await this.prisma.note.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  countLive(): Promise<number> {
    return this.prisma.note.count({ where: { deletedAt: null } });
  }

  isPublished(note: Note): boolean {
    return note.publicationState === PublicationState.PUBLISHED;
  }
}
