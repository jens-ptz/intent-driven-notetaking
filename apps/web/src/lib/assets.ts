import type { AssetKind } from '@notes/shared';

// Mirrored locally so Vite/Rollup never imports runtime CommonJS from @notes/shared.
export const ASSET_MAX_BYTES: Record<AssetKind, number> = {
  image: 1 * 1024 * 1024,
  audio: 2 * 1024 * 1024,
  video: 5 * 1024 * 1024,
};
export const ASSET_RETENTION_DAYS = 15;

export const KIND_LABEL: Record<AssetKind, string> = {
  image: 'image',
  audio: 'audio',
  video: 'video',
};
/** As used in "the limit for images". */
export const KIND_PLURAL: Record<AssetKind, string> = {
  image: 'images',
  audio: 'audio files',
  video: 'videos',
};

/** 1536 -> "1.5 KB", 1048576 -> "1 MB". Binary units, to match the limits. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[unit]}`;
}

const SVG_REASON_TEXT: Record<string, string> = {
  script: 'it contains a script',
  'event attribute': 'it contains an event attribute such as onload',
  link: 'it contains a link that runs code',
  foreignObject: 'it embeds HTML (foreignObject)',
  'external reference': 'it refers to something outside the file',
  entity: 'it declares XML entities (DOCTYPE)',
  'unsupported element': 'it uses an element that is not part of a plain drawing',
  'unsupported attribute': 'it uses an attribute that is not part of a plain drawing',
  malformed: 'it is not well-formed XML',
};

export interface UploadRefusal {
  status: number;
  code?: string;
  message: string;
  details: Record<string, unknown>;
}

/** Why a file was refused, in words the person uploading can act on. */
export function describeRefusal(file: { name: string; size: number }, refusal: UploadRefusal): string {
  switch (refusal.code) {
    case 'ASSET_TYPE_NOT_ALLOWED':
      return 'its file type is not allowed. Accepted: JPEG, PNG, WebP, GIF and SVG images; MP3, M4A, OGG and WAV audio; MP4 and WebM video.';
    case 'ASSET_TOO_LARGE': {
      const kind = refusal.details.kind as AssetKind | undefined;
      const limit = Number(refusal.details.limitBytes);
      const forKind = kind ? ` for ${KIND_PLURAL[kind]}` : '';
      return `it is ${file.size.toLocaleString('en')} bytes, larger than the ${formatBytes(limit)} limit${forKind}. Compress it, or host it elsewhere and link to it.`;
    }
    case 'ASSET_SVG_REJECTED': {
      const reason = String(refusal.details.reason ?? '');
      return `it is not a plain SVG drawing: ${SVG_REASON_TEXT[reason] ?? reason}. Export it as plain SVG and try again.`;
    }
    case 'ASSET_LIBRARY_FULL':
      return 'your library is full. Delete something first.';
    default:
      return refusal.status === 413
        ? `it is larger than ${formatBytes(ASSET_MAX_BYTES.video)}, the most any file may be.`
        : refusal.message;
  }
}
