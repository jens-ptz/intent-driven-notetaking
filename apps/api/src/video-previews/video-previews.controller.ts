import { Controller, Get, HttpCode, HttpStatus, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { VideoPreviewView } from '@notes/shared';
import { Public } from '../auth/public.decorator';
import { VideoPreviewsService } from './video-previews.service';

/**
 * Previews of YouTube videos. Asking for one to be fetched needs a session, so
 * a visitor can never make the API contact YouTube; reading a stored one is
 * open to anyone who can see a page that shows the video.
 */
@Controller('video-previews/youtube')
export class VideoPreviewsController {
  constructor(private readonly previews: VideoPreviewsService) {}

  @Post(':videoId')
  @HttpCode(HttpStatus.OK)
  ensure(@Param('videoId') videoId: string): Promise<VideoPreviewView> {
    return this.previews.ensure(videoId);
  }

  @Public()
  @Get(':videoId')
  read(@Param('videoId') videoId: string): Promise<VideoPreviewView> {
    return this.previews.read(videoId);
  }

  @Public()
  @Get(':videoId/thumbnail')
  async thumbnail(@Param('videoId') videoId: string, @Res() response: Response): Promise<void> {
    const { bytes, mimeType } = await this.previews.thumbnail(videoId);
    response.set({
      'Content-Type': mimeType,
      // A picture, and nothing a browser may decide to treat as something else.
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400',
      'Content-Length': String(bytes.length),
    });
    response.end(bytes);
  }
}
