import { describe, expect, it } from 'vitest';
import {
  fitPixels,
  hasJpgMetadata,
  jpgOrientation,
  pngHasAlpha,
  stripJpg,
  swapsSides,
  webpHasAlpha,
} from '../domain/photo';
import { placePhoto, POINTS_PER_CM } from '../domain/sheet';
import {
  commentBlock,
  exifBlock,
  iptcBlock,
  tinyJpg,
  withBlocks,
  xmpBlock,
} from './photos';

describe('JPG blocks', () => {
  const plain = tinyJpg();
  const tagged = withBlocks(
    plain,
    exifBlock(6),
    xmpBlock(),
    iptcBlock(),
    commentBlock(),
  );

  it('reads the camera orientation, 1 when there is none', () => {
    expect(jpgOrientation(tagged)).toBe(6);
    expect(jpgOrientation(withBlocks(plain, exifBlock(3)))).toBe(3);
    expect(jpgOrientation(plain)).toBe(1);
    expect(jpgOrientation(new Uint8Array([1, 2, 3]))).toBe(1);
    expect(swapsSides(6)).toBe(true);
    expect(swapsSides(3)).toBe(false);
  });

  it('cuts Exif, XMP, IPTC and comments, and keeps every other byte', () => {
    expect(hasJpgMetadata(tagged)).toBe(true);
    const stripped = stripJpg(tagged)!;
    expect(hasJpgMetadata(stripped)).toBe(false);
    expect([...stripped]).toEqual([...plain]);
    const text = new TextDecoder('latin1').decode(stripped);
    for (const secret of ['Exif', 'xmpmeta', '8BIM', 'Secret', 'GPS'])
      expect(text).not.toContain(secret);
  });

  it('refuses bytes that are not a readable JPG', () => {
    expect(stripJpg(new Uint8Array([0x89, 0x50]))).toBeNull();
    expect(stripJpg(plain.subarray(0, 10))).toBeNull();
  });
});

describe('transparency', () => {
  const png = (colour: number, chunk = 'IDAT') =>
    new Uint8Array([
      0x89,
      0x50,
      0x4e,
      0x47,
      0x0d,
      0x0a,
      0x1a,
      0x0a,
      0,
      0,
      0,
      13,
      0x49,
      0x48,
      0x44,
      0x52,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1,
      8,
      colour,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      ...[...chunk].map((c) => c.charCodeAt(0)),
      0,
      0,
      0,
      0,
    ]);

  it('sees alpha in a PNG by its colour type or a tRNS chunk', () => {
    expect(pngHasAlpha(png(6))).toBe(true);
    expect(pngHasAlpha(png(4))).toBe(true);
    expect(pngHasAlpha(png(2))).toBe(false);
    expect(pngHasAlpha(png(2, 'tRNS'))).toBe(true);
  });

  it('sees alpha in a WebP header', () => {
    const webp = (chunk: string, byte: number, at: number) => {
      const bytes = new Uint8Array(30);
      bytes.set(
        [...'RIFF'].map((c) => c.charCodeAt(0)),
        0,
      );
      bytes.set(
        [...'WEBP'].map((c) => c.charCodeAt(0)),
        8,
      );
      bytes.set(
        [...chunk].map((c) => c.charCodeAt(0)),
        12,
      );
      bytes[at] = byte;
      return bytes;
    };
    expect(webpHasAlpha(webp('VP8X', 0x10, 20))).toBe(true);
    expect(webpHasAlpha(webp('VP8X', 0x00, 20))).toBe(false);
    expect(webpHasAlpha(webp('VP8L', 0x10, 24))).toBe(true);
    expect(webpHasAlpha(webp('VP8 ', 0xff, 24))).toBe(false);
  });
});

describe('photo size', () => {
  it('reduces above 16 MP, keeping the proportion', () => {
    expect(fitPixels(4000, 4000)).toEqual({
      width: 4000,
      height: 4000,
      reduced: false,
    });
    const big = fitPixels(8000, 6000);
    expect(big.reduced).toBe(true);
    expect(big.width * big.height).toBeLessThanOrEqual(16_000_000);
    expect(big.width / big.height).toBeCloseTo(4 / 3, 3);
  });

  it('places a landscape photo on a landscape A4 with 1 cm margin', () => {
    const place = placePhoto(3000, 2000, { size: 'a4', margin: true });
    expect(place.pageWidth).toBeCloseTo((29.7 * 72) / 2.54, 6);
    expect(place.pageHeight).toBeCloseTo((21 * 72) / 2.54, 6);
    expect(Math.min(place.x, place.y)).toBeCloseTo(POINTS_PER_CM, 6);
  });

  it('fills the page with no margin', () => {
    const place = placePhoto(612, 792, { size: 'letter', margin: false });
    expect(place).toMatchObject({ x: 0, y: 0, width: 612, height: 792 });
  });
});
