import type { AssetKind } from '@notes/shared';

export interface DetectedMedia {
  kind: AssetKind;
  mimeType: string;
}

function ascii(bytes: Buffer, start: number, end: number): string {
  return bytes.subarray(start, end).toString('latin1');
}

function startsWith(bytes: Buffer, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

// ISO base media "ftyp" brands. Audio-only brands count as audio; the general
// MP4 brands count as video whatever tracks the file really holds.
const MP4_AUDIO_BRANDS = new Set(['M4A ', 'M4B ']);
const MP4_VIDEO_BRANDS = new Set([
  'isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'mmp4', 'dash',
]);

// An optional XML declaration, comments and DOCTYPE, then the root <svg>.
const SVG_START =
  /^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE[^>[]*(?:\[[\s\S]*?\])?\s*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i;

/**
 * Says what a file is from its content alone, or null when it is not one of
 * the accepted types. The file name and the type a browser claims are never
 * consulted: both are under the uploader's control.
 *
 * This table is the allow-list of formats; anything it does not recognise is
 * refused. Containers are classified by their label, not their streams: OGG
 * is treated as audio and WebM as video.
 */
export function detectMedia(bytes: Buffer): DetectedMedia | null {
  if (bytes.length < 12) {
    return null;
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { kind: 'image', mimeType: 'image/jpeg' };
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: 'image', mimeType: 'image/png' };
  }
  const head6 = ascii(bytes, 0, 6);
  if (head6 === 'GIF87a' || head6 === 'GIF89a') {
    return { kind: 'image', mimeType: 'image/gif' };
  }
  if (ascii(bytes, 0, 4) === 'RIFF') {
    const form = ascii(bytes, 8, 12);
    if (form === 'WEBP') return { kind: 'image', mimeType: 'image/webp' };
    if (form === 'WAVE') return { kind: 'audio', mimeType: 'audio/wav' };
    return null;
  }
  if (ascii(bytes, 0, 4) === 'OggS') {
    return { kind: 'audio', mimeType: 'audio/ogg' };
  }
  if (ascii(bytes, 4, 8) === 'ftyp') {
    const brand = ascii(bytes, 8, 12);
    if (MP4_AUDIO_BRANDS.has(brand)) return { kind: 'audio', mimeType: 'audio/mp4' };
    if (MP4_VIDEO_BRANDS.has(brand)) return { kind: 'video', mimeType: 'video/mp4' };
    return null;
  }
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    // EBML: WebM declares the doctype "webm" near the start; plain Matroska is not accepted.
    return ascii(bytes, 0, Math.min(bytes.length, 64)).includes('webm')
      ? { kind: 'video', mimeType: 'video/webm' }
      : null;
  }
  if (ascii(bytes, 0, 3) === 'ID3') {
    return { kind: 'audio', mimeType: 'audio/mpeg' };
  }
  // A bare MPEG audio frame: 11 sync bits, then a layer that is not "reserved".
  if (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0 && (bytes[1]! & 0x06) !== 0) {
    return { kind: 'audio', mimeType: 'audio/mpeg' };
  }
  // SVG is text. Only a file that decodes cleanly as UTF-8 is considered.
  const text = bytes.toString('utf8');
  if (!text.includes('\uFFFD') && SVG_START.test(text.replace(/^\uFEFF/, ''))) {
    return { kind: 'image', mimeType: 'image/svg+xml' };
  }
  return null;
}
