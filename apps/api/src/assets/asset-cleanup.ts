import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { AssetsService } from './assets.service';

const HOUR_MS = 60 * 60 * 1000;

/**
 * Runs the Asset clean-up once an hour. It only reclaims space: whether an
 * Asset can still be restored is decided from its deletion time, so a late or
 * missed run changes nothing a user can observe (ADR-0011).
 */
@Injectable()
export class AssetCleanup implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AssetCleanup.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly assets: AssetsService) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.run(), HOUR_MS);
    // Never keep the process alive just for this.
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  private async run(): Promise<void> {
    try {
      const { purged } = await this.assets.cleanup();
      if (purged > 0) {
        this.logger.log(`Removed the bytes of ${purged} asset(s) past their grace period`);
      }
    } catch (error) {
      this.logger.error('Asset clean-up failed', error instanceof Error ? error.stack : String(error));
    }
  }
}
