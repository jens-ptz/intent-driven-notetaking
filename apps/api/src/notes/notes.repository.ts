import { Injectable } from '@nestjs/common';
import { EditorialStatus, Note, NoteRight, Prisma, PublicationState } from '@prisma/client';
import {
  COLLABORATOR_RIGHTS,
  OWNER_RIGHTS,
  RECENT_NOTES_LIMIT,
  type NoteAccessScope,
} from '@notes/shared';
import { PrismaService } from '../prisma/prisma.service';
import { assertNoLocation, syncNoteAssets } from './note-assets';

export type NoteWithRelations = Prisma.NoteGetPayload<{
  include: {
    tags: { include: { tag: true } };
    categories: { where: { category: { deletedAt: null } }; include: { category: true } };
    noteType: true;
    access: { include: { user: true } };
  };
}>;

const withRelations = {
  tags: { include: { tag: true } },
  categories: { where: { category: { deletedAt: null } }, include: { category: true } },
  noteType: true,
  access: { include: { user: true } },
} satisfies Prisma.NoteInclude;

/**
 * The one definition of "on the Public Feed": published, not deleted, and the
 * current owner (the single `isOwner = true` NoteAccess row, ADR-0010) neither
 * banned nor deleted. Every anonymous read builds on it - the feed, a single
 * public note, an owner's published notes and the tag index - so a ban,
 * ownership transfer, or state change updates all of them at once.
 */
export function publicNoteWhere(): Prisma.NoteWhereInput {
  return {
    deletedAt: null,
    publicationState: PublicationState.PUBLISHED,
    access: {
      some: {
        isOwner: true,
        user: { bannedAt: null, deletedAt: null },
      },
    },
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
      where: {
        id,
        deletedAt: null,
        access: { some: { userId: ownerId, isOwner: true } },
      },
      include: withRelations,
    });
  }

  findLiveAccessibleBy(id: number, userId: number): Promise<NoteWithRelations | null> {
    return this.prisma.note.findFirst({
      where: {
        id,
        deletedAt: null,
        access: { some: { userId, rights: { has: NoteRight.READ } } },
      },
      include: withRelations,
    });
  }

  /**
   * Any live note a signed-in user is allowed to read: either through direct
   * NoteAccess (owned or shared) or because it is currently on the Public Feed.
   */
  findReadableBy(id: number, userId: number): Promise<NoteWithRelations | null> {
    return this.prisma.note.findFirst({
      where: {
        id,
        deletedAt: null,
        OR: [
          { access: { some: { userId, rights: { has: NoteRight.READ } } } },
          publicNoteWhere(),
        ],
      },
      include: withRelations,
    });
  }

  async addFavorite(userId: number, noteId: number): Promise<void> {
    await this.prisma.noteFavorite.upsert({
      where: { userId_noteId: { userId, noteId } },
      create: { userId, noteId },
      update: {},
    });
  }

  async removeFavorite(userId: number, noteId: number): Promise<void> {
    await this.prisma.noteFavorite.deleteMany({
      where: { userId, noteId },
    });
  }

  async findFavoritedNoteIds(userId: number, noteIds: readonly number[]): Promise<Set<number>> {
    if (noteIds.length === 0) {
      return new Set();
    }
    const rows = await this.prisma.noteFavorite.findMany({
      where: { userId, noteId: { in: [...noteIds] } },
      select: { noteId: true },
    });
    return new Set(rows.map((row) => row.noteId));
  }

  async recordView(userId: number, noteId: number): Promise<Date> {
    const now = new Date();
    await this.prisma.noteViewRecord.upsert({
      where: { userId_noteId: { userId, noteId } },
      create: { userId, noteId, viewedAt: now },
      update: { viewedAt: now },
    });
    return now;
  }

  async findRecentAccessibleViews(
    userId: number,
    limit = RECENT_NOTES_LIMIT,
  ): Promise<Map<number, Date>> {
    const rows = await this.prisma.noteViewRecord.findMany({
      where: {
        userId,
        note: {
          deletedAt: null,
          access: { some: { userId, rights: { has: NoteRight.READ } } },
        },
      },
      orderBy: [{ viewedAt: 'desc' }, { noteId: 'desc' }],
      take: limit,
      select: { noteId: true, viewedAt: true },
    });
    return new Map(rows.map((row) => [row.noteId, row.viewedAt]));
  }

  async findRecentPublicViews(
    userId: number,
    limit = RECENT_NOTES_LIMIT,
  ): Promise<Map<number, Date>> {
    const rows = await this.prisma.noteViewRecord.findMany({
      where: {
        userId,
        note: publicNoteWhere(),
      },
      orderBy: [{ viewedAt: 'desc' }, { noteId: 'desc' }],
      take: limit,
      select: { noteId: true, viewedAt: true },
    });
    return new Map(rows.map((row) => [row.noteId, row.viewedAt]));
  }

  listAllFavorites(userName?: string) {
    const trimmed = userName?.trim();
    return this.prisma.noteFavorite.findMany({
      where: {
        user: {
          deletedAt: null,
          ...(trimmed ? { userName: { contains: trimmed, mode: 'insensitive' } } : {}),
        },
        note: {
          deletedAt: null,
          access: {
            some: {
              isOwner: true,
              user: { deletedAt: null },
            },
          },
        },
      },
      include: {
        user: true,
        note: {
          include: {
            access: {
              where: { isOwner: true },
              include: { user: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  listAccessibleBy(
    userId: number,
    options: {
      skip: number;
      take: number;
      tag?: string;
      tags?: string[];
      favoriteOnly?: boolean;
      noteIds?: number[];
      category?: string;
      noteType?: string;
      editorialStatuses?: EditorialStatus[];
      access?: NoteAccessScope;
    },
  ): Promise<[NoteWithRelations[], number]> {
    if (
      (options.noteIds && options.noteIds.length === 0) ||
      (options.editorialStatuses && options.editorialStatuses.length === 0)
    ) {
      return Promise.resolve([[], 0]);
    }
    const accessCondition: Prisma.NoteAccessWhereInput =
      options.access === 'owned'
        ? { userId, isOwner: true, rights: { has: NoteRight.READ } }
        : options.access === 'shared'
          ? { userId, isOwner: false, rights: { has: NoteRight.READ } }
          : { userId, rights: { has: NoteRight.READ } };

    const tagList = [
      ...(options.tag ? [options.tag] : []),
      ...(options.tags ?? []),
    ];

    const where: Prisma.NoteWhereInput = {
      deletedAt: null,
      access: { some: accessCondition },
      ...(options.noteIds ? { id: { in: options.noteIds } } : {}),
      ...(options.favoriteOnly ? { favorites: { some: { userId } } } : {}),
      ...(tagList.length > 0
        ? { AND: tagList.map((name) => ({ tags: { some: { tag: { name } } } })) }
        : {}),
      ...(options.category
        ? { categories: { some: { category: { slug: options.category, deletedAt: null } } } }
        : {}),
      ...(options.noteType
        ? { noteType: { slug: options.noteType, deletedAt: null } }
        : {}),
      ...(options.editorialStatuses
        ? { editorialStatus: { in: options.editorialStatuses } }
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
   * access relation, never looked up on its own, so an owner with nothing
   * public and a user name nobody holds give the same empty result.
   */
  listPublic(options: {
    skip: number;
    take: number;
    tag?: string;
    tags?: string[];
    favoriteForUserId?: number;
    noteIds?: number[];
    category?: string;
    noteType?: string;
    ownerUserName?: string;
  }): Promise<[NoteWithRelations[], number]> {
    if (options.noteIds && options.noteIds.length === 0) {
      return Promise.resolve([[], 0]);
    }
    const base = publicNoteWhere();
    const tagList = [
      ...(options.tag ? [options.tag] : []),
      ...(options.tags ?? []),
    ];
    const where: Prisma.NoteWhereInput = {
      ...base,
      ...(options.noteIds ? { id: { in: options.noteIds } } : {}),
      ...(options.ownerUserName
        ? {
            access: {
              some: {
                isOwner: true,
                user: { bannedAt: null, deletedAt: null, userName: options.ownerUserName },
              },
            },
          }
        : {}),
      ...(options.favoriteForUserId !== undefined
        ? { favorites: { some: { userId: options.favoriteForUserId } } }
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
    editorialStatus?: EditorialStatus;
    tagIds: number[];
    categoryIds: number[];
  }): Promise<NoteWithRelations> {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.note.create({
      data: {
        title: data.title,
        abstract: data.abstract,
        text: data.text,
        noteTypeId: data.noteTypeId,
        ...(data.editorialStatus ? { editorialStatus: data.editorialStatus } : {}),
        access: {
          create: {
            userId: data.ownerId,
            isOwner: true,
            rights: [...OWNER_RIGHTS] as NoteRight[],
          },
        },
        tags: { create: data.tagIds.map((tagId) => ({ tagId })) },
        categories: { create: data.categoryIds.map((categoryId) => ({ categoryId })) },
      },
      include: withRelations,
      });
      await syncNoteAssets(tx, created.id);
      return created;
    });
  }

  /**
   * Replaces the whole tag/category set when given; leaves each alone when
   * omitted. The Assets the Note uses are rewritten in the same transaction
   * (ADR-0013). With `guardLocation`, the save is refused when the result
   * would use a picture of the owner that carries a location.
   */
  async update(
    id: number,
    data: Prisma.NoteUpdateInput,
    tagIds?: number[],
    categoryIds?: number[],
    options: { guardLocation?: boolean } = {},
  ): Promise<NoteWithRelations> {
    return this.prisma.$transaction(async (tx) => {
      if (tagIds !== undefined) {
        await tx.noteTag.deleteMany({ where: { noteId: id } });
        await tx.noteTag.createMany({
          data: tagIds.map((tagId) => ({ noteId: id, tagId })),
        });
      }
      if (categoryIds !== undefined) {
        await tx.noteCategory.deleteMany({ where: { noteId: id } });
        await tx.noteCategory.createMany({
          data: categoryIds.map((categoryId) => ({ noteId: id, categoryId })),
        });
      }
      const updated = await tx.note.update({ where: { id }, data, include: withRelations });
      if (options.guardLocation) {
        const owner = updated.access.find((entry) => entry.isOwner);
        if (owner) {
          // Throwing here rolls the whole save back.
          await assertNoLocation(tx, owner.userId, updated);
        }
      }
      await syncNoteAssets(tx, id);
      return updated;
    });
  }

  upsertNonOwnerAccess(noteId: number, userId: number, rights: NoteRight[]): Promise<void> {
    return this.prisma.noteAccess
      .upsert({
        where: { noteId_userId: { noteId, userId } },
        create: { noteId, userId, isOwner: false, rights },
        update: { rights },
      })
      .then(() => undefined);
  }

  async deleteNonOwnerAccess(noteId: number, userId: number): Promise<number> {
    const result = await this.prisma.noteAccess.deleteMany({
      where: { noteId, userId, isOwner: false },
    });
    return result.count;
  }

  /**
   * Atomically demotes the current owner to collaborator and promotes the
   * target user to owner (ADR-0010). Demotion runs first inside the same
   * transaction so the partial unique index `note_access_one_owner_per_note`
   * is satisfied throughout.
   */
  transferOwnership(
    noteId: number,
    currentOwnerId: number,
    targetUserId: number,
  ): Promise<NoteWithRelations> {
    return this.prisma.$transaction(async (tx) => {
      await tx.noteAccess.update({
        where: { noteId_userId: { noteId, userId: currentOwnerId } },
        data: {
          isOwner: false,
          rights: [...COLLABORATOR_RIGHTS] as NoteRight[],
        },
      });
      await tx.noteAccess.upsert({
        where: { noteId_userId: { noteId, userId: targetUserId } },
        create: {
          noteId,
          userId: targetUserId,
          isOwner: true,
          rights: [...OWNER_RIGHTS] as NoteRight[],
        },
        update: {
          isOwner: true,
          rights: [...OWNER_RIGHTS] as NoteRight[],
        },
      });
      // The former owner's Assets stop being used by this Note (ADR-0013).
      await syncNoteAssets(tx, noteId);
      return tx.note.findFirstOrThrow({
        where: { id: noteId },
        include: withRelations,
      });
    });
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
