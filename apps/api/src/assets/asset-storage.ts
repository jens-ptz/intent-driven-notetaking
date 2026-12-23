import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Where Asset bytes live. Everything outside this file reaches bytes only
 * through this port, so the backend is a deployment choice (ADR-0012).
 */
export abstract class AssetStorage {
  abstract put(assetId: string, bytes: Buffer): Promise<void>;
  /** The whole content, or `length` bytes from `start`. Null when nothing is stored. */
  abstract get(assetId: string, range?: { start: number; length: number }): Promise<Buffer | null>;
  abstract remove(assetId: string): Promise<void>;
}

/** Bytes in the `asset_blobs` table: one database dump stays a complete backup. */
@Injectable()
export class PostgresAssetStorage extends AssetStorage {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async put(assetId: string, bytes: Buffer): Promise<void> {
    await this.prisma.assetBlob.upsert({
      where: { assetId },
      create: { assetId, bytes },
      update: { bytes },
    });
  }

  async get(assetId: string, range?: { start: number; length: number }): Promise<Buffer | null> {
    if (!range) {
      const blob = await this.prisma.assetBlob.findUnique({ where: { assetId } });
      return blob ? Buffer.from(blob.bytes) : null;
    }
    // Sliced in SQL, so seeking in audio or video never loads the whole file.
    // The casts matter: numbers arrive as bigint, and substring() on bytea wants integers.
    const rows = await this.prisma.$queryRaw<Array<{ slice: Uint8Array }>>`
      SELECT substring("bytes" FROM ${range.start + 1}::int FOR ${range.length}::int) AS slice
      FROM "asset_blobs" WHERE "asset_id" = ${assetId}`;
    return rows[0] ? Buffer.from(rows[0].slice) : null;
  }

  async remove(assetId: string): Promise<void> {
    await this.prisma.assetBlob.deleteMany({ where: { assetId } });
  }
}
