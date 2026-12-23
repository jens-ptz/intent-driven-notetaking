import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { VideoPreview } from '@prisma/client';
import { YOUTUBE_VIDEO_ID, type VideoPreviewView } from '@notes/shared';
import { PrismaService } from '../prisma/prisma.service';
import { VideoPreviewSource } from './video-preview-source';

const PROVIDER = 'youtube';
const DAY_MS = 24 * 60 * 60 * 1000;
/** A stored preview is asked for again after this long, when an editor shows the video. */
const REFRESH_AFTER_MS = 30 * DAY_MS;
/** "The other site does not know it" is believed for a shorter time: videos appear. */
const RECHECK_UNAVAILABLE_AFTER_MS = DAY_MS;

function toView(row: VideoPreview): VideoPreviewView {
  return { videoId: row.videoId, title: row.title ?? '', hasThumbnail: row.thumbnail !== null };
}

function isFresh(row: VideoPreview, now: number): boolean {
  const age = now - row.fetchedAt.getTime();
  return age < (row.available ? REFRESH_AFTER_MS : RECHECK_UNAVAILABLE_AFTER_MS);
}

/**
 * Titles and thumbnails of YouTube videos (ADR-0014).
 *
 * `ensure` is the only operation that may ask YouTube, and it is reachable only
 * by a signed-in user. Reading never does. One row per video serves the whole
 * platform.
 */
@Injectable()
export class VideoPreviewsService {
  private readonly logger = new Logger(VideoPreviewsService.name);
  /** Fetches under way, so that the same video is asked for once at a time. */
  private readonly inFlight = new Map<string, Promise<VideoPreview | null>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly source: VideoPreviewSource,
  ) {}

  private find(videoId: string): Promise<VideoPreview | null> {
    return this.prisma.videoPreview.findUnique({
      where: { provider_videoId: { provider: PROVIDER, videoId } },
    });
  }

  private requireId(videoId: string): void {
    if (!YOUTUBE_VIDEO_ID.test(videoId)) {
      throw new BadRequestException('That is not a YouTube video id');
    }
  }

  private available(row: VideoPreview | null): VideoPreview {
    if (!row || !row.available) {
      throw new NotFoundException('That video has no preview');
    }
    return row;
  }

  /** The stored preview, fetched first if the platform has none or it has aged. */
  async ensure(videoId: string): Promise<VideoPreviewView> {
    this.requireId(videoId);
    const stored = await this.find(videoId);
    if (stored && isFresh(stored, Date.now())) {
      return toView(this.available(stored));
    }

    let fetching = this.inFlight.get(videoId);
    if (!fetching) {
      fetching = this.fetchAndStore(videoId, stored).finally(() => this.inFlight.delete(videoId));
      this.inFlight.set(videoId, fetching);
    }
    return toView(this.available(await fetching));
  }

  /**
   * Asks the source and stores what it says, also when it says "nothing". When
   * the source cannot be asked at all, what was stored before stands and
   * nothing new is recorded, so the next editor request tries again.
   */
  private async fetchAndStore(
    videoId: string,
    stored: VideoPreview | null,
  ): Promise<VideoPreview | null> {
    let fetched;
    try {
      fetched = await this.source.fetch(videoId);
    } catch (error) {
      this.logger.warn(`Could not fetch a preview for ${videoId}: ${(error as Error).message}`);
      return stored;
    }
    const data = {
      available: fetched !== null,
      title: fetched?.title ?? null,
      thumbnail: fetched?.thumbnail ?? null,
      thumbnailMimeType: fetched?.thumbnail ? 'image/jpeg' : null,
      fetchedAt: new Date(),
    };
    return this.prisma.videoPreview.upsert({
      where: { provider_videoId: { provider: PROVIDER, videoId } },
      create: { provider: PROVIDER, videoId, ...data },
      update: data,
    });
  }

  /** What the platform holds. Never asks YouTube. */
  async read(videoId: string): Promise<VideoPreviewView> {
    this.requireId(videoId);
    return toView(this.available(await this.find(videoId)));
  }

  async thumbnail(videoId: string): Promise<{ bytes: Buffer; mimeType: string }> {
    this.requireId(videoId);
    const row = this.available(await this.find(videoId));
    if (!row.thumbnail || !row.thumbnailMimeType) {
      throw new NotFoundException('That video has no thumbnail');
    }
    return { bytes: Buffer.from(row.thumbnail), mimeType: row.thumbnailMimeType };
  }
}
