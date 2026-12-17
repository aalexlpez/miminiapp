/**
 * Photo blocks for the tests, built here and not by the code under test: an
 * Exif block with an orientation and a GPS position, an XMP block, an IPTC
 * block and a comment, inserted after a JPG's SOI.
 */
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

function segment(marker: number, body: number[]) {
  const length = body.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...body];
}

/** APP1 Exif, little endian: Orientation and a GPS IFD with a latitude ref. */
export function exifBlock(orientation: number) {
  const le16 = (n: number) => [n & 0xff, n >> 8];
  const le32 = (n: number) => [
    n & 0xff,
    (n >> 8) & 0xff,
    (n >> 16) & 0xff,
    n >>> 24,
  ];
  const ifd0 = 8;
  const gps = ifd0 + 2 + 2 * 12 + 4;
  const tiff = [
    ...ascii('II'),
    ...le16(42),
    ...le32(ifd0),
    ...le16(2),
    ...le16(0x0112),
    ...le16(3),
    ...le32(1),
    ...le16(orientation),
    0,
    0,
    ...le16(0x8825),
    ...le16(4),
    ...le32(1),
    ...le32(gps),
    ...le32(0),
    ...le16(1),
    ...le16(0x0001),
    ...le16(2),
    ...le32(2),
    ...ascii('N'),
    0,
    0,
    0,
    ...le32(0),
  ];
  return segment(0xe1, [...ascii('Exif'), 0, 0, ...tiff]);
}

export const xmpBlock = () =>
  segment(0xe1, [
    ...ascii('http://ns.adobe.com/xap/1.0/'),
    0,
    ...ascii(
      '<x:xmpmeta><exif:GPSLatitude>19,26N</exif:GPSLatitude></x:xmpmeta>',
    ),
  ]);

export const iptcBlock = () =>
  segment(0xed, [
    ...ascii('Photoshop 3.0'),
    0,
    ...ascii('8BIM'),
    4,
    4,
    0,
    0,
    0,
    0,
    0,
    4,
    0x1c,
    2,
    0x50,
    0,
  ]);

export const commentBlock = () => segment(0xfe, ascii('Secret Phone Model'));

/** The JPG with `blocks` inserted right after its SOI marker. */
export function withBlocks(jpg: Uint8Array, ...blocks: number[][]) {
  return new Uint8Array([
    ...jpg.subarray(0, 2),
    ...blocks.flat(),
    ...jpg.subarray(2),
  ]);
}

/** A minimal JPG-shaped file: SOI, a quantization table, SOS, data, EOI. */
export function tinyJpg() {
  return new Uint8Array([
    0xff,
    0xd8,
    ...segment(0xe0, [...ascii('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...segment(0xdb, new Array(65).fill(1)),
    0xff,
    0xda,
    0,
    8,
    1,
    1,
    0,
    0,
    63,
    0,
    0x12,
    0x34,
    0x56,
    0xff,
    0xd9,
  ]);
}
