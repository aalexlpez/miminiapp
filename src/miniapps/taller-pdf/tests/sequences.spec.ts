/**
 * Random keyboard sequences (seeded, so a failure repeats): after moving,
 * turning, selecting, removing, undoing and redoing at random, the saved PDF
 * has exactly the table's pages, in its order and with its turns.
 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as es from '../i18n/es';
import { markerPdf, readPdf } from './pdfs';

const labels = es.labels;

/** A small linear congruential generator: the same seed, the same keys. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

const keys = [
  'ArrowRight',
  'ArrowLeft',
  'ArrowDown',
  'ArrowUp',
  'Alt+ArrowRight',
  'Alt+ArrowLeft',
  'Alt+ArrowDown',
  'r',
  ' ',
  'Delete',
  'Control+z',
  'Control+z',
  'Control+Shift+z',
  'Home',
  'End',
];

for (const seed of [1, 7, 42, 99, 2024]) {
  test(`random keyboard sequence ${seed} saves exactly the table`, async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'chromium-desktop',
      'The keyboard runs on the computer.',
    );
    await page.goto('/es/apps/taller-pdf/');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('tp-files').setInputFiles([
      {
        name: 'a.pdf',
        mimeType: 'application/pdf',
        buffer: await markerPdf('A', 5),
      },
      {
        name: 'b.pdf',
        mimeType: 'application/pdf',
        buffer: await markerPdf('B', 4),
      },
    ]);
    const cards = page.locator('.tp-card');
    await expect(cards).toHaveCount(9);
    const next = random(seed);
    const pressed: string[] = [];
    for (let i = 0; i < 60; i++) {
      if ((await cards.count()) > 0) {
        const inTable = await page.evaluate(
          () => !!document.activeElement?.closest('.tp-grid'),
        );
        if (!inTable) await page.locator('.tp-thumb').first().focus();
      }
      // An empty table came from removing (undo brings pages back) or from
      // undoing the very first add (redo does).
      const key =
        (await cards.count()) === 0
          ? next() < 0.5
            ? 'Control+z'
            : 'Control+Shift+z'
          : keys[Math.floor(next() * keys.length)]!;
      pressed.push(key);
      await page.keyboard.press(key);
    }
    for (let i = 0; i < 60 && (await cards.count()) === 0; i++)
      await page.keyboard.press(i % 2 ? 'Control+Shift+z' : 'Control+z');
    await expect(cards.first()).toBeVisible();
    // What the table shows: each page's file and turn, in order.
    const shown = await cards.evaluateAll((items) =>
      items.map((item) => ({
        file: item.querySelector('.tp-tag')!.textContent![0]!.toUpperCase(),
        turn: parseInt(getComputedStyle(item).getPropertyValue('--tp-turn')),
      })),
    );
    const cancel = page
      .locator('.tp-bar')
      .getByRole('button', { name: labels.tools.cancel });
    if (await cancel.count()) await cancel.click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /^Descargar PDF/ }).click(),
    ]);
    const { pages } = await readPdf(await readFile((await download.path())!));
    expect(
      pages.map((one) => ({ file: one.text[0], turn: one.rotation })),
      `keys: ${pressed.join(' ')}`,
    ).toEqual(shown);
  });
}
