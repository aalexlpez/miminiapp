/**
 * Hidden data (D-M4): a small, bounded Exif reader that only tells whether
 * a JPG carries a location, a date or a camera model. It never returns a
 * value. A damaged block is ignored without an error. Pure: bytes in.
 */

export const exifReadLimit = 256 * 1024;

export interface HiddenData {
  readonly location: boolean;
  readonly date: boolean;
  readonly device: boolean;
}

export const noHiddenData: HiddenData = {
  location: false,
  date: false,
  device: false,
};

export function hasHiddenData(data: HiddenData) {
  return data.location || data.date || data.device;
}

const tags = {
  make: 0x010f,
  model: 0x0110,
  dateTime: 0x0132,
  exifPointer: 0x8769,
  gpsPointer: 0x8825,
  dateTimeOriginal: 0x9003,
  gpsLatitude: 0x0002,
} as const;

/** Finds the Exif APP1 payload (the TIFF block) in a JPG's first bytes. */
function findTiff(bytes: Uint8Array): Uint8Array | undefined {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return;
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return;
    const marker = bytes[offset + 1] ?? 0;
    // Fill bytes, then markers without a length.
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    // Start of scan or end of image: no metadata after this point.
    if (marker === 0xda || marker === 0xd9) return;
    const length = ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
    if (length < 2) return;
    const start = offset + 4;
    const end = offset + 2 + length;
    if (
      marker === 0xe1 &&
      end <= bytes.length &&
      length >= 8 &&
      bytes[start] === 0x45 && // E
      bytes[start + 1] === 0x78 && // x
      bytes[start + 2] === 0x69 && // i
      bytes[start + 3] === 0x66 && // f
      bytes[start + 4] === 0 &&
      bytes[start + 5] === 0
    ) {
      return bytes.subarray(start + 6, Math.min(end, bytes.length));
    }
    offset = end;
  }
  return;
}

interface Reader {
  readonly u16: (at: number) => number | undefined;
  readonly u32: (at: number) => number | undefined;
}

function reader(tiff: Uint8Array): Reader | undefined {
  const order =
    tiff[0] === 0x49 && tiff[1] === 0x49
      ? 'le'
      : tiff[0] === 0x4d && tiff[1] === 0x4d
        ? 'be'
        : undefined;
  if (!order) return;
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const little = order === 'le';
  const r: Reader = {
    u16: (at) =>
      at >= 0 && at + 2 <= tiff.length ? view.getUint16(at, little) : undefined,
    u32: (at) =>
      at >= 0 && at + 4 <= tiff.length ? view.getUint32(at, little) : undefined,
  };
  return r.u16(2) === 42 ? r : undefined;
}

/** Tag → value offset or inline value, for one IFD; bounded and loop-safe. */
function readIfd(r: Reader, at: number | undefined) {
  const entries = new Map<number, { count: number; value: number }>();
  if (at === undefined || at < 8) return entries;
  const count = r.u16(at);
  if (count === undefined || count > 512) return entries;
  for (let index = 0; index < count; index += 1) {
    const entry = at + 2 + index * 12;
    const tag = r.u16(entry);
    const n = r.u32(entry + 4);
    const value = r.u32(entry + 8);
    if (tag === undefined || n === undefined || value === undefined) break;
    entries.set(tag, { count: n, value });
  }
  return entries;
}

export function readHiddenData(bytes: Uint8Array): HiddenData {
  try {
    const tiff = findTiff(bytes.subarray(0, exifReadLimit));
    if (!tiff) return noHiddenData;
    const r = reader(tiff);
    if (!r) return noHiddenData;
    const ifd0 = readIfd(r, r.u32(4));
    const exif = readIfd(r, ifd0.get(tags.exifPointer)?.value);
    const gpsPointer = ifd0.get(tags.gpsPointer)?.value;
    const gps = readIfd(r, gpsPointer);
    const filled = (entry: { count: number } | undefined) =>
      entry !== undefined && entry.count > 0;
    return {
      location: filled(gps.get(tags.gpsLatitude)),
      date:
        filled(exif.get(tags.dateTimeOriginal)) ||
        filled(ifd0.get(tags.dateTime)),
      device: filled(ifd0.get(tags.make)) || filled(ifd0.get(tags.model)),
    };
  } catch {
    return noHiddenData;
  }
}

/* ---- Writer for the example only (D-M5): fictitious data, big-endian ---- */

interface Entry {
  readonly tag: number;
  readonly type: 2 | 4 | 5; // ASCII, LONG, RATIONAL
  readonly data: Uint8Array | number;
  readonly count: number;
}

/** Exif text: UTF-8 bytes and a terminating zero. */
function ascii(text: string): Uint8Array {
  const encoded = new TextEncoder().encode(text);
  const out = new Uint8Array(encoded.length + 1);
  out.set(encoded);
  return out;
}

function rationals(values: readonly [number, number][]): Uint8Array {
  const out = new Uint8Array(values.length * 8);
  const view = new DataView(out.buffer);
  values.forEach(([n, d], i) => {
    view.setUint32(i * 8, n);
    view.setUint32(i * 8 + 4, d);
  });
  return out;
}

/** Lays out one IFD at `base`, with values over 4 bytes after it. */
function ifdBytes(entries: readonly Entry[], base: number): Uint8Array {
  const sorted = [...entries].sort((a, b) => a.tag - b.tag);
  const head = 2 + sorted.length * 12 + 4;
  let extraSize = 0;
  const out = new Uint8Array(
    head +
      sorted.reduce(
        (sum, entry) =>
          sum +
          (typeof entry.data !== 'number' && entry.data.length > 4
            ? entry.data.length + (entry.data.length % 2)
            : 0),
        0,
      ),
  );
  const view = new DataView(out.buffer);
  view.setUint16(0, sorted.length);
  sorted.forEach((entry, i) => {
    const at = 2 + i * 12;
    view.setUint16(at, entry.tag);
    view.setUint16(at + 2, entry.type);
    view.setUint32(at + 4, entry.count);
    if (typeof entry.data === 'number') {
      view.setUint32(at + 8, entry.data);
    } else if (entry.data.length <= 4) {
      out.set(entry.data, at + 8);
    } else {
      const offset = head + extraSize;
      view.setUint32(at + 8, base + offset);
      out.set(entry.data, offset);
      extraSize += entry.data.length + (entry.data.length % 2);
    }
  });
  view.setUint32(2 + sorted.length * 12, 0);
  return out;
}

function ifdLength(entries: readonly Entry[]) {
  return ifdBytes(entries, 0).length;
}

export interface FictitiousExif {
  readonly model: string;
  /** `YYYY:MM:DD HH:MM:SS`, as Exif writes dates. */
  readonly dateTime: string;
}

/**
 * Builds an Exif APP1 segment with a fictitious location at 0° N 0° E, a
 * date and a model, so the example shows the hidden-data notice without any
 * real person's data.
 */
export function fictitiousExifSegment(data: FictitiousExif): Uint8Array {
  const zero = rationals([
    [0, 1],
    [0, 1],
    [0, 1],
  ]);
  const gps: Entry[] = [
    { tag: 0x0001, type: 2, data: ascii('N'), count: 2 },
    { tag: 0x0002, type: 5, data: zero, count: 3 },
    { tag: 0x0003, type: 2, data: ascii('E'), count: 2 },
    { tag: 0x0004, type: 5, data: zero, count: 3 },
  ];
  const exif: Entry[] = [
    {
      tag: tags.dateTimeOriginal,
      type: 2,
      data: ascii(data.dateTime),
      count: ascii(data.dateTime).length,
    },
  ];
  const ifd0Plain: Entry[] = [
    {
      tag: tags.model,
      type: 2,
      data: ascii(data.model),
      count: ascii(data.model).length,
    },
    {
      tag: tags.dateTime,
      type: 2,
      data: ascii(data.dateTime),
      count: ascii(data.dateTime).length,
    },
  ];
  const withPointers = (exifAt: number, gpsAt: number): Entry[] => [
    ...ifd0Plain,
    { tag: tags.exifPointer, type: 4, data: exifAt, count: 1 },
    { tag: tags.gpsPointer, type: 4, data: gpsAt, count: 1 },
  ];
  const ifd0At = 8;
  const exifAt = ifd0At + ifdLength(withPointers(0, 0));
  const gpsAt = exifAt + ifdLength(exif);
  const tiff = [
    new Uint8Array([0x4d, 0x4d, 0, 42, 0, 0, 0, ifd0At]),
    ifdBytes(withPointers(exifAt, gpsAt), ifd0At),
    ifdBytes(exif, exifAt),
    ifdBytes(gps, gpsAt),
  ];
  const tiffLength = tiff.reduce((sum, part) => sum + part.length, 0);
  const segmentLength = 2 + 6 + tiffLength;
  const out = new Uint8Array(2 + segmentLength);
  out.set([0xff, 0xe1, segmentLength >> 8, segmentLength & 0xff]);
  out.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4);
  let at = 10;
  for (const part of tiff) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** Inserts an APP1 segment after the JPG's SOI and any APP0 (JFIF). */
export function insertSegment(jpg: Uint8Array, segment: Uint8Array) {
  let at = 2;
  if (jpg[2] === 0xff && jpg[3] === 0xe0) {
    at = 4 + (((jpg[4] ?? 0) << 8) | (jpg[5] ?? 0));
  }
  const out = new Uint8Array(jpg.length + segment.length);
  out.set(jpg.subarray(0, at));
  out.set(segment, at);
  out.set(jpg.subarray(at), at + segment.length);
  return out;
}

/** True when the bytes carry any Exif, XMP or IPTC block (MF-04). */
export function hasMetadataBlocks(bytes: Uint8Array): boolean {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return false;
    const marker = bytes[offset + 1] ?? 0;
    if (marker === 0xda || marker === 0xd9) return false;
    const length = ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
    // APP1 carries Exif and XMP; APP13 carries IPTC.
    if (marker === 0xe1 || marker === 0xed) return true;
    offset += 2 + length;
  }
  return false;
}
