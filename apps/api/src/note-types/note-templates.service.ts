import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NoteTypeTemplate, Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  NOTE_TEMPLATE_BODY_MAX_LENGTH,
  NOTE_TEMPLATE_NAME_MAX_LENGTH,
  type NoteTemplateList,
  type NoteTemplateView,
} from '@notes/shared';
import type { CreateNoteTemplateDto, UpdateNoteTemplateDto } from './dto';
import { NoteTemplateNotFoundError, NoteTemplatesRepository } from './note-templates.repository';

function toNoteTemplateView(template: NoteTypeTemplate): NoteTemplateView {
  return {
    id: template.id,
    noteTypeId: template.noteTypeId,
    name: template.name,
    body: template.body,
    sortOrder: template.sortOrder,
  };
}

/** Trimmed, 1 to 64 characters. */
function normalizeName(raw: string): string {
  const name = raw.trim();
  if (name.length === 0 || name.length > NOTE_TEMPLATE_NAME_MAX_LENGTH) {
    throw new BadRequestException(
      `A note template name must be 1 to ${NOTE_TEMPLATE_NAME_MAX_LENGTH} characters`,
    );
  }
  return name;
}

/**
 * Stored byte-for-byte, like a note's text; only its length is checked, and a
 * body of nothing but whitespace counts as empty.
 */
function validateBody(body: string): string {
  if (body.trim().length === 0 || body.length > NOTE_TEMPLATE_BODY_MAX_LENGTH) {
    throw new BadRequestException(
      `A note template body must be 1 to ${NOTE_TEMPLATE_BODY_MAX_LENGTH} characters`,
    );
  }
  return body;
}

function nameTaken(name: string): ConflictException {
  return new ConflictException({
    statusCode: 409,
    code: ERROR_CODES.NOTE_TEMPLATE_TAKEN,
    message: `This note type already has a template named "${name}"`,
  });
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class NoteTemplatesService {
  constructor(private readonly templates: NoteTemplatesRepository) {}

  private async requireLiveNoteType(noteTypeId: number): Promise<void> {
    if (!(await this.templates.liveNoteTypeExists(noteTypeId))) {
      throw new NotFoundException('That note type does not exist');
    }
  }

  async list(noteTypeId: number): Promise<NoteTemplateList> {
    await this.requireLiveNoteType(noteTypeId);
    const rows = await this.templates.listLive(noteTypeId);
    return { items: rows.map(toNoteTemplateView) };
  }

  async create(noteTypeId: number, dto: CreateNoteTemplateDto): Promise<NoteTemplateView> {
    const name = normalizeName(dto.name);
    const body = validateBody(dto.body);
    await this.requireLiveNoteType(noteTypeId);

    if (await this.templates.findLiveByName(noteTypeId, name)) {
      throw nameTaken(name);
    }
    try {
      const created = await this.templates.create({
        noteTypeId,
        name,
        body,
        sortOrder: dto.sortOrder ?? 0,
      });
      return toNoteTemplateView(created);
    } catch (error) {
      // Two administrators racing for the same name: the partial unique index decides.
      if (isUniqueViolation(error)) {
        throw nameTaken(name);
      }
      throw error;
    }
  }

  async update(
    noteTypeId: number,
    id: number,
    dto: UpdateNoteTemplateDto,
  ): Promise<NoteTemplateView> {
    const patch: Prisma.NoteTypeTemplateUpdateManyMutationInput = {};
    if (dto.name !== undefined) {
      patch.name = normalizeName(dto.name);
    }
    if (dto.body !== undefined) {
      patch.body = validateBody(dto.body);
    }
    if (dto.sortOrder !== undefined) {
      patch.sortOrder = dto.sortOrder;
    }
    await this.requireLiveNoteType(noteTypeId);

    if (typeof patch.name === 'string') {
      const duplicate = await this.templates.findLiveByName(noteTypeId, patch.name);
      if (duplicate && duplicate.id !== id) {
        throw nameTaken(patch.name);
      }
    }
    try {
      return toNoteTemplateView(await this.templates.update(noteTypeId, id, patch));
    } catch (error) {
      if (error instanceof NoteTemplateNotFoundError) {
        throw new NotFoundException(error.message);
      }
      if (isUniqueViolation(error) && typeof patch.name === 'string') {
        throw nameTaken(patch.name);
      }
      throw error;
    }
  }

  async remove(noteTypeId: number, id: number): Promise<void> {
    await this.requireLiveNoteType(noteTypeId);
    try {
      await this.templates.softDelete(noteTypeId, id);
    } catch (error) {
      if (error instanceof NoteTemplateNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
