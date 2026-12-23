import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Asset, AssetKind as DbAssetKind, Prisma } from '@prisma/client';
import {
  ASSET_LIBRARY_MAX_BYTES,
  ASSET_MAX_BYTES,
  ASSET_NAME_MAX_LENGTH,
  ASSET_RETENTION_DAYS,
  ERROR_CODES,
  type AssetKind,
  type AssetList,
  type AssetView,
} from '@notes/shared';
import { AssetStorage } from './asset-storage';
import { AssetsRepository } from './assets.repository';
import { detectMedia } from './media-type';
import { validateSvg } from './svg-validation';

const RETENTION_MS = ASSET_RETENTION_DAYS * 24 * 60 * 60 * 1000;

const TO_DB_KIND: Record<AssetKind, DbAssetKind> = {
  image: DbAssetKind.IMAGE,
  audio: DbAssetKind.AUDIO,
  video: DbAssetKind.VIDEO,
};
const FROM_DB_KIND: Record<DbAssetKind, AssetKind> = {
  IMAGE: 'image',
  AUDIO: 'audio',
  VIDEO: 'video',
};

export interface UploadedFile {
  buffer: Buffer;
  originalName: string;
}

export interface AssetContent {
  asset: Asset;
  bytes: Buffer;
  /** Set when a byte range was served rather than the whole file. */
  range?: { start: number; end: number };
}

function restorableUntil(asset: Asset): Date | null {
  return asset.deletedAt ? new Date(asset.deletedAt.getTime() + RETENTION_MS) : null;
}

/** Still within the grace period, with its bytes in place (ADR-0011). */
function isRestorable(asset: Asset, now: Date): boolean {
  const until = restorableUntil(asset);
  return until !== null && asset.purgedAt === null && until.getTime() > now.getTime();
}

function toAssetView(asset: Asset): AssetView {
  return {
    id: asset.id,
    name: asset.name,
    kind: FROM_DB_KIND[asset.kind],
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    createdAt: asset.createdAt.toISOString(),
    deletedAt: asset.deletedAt ? asset.deletedAt.toISOString() : null,
    restorableUntil: restorableUntil(asset)?.toISOString() ?? null,
  };
}

function normalizeName(raw: string): string {
  const name = raw.trim();
  if (name.length === 0 || name.length > ASSET_NAME_MAX_LENGTH) {
    throw new BadRequestException(`An asset name must be 1 to ${ASSET_NAME_MAX_LENGTH} characters`);
  }
  return name;
}

function libraryFull(): ConflictException {
  return new ConflictException({
    statusCode: 409,
    code: ERROR_CODES.ASSET_LIBRARY_FULL,
    message: 'Your asset library is full',
    limitBytes: ASSET_LIBRARY_MAX_BYTES,
  });
}

@Injectable()
export class AssetsService {
  constructor(
    private readonly assets: AssetsRepository,
    private readonly storage: AssetStorage,
  ) {}

  async list(ownerId: number, deleted: boolean): Promise<AssetList> {
    const rows = deleted
      ? await this.assets.listRecentlyDeleted(ownerId, new Date(Date.now() - RETENTION_MS))
      : await this.assets.listLive(ownerId);
    return {
      items: rows.map(toAssetView),
      usedBytes: await this.assets.liveBytes(ownerId),
      limitBytes: ASSET_LIBRARY_MAX_BYTES,
    };
  }

  /**
   * Adds a file to the library. The checks run in a fixed order so that each
   * refusal is about one thing: type, then size for that type, then SVG
   * safety, then whether the owner already has this content, then the total.
   */
  async upload(
    ownerId: number,
    file: UploadedFile,
    requestedName?: string,
  ): Promise<{ asset: AssetView; created: boolean }> {
    const media = detectMedia(file.buffer);
    if (!media) {
      throw new HttpException(
        {
          statusCode: 415,
          code: ERROR_CODES.ASSET_TYPE_NOT_ALLOWED,
          message: 'Only image, audio and video files of the accepted types can be uploaded',
        },
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      );
    }

    const sizeBytes = file.buffer.length;
    const limitBytes = ASSET_MAX_BYTES[media.kind];
    if (sizeBytes > limitBytes) {
      throw new HttpException(
        {
          statusCode: 413,
          code: ERROR_CODES.ASSET_TOO_LARGE,
          message: `The file is larger than the limit for ${media.kind} files`,
          kind: media.kind,
          sizeBytes,
          limitBytes,
        },
        HttpStatus.PAYLOAD_TOO_LARGE,
      );
    }

    if (media.mimeType === 'image/svg+xml') {
      const reason = validateSvg(file.buffer.toString('utf8').replace(/^\uFEFF/, ''));
      if (reason) {
        throw new HttpException(
          {
            statusCode: 422,
            code: ERROR_CODES.ASSET_SVG_REJECTED,
            message: `The SVG is not a plain drawing: ${reason}`,
            reason,
          },
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
    }

    const name = normalizeName(
      requestedName !== undefined && requestedName.trim() !== '' ? requestedName : file.originalName,
    );
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');

    const existing = await this.assets.findUnpurgedByHash(ownerId, sha256);
    if (existing) {
      if (existing.deletedAt === null) {
        return { asset: toAssetView(existing), created: false };
      }
      if (isRestorable(existing, new Date())) {
        return { asset: toAssetView(await this.restoreRow(ownerId, existing)), created: false };
      }
      // Past its grace period but not cleaned up yet: finish that now, so the
      // file can come back as a new Asset.
      await this.purge(existing.id);
    }

    if ((await this.assets.liveBytes(ownerId)) + sizeBytes > ASSET_LIBRARY_MAX_BYTES) {
      throw libraryFull();
    }

    try {
      const created = await this.assets.create({
        ownerId,
        kind: TO_DB_KIND[media.kind],
        name,
        mimeType: media.mimeType,
        sizeBytes,
        sha256,
      });
      await this.storage.put(created.id, file.buffer);
      return { asset: toAssetView(created), created: true };
    } catch (error) {
      // The same file uploaded twice at once: the unique index let one through.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const winner = await this.assets.findUnpurgedByHash(ownerId, sha256);
        if (winner) {
          return { asset: toAssetView(winner), created: false };
        }
      }
      throw error;
    }
  }

  /** An Asset the caller owns and may still see: live, or recently deleted. */
  private async requireVisible(ownerId: number, id: string): Promise<Asset> {
    const asset = await this.assets.findOwned(ownerId, id);
    if (!asset || (asset.deletedAt !== null && !isRestorable(asset, new Date()))) {
      throw new NotFoundException('That asset does not exist');
    }
    return asset;
  }

  private async requireLive(ownerId: number, id: string): Promise<Asset> {
    const asset = await this.assets.findOwned(ownerId, id);
    if (!asset || asset.deletedAt !== null) {
      throw new NotFoundException('That asset does not exist');
    }
    return asset;
  }

  async describe(ownerId: number, id: string): Promise<AssetView> {
    return toAssetView(await this.requireVisible(ownerId, id));
  }

  /**
   * The bytes of an Asset, or the requested slice. `rangeHeader` is the raw
   * `Range` header; anything but one satisfiable `bytes=` range is ignored and
   * the whole file is served, as HTTP allows.
   */
  async content(ownerId: number, id: string, rangeHeader?: string): Promise<AssetContent> {
    const asset = await this.requireVisible(ownerId, id);
    const range = parseRange(rangeHeader, asset.sizeBytes);
    const bytes = await this.storage.get(
      asset.id,
      range ? { start: range.start, length: range.end - range.start + 1 } : undefined,
    );
    if (!bytes) {
      throw new NotFoundException('That asset does not exist');
    }
    return { asset, bytes, range };
  }

  async rename(ownerId: number, id: string, rawName: string): Promise<AssetView> {
    const name = normalizeName(rawName);
    const asset = await this.requireLive(ownerId, id);
    return toAssetView(await this.assets.update(asset.id, { name }));
  }

  async remove(ownerId: number, id: string): Promise<void> {
    const asset = await this.requireLive(ownerId, id);
    await this.assets.update(asset.id, { deletedAt: new Date() });
  }

  async restore(ownerId: number, id: string): Promise<AssetView> {
    const asset = await this.assets.findOwned(ownerId, id);
    if (!asset) {
      throw new NotFoundException('That asset does not exist');
    }
    if (asset.deletedAt === null) {
      return toAssetView(asset);
    }
    if (!isRestorable(asset, new Date())) {
      throw new ConflictException({
        statusCode: 409,
        code: ERROR_CODES.ASSET_PURGED,
        message: `That asset was deleted more than ${ASSET_RETENTION_DAYS} days ago and is gone for good`,
      });
    }
    return toAssetView(await this.restoreRow(ownerId, asset));
  }

  private async restoreRow(ownerId: number, asset: Asset): Promise<Asset> {
    if ((await this.assets.liveBytes(ownerId)) + asset.sizeBytes > ASSET_LIBRARY_MAX_BYTES) {
      throw libraryFull();
    }
    return this.assets.update(asset.id, { deletedAt: null });
  }

  private async purge(id: string): Promise<void> {
    await this.storage.remove(id);
    await this.assets.update(id, { purgedAt: new Date() });
  }

  /**
   * Removes the bytes of every Asset deleted more than the retention period
   * ago, keeping its row (ADR-0011). Safe to run at any time and repeatedly.
   */
  async cleanup(): Promise<{ purged: number }> {
    const expired = await this.assets.listExpired(new Date(Date.now() - RETENTION_MS));
    for (const { id } of expired) {
      await this.purge(id);
    }
    return { purged: expired.length };
  }
}

/** One `bytes=start-end` range clamped to the file, or undefined to serve everything. */
function parseRange(header: string | undefined, size: number): { start: number; end: number } | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? '');
  if (!match || size === 0) {
    return undefined;
  }
  const [, rawStart, rawEnd] = match;
  if (rawStart === '' && rawEnd === '') {
    return undefined;
  }
  let start: number;
  let end: number;
  if (rawStart === '') {
    // "bytes=-N": the last N bytes.
    const suffix = Number(rawEnd);
    if (suffix === 0) return undefined;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === '' ? size - 1 : Math.min(Number(rawEnd), size - 1);
  }
  if (start > end || start >= size) {
    return undefined;
  }
  return { start, end };
}
