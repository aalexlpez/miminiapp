/**
 * Photos made in the page for the browser tests, so no real photo is ever
 * stored in the repository, and the blocks cameras and editors add to JPGs.
 */
import type { Page } from '@playwright/test';
import { insertSegment } from '../domain/exif';

export interface Drawn {
  readonly width: number;
  readonly height: number;
  readonly type: 'image/jpeg' | 'image/png' | 'image/webp';
  /** A transparent border around an opaque centre. */
  readonly transparent?: boolean;
}

/** Draws a photo-like picture: soft light, grain and a red top-left corner. */
export async function draw(page: Page, photo: Drawn): Promise<Buffer> {
  const base64 = await page.evaluate(
    async ({ width, height, type, transparent }) => {
      const element = document.createElement('canvas');
      element.width = width;
      element.height = height;
      const ctx = element.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('No 2D context');
      const image = ctx.createImageData(width, height);
      const data = image.data;
      let seed = 0x5eed;
      const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 2 ** 32;
      };
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const at = (y * width + x) * 4;
          const grain = (random() - 0.5) * 28;
          const corner = x < width / 4 && y < height / 4;
          const border =
            transparent &&
            (x < width / 8 ||
              y < height / 8 ||
              x >= (width * 7) / 8 ||
              y >= (height * 7) / 8);
          data[at] = corner ? 230 : 40 + (x / width) * 60 + grain;
          data[at + 1] = corner ? 20 : 90 + (y / height) * 80 + grain;
          data[at + 2] = corner ? 20 : 170 + grain;
          data[at + 3] = border ? 0 : 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) =>
        element.toBlob(resolve, type, 0.92),
      );
      if (!blob || blob.type !== type) throw new Error(`Cannot encode ${type}`);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = '';
      for (let at = 0; at < bytes.length; at += 0x8000)
        text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
      return btoa(text);
    },
    photo,
  );
  return Buffer.from(base64, 'base64');
}

function segment(marker: number, body: Uint8Array) {
  const out = new Uint8Array(4 + body.length);
  out.set([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff]);
  out.set(body, 4);
  return out;
}

const ascii = (text: string) => new TextEncoder().encode(text);

/** An Exif block with only the camera's orientation, little-endian. */
export function orientationSegment(orientation: number) {
  const tiff = [
    ...[0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00],
    ...[0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00],
    ...[orientation, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  ];
  return segment(0xe1, new Uint8Array([...ascii('Exif\0\0'), ...tiff]));
}

export const xmpSegment = () =>
  segment(
    0xe1,
    ascii(
      'http://ns.adobe.com/xap/1.0/\0<x:xmpmeta xmlns:x="adobe:ns:meta/"/>',
    ),
  );
export const iptcSegment = () =>
  segment(
    0xed,
    new Uint8Array([
      ...ascii('Photoshop 3.0\0'),
      ...ascii('8BIM'),
      ...[0x04, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
    ]),
  );

export function withSegments(jpg: Buffer, segments: Uint8Array[]) {
  let bytes = new Uint8Array(jpg);
  for (const extra of segments.toReversed())
    bytes = insertSegment(bytes, extra);
  return Buffer.from(bytes);
}
