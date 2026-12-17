/**
 * Malformed and hostile files (TP-09): each one is explained or opens, the
 * tab keeps answering, a page that cannot be drawn in time shows «Sin vista
 * previa» and its worker is replaced, and files added afterwards still open.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as es from '../i18n/es';
import { rawPdf, rawStream, shapesPdf } from './pdfs';

const labels = es.labels;
const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

const catalog = '<< /Type /Catalog /Pages 2 0 R >>';
const oneKid = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
const letter = '/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]';

/** Files pdf.js refuses: they must be explained as unreadable. */
const unreadable: [string, Buffer][] = [
  ['header-only.pdf', Buffer.from('%PDF-1.7\n')],
  [
    'noise.pdf',
    Buffer.concat([
      Buffer.from('%PDF-1.4\n'),
      Buffer.from(
        Array.from({ length: 200_000 }, (_, i) => (i * 2654435761) >>> 24),
      ),
    ]),
  ],
  [
    'cyclic.pdf',
    rawPdf([
      catalog,
      '<< /Type /Pages /Kids [2 0 R 3 0 R] /Count 2 >>',
      `<< ${letter} >>`,
    ]),
  ],
  [
    'nested.pdf',
    rawPdf([
      `<< /Type /Catalog /Pages 2 0 R /X ${'['.repeat(100_000)} >>`,
      oneKid,
      `<< ${letter} >>`,
    ]),
  ],
];

/** One page with a declared 60 000 × 60 000 picture: pdf.js never finishes. */
const giant = rawPdf([
  catalog,
  oneKid,
  `<< ${letter} /Resources << /XObject << /Im 5 0 R >> >> /Contents 4 0 R >>`,
  rawStream('', 'q 612 0 0 792 0 0 cm /Im Do Q'),
  rawStream(
    '/Type /XObject /Subtype /Image /Width 60000 /Height 60000 /ColorSpace /DeviceRGB /BitsPerComponent 8',
    'abc',
  ),
]);

/** A page whose opening action runs a script: it must stay inert. */
const scripted = rawPdf([
  `<< /Type /Catalog /Pages 2 0 R /OpenAction 4 0 R >>`,
  oneKid,
  `<< ${letter} /AA << /O 4 0 R >> >>`,
  '<< /S /JavaScript /JS (app.alert\\("hi"\\); this.submitForm\\("http://example.com/x"\\);) >>',
]);

/** The longest the main thread was blocked since the page opened. */
const longestBlock = (page: Page) =>
  page.evaluate(() => (window as unknown as { tpLongest: number }).tpLongest);

test('malformed files are explained, a stuck page is stopped and the tab keeps answering (TP-09)', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'One device is enough.',
  );
  test.slow();
  page.on('dialog', (dialog) => {
    throw new Error(`Unexpected dialog: ${dialog.message()}`);
  });
  await page.addInitScript(() => {
    const store = window as unknown as { tpLongest: number };
    store.tpLongest = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        store.tpLongest = Math.max(store.tpLongest, entry.duration);
    }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto('/es/apps/taller-pdf/');
  await page.waitForLoadState('networkidle');
  const input = page.getByTestId('tp-files');
  const notice = page.locator('.tp-notices');
  const cards = page.locator('.tp-card');

  for (const [name, buffer] of unreadable) {
    await input.setInputFiles({ name, mimeType: 'application/pdf', buffer });
    await expect(notice).toContainText(fill(labels.errors.damaged, { name }));
    await notice.getByRole('button', { name: labels.errors.dismiss }).click();
  }
  await expect(cards).toHaveCount(0);

  // The giant page blocks the shared worker; a good file comes right after.
  await input.setInputFiles({
    name: 'giant.pdf',
    mimeType: 'application/pdf',
    buffer: giant,
  });
  await expect(cards).toHaveCount(1);
  await input.setInputFiles({
    name: 'good.pdf',
    mimeType: 'application/pdf',
    buffer: await shapesPdf(3),
  });
  // Within the 20 s limit plus margin: the good file opens and draws, and the
  // giant page says it has no preview.
  await expect(cards).toHaveCount(4, { timeout: 35_000 });
  await expect(cards.first()).toContainText(labels.table.noPreview, {
    timeout: 35_000,
  });
  await expect(page.locator('.tp-thumb img')).toHaveCount(3, {
    timeout: 15_000,
  });
  await expect(notice).toHaveCount(0);

  // The new worker keeps working, and a script inside a PDF does nothing.
  await input.setInputFiles({
    name: 'scripted.pdf',
    mimeType: 'application/pdf',
    buffer: scripted,
  });
  await expect(cards).toHaveCount(5);
  await expect(page.locator('.tp-thumb img')).toHaveCount(4, {
    timeout: 15_000,
  });

  // The tab answered throughout: no task held it as long as a second.
  expect(await longestBlock(page)).toBeLessThan(1000);
});
