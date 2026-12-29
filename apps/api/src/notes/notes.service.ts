import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EditorialStatus, NoteRight, PublicationState } from '@prisma/client';
import {
  ABSTRACT_MAX_LENGTH,
  COLLABORATOR_RIGHTS,
  EDITORIAL_STATUS_SLUGS,
  ERROR_CODES,
  FAVORITE_PSEUDO_TAG,
  NOTE_RIGHTS,
  READER_RIGHTS,
  RECENT_NOTES_LIMIT,
  RECENT_PSEUDO_TAG,
  type FavoriteStatusView,
  type NoteAccessList,
  type NoteAccessScope,
  type NoteAccessView,
  type NoteView,
  type Page,
} from '@notes/shared';
import { CategoriesService } from '../categories/categories.service';
import { NoteTypesService } from '../note-types/note-types.service';
import { InvalidTagError } from '../tags/tag-normalization';
import { TagsService } from '../tags/tags.service';
import { UsersRepository } from '../users/users.repository';
import type { CreateNoteDto, GrantNoteAccessDto, UpdateNoteDto } from './dto';
import { toNoteAccessViews, toNoteView } from './note.view';
import { NotesRepository, type NoteWithRelations } from './notes.repository';

const STATUS_TOKEN_MAP: Record<string, EditorialStatus> = Object.entries(
  EDITORIAL_STATUS_SLUGS,
).reduce<Record<string, EditorialStatus>>((acc, [enumKey, slug]) => {
  const value = enumKey as EditorialStatus;
  acc[slug] = value;
  acc[enumKey.toLowerCase()] = value;
  return acc;
}, {});

function parseEditorialStatusFilter(raw: string | undefined): EditorialStatus[] | undefined {
  if (raw === undefined) {
    return undefined;
  }
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length === 0) {
    return undefined;
  }
  if (trimmed === 'none') {
    return [];
  }
  const result = new Set<EditorialStatus>();
  for (const part of trimmed.split(',')) {
    const token = part.trim();
    if (!token) {
      continue;
    }
    const mapped = STATUS_TOKEN_MAP[token];
    if (!mapped) {
      throw new BadRequestException(`Unknown editorial status "${token}"`);
    }
    result.add(mapped);
  }
  return [...result];
}

@Injectable()
export class NotesService {
  constructor(
    private readonly notes: NotesRepository,
    private readonly tags: TagsService,
    private readonly categories: CategoriesService,
    private readonly noteTypes: NoteTypesService,
    private readonly users: UsersRepository,
  ) {}

  /**
   * Reading a note you have no access to is refused as if it were not there.
   *
   * Not-found rather than forbidden, so note identifiers cannot be probed to
   * learn what other people have written.
   */
  async requireAccess(
    id: number,
    userId: number,
  ): Promise<{ note: NoteWithRelations; access: NoteWithRelations['access'][number] }> {
    const note = await this.notes.findLiveAccessibleBy(id, userId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    const access = note.access.find((entry) => entry.userId === userId);
    if (!access || !access.rights.includes(NoteRight.READ)) {
      throw new NotFoundException('That note does not exist');
    }
    return { note, access };
  }

  async requireRight(
    id: number,
    userId: number,
    right: NoteRight,
  ): Promise<{ note: NoteWithRelations; access: NoteWithRelations['access'][number] }> {
    const result = await this.requireAccess(id, userId);
    if (!result.access.rights.includes(right)) {
      throw new ForbiddenException('You do not have permission to perform this action on that note');
    }
    return result;
  }

  async requireAny(id: number): Promise<NoteWithRelations> {
    const note = await this.notes.findLiveById(id);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    return note;
  }

  private async resolveTags(inputs: readonly string[] | undefined): Promise<number[] | undefined> {
    if (inputs === undefined) {
      return undefined;
    }
    try {
      return (await this.tags.resolve(inputs)).map((tag) => tag.id);
    } catch (error) {
      if (error instanceof InvalidTagError) {
        throw new BadRequestException({
          statusCode: 400,
          code: ERROR_CODES.INVALID_TAG,
          message: error.message,
        });
      }
      throw error;
    }
  }

  private normalizeAbstract(raw: string | null | undefined): string | null {
    if (raw === undefined || raw === null) {
      return null;
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return null;
    }
    if (trimmed.length > ABSTRACT_MAX_LENGTH) {
      throw new BadRequestException(
        `Abstract must be at most ${ABSTRACT_MAX_LENGTH} characters`,
      );
    }
    return trimmed;
  }

  async create(ownerId: number, dto: CreateNoteDto): Promise<NoteView> {
    const abstract = this.normalizeAbstract(dto.abstract);
    const noteTypeId = await this.noteTypes.resolveForCreate(dto.noteTypeId);
    const tagIds = (await this.resolveTags(dto.tags)) ?? [];
    const categoryIds = (await this.categories.resolveLiveIds(dto.categoryIds)) ?? [];
    return toNoteView(
      await this.notes.create({
        title: dto.title,
        abstract,
        text: dto.text,
        ownerId,
        noteTypeId,
        editorialStatus: dto.editorialStatus as EditorialStatus | undefined,
        tagIds,
        categoryIds,
      }),
      ownerId,
      false,
    );
  }

  async read(id: number, userId: number): Promise<NoteView> {
    const { note } = await this.requireAccess(id, userId);
    const [viewedAt, favIds] = await Promise.all([
      this.notes.recordView(userId, note.id),
      this.notes.findFavoritedNoteIds(userId, [note.id]),
    ]);
    return toNoteView(note, userId, favIds.has(note.id), {
      isRecent: true,
      lastViewedAt: viewedAt,
    });
  }

  async addFavorite(id: number, userId: number): Promise<FavoriteStatusView> {
    const note = await this.notes.findReadableBy(id, userId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    await this.notes.addFavorite(userId, id);
    return { noteId: id, isFavorite: true };
  }

  async removeFavorite(id: number, userId: number): Promise<FavoriteStatusView> {
    const note = await this.notes.findReadableBy(id, userId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    await this.notes.removeFavorite(userId, id);
    return { noteId: id, isFavorite: false };
  }

  /**
   * Editing the content of a published note returns it to moderation.
   *
   * Without this an owner or collaborator could publish acceptable content and
   * then replace the body, so the approval would not apply to what is actually
   * public (ADR-0005). Only content changes trigger it. The rule is
   * unconditional in the spec, so it applies to an administrator's edit too -
   * the administrator can approve the result straight from the queue.
   */
  async update(id: number, userId: number, dto: UpdateNoteDto): Promise<NoteView> {
    const { note } = await this.requireRight(id, userId, NoteRight.EDIT);
    return this.applyUpdate(note, dto, userId);
  }

  /** The administrator's update: any live note, same rules as the owner's. */
  async updateAny(id: number, dto: UpdateNoteDto): Promise<NoteView> {
    return this.applyUpdate(await this.requireAny(id), dto);
  }

  private async applyUpdate(
    existing: NoteWithRelations,
    dto: UpdateNoteDto,
    viewerUserId?: number,
  ): Promise<NoteView> {
    const nextAbstract =
      dto.abstract === undefined ? undefined : this.normalizeAbstract(dto.abstract);
    const tagIds = await this.resolveTags(dto.tags);
    const categoryIds = await this.categories.resolveLiveIds(dto.categoryIds);

    const contentChanged =
      (dto.title !== undefined && dto.title !== existing.title) ||
      (nextAbstract !== undefined && nextAbstract !== existing.abstract) ||
      (dto.text !== undefined && dto.text !== existing.text) ||
      tagIds !== undefined ||
      categoryIds !== undefined;

    const returnsToModeration =
      contentChanged && existing.publicationState === PublicationState.PUBLISHED;

    const updated = await this.notes.update(
      existing.id,
      {
        ...(dto.title === undefined ? {} : { title: dto.title }),
        ...(nextAbstract === undefined ? {} : { abstract: nextAbstract }),
        ...(dto.text === undefined ? {} : { text: dto.text }),
        ...(dto.editorialStatus === undefined
          ? {}
          : { editorialStatus: dto.editorialStatus as EditorialStatus }),
        ...(returnsToModeration
          ? { publicationState: PublicationState.PENDING, publishedAt: null }
          : {}),
      },
      tagIds,
      categoryIds,
      // A note that is pending or published stays within the public's reach
      // (or one decision away from it), so its pictures are checked on save.
      { guardLocation: existing.publicationState !== PublicationState.PRIVATE },
    );
    const isFavorite =
      viewerUserId === undefined
        ? undefined
        : (await this.notes.findFavoritedNoteIds(viewerUserId, [updated.id])).has(updated.id);
    return toNoteView(updated, viewerUserId, isFavorite);
  }

  async deleteAccessible(id: number, userId: number): Promise<void> {
    await this.requireRight(id, userId, NoteRight.DELETE);
    await this.notes.softDelete(id);
  }

  async listAccessible(
    userId: number,
    options: {
      page: number;
      limit: number;
      tag?: string;
      tags?: string;
      category?: string;
      noteType?: string;
      status?: string;
      access?: NoteAccessScope;
    },
  ): Promise<Page<NoteView>> {
    const editorialStatuses = parseEditorialStatusFilter(options.status);
    if (editorialStatuses && editorialStatuses.length === 0) {
      return { items: [], page: options.page, limit: options.limit, total: 0 };
    }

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

    const recentMap = await this.notes.findRecentAccessibleViews(userId, RECENT_NOTES_LIMIT);
    if (recentOnly && recentMap.size === 0) {
      return { items: [], page: options.page, limit: options.limit, total: 0 };
    }

    const recentIds = recentOnly ? [...recentMap.keys()] : undefined;
    const [rawItems, total] = await this.notes.listAccessibleBy(userId, {
      skip: recentOnly ? 0 : (options.page - 1) * options.limit,
      take: recentOnly ? recentMap.size : options.limit,
      tags: regularTags.length > 0 ? regularTags : undefined,
      favoriteOnly,
      noteIds: recentIds,
      category: options.category,
      noteType: options.noteType,
      editorialStatuses,
      access: options.access,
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

    const favIds = await this.notes.findFavoritedNoteIds(
      userId,
      items.map((note) => note.id),
    );
    return {
      items: items.map((note) =>
        toNoteView(note, userId, favIds.has(note.id), {
          isRecent: recentMap.has(note.id),
          lastViewedAt: recentMap.get(note.id) ?? null,
        }),
      ),
      page: options.page,
      limit: options.limit,
      total,
    };
  }

  async listAccess(id: number, userId: number): Promise<NoteAccessList> {
    const { note } = await this.requireAccess(id, userId);
    return { items: toNoteAccessViews(note) };
  }

  private resolveGrantRights(dto: GrantNoteAccessDto): NoteRight[] {
    const hasPreset = dto.preset !== undefined;
    const hasRights = dto.rights !== undefined;
    if (hasPreset === hasRights) {
      throw new BadRequestException('Specify either preset or rights, not both');
    }

    if (hasPreset) {
      return (dto.preset === 'collaborator' ? [...COLLABORATOR_RIGHTS] : [...READER_RIGHTS]) as NoteRight[];
    }

    const requested = dto.rights ?? [];
    if (requested.length === 0) {
      throw new BadRequestException('At least one right is required');
    }
    if (requested.includes('TRANSFER_OWNERSHIP')) {
      throw new ForbiddenException('Ownership transfer cannot be granted via sharing');
    }
    const set = new Set<string>(requested);
    // EDIT, DELETE, and SHARE always imply READ.
    set.add(NoteRight.READ);
    return NOTE_RIGHTS.filter((right) => set.has(right)) as NoteRight[];
  }

  async grantAccess(
    id: number,
    actorId: number,
    targetUserName: string,
    dto: GrantNoteAccessDto,
  ): Promise<NoteAccessView> {
    const { note, access: actorAccess } = await this.requireRight(id, actorId, NoteRight.SHARE);
    const desiredRights = this.resolveGrantRights(dto);

    // No privilege escalation: caller may only grant rights they hold themselves.
    for (const right of desiredRights) {
      if (!actorAccess.rights.includes(right)) {
        throw new ForbiddenException(`You cannot grant ${right} because you do not hold it`);
      }
    }

    const target = await this.users.findLiveByUserName(targetUserName);
    if (!target) {
      throw new NotFoundException('That account does not exist');
    }
    if (target.bannedAt !== null) {
      throw new ConflictException({
        statusCode: 409,
        code: ERROR_CODES.TARGET_ACCOUNT_BANNED,
        message: 'Cannot share a note with a banned account',
      });
    }

    const existingTarget = note.access.find((entry) => entry.userId === target.id);
    if (existingTarget?.isOwner) {
      throw new ForbiddenException('Cannot modify the owner access entry');
    }

    await this.notes.upsertNonOwnerAccess(id, target.id, desiredRights);
    return {
      userId: target.id,
      userName: target.userName,
      isOwner: false,
      rights: desiredRights,
    };
  }

  async revokeAccess(id: number, actorId: number, targetUserName: string): Promise<void> {
    const { note, access: actorAccess } = await this.requireAccess(id, actorId);
    const targetEntry = note.access.find(
      (entry) => entry.user.userName === targetUserName && entry.user.deletedAt === null,
    );

    const isSelfLeave =
      actorAccess.user.userName === targetUserName || targetEntry?.userId === actorId;
    if (isSelfLeave) {
      if (actorAccess.isOwner) {
        throw new ForbiddenException('The owner cannot leave without transferring ownership');
      }
      await this.notes.deleteNonOwnerAccess(id, actorId);
      return;
    }

    if (!actorAccess.rights.includes(NoteRight.SHARE)) {
      throw new ForbiddenException('You do not have permission to revoke access on that note');
    }
    if (!targetEntry) {
      throw new NotFoundException('That user does not have access to this note');
    }
    if (targetEntry.isOwner) {
      throw new ForbiddenException('Cannot revoke the owner access entry');
    }

    await this.notes.deleteNonOwnerAccess(id, targetEntry.userId);
  }

  async transferOwnership(
    id: number,
    actorId: number,
    targetUserName: string,
  ): Promise<NoteView> {
    const { access: actorAccess } = await this.requireAccess(id, actorId);
    if (!actorAccess.isOwner || !actorAccess.rights.includes(NoteRight.TRANSFER_OWNERSHIP)) {
      throw new ForbiddenException('Only the owner can transfer ownership');
    }

    const target = await this.users.findLiveByUserName(targetUserName);
    if (!target) {
      throw new NotFoundException('That account does not exist');
    }
    if (target.bannedAt !== null) {
      throw new ConflictException({
        statusCode: 409,
        code: ERROR_CODES.TARGET_ACCOUNT_BANNED,
        message: 'Cannot transfer ownership to a banned account',
      });
    }
    if (target.id === actorId) {
      throw new BadRequestException({
        statusCode: 400,
        code: ERROR_CODES.ALREADY_OWNER,
        message: 'That account already owns this note',
      });
    }

    const updated = await this.notes.transferOwnership(id, actorId, target.id);
    return toNoteView(updated, actorId);
  }
}
