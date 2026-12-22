import { Injectable } from '@nestjs/common';
import { NoteType, Prisma } from '@prisma/client';
import { DEFAULT_NOTE_TYPE_SLUG } from '@notes/shared';
import { publicNoteWhere } from '../notes/notes.repository';
import { PrismaService } from '../prisma/prisma.service';

export class NoteTypeLockedError extends Error {
  constructor(message = 'That note type is in use and cannot be changed or deleted') {
    super(message);
  }
}

export class NoteTypeNotFoundError extends Error {
  constructor(message = 'That note type does not exist') {
    super(message);
  }
}

export type NoteTypeWithAdminCounts = NoteType & {
  noteCount: number;
  totalNoteCount: number;
  locked: boolean;
  templateCount: number;
};

@Injectable()
export class NoteTypesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listLiveWithPublicCounts(): Promise<Array<NoteType & { noteCount: number }>> {
    const visible = publicNoteWhere();
    const rows = await this.prisma.noteType.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { notes: { where: visible } } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(({ _count, ...noteType }) => ({ ...noteType, noteCount: _count.notes }));
  }

  async listLiveWithAdminCounts(): Promise<NoteTypeWithAdminCounts[]> {
    const visible = publicNoteWhere();
    const rows = await this.prisma.noteType.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: {
            notes: true,
            templates: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    const publicCounts = await this.prisma.note.groupBy({
      by: ['noteTypeId'],
      where: visible,
      _count: { _all: true },
    });
    const publicById = new Map(publicCounts.map((row) => [row.noteTypeId, row._count._all]));

    return rows.map(({ _count, ...noteType }) => {
      const totalNoteCount = _count.notes;
      return {
        ...noteType,
        noteCount: publicById.get(noteType.id) ?? 0,
        totalNoteCount,
        locked: noteType.slug === DEFAULT_NOTE_TYPE_SLUG || totalNoteCount > 0,
        templateCount: _count.templates,
      };
    });
  }

  findLiveById(id: number): Promise<NoteType | null> {
    return this.prisma.noteType.findFirst({ where: { id, deletedAt: null } });
  }

  countLiveTemplates(noteTypeId: number): Promise<number> {
    return this.prisma.noteTypeTemplate.count({ where: { noteTypeId, deletedAt: null } });
  }

  findLiveBySlug(slug: string): Promise<NoteType | null> {
    return this.prisma.noteType.findFirst({ where: { slug, deletedAt: null } });
  }

  create(data: {
    name: string;
    slug: string;
    description: string | null;
    sortOrder: number;
  }): Promise<NoteType> {
    return this.prisma.noteType.create({ data });
  }

  /**
   * Atomically verifies the NoteType is live, non-default, and referenced by
   * zero Notes (live OR soft-deleted) before applying an update.
   */
  updateIfUnused(id: number, data: Prisma.NoteTypeUpdateInput): Promise<NoteType> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "note_types" WHERE "id" = ${id} AND "deleted_at" IS NULL FOR UPDATE`;
      const existing = await tx.noteType.findFirst({ where: { id, deletedAt: null } });
      if (!existing) {
        throw new NoteTypeNotFoundError();
      }
      if (existing.slug === DEFAULT_NOTE_TYPE_SLUG) {
        throw new NoteTypeLockedError('The default standard note type cannot be changed or deleted');
      }
      const usageCount = await tx.note.count({ where: { noteTypeId: id } });
      if (usageCount > 0) {
        throw new NoteTypeLockedError();
      }
      return tx.noteType.update({ where: { id }, data });
    });
  }

  /**
   * Atomically verifies the NoteType is live, non-default, and referenced by
   * zero Notes (live OR soft-deleted) before soft-deleting it (ADR-0004).
   */
  softDeleteIfUnused(id: number): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "note_types" WHERE "id" = ${id} AND "deleted_at" IS NULL FOR UPDATE`;
      const existing = await tx.noteType.findFirst({ where: { id, deletedAt: null } });
      if (!existing) {
        throw new NoteTypeNotFoundError();
      }
      if (existing.slug === DEFAULT_NOTE_TYPE_SLUG) {
        throw new NoteTypeLockedError('The default standard note type cannot be changed or deleted');
      }
      const usageCount = await tx.note.count({ where: { noteTypeId: id } });
      if (usageCount > 0) {
        throw new NoteTypeLockedError();
      }
      const deletedAt = new Date();
      // Its templates go with it, so no live template is left under a dead type.
      await tx.noteTypeTemplate.updateMany({
        where: { noteTypeId: id, deletedAt: null },
        data: { deletedAt },
      });
      await tx.noteType.update({ where: { id }, data: { deletedAt } });
    });
  }
}
