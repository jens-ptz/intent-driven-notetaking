import { Injectable } from '@nestjs/common';
import { Tag } from '@prisma/client';
import { RECENT_NOTES_LIMIT } from '@notes/shared';
import { publicNoteWhere } from '../notes/notes.repository';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeTags } from './tag-normalization';

/**
 * Tags are shared reference data: never soft-deleted, and a tag left on zero
 * notes is retained so a later note can reuse the same row (ADR-0004 keeps
 * cleanup out of the picture entirely).
 */
@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Resolves free text to tag rows, creating the ones that do not exist yet. */
  async resolve(inputs: readonly string[]): Promise<Tag[]> {
    const names = normalizeTags(inputs);
    const resolved: Tag[] = [];

    for (const name of names) {
      resolved.push(
        await this.prisma.tag.upsert({
          where: { name },
          create: { name },
          update: {},
        }),
      );
    }

    return resolved;
  }

  /**
   * The Tag Index: every tag carried by at least one note on the Public Feed,
   * in name order, with each tag's published note count. A tag used only on
   * private or pending notes, only by a banned or deleted owner, or by no note
   * at all is left out, so the index never names or counts unpublished notes.
   */
  async listPublic(): Promise<Array<Tag & { noteCount: number }>> {
    const visible = publicNoteWhere();
    const rows = await this.prisma.tag.findMany({
      where: { notes: { some: { note: visible } } },
      include: { _count: { select: { notes: { where: { note: visible } } } } },
      orderBy: { name: 'asc' },
    });
    return rows.map(({ _count, ...tag }) => ({ ...tag, noteCount: _count.notes }));
  }

  countPublicFavorites(userId: number): Promise<number> {
    return this.prisma.noteFavorite.count({
      where: {
        userId,
        note: publicNoteWhere(),
      },
    });
  }

  async countPublicRecent(userId: number): Promise<number> {
    const count = await this.prisma.noteViewRecord.count({
      where: {
        userId,
        note: publicNoteWhere(),
      },
    });
    return Math.min(count, RECENT_NOTES_LIMIT);
  }

  findByName(name: string): Promise<Tag | null> {
    return this.prisma.tag.findUnique({ where: { name } });
  }
}
