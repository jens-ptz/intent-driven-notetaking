import { Injectable } from '@nestjs/common';
import { Asset, AssetKind, NoteRight, Prisma, Role } from '@prisma/client';
import type { AccountContext } from '../auth/account-context';
import { publicNoteWhere } from '../notes/notes.repository';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Asset metadata. Nothing here reads or writes bytes: those go through
 * AssetStorage. Library queries are scoped to one owner, so an Asset that is
 * not the caller's simply is not found. The one way another reader reaches an
 * Asset is `isSharedWith`: through a Note that uses it (ADR-0013).
 */
@Injectable()
export class AssetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  listLive(ownerId: number): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  /** Deleted since `since`, bytes still stored: what can be restored. */
  listRecentlyDeleted(ownerId: number, since: Date): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { ownerId, deletedAt: { gt: since }, purgedAt: null },
      orderBy: [{ deletedAt: 'desc' }, { id: 'asc' }],
    });
  }

  async liveBytes(ownerId: number): Promise<number> {
    const total = await this.prisma.asset.aggregate({
      where: { ownerId, deletedAt: null },
      _sum: { sizeBytes: true },
    });
    return total._sum.sizeBytes ?? 0;
  }

  findOwned(ownerId: number, id: string): Promise<Asset | null> {
    return this.prisma.asset.findFirst({ where: { id, ownerId } });
  }

  findById(id: string): Promise<Asset | null> {
    return this.prisma.asset.findUnique({ where: { id } });
  }

  /** The live Notes of the Asset's own owner that use it. */
  private usingNotes(asset: Pick<Asset, 'id' | 'ownerId'>): Prisma.NoteWhereInput {
    return {
      deletedAt: null,
      assets: { some: { assetId: asset.id } },
      // Owner-only: a Note shares its owner's Assets and nobody else's. Checked
      // here as well as when the usage is recorded.
      access: { some: { isOwner: true, userId: asset.ownerId } },
    };
  }

  /**
   * Whether a Note that uses the Asset makes it readable to `reader`: anyone
   * for a Note on the Public Feed, a user holding READ on the Note, an
   * administrator for any live Note.
   */
  async isSharedWith(
    asset: Pick<Asset, 'id' | 'ownerId'>,
    reader: AccountContext | undefined,
  ): Promise<boolean> {
    const readableBy: Prisma.NoteWhereInput[] = [publicNoteWhere()];
    if (reader) {
      readableBy.push(
        reader.roles.includes(Role.ADMIN)
          ? // Any live Note. Stated, not left empty: an empty filter inside OR is dropped.
            { deletedAt: null }
          : { access: { some: { userId: reader.id, rights: { has: NoteRight.READ } } } },
      );
    }
    const note = await this.prisma.note.findFirst({
      where: { AND: [this.usingNotes(asset), { OR: readableBy }] },
      select: { id: true },
    });
    return note !== null;
  }

  /** Up to `take` of the Notes using the Asset, oldest first, and how many there are. */
  async notesUsing(
    asset: Pick<Asset, 'id' | 'ownerId'>,
    take: number,
  ): Promise<{ notes: Array<{ id: number; title: string }>; total: number }> {
    const where = this.usingNotes(asset);
    const [notes, total] = await Promise.all([
      this.prisma.note.findMany({
        where,
        select: { id: true, title: true },
        orderBy: { id: 'asc' },
        take,
      }),
      this.prisma.note.count({ where }),
    ]);
    return { notes, total };
  }

  /** For each of the owner's Assets in `ids`, how many of the owner's live Notes use it. */
  async usageCounts(ownerId: number, ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) {
      return new Map();
    }
    const rows = await this.prisma.noteAsset.groupBy({
      by: ['assetId'],
      where: {
        assetId: { in: ids },
        note: { deletedAt: null, access: { some: { isOwner: true, userId: ownerId } } },
      },
      _count: { noteId: true },
    });
    return new Map(rows.map((row) => [row.assetId, row._count.noteId]));
  }

  /** Pictures whose metadata has not been looked at for a location yet. */
  listUnchecked(): Promise<Array<Pick<Asset, 'id' | 'mimeType' | 'purgedAt'>>> {
    return this.prisma.asset.findMany({
      where: { hasLocation: null },
      select: { id: true, mimeType: true, purgedAt: true },
    });
  }

  /** The owner's Asset with this content whose bytes still exist, deleted or not. */
  findUnpurgedByHash(ownerId: number, sha256: string): Promise<Asset | null> {
    return this.prisma.asset.findFirst({ where: { ownerId, sha256, purgedAt: null } });
  }

  create(data: {
    ownerId: number;
    kind: AssetKind;
    name: string;
    mimeType: string;
    sizeBytes: number;
    sha256: string;
    hasLocation: boolean;
  }): Promise<Asset> {
    return this.prisma.asset.create({ data });
  }

  update(id: string, data: Prisma.AssetUpdateInput): Promise<Asset> {
    return this.prisma.asset.update({ where: { id }, data });
  }

  /** Deleted on or before `before` and not yet purged: due for clean-up. */
  listExpired(before: Date): Promise<Array<Pick<Asset, 'id'>>> {
    return this.prisma.asset.findMany({
      where: { deletedAt: { lte: before }, purgedAt: null },
      select: { id: true },
    });
  }
}
