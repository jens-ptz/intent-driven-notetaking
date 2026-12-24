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

// One image form: the label, then the address up to a space or the closing
// bracket (a quoted title may follow the address and is left alone).
const IMAGE_FORM = /!\[((?:\\.|[^\]\\])*)\]\(\s*<?([^\s)>]+)>?/g;

/** The ids of the YouTube videos embedded in `text` with the image form, each once. */
export function embeddedYouTubeIds(text: string, pageOrigin: string): string[] {
  const ids = new Set<string>();
  for (const match of text.matchAll(IMAGE_FORM)) {
    const target = classifyNoteMedia(match[2], pageOrigin);
    if (target.type === 'youtube') {
      ids.add(target.id);
    }
  }
  return [...ids];
}

/** Something embedded in a Note that a card might show small: see `cardVisualCandidates`. */
export type CardVisualCandidate =
  | { type: 'picture'; src: string; label: string }
  | { type: 'asset'; src: string; label: string; id: string }
  | { type: 'youtube'; label: string; id: string; upright: boolean }
  | { type: 'symbol'; label: string; kind: 'audio' | 'video' };

/**
 * What a note card might show as its small picture, in the order it is
 * embedded in `text`: pictures, Assets (a picture or a video; which, only the
 * library knows) and YouTube videos (the platform's stored thumbnail). Audio
 * and video files on other sites have no picture the platform could show
 * without contacting that site just to draw a list: they are passed over,
 * or, with `symbols`, stand in as a symbol of their kind.
 */
export function cardVisualCandidates(
  text: string,
  pageOrigin: string,
  { symbols = false, limit = 5 }: { symbols?: boolean; limit?: number } = {},
): CardVisualCandidate[] {
  const candidates: CardVisualCandidate[] = [];
  for (const match of text.matchAll(IMAGE_FORM)) {
    const src = match[2];
    if (!src || candidates.length >= limit) {
      continue;
    }
    const label = match[1] ?? '';
    const target = classifyNoteMedia(src, pageOrigin);
    if (target.type === 'picture') {
      candidates.push({ type: 'picture', src, label });
    } else if (target.type === 'asset') {
      candidates.push({ type: 'asset', src, label, id: target.id });
    } else if (target.type === 'youtube') {
      candidates.push({ type: 'youtube', label, id: target.id, upright: target.upright });
    } else if (symbols) {
      candidates.push({ type: 'symbol', label, kind: target.type });
    }
  }
  return candidates;
}

/**
 * Writes `title` into every image form of the video `id` whose label is empty.
 * A label the author wrote is left exactly as it is. Answers the new text and
 * where text was inserted, so a caret can be kept in place.
 */
export function fillEmptyYouTubeLabels(
  text: string,
  id: string,
  title: string,
  pageOrigin: string,
): { text: string; insertions: Array<{ at: number; length: number }> } {
  // Square brackets and backslashes would end or bend the label.
  const label = title.replace(/[\\[\]]/g, '\\$&');
  const insertions: Array<{ at: number; length: number }> = [];
  let result = '';
  let copied = 0;
  for (const match of text.matchAll(IMAGE_FORM)) {
    const target = classifyNoteMedia(match[2], pageOrigin);
    if (match[1] !== '' || target.type !== 'youtube' || target.id !== id) {
      continue;
    }
    const at = match.index + 2; // just inside "!["
    result += text.slice(copied, at) + label;
    copied = at;
    insertions.push({ at, length: label.length });
  }
  return { text: result + text.slice(copied), insertions };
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
