/**
 * Failures found by the adversarial tests of 2026-12-17 (MF-02): every test
 * here failed before its fix. Photos are drawn in the page; no real photo is
 * stored in the repository.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as en from '../i18n/en';
import * as es from '../i18n/es';
import { draw } from './photos';

const labels = es.labels;
const path = '/es/apps/minifoto/';

async function open(page: Page, url = path) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.mf-app')).toBeVisible();
}

async function choose(page: Page, buffer: Buffer, name = 'foto.jpg') {
  const mimeType = name.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg';
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name, mimeType, buffer });
}

async function openExample(page: Page, words = labels) {
  await page.getByRole('button', { name: words.tryExample }).click();
  await expect(page.locator('.mf-photo-info')).toBeVisible({ timeout: 30_000 });
}

/** Waits for the calculation that starts 250 ms after the last change. */
async function settled(page: Page) {
  await page.waitForTimeout(400);
  await expect(page.locator('.mf-result')).not.toHaveAttribute(
    'aria-busy',
    'true',
    { timeout: 60_000 },
  );
}

const field = (page: Page, name: string) =>
  page.getByRole('textbox', { name: new RegExp(`^${name}`) });

/** Whether the keyboard went back to the page's start, two frames later. */
const focusLost = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1)
      await new Promise((resolve) =>
        requestAnimationFrame(() => resolve(null)),
      );
    return !document.activeElement || document.activeElement === document.body;
  });

test('a copy made for another weight is never offered or checked against the new one', async ({
  page,
  isMobile,
}) => {
  await open(page);
  await choose(
    page,
    await draw(page, { width: 3000, height: 2000, type: 'image/jpeg' }),
  );
  await expect(page.locator('.mf-photo-info')).toBeVisible();
  await page.locator('#mf-weight').fill('200');
  if (isMobile) await page.getByRole('button', { name: labels.reduce }).click();
  await settled(page);
  await expect(page.getByRole('link', { name: labels.save })).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: labels.back }).click();

  // A lower limit, looked at before its calculation starts (250 ms later).
  const seen = await page.evaluate(
    async (reduce) => {
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      const input = document.querySelector<HTMLInputElement>('#mf-weight');
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      if (!input || !setValue) throw new Error('No weight field');
      setValue.call(input, '30');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await frame();
      if (reduce)
        [...document.querySelectorAll<HTMLButtonElement>('.mf-nav button')]
          .find((button) => button.textContent === reduce)
          ?.click();
      await frame();
      const href = document.querySelector('a[download]')?.getAttribute('href');
      return {
        offeredBytes: href ? (await (await fetch(href)).blob()).size : 0,
        checks: [...document.querySelectorAll('.mf-checks li')].map(
          (item) => item.textContent,
        ),
      };
    },
    isMobile ? labels.reduce : null,
  );
  // Before: «Pesa menos de 30 KB ✓» over the 200 KB copy, ready to save.
  expect(seen.offeredBytes).toBeLessThanOrEqual(30_000);
  expect(seen.checks).toEqual([]);

  await settled(page);
  const href = await page
    .getByRole('link', { name: labels.save })
    .getAttribute('href');
  const bytes = await page.evaluate(
    async (url) => (await (await fetch(url)).blob()).size,
    href ?? '',
  );
  expect(bytes).toBeLessThanOrEqual(30_000);
});

for (const gesture of ['drop', 'paste'] as const)
  test(`the photo given last stays when the one before finishes later (${gesture})`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Dropping and pasting files are computer gestures.');
    await open(page);
    const jpg = await draw(page, {
      width: 640,
      height: 480,
      type: 'image/jpeg',
    });
    await page.getByRole('button', { name: labels.tryExample }).click();
    await page.evaluate(
      ({ gesture, base64 }) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const transfer = new DataTransfer();
        transfer.items.add(
          new File([bytes], 'mia.jpg', { type: 'image/jpeg' }),
        );
        if (gesture === 'paste') {
          document.body.dispatchEvent(
            new ClipboardEvent('paste', {
              clipboardData: transfer,
              bubbles: true,
            }),
          );
          return;
        }
        const target = document.querySelector('.mf-app');
        target?.dispatchEvent(
          new DragEvent('dragover', { dataTransfer: transfer, bubbles: true }),
        );
        target?.dispatchEvent(
          new DragEvent('drop', { dataTransfer: transfer, bubbles: true }),
        );
      },
      { gesture, base64: jpg.toString('base64') },
    );
    // The example, chosen first, finishes preparing after the photo.
    await page.waitForFunction(
      () => performance.getEntriesByName('minifoto:example').length > 0,
      null,
      { timeout: 30_000 },
    );
    await page.waitForTimeout(300);
    await expect(page.locator('.mf-photo-info')).toContainText('640 × 480');
    await expect(page.locator('.mf-hidden')).toHaveCount(0);
  });

test('on a phone, «Reducir foto» asks for a size that is missing or wrong', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The three steps are the phone layout.');
  await open(page);
  await openExample(page);
  await page.getByRole('button', { name: '200 KB' }).click();
  const measure = page.getByRole('button', {
    name: new RegExp(labels.measure),
  });
  await measure.click();
  await page.getByRole('radio', { name: labels.modes.px }).check();
  const reduce = page.getByRole('button', { name: labels.reduce });
  const now = page.locator('.mf-steps-now');
  // Marked as not ready, it still answers a tap with what is missing.
  await expect(reduce).toHaveAttribute('aria-disabled', 'true');
  const tap = () => reduce.click({ force: true });

  // Empty: before, step 3 showed only the photo's weight and «Atrás».
  await tap();
  await expect(now).toContainText('Paso 2 de 3');
  await expect(page.getByText(labels.pxErrors.empty)).toBeVisible();
  await expect(field(page, labels.width)).toBeFocused();

  // Wrong, then hidden by folding «Medida».
  await field(page, labels.width).fill('9000');
  await field(page, labels.height).fill('600');
  await measure.click();
  await tap();
  await expect(now).toContainText('Paso 2 de 3');
  await expect(measure).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(labels.pxErrors.range)).toBeVisible();
  await expect(field(page, labels.width)).toBeFocused();
  await expect(field(page, labels.width)).toHaveAttribute(
    'aria-describedby',
    'mf-size-error',
  );

  await field(page, labels.width).fill('600');
  await reduce.click();
  await expect(now).toContainText('Paso 3 de 3');
  await settled(page);
  await expect(page.getByRole('link', { name: labels.save })).toBeVisible();
});

test('with text at 200 % on a phone, nothing leaves the screen on either side', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Each width is set here; measured once.');
  test.setTimeout(120_000);
  // Only the tool is measured: the platform header is checked elsewhere.
  // What a box clips (the zoomed comparison) is measured as clipped.
  const outside = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      const app = document.querySelector('.mf-app');
      if (!app) return ['no tool'];
      const found: string[] = [];
      for (const element of app.querySelectorAll<HTMLElement>('*')) {
        if (
          element.closest('.mf-frame, .mf-visually-hidden') ||
          !element.getClientRects().length
        )
          continue;
        const box = element.getBoundingClientRect();
        let left = box.left;
        let right = box.right;
        for (
          let parent = element.parentElement;
          parent && parent !== app;
          parent = parent.parentElement
        ) {
          if (getComputedStyle(parent).overflowX === 'visible') continue;
          const clip = parent.getBoundingClientRect();
          left = Math.max(left, clip.left);
          right = Math.min(right, clip.right);
        }
        if (right <= left) continue;
        const past = Math.max(right - window.innerWidth, -left);
        if (past > 0.5)
          found.push(
            `${element.getAttribute('class') ?? element.tagName} ${Math.round(past)}px`,
          );
      }
      return found;
    });
  for (const [width, words, url] of [
    [320, es.labels, '/es/apps/minifoto/'],
    [320, en.labels, '/en/apps/minifoto/'],
    [393, en.labels, '/en/apps/minifoto/'],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, url);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await openExample(page, words);
    // Before: «Atrás» at x = −160 and the «Medida» value past the edge.
    expect(await outside()).toEqual([]);
    await page.getByRole('button', { name: new RegExp(words.measure) }).click();
    await page.getByRole('radio', { name: words.modes.cm }).check();
    await field(page, words.width).fill('99');
    expect(await outside()).toEqual([]);
    await field(page, words.width).fill('3');
    await field(page, words.height).fill('3');
    await page.getByRole('button', { name: '200 KB' }).click();
    await page.getByRole('button', { name: words.reduce }).click();
    await settled(page);
    await expect(page.getByRole('link', { name: words.save })).toBeVisible();
    // Before: the comparison's «4×» 9 px past the edge at 320 px.
    expect(await outside()).toEqual([]);
  }
});

test('the keyboard stays on the page after opening a photo and turning it', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: labels.tryExample }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.mf-photo-info')).toBeVisible({ timeout: 30_000 });
  // Before: the button was disabled, then gone, and the keyboard was on the
  // page's start (10 Tab presses back to the weight).
  expect(await focusLost(page), 'after opening the example').toBe(false);

  const rotate = page.getByRole('button', { name: labels.rotateLabel });
  await rotate.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.mf-photo-info')).toContainText('3000 × 4000');
  expect(await focusLost(page), 'after «Girar»').toBe(false);
  await expect(rotate).toBeFocused();
});

test('the keyboard stays on the page when a button it used disappears', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Same buttons on a phone; the steps move it already.');
  test.setTimeout(120_000);
  // A switch to make the next encodings fail, for «Intentar de nuevo».
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    Object.assign(window, { failEncoding: false });
    HTMLCanvasElement.prototype.toBlob = function (callback, ...rest) {
      if ((window as unknown as { failEncoding: boolean }).failEncoding) {
        callback(null);
        return;
      }
      original.call(this, callback, ...rest);
    };
  });
  await open(page);
  await choose(
    page,
    await draw(page, { width: 3000, height: 3000, type: 'image/jpeg' }),
  );
  await expect(page.locator('.mf-photo-info')).toBeVisible();

  // «Acercar» at its limit.
  await page.locator('#mf-weight').fill('200');
  await page.getByRole('button', { name: new RegExp(labels.measure) }).click();
  await page.getByRole('radio', { name: labels.modes.px }).check();
  await field(page, labels.width).fill('600');
  await field(page, labels.height).fill('400');
  const zoomIn = page.getByRole('button', { name: labels.zoomIn });
  await zoomIn.focus();
  for (let press = 0; press < 9; press += 1) await page.keyboard.press('Enter');
  expect(await focusLost(page), 'with «Acercar» at its limit').toBe(false);
  await expect(zoomIn).toBeFocused();
  await page.getByRole('button', { name: labels.centre }).click();

  // «Intentar de nuevo» goes away once it is used.
  await page.evaluate(() => Object.assign(window, { failEncoding: true }));
  await page.locator('#mf-weight').fill('150');
  await settled(page);
  await page.evaluate(() => Object.assign(window, { failEncoding: false }));
  await page.getByRole('button', { name: labels.retry }).focus();
  await page.keyboard.press('Enter');
  await settled(page);
  expect(await focusLost(page), 'after «Intentar de nuevo»').toBe(false);

  // «Hacerla de…» goes away once it is used.
  await page.locator('#mf-weight').fill('20');
  await field(page, labels.width).fill('2000');
  await field(page, labels.height).fill('2000');
  await settled(page);
  await page.getByRole('button', { name: /^Hacerla de/ }).focus();
  await page.keyboard.press('Enter');
  await settled(page);
  expect(await focusLost(page), 'after «Hacerla de…»').toBe(false);

  await page.getByRole('button', { name: labels.another }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: labels.choose })).toBeVisible();
  expect(await focusLost(page), 'after «Otra foto»').toBe(false);
});

test('an SVG the browser will not let be read is refused when opened', async ({
  page,
}) => {
  await open(page);
  // Drawing HTML through foreignObject locks the canvas.
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">' +
      '<foreignObject width="800" height="600">' +
      '<div xmlns="http://www.w3.org/1999/xhtml">Hola</div>' +
      '</foreignObject></svg>',
  );
  await choose(page, svg, 'dibujo.svg');
  // Before: it opened, and every copy failed with «Intentar de nuevo».
  await expect(page.getByRole('alert')).toHaveText(labels.errors.unreadable);
  await expect(page.locator('.mf-photo-info')).toHaveCount(0);
});

test('three quick clicks on «Guardar foto» save one copy', async ({
  page,
  isMobile,
}) => {
  await open(page);
  await openExample(page);
  await page.getByRole('button', { name: '200 KB' }).click();
  if (isMobile) await page.getByRole('button', { name: labels.reduce }).click();
  await settled(page);
  const downloads: string[] = [];
  page.on('download', (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.evaluate(() => {
    const link = document.querySelector<HTMLAnchorElement>('a[download]');
    link?.click();
    link?.click();
    link?.click();
  });
  await page.waitForTimeout(1500);
  // Before: three copies of minifoto.jpg.
  expect(downloads).toEqual([labels.fileName]);
  await expect(page.getByText(labels.afterSave)).toBeVisible();
});

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the frame never shows outside the photo when it zooms out or centres', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Same frame on a phone; measured once.');
    await open(page);
    await openExample(page);
    await page
      .getByRole('button', { name: new RegExp(labels.measure) })
      .click();
    await page.getByRole('button', { name: labels.shortcuts.idCard }).click();
    const frame = page.locator('.mf-frame');
    const toCorner = async () => {
      await frame.focus();
      for (let press = 0; press < 8; press += 1) await page.keyboard.press('+');
      for (let press = 0; press < 30; press += 1) {
        await page.keyboard.press('Shift+ArrowLeft');
        await page.keyboard.press('Shift+ArrowUp');
      }
      await page.waitForTimeout(400);
    };
    // The worst distance outside the photo over the next 300 ms.
    const worstAfter = (act: 'centre' | 'zoom-out') =>
      page.evaluate(async (act) => {
        const box = document.querySelector('.mf-crop');
        const shown = document.querySelector<HTMLElement>('.mf-frame');
        if (!box || !shown) throw new Error('No frame');
        if (act === 'centre')
          [...document.querySelectorAll<HTMLButtonElement>('button')]
            .find((button) => button.textContent === 'Centrar')
            ?.click();
        else
          shown.dispatchEvent(
            new KeyboardEvent('keydown', { key: '-', bubbles: true }),
          );
        let worst = 0;
        const started = performance.now();
        while (performance.now() - started < 300) {
          await new Promise((resolve) =>
            requestAnimationFrame(() => resolve(null)),
          );
          const outer = box.getBoundingClientRect();
          const inner = shown.getBoundingClientRect();
          worst = Math.max(
            worst,
            outer.left - inner.left,
            outer.top - inner.top,
            inner.right - outer.right,
            inner.bottom - outer.bottom,
          );
        }
        return Math.round(worst);
      }, act);
    await toCorner();
    // Before: 190 px outside on the first frame, back in after 140 ms.
    expect(await worstAfter('centre')).toBeLessThanOrEqual(1);
    await toCorner();
    expect(await worstAfter('zoom-out')).toBeLessThanOrEqual(1);
  });
});
