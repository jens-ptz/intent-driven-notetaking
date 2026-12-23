import { Module } from '@nestjs/common';
import { AdminAssetsController } from './admin-assets.controller';
import { AssetCleanup } from './asset-cleanup';
import { AssetUsageBackfill } from './asset-usage-backfill';
import { AssetStorage, PostgresAssetStorage } from './asset-storage';
import { AssetsController } from './assets.controller';
import { AssetsRepository } from './assets.repository';
import { AssetsService } from './assets.service';

@Module({
  controllers: [AssetsController, AdminAssetsController],
  providers: [
    AssetsService,
    AssetsRepository,
    AssetCleanup,
    AssetUsageBackfill,
    // The one place that names the storage backend (ADR-0012).
    { provide: AssetStorage, useClass: PostgresAssetStorage },
  ],
})
export class AssetsModule {}
