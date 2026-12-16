/**
 * Photos to pages (TP-05): sheet sizes and orientation, photos upright, no
 * Exif, XMP or IPTC in the output, an upright JPG embedded byte for byte.
 */
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import {
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
} from 'pdf-lib';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as es from '../i18n/es';
import {
  commentBlock,
  exifBlock,
  iptcBlock,
  withBlocks,
  xmpBlock,
} from './photos';

const labels = es.labels;
const A4 = { width: (29.7 * 72) / 2.54, height: (21 * 72) / 2.54 };

/** A 400 × 300 picture encoded by the browser itself. */
async function drawn(page: Page, type: string, transparent = false) {
  const base64 = await page.evaluate(
    async ({ type, transparent }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 300;
      const context = canvas.getContext('2d')!;
      if (!transparent) {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, 400, 300);
      }
      context.fillStyle = '#622df0';
      context.fillRect(0, 0, 200, 150);
      context.fillStyle = '#c5f44d';
      context.fillRect(200, 150, 200, 150);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), type, 0.9),
      );
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = '';
      for (const byte of bytes) text += String.fromCharCode(byte);
      return btoa(text);
    },
    { type, transparent },
  );
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

interface Embedded {
  readonly filter: string;
  readonly width: number;
  readonly height: number;
  readonly mask: boolean;
  readonly bytes: Uint8Array;
}

/** Page sizes and every image stream of a PDF, read with pdf-lib. */
async function inside(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  const images: Embedded[] = [];
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue;
    const dict: PDFDict = object.dict;
    if (dict.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
    if (dict.get(PDFName.of('SMask')) === undefined && isMask(dict)) continue;
    images.push({
      filter: String(dict.get(PDFName.of('Filter'))),
      width: (dict.get(PDFName.of('Width')) as PDFNumber).asNumber(),
      height: (dict.get(PDFName.of('Height')) as PDFNumber).asNumber(),
      mask: dict.get(PDFName.of('SMask')) !== undefined,
      bytes: object.contents,
    });
  }
  const pages = doc.getPages().map((p) => ({
    ...p.getSize(),
    rotation: p.getRotation().angle,
  }));
  return { pages, images };
}

const isMask = (dict: PDFDict) =>
  String(dict.get(PDFName.of('ColorSpace'))) === '/DeviceGray';

async function add(page: Page, files: { name: string; bytes: Uint8Array }[]) {
  await page.getByTestId('tp-files').setInputFiles(
    files.map(({ name, bytes }) => ({
      name,
      mimeType: name.endsWith('.png')
        ? 'image/png'
        : name.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg',
      buffer: Buffer.from(bytes),
    })),
  );
  await expect(page.locator('.tp-card')).toHaveCount(files.length);
}

async function download(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.tp-bar .tp-primary').click(),
  ]);
  const bytes = new Uint8Array(await readFile((await file.path())!));
  await page.getByRole('button', { name: labels.done.keepEditing }).click();
  return bytes;
}

const hidden = (bytes: Uint8Array) => {
  const text = Buffer.from(bytes).toString('latin1');
  return ['Exif', 'xmpmeta', '8BIM', 'Secret Phone', 'GPS'].filter((secret) =>
    text.includes(secret),
  );
};

test.describe('photos', () => {
  test.skip(
    ({ isMobile }) => isMobile,
    'The bytes are the same on any screen; one reading is enough.',
  );

  test('photos become clean, upright pages on the chosen sheet (TP-05)', async ({
    page,
  }) => {
    await page.goto('/es/apps/taller-pdf/');
    await page.waitForLoadState('networkidle');
    const jpg = await drawn(page, 'image/jpeg');
    const upright = withBlocks(
      jpg,
      exifBlock(1),
      xmpBlock(),
      iptcBlock(),
      commentBlock(),
    );
    const turned = withBlocks(jpg, exifBlock(6), xmpBlock());
    const png = await drawn(page, 'image/png', true);
    const webp = await drawn(page, 'image/webp');
    await add(page, [
      { name: 'upright.jpg', bytes: upright },
      { name: 'turned.jpg', bytes: turned },
      { name: 'clear.png', bytes: png },
      { name: 'web.webp', bytes: webp },
    ]);
    await expect(
      page.getByRole('group', { name: labels.sheet.label }),
    ).toBeVisible();

    // Letter with 1 cm by default; landscape photos on landscape sheets.
    let out = await inside(await download(page));
    expect(out.pages).toEqual([
      { width: 792, height: 612, rotation: 0 },
      { width: 612, height: 792, rotation: 0 },
      { width: 792, height: 612, rotation: 0 },
      { width: 792, height: 612, rotation: 0 },
    ]);
    const [first, second, third, fourth] = out.images;
    // The upright JPG goes in byte for byte, without its blocks.
    expect(first!.filter).toBe('/DCTDecode');
    expect(Buffer.from(first!.bytes).equals(Buffer.from(jpg))).toBe(true);
    // The camera's turn is applied: drawn once more, standing up.
    expect(second).toMatchObject({
      filter: '/DCTDecode',
      width: 300,
      height: 400,
    });
    // Transparency stays (PNG with a soft mask); WebP without it is a JPG.
    expect(third).toMatchObject({ filter: '/FlateDecode', mask: true });
    expect(fourth).toMatchObject({
      filter: '/DCTDecode',
      width: 400,
      height: 300,
    });
    for (const image of out.images) expect(hidden(image.bytes)).toEqual([]);

    // A4, then «Como la foto» without margin.
    await page.getByRole('radio', { name: labels.sheet.a4 }).check();
    out = await inside(await download(page));
    expect(out.pages[0]!.width).toBeCloseTo(A4.width, 3);
    expect(out.pages[0]!.height).toBeCloseTo(A4.height, 3);
    expect(out.pages[1]!.width).toBeCloseTo(A4.height, 3);

    await page.getByRole('radio', { name: labels.sheet.photo }).check();
    await page.getByRole('checkbox', { name: labels.sheet.noMargin }).check();
    out = await inside(await download(page));
    expect(out.pages[0]).toMatchObject({ width: 792, height: 594 });
    expect(out.pages[1]).toMatchObject({ width: 594, height: 792 });
  });
});
