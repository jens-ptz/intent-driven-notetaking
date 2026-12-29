import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PublicationState } from '@prisma/client';
import {
  ERROR_CODES,
  FAVORITE_PSEUDO_TAG,
  RECENT_NOTES_LIMIT,
  RECENT_PSEUDO_TAG,
  type CategoryNotesPage,
  type NoteView,
  type Page,
  type PublicNoteView,
} from '@notes/shared';
import { CategoriesService, toCategoryView } from '../categories/categories.service';
import { toNoteView, toPublicNoteView } from '../notes/note.view';
import { NotesRepository } from '../notes/notes.repository';

/**
 * The publication lifecycle (ADR-0005).
 *
 *   PRIVATE   --owner requests-->   PENDING
 *   PENDING   --admin approves-->   PUBLISHED
 *   PENDING   --admin rejects -->   PRIVATE (+ reason)
 *   PUBLISHED --owner or admin withdraws--> PRIVATE
 *   PUBLISHED --content edited--> PENDING          (in NotesService)
 */
@Injectable()
export class PublicationService {
  constructor(
    private readonly notes: NotesRepository,
    private readonly categories: CategoriesService,
  ) {}

  /** An owner asks for one of their own notes to be published. */
  async request(noteId: number, actorId: number): Promise<NoteView> {
    const note = await this.notes.findLiveById(noteId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    const access = note.access.find((entry) => entry.userId === actorId);
    if (!access) {
      throw new NotFoundException('That note does not exist');
    }
    if (!access.isOwner) {
      throw new ForbiddenException('Only the owner can request publication');
    }

    if (note.publicationState !== PublicationState.PRIVATE) {
      // Refused rather than silently accepted, so a double submit is visible
      // instead of quietly resetting a decision already in flight.
      throw new BadRequestException({
        statusCode: 400,
        code: ERROR_CODES.ALREADY_REQUESTED,
        message:
          note.publicationState === PublicationState.PENDING
            ? 'That note is already awaiting a decision'
            : 'That note is already published',
      });
    }

    return toNoteView(
      await this.notes.update(
        noteId,
        { publicationState: PublicationState.PENDING, rejectionReason: null },
        undefined,
        undefined,
        // Refused when the note uses a picture that carries a location.
        { guardLocation: true },
      ),
      actorId,
    );
  }

  async approve(noteId: number): Promise<NoteView> {
    const note = await this.requirePending(noteId);
    return toNoteView(
      await this.notes.update(note.id, {
        publicationState: PublicationState.PUBLISHED,
        publishedAt: new Date(),
        rejectionReason: null,
      }),
    );
  }

  async reject(noteId: number, reason: string): Promise<NoteView> {
    const note = await this.requirePending(noteId);
    return toNoteView(
      await this.notes.update(note.id, {
        publicationState: PublicationState.PRIVATE,
        publishedAt: null,
        rejectionReason: reason,
      }),
    );
  }

  /**
   * Withdrawal returns a published note to private without deleting it. The
   * owner may withdraw their own; an administrator may withdraw any.
   */
  async withdraw(noteId: number, actor: { id: number; isAdmin: boolean }): Promise<NoteView> {
    const note = await this.notes.findLiveById(noteId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    const actorAccess = note.access.find((entry) => entry.userId === actor.id);
    if (!actor.isAdmin && !actorAccess?.isOwner) {
      if (actorAccess) {
        throw new ForbiddenException('Only the owner or an administrator can withdraw a note');
      }
      throw new NotFoundException('That note does not exist');
    }
    if (note.publicationState !== PublicationState.PUBLISHED) {
      throw new BadRequestException('That note is not published');
    }

    return toNoteView(
      await this.notes.update(noteId, {
        publicationState: PublicationState.PRIVATE,
        publishedAt: null,
      }),
      actor.id,
    );
  }

  /**
   * One owner's notes on the Public Feed. "Not found" comes from the result
   * being empty, never from looking the account up, so an owner with only
   * private or pending notes, a banned or deleted account and a user name
   * nobody holds all take this one path and get the same answer.
   */
  async ownerFeed(
    userName: string,
    options: { page: number; limit: number; viewerUserId?: number },
  ): Promise<Page<PublicNoteView>> {
    const [items, total] = await this.notes.listPublic({
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      ownerUserName: userName,
    });
    if (total === 0) {
      throw new NotFoundException('That page does not exist');
    }
    const favIds =
      options.viewerUserId !== undefined
        ? await this.notes.findFavoritedNoteIds(
            options.viewerUserId,
            items.map((note) => note.id),
          )
        : new Set<number>();
    return {
      items: items.map((note) => toPublicNoteView(note, favIds.has(note.id))),
      page: options.page,
      limit: options.limit,
      total,
    };
  }

  async feed(options: {
    page: number;
    limit: number;
    tag?: string;
    tags?: string;
    category?: string;
    noteType?: string;
    viewerUserId?: number;
  }): Promise<Page<PublicNoteView>> {
    const requestedTags = [
      ...(options.tag ? [options.tag] : []),
      ...(options.tags ? options.tags.split(',') : []),
    ]
      .map((name) => name.trim().toLowerCase())
      .filter((name) => name.length > 0);
    const uniqueTags = [...new Set(requestedTags)];
    const favoriteOnly = uniqueTags.includes(FAVORITE_PSEUDO_TAG);
    const recentOnly = uniqueTags.includes(RECENT_PSEUDO_TAG);
    const regularTags = uniqueTags.filter(
      (name) => name !== FAVORITE_PSEUDO_TAG && name !== RECENT_PSEUDO_TAG,
    );

    if ((favoriteOnly || recentOnly) && options.viewerUserId === undefined) {
      return { items: [], page: options.page, limit: options.limit, total: 0 };
    }

    const recentMap =
      options.viewerUserId !== undefined
        ? await this.notes.findRecentPublicViews(options.viewerUserId, RECENT_NOTES_LIMIT)
        : new Map<number, Date>();

    if (recentOnly && recentMap.size === 0) {
      return { items: [], page: options.page, limit: options.limit, total: 0 };
    }

    const recentIds = recentOnly ? [...recentMap.keys()] : undefined;
    const [rawItems, total] = await this.notes.listPublic({
      skip: recentOnly ? 0 : (options.page - 1) * options.limit,
      take: recentOnly ? recentMap.size : options.limit,
      tags: regularTags.length > 0 ? regularTags : undefined,
      favoriteForUserId: favoriteOnly ? options.viewerUserId : undefined,
      noteIds: recentIds,
      category: options.category,
      noteType: options.noteType,
    });

    const items = recentOnly
      ? [...rawItems]
          .sort(
            (a, b) =>
              (recentMap.get(b.id)?.getTime() ?? 0) - (recentMap.get(a.id)?.getTime() ?? 0) ||
              b.id - a.id,
          )
          .slice((options.page - 1) * options.limit, options.page * options.limit)
      : rawItems;

    const favIds =
      options.viewerUserId !== undefined
        ? await this.notes.findFavoritedNoteIds(
            options.viewerUserId,
            items.map((note) => note.id),
          )
        : new Set<number>();
    return {
      items: items.map((note) =>
        toPublicNoteView(note, favIds.has(note.id), {
          isRecent: recentMap.has(note.id),
          lastViewedAt: recentMap.get(note.id) ?? null,
        }),
      ),
      page: options.page,
      limit: options.limit,
      total,
    };
  }

  /**
   * One live category's notes on the Public Feed. Unknown or soft-deleted
   * slugs return 404; a live category with zero published notes returns 200
   * with an empty item list.
   */
  async categoryFeed(
    slug: string,
    options: { page: number; limit: number; viewerUserId?: number },
  ): Promise<CategoryNotesPage> {
    const category = await this.categories.requireLiveBySlug(slug);
    const [items, total] = await this.notes.listPublic({
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      category: category.slug,
    });
    const favIds =
      options.viewerUserId !== undefined
        ? await this.notes.findFavoritedNoteIds(
            options.viewerUserId,
            items.map((note) => note.id),
          )
        : new Set<number>();
    return {
      category: toCategoryView(category),
      items: items.map((note) => toPublicNoteView(note, favIds.has(note.id))),
      page: options.page,
      limit: options.limit,
      total,
    };
  }

  async readPublic(id: number, viewerUserId?: number): Promise<PublicNoteView> {
    const note = await this.notes.findPublicById(id);
    if (!note) {
      // A private, pending, deleted, banned-owner or deleted-owner note is
      // indistinguishable from one that never existed.
      throw new NotFoundException('That note does not exist');
    }
    if (viewerUserId === undefined) {
      return toPublicNoteView(note, false);
    }
    const [viewedAt, favIds] = await Promise.all([
      this.notes.recordView(viewerUserId, note.id),
      this.notes.findFavoritedNoteIds(viewerUserId, [note.id]),
    ]);
    return toPublicNoteView(note, favIds.has(note.id), {
      isRecent: true,
      lastViewedAt: viewedAt,
    });
  }

  async queue(options: { page: number; limit: number }): Promise<Page<NoteView>> {
    const [items, total] = await this.notes.listPending({
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    });
    return {
      items: items.map((note) => toNoteView(note)),
      page: options.page,
      limit: options.limit,
      total,
    };
  }

  private async requirePending(noteId: number) {
    const note = await this.notes.findLiveById(noteId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    if (note.publicationState !== PublicationState.PENDING) {
      throw new ForbiddenException('That note is not awaiting a decision');
    }
    return note;
  }
}
