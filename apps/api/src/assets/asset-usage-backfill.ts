import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { syncNoteAssets } from '../notes/note-assets';
import { PrismaService } from '../prisma/prisma.service';
import { AssetsService } from './assets.service';

/**
 * Brings data that predates ADR-0013 up to date when the API starts: which
 * Assets existing Notes use, and whether existing pictures carry a location.
 *
 * Both steps only touch what is still missing, so they do nothing on every
 * later start, and running them again is the repair for usage that has gone
 * stale.
 */
@Injectable()
export class AssetUsageBackfill implements OnApplicationBootstrap {
  private readonly logger = new Logger(AssetUsageBackfill.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly assets: AssetsService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const notes = await this.recordUsage();
      const { checked, located } = await this.assets.checkLocations();
      if (notes > 0 || checked > 0) {
        this.logger.log(
          `Recorded asset usage for ${notes} note(s); checked ${checked} picture(s) for a location, ${located} carry one`,
        );
      }
    } catch (error) {
      // Never keeps the API from starting; unchecked pictures stay blocked
      // from publication and unrecorded usage only means "not shared yet".
      this.logger.error('Bringing asset usage up to date failed', error as Error);
    }
  }

  /** Notes that mention an Asset address and have no usage recorded yet. */
  private async recordUsage(): Promise<number> {
    const notes = await this.prisma.note.findMany({
      where: {
        assets: { none: {} },
        OR: [
          { text: { contains: '/api/v1/assets/' } },
          { abstract: { contains: '/api/v1/assets/' } },
        ],
      },
      select: { id: true },
    });
    for (const { id } of notes) {
      await this.prisma.$transaction((tx) => syncNoteAssets(tx, id));
    }
    return notes.length;
  }
}
