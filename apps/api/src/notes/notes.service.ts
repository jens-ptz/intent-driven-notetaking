import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PublicationState } from '@prisma/client';
import { ABSTRACT_MAX_LENGTH, ERROR_CODES, type NoteView, type Page } from '@notes/shared';
import { CategoriesService } from '../categories/categories.service';
import { NoteTypesService } from '../note-types/note-types.service';
import { InvalidTagError } from '../tags/tag-normalization';
import { TagsService } from '../tags/tags.service';
import type { CreateNoteDto, UpdateNoteDto } from './dto';
import { toNoteView } from './note.view';
import { NotesRepository, type NoteWithRelations } from './notes.repository';

@Injectable()
export class NotesService {
  constructor(
    private readonly notes: NotesRepository,
    private readonly tags: TagsService,
    private readonly categories: CategoriesService,
    private readonly noteTypes: NoteTypesService,
  ) {}

  /**
   * Reading a note that is not yours is refused as if it were not there.
   *
   * Not-found rather than forbidden, so note identifiers cannot be probed to
   * learn what other people have written.
   */
  async requireOwned(id: number, ownerId: number): Promise<NoteWithRelations> {
    const note = await this.notes.findLiveOwnedBy(id, ownerId);
    if (!note) {
      throw new NotFoundException('That note does not exist');
    }
    return note;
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
        tagIds,
        categoryIds,
      }),
    );
  }

  /**
   * Editing the content of a published note returns it to moderation.
   *
   * Without this an owner could publish acceptable content and then replace the
   * body, so the approval would not apply to what is actually public (ADR-0005).
   * Only content changes trigger it. The rule is unconditional in the spec, so
   * it applies to an administrator's edit too - the administrator can approve
   * the result straight from the queue.
   */
  async update(id: number, ownerId: number, dto: UpdateNoteDto): Promise<NoteView> {
    return this.applyUpdate(await this.requireOwned(id, ownerId), dto);
  }

  /** The administrator's update: any live note, same rules as the owner's. */
  async updateAny(id: number, dto: UpdateNoteDto): Promise<NoteView> {
    return this.applyUpdate(await this.requireAny(id), dto);
  }

  private async applyUpdate(existing: NoteWithRelations, dto: UpdateNoteDto): Promise<NoteView> {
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

    return toNoteView(
      await this.notes.update(
        existing.id,
        {
          ...(dto.title === undefined ? {} : { title: dto.title }),
          ...(nextAbstract === undefined ? {} : { abstract: nextAbstract }),
          ...(dto.text === undefined ? {} : { text: dto.text }),
          ...(returnsToModeration
            ? { publicationState: PublicationState.PENDING, publishedAt: null }
            : {}),
        },
        tagIds,
        categoryIds,
      ),
    );
  }

  async deleteOwn(id: number, ownerId: number): Promise<void> {
    await this.requireOwned(id, ownerId);
    await this.notes.softDelete(id);
  }

  async listOwn(
    ownerId: number,
    options: { page: number; limit: number; tag?: string; category?: string; noteType?: string },
  ): Promise<Page<NoteView>> {
    const [items, total] = await this.notes.listOwnedBy(ownerId, {
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      tag: options.tag,
      category: options.category,
      noteType: options.noteType,
    });
    return { items: items.map(toNoteView), page: options.page, limit: options.limit, total };
  }
}
