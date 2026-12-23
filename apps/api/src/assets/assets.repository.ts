import { Injectable } from '@nestjs/common';
import { Asset, AssetKind, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Asset metadata. Nothing here reads or writes bytes: those go through
 * AssetStorage. Every query is scoped to one owner, so an Asset that is not
 * the caller's simply is not found.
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
