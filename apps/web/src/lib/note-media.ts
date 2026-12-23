/**
 * What the image form `![label](address)` in a Note points at.
 *
 * Decided from the address alone, without any request: an Asset is recognised
 * by the shape of the address the library serves it at, a file on another site
 * by the ending of its path. Everything else is a picture, as it always was.
 */
export type NoteMediaTarget =
  | { type: 'asset'; id: string }
  | { type: 'audio' }
  | { type: 'video' }
  | { type: 'picture' };

const ASSET_CONTENT_PATH =
  /^\/api\/v1\/assets\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/content$/i;

// The same types the Asset Library accepts.
const AUDIO_ENDINGS = ['.mp3', '.m4a', '.ogg', '.wav'];
const VIDEO_ENDINGS = ['.mp4', '.webm'];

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
