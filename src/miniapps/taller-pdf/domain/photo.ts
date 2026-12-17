/**
 * Photo bytes (ficha, «Fidelidad» and «Datos ocultos»), repeated on purpose
 * from Minifoto rather than shared (ficha, «Encaje con MiMiniApp»):
 * the camera's orientation, the metadata blocks of a JPG, and whether a PNG
 * or WebP has transparency. Readers stop at the end of the bytes and never
 * throw on damaged input.
 */
export const MAX_PHOTO_PIXELS = 16_000_000;

const u16be = (b: Uint8Array, at: number) =>
  ((b[at] ?? 0) << 8) | (b[at + 1] ?? 0);
const ascii = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...b.subarray(from, to));

interface Segment {
  readonly marker: number;
  readonly start: number;
  readonly end: number;
}

/** Segments from SOI up to (not including) the start of scan. */
function segments(jpg: Uint8Array): { list: Segment[]; scan: number } | null {
  if (jpg[0] !== 0xff || jpg[1] !== 0xd8) return null;
  const list: Segment[] = [];
  let at = 2;
  while (at + 4 <= jpg.length) {
    if (jpg[at] !== 0xff) return null;
    const marker = jpg[at + 1]!;
    // Fill bytes between segments.
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === 0xda) return { list, scan: at };
    if (marker === 0xd9) return null;
    const end = at + 2 + u16be(jpg, at + 2);
    if (end > jpg.length) return null;
    list.push({ marker, start: at, end });
    at = end;
  }
  return null;
}

/** EXIF orientation (1 to 8), or 1 when there is none or it cannot be read. */
export function jpgOrientation(jpg: Uint8Array): number {
  const found = segments(jpg);
  if (!found) return 1;
  for (const { marker, start, end } of found.list) {
    if (marker !== 0xe1 || ascii(jpg, start + 4, start + 10) !== 'Exif\0\0')
      continue;
    const tiff = start + 10;
    const little = ascii(jpg, tiff, tiff + 2) === 'II';
    const view = new DataView(jpg.buffer, jpg.byteOffset, jpg.byteLength);
    const u16 = (at: number) =>
      at + 2 <= end ? view.getUint16(at, little) : undefined;
    const u32 = (at: number) =>
      at + 4 <= end ? view.getUint32(at, little) : undefined;
    const ifd = u32(tiff + 4);
    if (ifd === undefined) return 1;
    const count = u16(tiff + ifd) ?? 0;
    for (let i = 0; i < count && i < 512; i++) {
      const entry = tiff + ifd + 2 + i * 12;
      if (u16(entry) === 0x0112) {
        const value = u16(entry + 8) ?? 1;
        return value >= 1 && value <= 8 ? value : 1;
      }
    }
    return 1;
  }
  return 1;
}

/** Orientations 5 to 8 turn the picture a quarter: width and height swap. */
export const swapsSides = (orientation: number) => orientation >= 5;

/**
 * The same JPG without APP1 (Exif, XMP), APP13 (IPTC) and comments; every
 * other byte, the compressed picture included, is kept as it is. Returns
 * null if the bytes are not a readable JPG.
 */
export function stripJpg(jpg: Uint8Array): Uint8Array | null {
  const found = segments(jpg);
  if (!found) return null;
  const drop = (marker: number) =>
    marker === 0xe1 || marker === 0xed || marker === 0xfe;
  const kept = found.list.filter((segment) => !drop(segment.marker));
  const size =
    2 +
    kept.reduce((sum, s) => sum + s.end - s.start, 0) +
    (jpg.length - found.scan);
  const out = new Uint8Array(size);
  out.set(jpg.subarray(0, 2));
  let at = 2;
  for (const { start, end } of kept) {
    out.set(jpg.subarray(start, end), at);
    at += end - start;
  }
  out.set(jpg.subarray(found.scan), at);
  return out;
}

/** True when a JPG still carries Exif, XMP, IPTC or a comment. */
export function hasJpgMetadata(jpg: Uint8Array): boolean {
  const found = segments(jpg);
  return (
    found?.list.some(({ marker }) => [0xe1, 0xed, 0xfe].includes(marker)) ??
    false
  );
}

/** A PNG with an alpha channel or a transparency chunk. */
export function pngHasAlpha(png: Uint8Array): boolean {
  if (ascii(png, 12, 16) !== 'IHDR') return false;
  const colour = png[25];
  if (colour === 4 || colour === 6) return true;
  let at = 8;
  while (at + 8 <= png.length) {
    const length =
      ((png[at]! << 24) >>> 0) + (png[at + 1]! << 16) + u16be(png, at + 2);
    const type = ascii(png, at + 4, at + 8);
    if (type === 'tRNS') return true;
    if (type === 'IDAT' || type === 'IEND') return false;
    at += 12 + length;
  }
  return false;
}

/** A WebP whose header says it has transparency. */
export function webpHasAlpha(webp: Uint8Array): boolean {
  if (ascii(webp, 0, 4) !== 'RIFF' || ascii(webp, 8, 12) !== 'WEBP')
    return false;
  const chunk = ascii(webp, 12, 16);
  if (chunk === 'VP8X') return ((webp[20] ?? 0) & 0x10) !== 0;
  if (chunk === 'VP8L') return (((webp[24] ?? 0) >> 4) & 1) === 1;
  return false;
}

/** Pixel size within 16 MP, keeping the proportion (Safari's Canvas limit). */
export function fitPixels(width: number, height: number) {
  const pixels = width * height;
  if (pixels <= MAX_PHOTO_PIXELS) return { width, height, reduced: false };
  const scale = Math.sqrt(MAX_PHOTO_PIXELS / pixels);
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
    reduced: true,
  };
}
