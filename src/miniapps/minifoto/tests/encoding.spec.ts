/**
 * MF-01, MF-02 and MF-04 with the browser's real JPG encoder: every copy
 * weighs no more than the limit in bytes, decodes at the expected size and
 * carries no Exif, XMP or IPTC block. The photos are made here, in the page,
 * so no real photo is ever stored in the repository.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import {
  fictitiousExifSegment,
  hasMetadataBlocks,
  insertSegment,
} from '../domain/exif';
import { labels } from '../i18n/es';

const path = '/es/apps/minifoto/';

interface Drawn {
  readonly width: number;
  readonly height: number;
  readonly type: 'image/jpeg' | 'image/png' | 'image/webp';
  /** A transparent border around an opaque centre. */
  readonly transparent?: boolean;
}

/** Draws a photo-like picture: soft light, grain and a red top-left corner. */
async function draw(page: Page, photo: Drawn): Promise<Buffer> {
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
function orientationSegment(orientation: number) {
  const tiff = [
    ...[0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00],
    ...[0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00],
    ...[orientation, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  ];
  return segment(0xe1, new Uint8Array([...ascii('Exif\0\0'), ...tiff]));
}

const xmpSegment = () =>
  segment(
    0xe1,
    ascii(
      'http://ns.adobe.com/xap/1.0/\0<x:xmpmeta xmlns:x="adobe:ns:meta/"/>',
    ),
  );
const iptcSegment = () =>
  segment(
    0xed,
    new Uint8Array([
      ...ascii('Photoshop 3.0\0'),
      ...ascii('8BIM'),
      ...[0x04, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
    ]),
  );

function withSegments(jpg: Buffer, segments: Uint8Array[]) {
  let bytes = new Uint8Array(jpg);
  for (const extra of segments.toReversed())
    bytes = insertSegment(bytes, extra);
  return Buffer.from(bytes);
}

type Measure =
  | { readonly mode: 'as-is' }
  | {
      readonly mode: 'px' | 'cm';
      readonly width: string;
      readonly height: string;
    };

async function choose(
  page: Page,
  name: string,
  mimeType: string,
  buffer: Buffer,
) {
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name, mimeType, buffer });
  await expect(page.locator('.mf-photo-info')).toBeVisible({ timeout: 30_000 });
}

async function ask(page: Page, weight: string, measure: Measure) {
  await page.locator('#mf-weight').fill(weight);
  if (measure.mode !== 'as-is') {
    const disclosure = page.getByRole('button', {
      name: new RegExp(labels.measure),
    });
    if ((await disclosure.getAttribute('aria-expanded')) !== 'true')
      await disclosure.click();
    await page.getByRole('radio', { name: labels.modes[measure.mode] }).check();
    await page
      .getByRole('textbox', { name: new RegExp(`^${labels.width}`) })
      .fill(measure.width);
    await page
      .getByRole('textbox', { name: new RegExp(`^${labels.height}`) })
      .fill(measure.height);
  }
  // The calculation starts 250 ms after the last change.
  await page.waitForTimeout(400);
  await expect(page.locator('.mf-result')).not.toHaveAttribute(
    'aria-busy',
    'true',
    {
      timeout: 60_000,
    },
  );
}

interface Copy {
  readonly bytes: Uint8Array;
  readonly width: number;
  readonly height: number;
  /** RGB at a point given as fractions of the copy. */
  readonly at: (x: number, y: number) => readonly [number, number, number];
}

/** Reads the file behind «Guardar foto» and decodes it again. */
async function savedCopy(page: Page): Promise<Copy> {
  const link = page.getByRole('link', { name: labels.save });
  await expect(link).toHaveAttribute('download', labels.fileName);
  const href = await link.getAttribute('href');
  const read = await page.evaluate(async (url) => {
    const blob = await (await fetch(url)).blob();
    const bitmap = await createImageBitmap(blob);
    const element = document.createElement('canvas');
    element.width = bitmap.width;
    element.height = bitmap.height;
    const ctx = element.getContext('2d');
    if (!ctx) throw new Error('No 2D context');
    ctx.drawImage(bitmap, 0, 0);
    const probes: [number, number, number, number, number][] = [];
    for (const fx of [0.05, 0.1, 0.5, 0.9, 0.95])
      for (const fy of [0.05, 0.1, 0.5, 0.9, 0.95]) {
        const [r = 0, g = 0, b = 0] = ctx.getImageData(
          Math.floor(fx * bitmap.width),
          Math.floor(fy * bitmap.height),
          1,
          1,
        ).data;
        probes.push([fx, fy, r, g, b]);
      }
    return {
      bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
      type: blob.type,
      width: bitmap.width,
      height: bitmap.height,
      probes,
    };
  }, href ?? '');
  expect(read.type).toBe('image/jpeg');
  return {
    bytes: new Uint8Array(read.bytes),
    width: read.width,
    height: read.height,
    at: (x, y) => {
      const probe = read.probes.find(([fx, fy]) => fx === x && fy === y);
      if (!probe) throw new Error(`No probe at ${x}, ${y}`);
      return [probe[2], probe[3], probe[4]];
    },
  };
}

const red = ([r, g, b]: readonly [number, number, number]) =>
  r > 170 && g < 90 && b < 90;

function expectClean(copy: Copy, limitKb: number) {
  expect(copy.bytes.length).toBeLessThanOrEqual(limitKb * 1000);
  expect(copy.bytes[0]).toBe(0xff);
  expect(copy.bytes[1]).toBe(0xd8);
  expect(hasMetadataBlocks(copy.bytes)).toBe(false);
}

test.describe('real encoding', () => {
  // One browser engine is enough for the encoder; the phone journey is in flow.spec.ts.
  test.skip(({ isMobile }) => isMobile, 'Same encoder as the computer run.');
  test.setTimeout(120_000);

  test('a 12 MP photo with location fits 200 KB as it is, without hidden data', async ({
    page,
  }) => {
    await page.goto(path);
    const jpg = await draw(page, {
      width: 4000,
      height: 3000,
      type: 'image/jpeg',
    });
    const tagged = withSegments(jpg, [
      fictitiousExifSegment({
        model: 'Cámara de prueba',
        dateTime: '2026:01:01 12:00:00',
      }),
      xmpSegment(),
      iptcSegment(),
    ]);
    expect(hasMetadataBlocks(tagged)).toBe(true);
    await choose(page, 'camara.jpg', 'image/jpeg', tagged);
    await expect(page.getByText(labels.hidden.ldv)).toBeVisible();
    await ask(page, '200', { mode: 'as-is' });
    const copy = await savedCopy(page);
    expectClean(copy, 200);
    // «Como está» keeps the proportion, shrinking only if it must.
    expect(Math.abs(copy.width / copy.height - 4 / 3)).toBeLessThan(0.01);
    expect(copy.width).toBeLessThanOrEqual(4000);
    expect(red(copy.at(0.1, 0.1))).toBe(true);
    await expect(page.getByText(labels.hiddenAfter)).toBeVisible();
  });

  test('a camera orientation tag is applied before measuring and drawing', async ({
    page,
  }) => {
    await page.goto(path);
    const jpg = await draw(page, {
      width: 1200,
      height: 800,
      type: 'image/jpeg',
    });
    // 6: the camera was turned; shown upright, the photo is 800 × 1200 and
    // its stored top-left corner ends at the top right.
    await choose(
      page,
      'girada.jpg',
      'image/jpeg',
      withSegments(jpg, [orientationSegment(6)]),
    );
    await expect(page.locator('.mf-photo-info')).toContainText('800 × 1200');
    await ask(page, '2000', { mode: 'as-is' });
    const copy = await savedCopy(page);
    expectClean(copy, 2000);
    expect([copy.width, copy.height]).toEqual([800, 1200]);
    expect(red(copy.at(0.9, 0.1))).toBe(true);
    expect(red(copy.at(0.1, 0.1))).toBe(false);
  });

  test('«Girar» turns the photo to the right and the copy follows', async ({
    page,
  }) => {
    await page.goto(path);
    const jpg = await draw(page, {
      width: 900,
      height: 600,
      type: 'image/jpeg',
    });
    await choose(page, 'de-lado.jpg', 'image/jpeg', jpg);
    await page.getByRole('button', { name: labels.rotateLabel }).click();
    await expect(page.locator('.mf-photo-info')).toContainText('600 × 900');
    await ask(page, '1000', { mode: 'as-is' });
    const copy = await savedCopy(page);
    expectClean(copy, 1000);
    expect([copy.width, copy.height]).toEqual([600, 900]);
    expect(red(copy.at(0.9, 0.1))).toBe(true);
  });

  test('a PNG with transparency becomes an exact square on white', async ({
    page,
  }) => {
    await page.goto(path);
    const png = await draw(page, {
      width: 800,
      height: 800,
      type: 'image/png',
      transparent: true,
    });
    await choose(page, 'logo.png', 'image/png', png);
    await ask(page, '100', { mode: 'px', width: '400', height: '400' });
    const copy = await savedCopy(page);
    expectClean(copy, 100);
    expect([copy.width, copy.height]).toEqual([400, 400]);
    for (const channel of copy.at(0.05, 0.5))
      expect(channel).toBeGreaterThan(235);
  });

  test('2,5 × 3 cm at 300 ppp is 295 × 354 px, framed from a WebP', async ({
    page,
  }) => {
    await page.goto(path);
    const webp = await draw(page, {
      width: 1000,
      height: 1500,
      type: 'image/webp',
    });
    await choose(page, 'retrato.webp', 'image/webp', webp);
    await ask(page, '50', { mode: 'cm', width: '2,5', height: '3' });
    const copy = await savedCopy(page);
    expectClean(copy, 50);
    expect([copy.width, copy.height]).toEqual([295, 354]);
  });

  test('a photo over 16 MP is worked smaller but still shows its own size', async ({
    page,
  }) => {
    await page.goto(path);
    const jpg = await draw(page, {
      width: 6000,
      height: 4000,
      type: 'image/jpeg',
    });
    await choose(page, 'grande.jpg', 'image/jpeg', jpg);
    await expect(page.locator('.mf-photo-info')).toContainText('6000 × 4000');
    await ask(page, '500', { mode: 'px', width: '600', height: '600' });
    const copy = await savedCopy(page);
    expectClean(copy, 500);
    expect([copy.width, copy.height]).toEqual([600, 600]);
  });

  test('with a fixed size that cannot fit, no file is given and a size is proposed', async ({
    page,
  }) => {
    await page.goto(path);
    const jpg = await draw(page, {
      width: 3000,
      height: 3000,
      type: 'image/jpeg',
    });
    await choose(page, 'ruido.jpg', 'image/jpeg', jpg);
    await ask(page, '20', { mode: 'px', width: '2000', height: '2000' });
    await expect(page.getByText(/no cabe en 20 KB/)).toBeVisible();
    await expect(page.getByRole('link', { name: labels.save })).toHaveCount(0);
    const proposal = page.getByRole('button', {
      name: /^Hacerla de \d+ × \d+$/,
    });
    await expect(proposal).toBeVisible();
    const [, width = '', height = ''] =
      /(\d+) × (\d+)/.exec((await proposal.textContent()) ?? '') ?? [];
    expect(Number(width)).toBe(Number(height));
    expect(Number(width)).toBeLessThan(2000);
    await proposal.click();
    await page.waitForTimeout(400);
    await expect(page.locator('.mf-result')).not.toHaveAttribute(
      'aria-busy',
      'true',
      {
        timeout: 60_000,
      },
    );
    const copy = await savedCopy(page);
    expectClean(copy, 20);
    expect([copy.width, copy.height]).toEqual([Number(width), Number(height)]);
  });

  for (const limit of [20, 100, 500, 2000])
    test(`limits from 20 to 2000 KB: ${limit} KB as it is`, async ({
      page,
    }) => {
      await page.goto(path);
      const jpg = await draw(page, {
        width: 2400,
        height: 1600,
        type: 'image/jpeg',
      });
      await choose(page, 'paisaje.jpg', 'image/jpeg', jpg);
      await ask(page, String(limit), { mode: 'as-is' });
      const copy = await savedCopy(page);
      expectClean(copy, limit);
      expect(Math.abs(copy.width / copy.height - 1.5)).toBeLessThan(0.01);
      expect(copy.width).toBeGreaterThanOrEqual(320);
    });
});
