import { readFile } from 'node:fs/promises';
import type { Download } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';

async function checkPng(download: Download) {
  const png = await readFile((await download.path())!);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBeGreaterThan(500);
  expect(png.readUInt32BE(20)).toBeLessThanOrEqual(2120);
}

async function recordDrawnText(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (
      text,
      x,
      y,
      maxWidth,
    ) {
      const { dataset } = document.documentElement;
      dataset.pngText = (dataset.pngText ?? '') + '\n' + text;
      fillText.call(this, text, x, y, maxWidth);
    };
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (
      this: CanvasRenderingContext2D,
      ...args: unknown[]
    ) {
      const [image] = args;
      if (image instanceof HTMLImageElement) {
        const { dataset } = document.documentElement;
        dataset.pngImages =
          (dataset.pngImages ?? '') + '\n' + new URL(image.src).pathname;
      }
      return (drawImage as (...rest: unknown[]) => void).apply(this, args);
    } as typeof drawImage;
  });
}

test('downloads a branded recipe and keeps the original steps while offline', async ({
  context,
  page,
}) => {
  await recordDrawnText(page);
  await page.setViewportSize({ width: 393, height: 850 });
  await page.goto('/es/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await context.setOffline(true);
  await page
    .locator('#rm-text')
    .fill(
      '1 taza de harina\n4 huevos\n1 cuchara de vainilla\n1 barra de mantequilla\nharina 200 g\nPreparación\n1. Hornea 20 min a 180 °C.',
    );
  await page.locator('#rm-original').fill('6');
  await page.locator('#rm-target').fill('8');
  await page.getByRole('button', { name: 'Ver ajuste', exact: true }).click();
  const button = page.getByRole('button', {
    name: 'Descargar imagen',
    exact: true,
  });
  const copy = page.getByRole('button', { name: 'Copiar ingredientes' });
  await expect(page.locator('.rm-toolbar')).toHaveCSS('position', 'fixed');
  await expect(page.locator('.rm-toolbar').getByRole('button')).toHaveCount(1);
  const last = (await page.locator('.rm-lines > li').last().boundingBox())!;
  expect((await copy.boundingBox())!.y).toBeGreaterThanOrEqual(
    last.y + last.height,
  );
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button.click(),
  ]);
  expect(download.suggestedFilename()).toBe('receta-a-medida.png');
  await checkPng(download);
  for (const value of [
    '6 →',
    '8',
    '5⅓',
    'Usa la parte en verde',
    'Revisar antes de cocinar',
    'Preparación',
    '1. Hornea 20 min a 180 °C.',
  ]) {
    expect(await page.locator('html').getAttribute('data-png-text')).toContain(
      value,
    );
  }
  // The same icon as the catalogue and the header (PEND-011).
  const images = await page.locator('html').getAttribute('data-png-images');
  expect(images).toContain('/brand/receta-a-medida/icon.svg');
  expect(images).not.toContain('icon.webp');
  expect(requests).toEqual([]);
  await expect(button).toBeFocused();
});

test('paginates a long recipe and downloads its last page independently', async ({
  page,
}) => {
  await recordDrawnText(page);
  await page.goto('/en/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await page
    .locator('#rm-text')
    .fill(
      Array.from(
        { length: 60 },
        (_, index) =>
          `1 g ingredient ${String.fromCharCode(65 + (index % 26))} sample`,
      ).join('\n'),
    );
  await page.locator('#rm-original').fill('2');
  const button = page.getByRole('button', {
    name: 'Download image',
    exact: true,
  });
  await button.click();
  const dialog = page.getByRole('dialog', { name: 'Recipe images' });
  await expect(dialog).toBeVisible();
  const pages = dialog.getByRole('link', { name: /^Save PNG/ });
  const count = await pages.count();
  expect(count).toBeGreaterThan(1);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    pages.last().click(),
  ]);
  expect(download.suggestedFilename()).toBe(`recipe-resizer-${count}.png`);
  await checkPng(download);
  await expect(
    dialog.getByText(`Page ${count} of ${count}`, { exact: true }),
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute(
    'data-png-text',
    /ingredient H sample/,
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('can retry a failed image export of an adjustment by ingredient', async ({
  page,
}) => {
  await recordDrawnText(page);
  await page.addInitScript(() => {
    Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
    Object.defineProperty(document, 'fonts', { value: undefined });
    const toBlob = HTMLCanvasElement.prototype.toBlob;
    let first = true;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      if (first) {
        first = false;
        callback(null);
        return;
      }
      toBlob.call(this, callback, type, quality);
    };
  });
  await page.goto('/en/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await page.locator('#rm-text').fill('3 eggs\n2 cups flour');
  await page.locator('#rm-original').fill('6');
  await page.getByRole('button', { name: 'Adjust recipe using eggs' }).click();
  await page.locator('#rm-available').fill('2');
  await expect(
    page.getByRole('button', { name: 'Download image' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Use this amount' }).click();
  await page.getByRole('button', { name: 'Download image' }).click();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Could not prepare the image.' }),
  ).toBeAttached();
  const retry = page.getByRole('button', { name: 'Retry download' });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    retry.click(),
  ]);
  await checkPng(download);
  await expect(page.locator('html')).toHaveAttribute(
    'data-png-text',
    /Based on 2 eggs/,
  );
});
