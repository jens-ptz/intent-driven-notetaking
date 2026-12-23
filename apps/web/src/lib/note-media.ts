/**
 * What the image form `![label](address)` in a Note points at.
 *
 * Decided from the address alone, without any request: an Asset is recognised
 * by the shape of the address the library serves it at, a file on another site
 * by the ending of its path, a YouTube video by the forms YouTube gives its
 * addresses. Everything else is a picture, as it always was.
 */
export type NoteMediaTarget =
  | { type: 'asset'; id: string }
  | { type: 'audio' }
  | { type: 'video' }
  | { type: 'youtube'; id: string; upright: boolean; startSeconds: number | null }
  | { type: 'picture' };

const ASSET_CONTENT_PATH =
  /^\/api\/v1\/assets\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/content$/i;

// The same types the Asset Library accepts.
const AUDIO_ENDINGS = ['.mp3', '.m4a', '.ogg', '.wav'];
const VIDEO_ENDINGS = ['.mp4', '.webm'];

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);
const YOUTUBE_SHORT_HOST = 'youtu.be';
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
// The path forms that carry the video id in the segment after them.
const YOUTUBE_ID_SEGMENTS = new Set(['shorts', 'embed', 'live']);

/**
 * The video a YouTube address names, or null when it names none (a channel, a
 * playlist, the home page). Only the id, the shape and a start time in whole
 * seconds are taken from the address; nothing else of it is ever used.
 */
function youTubeVideo(url: URL): Extract<NoteMediaTarget, { type: 'youtube' }> | null {
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split('/').filter(Boolean);
  let id: string | undefined;
  let upright = false;
  if (host === YOUTUBE_SHORT_HOST) {
    id = segments[0];
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (segments[0] === 'watch') {
      id = url.searchParams.get('v') ?? undefined;
    } else if (segments[0] && YOUTUBE_ID_SEGMENTS.has(segments[0])) {
      id = segments[1];
      upright = segments[0] === 'shorts';
    }
  }
  if (!id || !YOUTUBE_ID.test(id)) {
    return null;
  }
  const start = /^(\d{1,6})s?$/.exec(url.searchParams.get('t') ?? url.searchParams.get('start') ?? '');
  return { type: 'youtube', id, upright, startSeconds: start?.[1] ? Number(start[1]) : null };
}

export function classifyNoteMedia(address: string | undefined, pageOrigin: string): NoteMediaTarget {
  if (!address) {
    return { type: 'picture' };
  }
  let url: URL;
  try {
    url = new URL(address, pageOrigin);
  } catch {
    return { type: 'picture' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { type: 'picture' };
  }
  if (url.origin === pageOrigin) {
    const match = ASSET_CONTENT_PATH.exec(url.pathname);
    if (match?.[1]) {
      return { type: 'asset', id: match[1].toLowerCase() };
    }
  }
  const video = youTubeVideo(url);
  if (video) {
    return video;
  }
  // Only the path counts: whatever follows "?" or "#" says nothing about the file.
  const path = url.pathname.toLowerCase();
  if (AUDIO_ENDINGS.some((ending) => path.endsWith(ending))) {
    return { type: 'audio' };
  }
  if (VIDEO_ENDINGS.some((ending) => path.endsWith(ending))) {
    return { type: 'video' };
  }
  return { type: 'picture' };
}
