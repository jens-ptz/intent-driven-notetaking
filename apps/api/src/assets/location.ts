/**
 * Whether a picture's own metadata carries a location.
 *
 * Cameras and phones write GPS coordinates into a picture in two places: the
 * EXIF block (a TIFF structure with a GPS directory) and an XMP packet (XML).
 * Both are looked at for JPEG, PNG and WebP. Nothing is changed or removed;
 * the answer is only recorded. Metadata that cannot be read counts as "no
 * location found" and never fails an upload.
 */

const LOCATION_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const TAG_GPS_DIRECTORY = 0x8825;
const TAG_GPS_LATITUDE = 0x0002;
const TAG_GPS_LONGITUDE = 0x0004;

/** True when this type of file can carry a location this module knows how to find. */
export function canCarryLocation(mimeType: string): boolean {
  return LOCATION_TYPES.has(mimeType);
}

export function carriesLocation(bytes: Buffer, mimeType: string): boolean {
  if (!canCarryLocation(mimeType)) {
    return false;
  }
  try {
    const exif = exifBlock(bytes, mimeType);
    if (exif && tiffHasGps(exif)) {
      return true;
    }
  } catch {
    // Malformed metadata: fall through to the XMP check.
  }
  return xmpHasGps(bytes);
}

/** The TIFF structure holding the EXIF data, wherever this file type keeps it. */
function exifBlock(bytes: Buffer, mimeType: string): Buffer | null {
  if (mimeType === 'image/jpeg') {
    return jpegExif(bytes);
  }
  if (mimeType === 'image/png') {
    return pngExif(bytes);
  }
  return webpExif(bytes);
}

function stripExifHeader(block: Buffer): Buffer {
  return block.subarray(0, 6).toString('latin1') === 'Exif\0\0' ? block.subarray(6) : block;
}

function jpegExif(bytes: Buffer): Buffer | null {
  let offset = 2; // past the start-of-image marker
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1]!;
    if (marker === 0xda || marker === 0xd9) {
      return null; // image data begins: no more metadata segments
    }
    const length = bytes.readUInt16BE(offset + 2);
    if (length < 2) {
      return null;
    }
    const segment = bytes.subarray(offset + 4, offset + 2 + length);
    if (marker === 0xe1 && segment.subarray(0, 6).toString('latin1') === 'Exif\0\0') {
      return segment.subarray(6);
    }
    offset += 2 + length;
  }
  return null;
}

function pngExif(bytes: Buffer): Buffer | null {
  let offset = 8; // past the signature
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.subarray(offset + 4, offset + 8).toString('latin1');
    if (type === 'eXIf') {
      return stripExifHeader(bytes.subarray(offset + 8, offset + 8 + length));
    }
    if (type === 'IEND') {
      return null;
    }
    offset += 12 + length;
  }
  return null;
}

function webpExif(bytes: Buffer): Buffer | null {
  let offset = 12; // past "RIFF", the size and "WEBP"
  while (offset + 8 <= bytes.length) {
    const type = bytes.subarray(offset, offset + 4).toString('latin1');
    const length = bytes.readUInt32LE(offset + 4);
    if (type === 'EXIF') {
      return stripExifHeader(bytes.subarray(offset + 8, offset + 8 + length));
    }
    offset += 8 + length + (length % 2); // chunks are padded to an even size
  }
  return null;
}

/** Reads the TIFF directories far enough to see whether GPS coordinates are present. */
function tiffHasGps(tiff: Buffer): boolean {
  if (tiff.length < 8) {
    return false;
  }
  const order = tiff.subarray(0, 2).toString('latin1');
  if (order !== 'II' && order !== 'MM') {
    return false;
  }
  const little = order === 'II';
  const u16 = (at: number): number => (little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at));
  const u32 = (at: number): number => (little ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at));

  /** The entries of one directory as [tag, count, value-or-offset]. */
  const entries = (at: number): Array<[number, number, number]> => {
    if (at <= 0 || at + 2 > tiff.length) {
      return [];
    }
    const count = u16(at);
    const found: Array<[number, number, number]> = [];
    for (let index = 0; index < count; index += 1) {
      const entry = at + 2 + index * 12;
      if (entry + 12 > tiff.length) {
        break;
      }
      found.push([u16(entry), u32(entry + 4), u32(entry + 8)]);
    }
    return found;
  };

  const gpsPointer = entries(u32(4)).find(([tag]) => tag === TAG_GPS_DIRECTORY);
  if (!gpsPointer) {
    return false;
  }
  return entries(gpsPointer[2]).some(
    ([tag, count]) => (tag === TAG_GPS_LATITUDE || tag === TAG_GPS_LONGITUDE) && count > 0,
  );
}

function xmpHasGps(bytes: Buffer): boolean {
  return /exif:GPS(?:Latitude|Longitude)\b/.test(bytes.toString('latin1'));
}
