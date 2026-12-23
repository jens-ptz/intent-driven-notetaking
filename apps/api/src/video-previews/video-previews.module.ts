import { Module } from '@nestjs/common';
import { VideoPreviewSource, YouTubePreviewSource } from './video-preview-source';
import { VideoPreviewsController } from './video-previews.controller';
import { VideoPreviewsService } from './video-previews.service';

@Module({
  controllers: [VideoPreviewsController],
  providers: [
    VideoPreviewsService,
    // The one place that names where previews come from (ADR-0014).
    { provide: VideoPreviewSource, useClass: YouTubePreviewSource },
  ],
})
export class VideoPreviewsModule {}
