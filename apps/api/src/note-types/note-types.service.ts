import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NoteType, Prisma } from '@prisma/client';
import {
  DEFAULT_NOTE_TYPE_SLUG,
  ERROR_CODES,
  type AdminNoteTypeList,
  type AdminNoteTypeView,
  type NoteTypeList,
  type NoteTypeView,
} from '@notes/shared';
import type { CreateNoteTypeDto, UpdateNoteTypeDto } from './dto';
import {
  InvalidNoteTypeError,
  normalizeNoteTypeDescription,
  normalizeNoteTypeName,
} from './note-type-slug';
import {
  NoteTypeLockedError,
  NoteTypeNotFoundError,
  NoteTypesRepository,
  type NoteTypeWithAdminCounts,
} from './note-types.repository';

export function toNoteTypeView(noteType: NoteType & { noteCount?: number }): NoteTypeView {
  return {
    id: noteType.id,
    name: noteType.name,
    slug: noteType.slug,
    description: noteType.description,
    sortOrder: noteType.sortOrder,
    ...(noteType.noteCount === undefined ? {} : { noteCount: noteType.noteCount }),
  };
}

function toAdminNoteTypeView(noteType: NoteTypeWithAdminCounts): AdminNoteTypeView {
  return {
    ...toNoteTypeView(noteType),
    noteCount: noteType.noteCount,
    totalNoteCount: noteType.totalNoteCount,
    locked: noteType.locked,
    templateCount: noteType.templateCount,
  };
}

@Injectable()
export class NoteTypesService {
  constructor(private readonly noteTypes: NoteTypesRepository) {}

  async listPublic(): Promise<NoteTypeList> {
    const rows = await this.noteTypes.listLiveWithPublicCounts();
    return { items: rows.map(toNoteTypeView) };
  }

  async listAdmin(): Promise<AdminNoteTypeList> {
    const rows = await this.noteTypes.listLiveWithAdminCounts();
    return { items: rows.map(toAdminNoteTypeView) };
  }

  async create(dto: CreateNoteTypeDto): Promise<AdminNoteTypeView> {
    let normalized: { name: string; slug: string };
    let description: string | null;
    const sortOrder = dto.sortOrder ?? 0;

    try {
      normalized = normalizeNoteTypeName(dto.name);
      description = normalizeNoteTypeDescription(dto.description);
    } catch (error) {
      if (error instanceof InvalidNoteTypeError) {
        throw new BadRequestException({
          statusCode: 400,
          code: ERROR_CODES.INVALID_NOTE_TYPE,
          message: error.message,
        });
      }
      throw error;
    }

    const duplicate = await this.noteTypes.findLiveBySlug(normalized.slug);
    if (duplicate) {
      throw new ConflictException({
        statusCode: 409,
        code: ERROR_CODES.NOTE_TYPE_TAKEN,
        message: `A note type with slug "${normalized.slug}" already exists`,
      });
    }

    try {
      const created = await this.noteTypes.create({
        name: normalized.name,
        slug: normalized.slug,
        description,
        sortOrder,
      });
      return toAdminNoteTypeView({
        ...created,
        noteCount: 0,
        totalNoteCount: 0,
        locked: created.slug === DEFAULT_NOTE_TYPE_SLUG,
        templateCount: 0,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          statusCode: 409,
          code: ERROR_CODES.NOTE_TYPE_TAKEN,
          message: `A note type with slug "${normalized.slug}" already exists`,
        });
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateNoteTypeDto): Promise<AdminNoteTypeView> {
    const patch: Prisma.NoteTypeUpdateInput = {};
    try {
      if (dto.name !== undefined) {
        const { name, slug } = normalizeNoteTypeName(dto.name);
        const duplicate = await this.noteTypes.findLiveBySlug(slug);
        if (duplicate && duplicate.id !== id) {
          throw new ConflictException({
            statusCode: 409,
            code: ERROR_CODES.NOTE_TYPE_TAKEN,
            message: `A note type with slug "${slug}" already exists`,
          });
        }
        patch.name = name;
        patch.slug = slug;
      }
      if (dto.description !== undefined) {
        patch.description = normalizeNoteTypeDescription(dto.description);
      }
      if (dto.sortOrder !== undefined) {
        patch.sortOrder = dto.sortOrder;
      }
    } catch (error) {
      if (error instanceof InvalidNoteTypeError) {
        throw new BadRequestException({
          statusCode: 400,
          code: ERROR_CODES.INVALID_NOTE_TYPE,
          message: error.message,
        });
      }
      throw error;
    }

    try {
      const updated = await this.noteTypes.updateIfUnused(id, patch);
      return toAdminNoteTypeView({
        ...updated,
        noteCount: 0,
        totalNoteCount: 0,
        locked: updated.slug === DEFAULT_NOTE_TYPE_SLUG,
        templateCount: await this.noteTypes.countLiveTemplates(updated.id),
      });
    } catch (error) {
      if (error instanceof NoteTypeNotFoundError) {
        throw new NotFoundException(error.message);
      }
      if (error instanceof NoteTypeLockedError) {
        throw new ConflictException({
          statusCode: 409,
          code: ERROR_CODES.NOTE_TYPE_IN_USE,
          message: error.message,
        });
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          statusCode: 409,
          code: ERROR_CODES.NOTE_TYPE_TAKEN,
          message: 'A note type with that slug already exists',
        });
      }
      throw error;
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.noteTypes.softDeleteIfUnused(id);
    } catch (error) {
      if (error instanceof NoteTypeNotFoundError) {
        throw new NotFoundException(error.message);
      }
      if (error instanceof NoteTypeLockedError) {
        throw new ConflictException({
          statusCode: 409,
          code: ERROR_CODES.NOTE_TYPE_IN_USE,
          message: error.message,
        });
      }
      throw error;
    }
  }

  /**
   * Resolves an optional `noteTypeId` on Note creation: defaults to the live
   * `standard` Note Type when omitted, and throws 400 INVALID_NOTE_TYPE if a
   * supplied id does not belong to a live Note Type.
   */
  async resolveForCreate(noteTypeId: number | undefined): Promise<number> {
    if (noteTypeId === undefined) {
      const standard = await this.noteTypes.findLiveBySlug(DEFAULT_NOTE_TYPE_SLUG);
      if (!standard) {
        throw new BadRequestException({
          statusCode: 400,
          code: ERROR_CODES.INVALID_NOTE_TYPE,
          message: 'Default standard note type is not initialized',
        });
      }
      return standard.id;
    }

    const found = await this.noteTypes.findLiveById(noteTypeId);
    if (!found) {
      throw new BadRequestException({
        statusCode: 400,
        code: ERROR_CODES.INVALID_NOTE_TYPE,
        message: 'That note type does not exist',
      });
    }
    return found.id;
  }
}
