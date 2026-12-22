import { Injectable } from '@nestjs/common';
import { NoteTypeTemplate, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export class NoteTemplateNotFoundError extends Error {
  constructor(message = 'That note template does not exist') {
    super(message);
  }
}

/**
 * Note Templates of a Note Type. Every read and write is scoped to live rows
 * of both the template and its Note Type (ADR-0004). Nothing here consults the
 * Note Type's usage lock: a template is copied into a Note by value, so no
 * existing Note depends on it.
 */
@Injectable()
export class NoteTemplatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async liveNoteTypeExists(noteTypeId: number): Promise<boolean> {
    const found = await this.prisma.noteType.findFirst({
      where: { id: noteTypeId, deletedAt: null },
      select: { id: true },
    });
    return found !== null;
  }

  listLive(noteTypeId: number): Promise<NoteTypeTemplate[]> {
    return this.prisma.noteTypeTemplate.findMany({
      where: { noteTypeId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  findLive(noteTypeId: number, id: number): Promise<NoteTypeTemplate | null> {
    return this.prisma.noteTypeTemplate.findFirst({ where: { id, noteTypeId, deletedAt: null } });
  }

  findLiveByName(noteTypeId: number, name: string): Promise<NoteTypeTemplate | null> {
    return this.prisma.noteTypeTemplate.findFirst({ where: { noteTypeId, name, deletedAt: null } });
  }

  create(data: {
    noteTypeId: number;
    name: string;
    body: string;
    sortOrder: number;
  }): Promise<NoteTypeTemplate> {
    return this.prisma.noteTypeTemplate.create({ data });
  }

  async update(
    noteTypeId: number,
    id: number,
    data: Prisma.NoteTypeTemplateUpdateManyMutationInput,
  ): Promise<NoteTypeTemplate> {
    const { count } = await this.prisma.noteTypeTemplate.updateMany({
      where: { id, noteTypeId, deletedAt: null },
      data,
    });
    if (count === 0) {
      throw new NoteTemplateNotFoundError();
    }
    return this.prisma.noteTypeTemplate.findUniqueOrThrow({ where: { id } });
  }

  async softDelete(noteTypeId: number, id: number): Promise<void> {
    const { count } = await this.prisma.noteTypeTemplate.updateMany({
      where: { id, noteTypeId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) {
      throw new NoteTemplateNotFoundError();
    }
  }
}
