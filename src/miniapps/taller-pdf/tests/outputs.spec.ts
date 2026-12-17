/**
 * Outputs read back from the files themselves (TP-01 to TP-04, TP-06 and the
 * example's expected result): page order and text, rotation, document data,
 * split parts inside the ZIP and the images' pixel size.
 */
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as en from '../i18n/en';
import * as es from '../i18n/es';
import { jpgSize, markerPdf, readPdf, unzip } from './pdfs';

const labels = es.labels;

async function open(page: Page, path = '/es/apps/taller-pdf/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.tp-app')).toBeVisible();
}

async function addMarkers(page: Page, files: [string, number][]) {
  await page.getByTestId('tp-files').setInputFiles(
    await Promise.all(
      files.map(async ([marker, count]) => ({
        name: `${marker}.pdf`,
        mimeType: 'application/pdf',
        buffer: await markerPdf(marker, count),
      })),
    ),
  );
  const total = files.reduce((sum, [, count]) => sum + count, 0);
  await expect(page.locator('.tp-card')).toHaveCount(total);
}

/** Runs `act`, which must start a download, and returns the file. */
async function saved(page: Page, act: () => Promise<unknown>) {
  const [download] = await Promise.all([page.waitForEvent('download'), act()]);
  const bytes = new Uint8Array(await readFile((await download.path())!));
  return { name: download.suggestedFilename(), bytes };
}

async function keepEditing(page: Page) {
  await page.getByRole('button', { name: labels.done.keepEditing }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
}

const focusCard = (page: Page, index: number) =>
  page.locator('.tp-thumb').nth(index).focus();

const texts = (pages: { text: string }[]) => pages.map((page) => page.text);

test.describe('outputs', () => {
  test.skip(
    ({ isMobile }) => isMobile,
    'Reading files back once is enough; touch is covered by the table tests.',
  );

  test('merges, reorders, rotates and removes exactly as on the table (TP-01, TP-02, TP-08)', async ({
    page,
  }) => {
    await open(page);
    await addMarkers(page, [
      ['A', 3],
      ['B', 2],
    ]);
    // B1 to the front, turned twice; A2 removed; a removal undone.
    await focusCard(page, 3);
    for (let i = 0; i < 3; i++) await page.keyboard.press('Alt+ArrowLeft');
    await page.keyboard.press('r');
    await page.keyboard.press('r');
    await focusCard(page, 2);
    await page.keyboard.press('Delete');
    await focusCard(page, 0);
    await page.keyboard.press('Delete');
    await page.keyboard.press('Control+z');
    await expect(page.locator('.tp-card')).toHaveCount(4);
    // B2 turned once from the pointer's rotate button.
    await page.locator('.tp-rotate').nth(3).click();

    const file = await saved(page, () =>
      page.getByRole('button', { name: /Descargar PDF · 4 páginas/ }).click(),
    );
    expect(file.name).toBe('unido.pdf');
    const { pages, info } = await readPdf(file.bytes);
    expect(texts(pages)).toEqual(['B1', 'A1', 'A3', 'B2']);
    expect(pages.map((p) => p.rotation)).toEqual([180, 0, 0, 90]);
    // No document data from the sources, only the library as producer.
    expect(info.Title).toBeUndefined();
    expect(info.Author).toBeUndefined();
    expect(info.Creator).toBeUndefined();
    expect(info.Producer).toBe('pdf-lib');
    await expect(
      page.getByRole('heading', { name: /Listo: 4 páginas · \d+ KB/ }),
    ).toBeVisible();
    await keepEditing(page);
  });

  test('the example gives the proof upright at the start', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: labels.drop.example }).click();
    await expect(page.locator('.tp-card')).toHaveCount(4);
    await focusCard(page, 3);
    await page.keyboard.press('r');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Alt+ArrowLeft');
    const file = await saved(page, () =>
      page.locator('.tp-bar .tp-primary').click(),
    );
    const { pages } = await readPdf(file.bytes);
    expect(pages).toHaveLength(4);
    expect(pages[0]!.text).toContain('Comprobante de domicilio');
    expect(pages[0]!.rotation).toBe(90);
    expect(pages.slice(1).map((p) => p.text)).toEqual([
      expect.stringContaining('Página 1 de 3'),
      expect.stringContaining('Página 2 de 3'),
      expect.stringContaining('Página 3 de 3'),
    ]);
  });

  test('saves only the selected pages, in table order (TP-04)', async ({
    page,
  }) => {
    await open(page);
    await addMarkers(page, [['C', 4]]);
    await page.locator('.tp-check input').nth(3).check();
    await page.locator('.tp-check input').nth(1).check();
    const file = await saved(page, () =>
      page.getByRole('button', { name: labels.bar.saveSelected }).click(),
    );
    expect(file.name).toBe('C-editado.pdf');
    expect(texts((await readPdf(file.bytes)).pages)).toEqual(['C2', 'C4']);
  });

  test('splits in its three modes into a ZIP of parts (TP-03)', async ({
    page,
  }) => {
    await open(page);
    await addMarkers(page, [
      ['D', 3],
      ['E', 2],
    ]);
    const more = () =>
      page.getByRole('button', { name: labels.bar.more }).click();
    const dialog = page.getByRole('dialog', { name: labels.save.title });
    const split = () =>
      saved(page, () =>
        dialog.getByRole('button', { name: labels.save.splitButton }).click(),
      );
    const parts = async (bytes: Uint8Array) =>
      Promise.all(
        unzip(bytes).map(async (entry) => ({
          name: entry.name,
          texts: texts((await readPdf(entry.data)).pages),
        })),
      );

    await more();
    let file = await split();
    expect(file.name).toBe('D-separado.zip');
    expect(await parts(file.bytes)).toEqual(
      ['D1', 'D2', 'D3', 'E1', 'E2'].map((text, i) => ({
        name: `D-parte-${i + 1}.pdf`,
        texts: [text],
      })),
    );
    await keepEditing(page);

    await more();
    await dialog.getByRole('radio', { name: /Cada 2 páginas/ }).check();
    await dialog.getByLabel(labels.save.everyLabel).fill('2');
    file = await split();
    expect((await parts(file.bytes)).map((part) => part.texts)).toEqual([
      ['D1', 'D2'],
      ['D3', 'E1'],
      ['E2'],
    ]);
    await keepEditing(page);

    await more();
    await dialog.getByRole('radio', { name: labels.save.ranges }).check();
    const ranges = dialog.getByLabel(labels.save.rangesLabel, { exact: true });
    await ranges.fill('2-9');
    await dialog.getByRole('button', { name: labels.save.splitButton }).click();
    await expect(ranges).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByRole('alert')).toHaveText(
      '“2-9” está fuera de la mesa: tiene 5 páginas.',
    );
    await ranges.fill('4-, 1-2');
    await expect(dialog.getByText('Se crean 2 PDF')).toBeVisible();
    file = await split();
    expect(await parts(file.bytes)).toEqual([
      { name: 'D-parte-1.pdf', texts: ['E1', 'E2'] },
      { name: 'D-parte-2.pdf', texts: ['D1', 'D2'] },
    ]);
    await keepEditing(page);

    // One part is a PDF on its own, not a ZIP.
    await more();
    await dialog.getByRole('radio', { name: labels.save.ranges }).check();
    await ranges.fill('3');
    file = await split();
    expect(file.name).toBe('D-parte-1.pdf');
    expect(texts((await readPdf(file.bytes)).pages)).toEqual(['D3']);
  });

  test('saves pages as JPG at 150 or 300 ppp (TP-06)', async ({ page }) => {
    await open(page);
    await addMarkers(page, [['F', 3]]);
    const dialog = page.getByRole('dialog', { name: labels.save.title });
    const images = () =>
      saved(page, () =>
        dialog.getByRole('button', { name: labels.save.imagesButton }).click(),
      );

    // One selected page, turned: a single JPG, landscape Letter at 150 ppp.
    await page.locator('.tp-rotate').nth(1).click();
    await page.locator('.tp-check input').nth(1).check();
    await page.getByRole('button', { name: labels.bar.more }).click();
    let file = await images();
    expect(file.name).toBe('F-pagina-02.jpg');
    expect(jpgSize(file.bytes)).toEqual({ width: 1650, height: 1275 });
    await keepEditing(page);

    // Every page at 300 ppp, in a ZIP.
    await page.getByRole('button', { name: labels.tools.cancel }).click();
    await page.getByRole('button', { name: labels.bar.more }).click();
    await dialog.getByRole('radio', { name: /Alta/ }).check();
    file = await images();
    expect(file.name).toBe('F-imagenes.zip');
    const entries = unzip(file.bytes);
    expect(entries.map((entry) => entry.name)).toEqual([
      'F-pagina-01.jpg',
      'F-pagina-02.jpg',
      'F-pagina-03.jpg',
    ]);
    expect(entries.map((entry) => jpgSize(entry.data))).toEqual([
      { width: 2550, height: 3300 },
      { width: 3300, height: 2550 },
      { width: 2550, height: 3300 },
    ]);
  });

  test('names the files in English', async ({ page }) => {
    await open(page, '/en/apps/taller-pdf/');
    await addMarkers(page, [['G', 2]]);
    const file = await saved(page, () =>
      page.getByRole('button', { name: /Download PDF · 2 pages/ }).click(),
    );
    expect(file.name).toBe('G-edited.pdf');
    await page
      .getByRole('button', { name: en.labels.done.keepEditing })
      .click();
    await page.getByRole('button', { name: en.labels.bar.more }).click();
    const split = await saved(page, () =>
      page.getByRole('button', { name: en.labels.save.splitButton }).click(),
    );
    expect(split.name).toBe('G-split.zip');
    expect(unzip(split.bytes).map((entry) => entry.name)).toEqual([
      'G-part-1.pdf',
      'G-part-2.pdf',
    ]);
  });
});
