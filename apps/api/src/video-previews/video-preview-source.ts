import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/env';

/** What another site told us about a video. */
export interface FetchedVideoPreview {
  title: string;
  /** JPEG bytes, or null when no usable picture came back. */
  thumbnail: Buffer | null;
}

/**
 * Where a video's title and thumbnail come from (ADR-0014).
 *
 * `fetch` answers null when the other site does not know the video or does not
 * allow it to be embedded, and throws when it could not be asked at all, so a
 * caller can tell "there is nothing" from "try again later".
 */
export abstract class VideoPreviewSource {
  abstract fetch(videoId: string): Promise<FetchedVideoPreview | null>;
}

const REQUEST_TIMEOUT_MS = 5_000;
const TITLE_MAX_LENGTH = 200;
const THUMBNAIL_MAX_BYTES = 500 * 1024;
// The other site's ways of saying "no such video" or "not to be embedded".
const NOT_AVAILABLE = new Set([400, 401, 403, 404]);

/**
 * Asks YouTube. The only place in the API that makes a request to another
 * service, and it can only reach two addresses: both are built here from an id
 * the caller has already validated. Nothing in an answer is followed - not a
 * redirect, not the thumbnail address YouTube suggests - so the API cannot be
 * steered to any other host.
 */
@Injectable()
export class YouTubePreviewSource extends VideoPreviewSource {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  async fetch(videoId: string): Promise<FetchedVideoPreview | null> {
    const oembed = new URL(this.config.youtubeOembedUrl);
    oembed.searchParams.set('format', 'json');
    oembed.searchParams.set('url', `https://www.youtube.com/watch?v=${videoId}`);

    const response = await this.get(oembed.toString());
    if (NOT_AVAILABLE.has(response.status)) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`YouTube answered ${response.status} for a video title`);
    }
    const body = (await response.json()) as { title?: unknown };
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      return null;
    }
    return {
      title: body.title.trim().slice(0, TITLE_MAX_LENGTH),
      thumbnail: await this.thumbnail(videoId),
    };
  }

  /** The picture, or null: a missing or unusable thumbnail never costs the title. */
  private async thumbnail(videoId: string): Promise<Buffer | null> {
    try {
      const response = await this.get(`${this.config.youtubeThumbnailUrl}/${videoId}/hqdefault.jpg`);
      if (!response.ok) {
        return null;
      }
      const declared = Number(response.headers.get('content-length') ?? 0);
      if (declared > THUMBNAIL_MAX_BYTES) {
        return null;
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      return isJpeg && bytes.length <= THUMBNAIL_MAX_BYTES ? bytes : null;
    } catch {
      return null;
    }
  }

  private get(address: string): Promise<Response> {
    return fetch(address, {
      redirect: 'error',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: 'application/json, image/jpeg' },
    });
  }
}
