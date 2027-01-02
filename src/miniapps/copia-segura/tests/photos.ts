/**
 * Made-up photos drawn in the page for the browser tests: no real document is
 * ever stored in the repository (ficha v01, «Aceptación»).
 */
import type { Page } from '@playwright/test';

export interface Drawn {
  readonly width: number;
  readonly height: number;
  readonly type?: 'image/jpeg' | 'image/png' | 'image/webp';
  /** `corner` has a red upper left corner, to know which way is up. */
  readonly look: 'white' | 'black' | 'mixed' | 'corner';
  /** Grain in a part of the photo, in fractions: a detail to be covered. */
  readonly detail?: {
    readonly seed: number;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

export async function draw(page: Page, photo: Drawn): Promise<Buffer> {
  const base64 = await page.evaluate(
    async ({ width, height, type = 'image/jpeg', look, detail }) => {
      const element = document.createElement('canvas');
      element.width = width;
      element.height = height;
      const ctx = element.getContext('2d');
      if (!ctx) throw new Error('No 2D context');
      ctx.fillStyle = look === 'black' ? '#000' : '#fff';
      ctx.fillRect(0, 0, width, height);
      if (look === 'mixed') {
        const shades = ['#000', '#fff', '#7a7a7a', '#b03a2e', '#1f618d'];
        const side = width / 7;
        for (let y = 0, i = 0; y < height; y += side)
          for (let x = 0; x < width; x += side, i += 1) {
            ctx.fillStyle = shades[(i * 3) % shades.length] ?? '#000';
            ctx.fillRect(x, y, side + 1, side + 1);
          }
      }
      if (look === 'corner') {
        ctx.fillStyle = '#e01414';
        ctx.fillRect(0, 0, width / 4, height / 4);
      }
      if (detail) {
        const left = Math.ceil(detail.x * width);
        const top = Math.ceil(detail.y * height);
        const grain = ctx.createImageData(
          Math.floor((detail.x + detail.width) * width) - left,
          Math.floor((detail.y + detail.height) * height) - top,
        );
        let { seed } = detail;
        for (let at = 0; at < grain.data.length; at += 1) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          grain.data[at] = at % 4 === 3 ? 255 : seed >>> 24;
        }
        ctx.putImageData(grain, left, top);
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        element.toBlob(resolve, type, 0.92),
      );
      if (blob?.type !== type) throw new Error(`Cannot encode ${type}`);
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

/** The block a phone adds: here the turn it was held at, and a camera name. */
export function withExif(jpeg: Buffer, orientation: number) {
  const camera = Buffer.from('MIMI-CAMERA\0');
  const tiff = Buffer.alloc(8 + 2 + 12 * 2 + 4 + camera.length);
  tiff.write('II*\0', 0, 'latin1');
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(2, 8);
  // Model (0x0110), text, stored after the directory.
  tiff.writeUInt16LE(0x0110, 10);
  tiff.writeUInt16LE(2, 12);
  tiff.writeUInt32LE(camera.length, 14);
  tiff.writeUInt32LE(38, 18);
  // Orientation (0x0112), a short.
  tiff.writeUInt16LE(0x0112, 22);
  tiff.writeUInt16LE(3, 24);
  tiff.writeUInt32LE(1, 26);
  tiff.writeUInt16LE(orientation, 30);
  camera.copy(tiff, 38);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}

/** Size of the copy and some of its pixels, `[r, g, b]`, by fractions. */
export const look = (
  page: Page,
  copy: Buffer,
  points: readonly (readonly [number, number])[] = [],
) =>
  page.evaluate(
    async ({ data, points }) => {
      const image = new Image();
      image.src = `data:image/jpeg;base64,${data}`;
      await image.decode();
      const element = document.createElement('canvas');
      element.width = image.naturalWidth;
      element.height = image.naturalHeight;
      const ctx = element.getContext('2d');
      if (!ctx) throw new Error('No 2D context');
      ctx.drawImage(image, 0, 0);
      return {
        width: element.width,
        height: element.height,
        pixels: points.map(([x, y]) => [
          ...ctx
            .getImageData(
              Math.floor(x * element.width),
              Math.floor(y * element.height),
              1,
              1,
            )
            .data.subarray(0, 3),
        ]),
      };
    },
    { data: copy.toString('base64'), points },
  );
