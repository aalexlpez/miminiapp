/**
 * The table in ES and EN: keyboard and touch (TP-10), errors (TP-07), privacy
 * and working offline (TP-08), axe in both themes with reduced motion, reflow
 * from 320 px, 48 px touch areas and motion limited to transform and opacity.
 */
import { writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as en from '../i18n/en';
import * as es from '../i18n/es';
import { markerPdf, protectedPdf, shapesPdf } from './pdfs';

const locales = [
  { locale: 'es', path: '/es/apps/taller-pdf/', labels: es.labels },
  { locale: 'en', path: '/en/apps/taller-pdf/', labels: en.labels },
] as const;
type Labels = (typeof locales)[number]['labels'];

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.tp-app')).toBeVisible();
}

async function example(page: Page, labels: Labels) {
  await page.getByRole('button', { name: labels.drop.example }).click();
  await expect(page.locator('.tp-card')).toHaveCount(4);
  await expect(page.locator('.tp-thumb img')).toHaveCount(4, {
    timeout: 15_000,
  });
}

const status = (page: Page) => page.locator('.tp-app [role="status"]');
const cards = (page: Page) => page.locator('.tp-card');
const thumb = (page: Page, index: number) =>
  page.locator('.tp-thumb').nth(index);

/** The source file of each card, in table order. */
const order = (page: Page) =>
  page
    .locator('.tp-card')
    .evaluateAll((items) =>
      items.map(
        (item) =>
          `${item.querySelector('.tp-tag')?.textContent}:${item.getAttribute('data-id')}`,
      ),
    );

const focusedName = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('aria-label'));

async function axe(page: Page) {
  // Let the deal and the sheets finish before measuring contrast.
  await page.waitForTimeout(700);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
}

/** How far anything in the tool reaches past the right edge. */
const sideways = (page: Page) =>
  page.evaluate(() => {
    const app = document.querySelector('.tp-app');
    if (!app) return -1;
    const right = Math.max(
      ...[...app.querySelectorAll('*')].map(
        (element) => element.getBoundingClientRect().right,
      ),
    );
    return Math.max(
      0,
      Math.round(right - window.innerWidth),
      document.documentElement.scrollWidth - window.innerWidth,
    );
  });

/** The animations running in the tool and its dialogs, with what they change. */
function toolAnimations() {
  const ignored = ['offset', 'easing', 'composite', 'computedOffset'];
  return document
    .getAnimations()
    .filter((animation) => {
      const target = (animation.effect as KeyframeEffect | null)?.target;
      return target?.closest('.tp-app, dialog');
    })
    .map((animation) => ({
      target: (animation.effect as KeyframeEffect).target!.className,
      properties: (animation.effect as KeyframeEffect)
        .getKeyframes()
        .flatMap((frame) => Object.keys(frame))
        .filter((key) => !ignored.includes(key)),
    }));
}

for (const { locale, path, labels } of locales) {
  test(`${locale}: every operation works with the keyboard and is announced`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'The keyboard journey runs on the computer.');
    test.slow();
    await open(page, path);
    await example(page, labels);
    const start = await order(page);

    // Arrows move the focus; Alt + arrows move the page.
    await thumb(page, 0).focus();
    await page.keyboard.press('ArrowRight');
    await expect
      .poll(() => focusedName(page))
      .toContain(fill(labels.table.page, { n: 2 }));
    await page.keyboard.press('Alt+ArrowLeft');
    await expect(status(page)).toHaveText(
      fill(labels.announce.moved, { from: 2, to: 1 }),
    );
    expect(await order(page)).toEqual([start[1], start[0], ...start.slice(2)]);
    await expect
      .poll(() => focusedName(page))
      .toContain(fill(labels.table.page, { n: 1 }));

    // R turns, Space selects, Delete removes, and each one is said.
    await page.keyboard.press('r');
    await expect(status(page)).toHaveText(
      fill(labels.announce.rotated, { n: 1 }),
    );
    await expect
      .poll(() => focusedName(page))
      .toContain(fill(labels.table.turned, { deg: 90 }));
    await page.keyboard.press(' ');
    await expect(page.locator('.tp-bar-count')).toHaveText(
      labels.bar.selectedOne,
    );
    await page.keyboard.press(' ');
    await expect(page.locator('.tp-bar-count')).toHaveCount(0);
    await page.keyboard.press('End');
    await expect
      .poll(() => focusedName(page))
      .toContain(fill(labels.table.page, { n: 4 }));
    await page.keyboard.press('Delete');
    await expect(cards(page)).toHaveCount(3);
    await expect(status(page)).toHaveText(labels.announce.removedOne);
    await expect(page.locator('.tp-toast')).toContainText(labels.removedOne);
    await expect
      .poll(() => focusedName(page))
      .toContain(fill(labels.table.page, { n: 3 }));

    // Undo and redo, with the keys and with the toast.
    await page.keyboard.press('ControlOrMeta+z');
    await expect(cards(page)).toHaveCount(4);
    await expect(status(page)).toHaveText(labels.announce.undone);
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await expect(cards(page)).toHaveCount(3);
    await expect(status(page)).toHaveText(labels.announce.redone);
    await page.keyboard.press('ControlOrMeta+z');
    await expect(cards(page)).toHaveCount(4);
    await thumb(page, 3).focus();
    await page.keyboard.press('Delete');
    await expect(cards(page)).toHaveCount(3);
    await page
      .locator('.tp-toast')
      .getByRole('button', { name: labels.tools.undo })
      .click();
    await expect(cards(page)).toHaveCount(4);
    await page.keyboard.press('Home');

    // The page menu moves without dragging.
    await page
      .getByRole('button', { name: fill(labels.table.more, { n: 1 }) })
      .click();
    await page.getByRole('button', { name: labels.table.later }).click();
    await expect(status(page)).toHaveText(
      fill(labels.announce.moved, { from: 1, to: 2 }),
    );
    expect(await order(page)).toEqual(start);

    // «Ver en grande»: arrows pass pages, Esc gives the focus back.
    await thumb(page, 2).focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByRole('dialog', {
      name: fill(labels.viewer.label, { n: 3, total: 4 }),
    });
    await expect(viewer).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(
      page.getByRole('dialog', {
        name: fill(labels.viewer.label, { n: 4, total: 4 }),
      }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect
      .poll(() => focusedName(page))
      .toContain(fill(labels.table.page, { n: 4 }));

    // Select all, turn them all, then start over with a confirmation.
    await page.getByRole('button', { name: labels.tools.selectAll }).click();
    await expect(page.locator('.tp-bar-count')).toHaveText(
      fill(labels.bar.selected, { n: 4 }),
    );
    await page
      .getByRole('button', { name: labels.tools.clearSelection })
      .click();
    await page.getByRole('button', { name: labels.tools.rotateAll }).click();
    await expect(status(page)).toHaveText(
      fill(labels.announce.rotatedMany, { n: 4 }),
    );
    await page.getByRole('button', { name: labels.tools.startOver }).click();
    await page.getByRole('button', { name: labels.tools.startOverYes }).click();
    await expect(cards(page)).toHaveCount(0);
    await expect(status(page)).toHaveText(labels.announce.emptied);
  });

  test(`${locale}: each wrong file explains itself and leaves the table alone (TP-07)`, async ({
    page,
  }, testInfo) => {
    await open(page, path);
    await example(page, labels);
    const before = await order(page);
    const input = page.getByTestId('tp-files');
    const notice = page.locator('.tp-notices');

    const tries: [string, Buffer, string][] = [
      ['locked.pdf', protectedPdf({ open: true }), labels.errors.protected],
      ['limited.pdf', protectedPdf({ open: false }), labels.errors.protected],
      [
        'broken.pdf',
        Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 9 0 R'),
        fill(labels.errors.damaged, { name: 'broken.pdf' }),
      ],
      [
        'notes.txt',
        Buffer.from('not a PDF'),
        fill(labels.errors.unsupported, { name: 'notes.txt' }),
      ],
    ];
    for (const [name, buffer, message] of tries) {
      await input.setInputFiles({ name, mimeType: '', buffer });
      await expect(notice).toContainText(message);
      expect(await order(page)).toEqual(before);
      await notice.getByRole('button', { name: labels.errors.dismiss }).click();
    }
    // An iPhone HEIC photo the browser cannot open.
    const heic = Buffer.alloc(64);
    heic.write('\0\0\0\x18ftypheic', 0, 'latin1');
    await input.setInputFiles({
      name: 'IMG_0001.HEIC',
      mimeType: '',
      buffer: heic,
    });
    await expect(notice).toContainText(labels.errors.heic);
    expect(await order(page)).toEqual(before);

    // A good file next to a bad one still comes in.
    await input.setInputFiles([
      {
        name: 'locked.pdf',
        mimeType: 'application/pdf',
        buffer: protectedPdf({ open: true }),
      },
      {
        name: 'good.pdf',
        mimeType: 'application/pdf',
        buffer: await markerPdf('G', 2),
      },
    ]);
    await expect(cards(page)).toHaveCount(6);
    await expect(notice).toContainText(labels.errors.protected);

    // Limits: what fits comes in and the rest is explained (D-T5).
    await page.getByRole('button', { name: labels.tools.startOver }).click();
    await page.getByRole('button', { name: labels.tools.startOverYes }).click();
    const one = await markerPdf('F', 1);
    await input.setInputFiles(
      Array.from({ length: 21 }, (_, k) => ({
        name: `f${k + 1}.pdf`,
        mimeType: 'application/pdf',
        buffer: one,
      })),
    );
    await expect(cards(page)).toHaveCount(20);
    await expect(notice).toContainText(
      fill(labels.errors.limit, { limit: labels.errors.limitFiles }),
    );
    await page.getByRole('button', { name: labels.tools.startOver }).click();
    await page.getByRole('button', { name: labels.tools.startOverYes }).click();
    await input.setInputFiles([
      {
        name: 'big.pdf',
        mimeType: 'application/pdf',
        buffer: await markerPdf('B', 150),
      },
      {
        name: 'more.pdf',
        mimeType: 'application/pdf',
        buffer: await markerPdf('M', 60),
      },
    ]);
    await expect(cards(page)).toHaveCount(150, { timeout: 30_000 });
    await expect(notice).toContainText(
      fill(labels.errors.limit, { limit: labels.errors.limitPages }),
    );
    // Over Playwright's own limit for buffers, so it goes through a file.
    const huge = testInfo.outputPath('huge.pdf');
    await writeFile(huge, Buffer.alloc(50_000_001));
    await input.setInputFiles(huge);
    await expect(notice).toContainText(
      fill(labels.errors.limit, { limit: labels.errors.limitBytes }),
    );
    await expect(cards(page)).toHaveCount(150);
  });
}

test('nothing is sent or kept, temporary addresses are freed, and it works offline (TP-08)', async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(isMobile, 'Once is enough for what the page sends and keeps.');
  const labels = es.labels;
  await page.addInitScript(() => {
    const made: string[] = [];
    const revoked: string[] = [];
    Object.assign(window, { made, revoked });
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (object: Blob | MediaSource) => {
      const url = create(object);
      made.push(url);
      return url;
    };
    URL.revokeObjectURL = (url: string) => {
      revoked.push(url);
      revoke(url);
    };
  });
  await open(page, '/es/apps/taller-pdf/');
  const origin = new URL(page.url()).origin;
  const traces = () =>
    page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      databases: (await indexedDB.databases()).length,
      caches: 'caches' in window ? (await caches.keys()).length : 0,
      cookies: document.cookie,
      url: location.href,
      title: document.title,
    }));
  const before = await traces();
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(`${origin}/`) && !/^(?:blob|data):/.test(url))
      outside.push(url);
  });
  const logs: string[] = [];
  page.on('console', (message) => logs.push(message.text()));

  // With the connection lost after loading, the whole journey still works.
  // Files without text: fonts that a PDF does not embed are extra resources
  // that may be missing offline, with effect only on the preview (A3, A6).
  await context.setOffline(true);
  await page.getByTestId('tp-files').setInputFiles([
    {
      name: 'Secreto bancario.pdf',
      mimeType: 'application/pdf',
      buffer: await shapesPdf(3),
    },
    {
      name: 'Otro.pdf',
      mimeType: 'application/pdf',
      buffer: await shapesPdf(2),
    },
  ]);
  await expect(cards(page)).toHaveCount(5);
  await expect(page.locator('.tp-thumb img')).toHaveCount(5);
  await thumb(page, 0).focus();
  await page.keyboard.press('Alt+ArrowRight');
  await page.keyboard.press('r');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.tp-bar .tp-primary').click(),
  ]);
  expect(download.suggestedFilename()).toBe(labels.files.merged);
  await page.getByRole('button', { name: labels.done.keepEditing }).click();
  await page.getByRole('button', { name: labels.bar.more }).click();
  await page.getByRole('button', { name: labels.save.splitButton }).click();
  await page.getByRole('button', { name: labels.done.keepEditing }).click();
  await page.waitForTimeout(1200);

  // Every download address is freed; emptying the table frees the rest.
  await page.getByRole('button', { name: labels.tools.startOver }).click();
  await page.getByRole('button', { name: labels.tools.startOverYes }).click();
  await page.waitForTimeout(300);
  const { made, revoked } = await page.evaluate(() => {
    const { made, revoked } = window as unknown as {
      made: string[];
      revoked: string[];
    };
    return { made, revoked };
  });
  expect(made.length).toBeGreaterThan(0);
  expect(made.filter((url) => !revoked.includes(url))).toEqual([]);

  await context.setOffline(false);
  expect(outside).toEqual([]);
  expect(await traces()).toEqual(before);
  expect(logs.filter((text) => /secreto|blob:/i.test(text))).toEqual([]);
});

for (const { locale, path, labels } of locales)
  for (const colorScheme of ['light', 'dark'] as const)
    test(`${locale}/${colorScheme}: every view passes axe with reduced motion`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await open(page, path);
      await axe(page);
      await example(page, labels);
      // Nothing moves with reduced motion.
      expect(await page.evaluate(toolAnimations)).toEqual([]);
      await axe(page);
      await page
        .getByRole('button', { name: fill(labels.table.more, { n: 1 }) })
        .click();
      await page.locator('.tp-check input').nth(1).check();
      await axe(page);
      await page.locator('.tp-check input').nth(1).uncheck();
      await page.getByRole('button', { name: labels.bar.more }).click();
      await axe(page);
      await page
        .getByRole('dialog')
        .getByRole('radio', { name: labels.save.ranges })
        .check();
      await page
        .getByRole('dialog')
        .getByRole('textbox', { name: labels.save.rangesLabel })
        .fill('9');
      await page.getByRole('button', { name: labels.save.splitButton }).click();
      await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
      await axe(page);
      await page
        .getByRole('dialog')
        .getByRole('textbox', { name: labels.save.rangesLabel })
        .fill('1-2');
      await page.getByRole('button', { name: labels.save.splitButton }).click();
      await expect(
        page.getByRole('button', { name: labels.done.keepEditing }),
      ).toBeVisible();
      await axe(page);
      await page.getByRole('button', { name: labels.done.keepEditing }).click();
      await thumb(page, 0).click();
      await expect(page.locator('dialog[open]')).toBeVisible();
      await axe(page);
    });

test('the table reflows from 320 px, and at 393 px with text at 200 %, keeping its columns', async ({
  page,
}) => {
  const labels = es.labels;
  const columns = () =>
    page
      .locator('.tp-card')
      .evaluateAll(
        (items) =>
          new Set(items.map((item) => item.getBoundingClientRect().top)).size &&
          items.filter(
            (item) =>
              Math.round(item.getBoundingClientRect().top) ===
              Math.round(items[0]!.getBoundingClientRect().top),
          ).length,
      );
  for (const [width, text, expected] of [
    [320, '100%', [2, 2]],
    [393, '100%', [3, 3]],
    [1440, '100%', [6, 8]],
    [393, '200%', [1, 3]],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, '/es/apps/taller-pdf/');
    await page.addStyleTag({
      content: `html { font-size: ${text} !important; }`,
    });
    expect(await sideways(page)).toBe(0);
    await page.getByTestId('tp-files').setInputFiles({
      name: 'Doce.pdf',
      mimeType: 'application/pdf',
      buffer: await markerPdf('D', 12),
    });
    await expect(cards(page)).toHaveCount(12);
    await page.waitForTimeout(700);
    const perRow = await columns();
    expect(perRow).toBeGreaterThanOrEqual(expected[0]);
    expect(perRow).toBeLessThanOrEqual(expected[1]);
    expect(await sideways(page)).toBe(0);
    await page.getByRole('button', { name: labels.bar.more }).click();
    expect(await sideways(page)).toBe(0);
  }
});

test('every control offers at least 48 × 48 px to a finger', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch areas are measured on the phone.');
  const labels = es.labels;
  // Measured once the deal and the menus have finished moving: a card still
  // growing into place reads a pixel or two short.
  const small = async () => {
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every(
          (animation) =>
            animation.playState !== 'running' ||
            !(animation.effect as KeyframeEffect | null)?.target?.closest(
              '.tp-app, dialog',
            ),
        ),
    );
    return page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.tp-app button, .tp-app input, .tp-app a, dialog[open] button, dialog[open] input',
        ),
      ]
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.height > 0;
        })
        .map((element) => {
          // A control hidden inside its label is reached through the label.
          const target =
            (element as HTMLInputElement).type === 'checkbox' ||
            (element as HTMLInputElement).type === 'radio'
              ? (element.closest('label') ?? element)
              : element;
          const box = target.getBoundingClientRect();
          return {
            name:
              element.getAttribute('aria-label') ??
              element.textContent?.trim() ??
              '',
            width: Math.round(box.width),
            height: Math.round(box.height),
          };
        })
        .filter((box) => box.width < 48 || box.height < 48),
    );
  };
  await open(page, '/es/apps/taller-pdf/');
  expect(await small()).toEqual([]);
  await example(page, labels);
  expect(await small()).toEqual([]);
  await page
    .getByRole('button', { name: fill(labels.table.more, { n: 1 }) })
    .click();
  // The first column's menu opens towards the screen, not off it.
  const menu = (await page.locator('.tp-menu').boundingBox())!;
  expect(menu.x).toBeGreaterThanOrEqual(0);
  expect(menu.x + menu.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await small()).toEqual([]);
  await page.locator('.tp-check input').nth(1).check();
  expect(await small()).toEqual([]);
  await page.locator('.tp-check input').nth(1).uncheck();
  await page.getByRole('button', { name: labels.bar.more }).click();
  expect(await small()).toEqual([]);
});

test('a held finger drags a page into place; a quick swipe only scrolls', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch is tried on the phone.');
  const labels = es.labels;
  await open(page, '/es/apps/taller-pdf/');
  await example(page, labels);
  const start = await order(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    x: number,
    y: number,
  ) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  const centre = async (index: number) => {
    const box = (await thumb(page, index).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  // A swipe without holding: the page scrolls and the order stays.
  const from = await centre(0);
  await touch('touchStart', from.x, from.y);
  for (let step = 1; step <= 6; step++)
    await touch('touchMove', from.x, from.y - step * 20);
  await touch('touchEnd', from.x, from.y - 120);
  await page.waitForTimeout(400);
  expect(await order(page)).toEqual(start);

  // Holding 300 ms, then moving, carries the page to the third place.
  await thumb(page, 0).scrollIntoViewIfNeeded();
  const grab = await centre(0);
  const drop = await centre(2);
  await touch('touchStart', grab.x, grab.y);
  await page.waitForTimeout(450);
  for (let step = 1; step <= 10; step++)
    await touch(
      'touchMove',
      grab.x + ((drop.x - grab.x) * step) / 10,
      grab.y + ((drop.y - grab.y) * step) / 10,
    );
  await page.waitForTimeout(400);
  await touch('touchEnd', drop.x, drop.y);
  await expect
    .poll(() => order(page))
    .toEqual([start[1], start[2], start[0], start[3]]);
  await expect(status(page)).toHaveText(
    fill(labels.announce.moved, { from: 1, to: 3 }),
  );
});

test('the undo note floats without moving the bar, and the viewer fits and closes outside', async ({
  page,
}) => {
  const labels = es.labels;
  await open(page, '/es/apps/taller-pdf/');
  const name = `${'Contrato de trabajo con un nombre muy largo '.repeat(3)}.pdf`;
  await page.getByTestId('tp-files').setInputFiles({
    name,
    mimeType: 'application/pdf',
    buffer: await markerPdf('A', 3),
  });
  await expect(page.locator('.tp-thumb img')).toHaveCount(3, {
    timeout: 15_000,
  });

  // The note «Quitaste 1 página» does not change the bar's height.
  const bar = page.locator('.tp-bar');
  const before = (await bar.boundingBox())!.height;
  await thumb(page, 0).focus();
  await page.keyboard.press('Delete');
  await expect(page.locator('.tp-toast')).toContainText(
    labels.announce.removedOne,
  );
  expect((await bar.boundingBox())!.height).toBeCloseTo(before, 0);

  // The viewer stays on the screen with a long file name.
  await thumb(page, 0).click();
  const viewer = page.locator('dialog[open]');
  await expect(viewer).toBeVisible();
  const fits = await viewer.evaluate((dialog) => {
    const box = dialog.getBoundingClientRect();
    return {
      inside: box.left >= 0 && box.right <= window.innerWidth,
      sideways: dialog.scrollWidth - dialog.clientWidth,
    };
  });
  expect(fits).toEqual({ inside: true, sideways: 0 });

  // A press that ends outside after starting on the page leaves it open;
  // a click outside closes it.
  const shown = (await page.locator('.tp-viewer-page').boundingBox())!;
  await page.mouse.move(shown.x + shown.width / 2, shown.y + shown.height / 2);
  await page.mouse.down();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(viewer).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('a slow mouse drag with motion keeps every page on the table', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The mouse is tried on the computer.');
  const labels = es.labels;
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, '/es/apps/taller-pdf/');
  await example(page, labels);
  await page.waitForTimeout(1000);
  const start = await order(page);
  const centre = async (index: number) => {
    const box = (await thumb(page, index).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  // How far any page is seen outside the table, and the most moves at once.
  const strays = () =>
    page.evaluate(() => {
      const table = document.querySelector('.tp-grid')!.getBoundingClientRect();
      const items = [...document.querySelectorAll('.tp-card')];
      return {
        out: Math.max(
          ...items.map((item) => {
            const box = item.getBoundingClientRect();
            return Math.max(
              0,
              table.left - box.left,
              box.right - table.right,
              table.top - box.top,
              box.bottom - table.bottom,
            );
          }),
        ),
        moves: Math.max(...items.map((item) => item.getAnimations().length)),
      };
    });

  // Every pointer move redraws the table; the pages stepping aside must not
  // swing further with each one (the bug seen on staging).
  const from = await centre(0);
  const to = await centre(3);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  let worst = { out: 0, moves: 0 };
  for (let step = 1; step <= 80; step++) {
    const t = step <= 40 ? step / 40 : 2 - step / 40;
    await page.mouse.move(
      from.x + (to.x - from.x) * Math.max(t, 0.55),
      from.y + 3 * Math.sin(step),
    );
    const now = await strays();
    worst = {
      out: Math.max(worst.out, now.out),
      moves: Math.max(worst.moves, now.moves),
    };
  }
  expect(worst.out).toBeLessThan(4);
  expect(worst.moves).toBeLessThanOrEqual(1);
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();
  await expect
    .poll(() => order(page))
    .toEqual([start[1], start[2], start[3], start[0]]);
  await page.waitForTimeout(400);
  expect(await page.evaluate(toolAnimations)).toEqual([]);
});

test('motion uses only transform and opacity, and stops', async ({ page }) => {
  const labels = es.labels;
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, '/es/apps/taller-pdf/');
  await page.getByRole('button', { name: labels.drop.example }).click();
  await expect(cards(page)).toHaveCount(4);
  const dealt = await page.evaluate(toolAnimations);
  expect(dealt.length).toBeGreaterThan(0);
  expect(new Set(dealt.flatMap((animation) => animation.properties))).toEqual(
    new Set(['transform', 'opacity']),
  );
  // Moving a page: the others step aside with transform only.
  await page.waitForTimeout(1000);
  await thumb(page, 0).focus();
  await page.keyboard.press('Alt+ArrowRight');
  const moved = await page.evaluate(toolAnimations);
  expect(new Set(moved.flatMap((animation) => animation.properties))).toEqual(
    new Set(['transform']),
  );
  await page.waitForTimeout(1000);
  expect(await page.evaluate(toolAnimations)).toEqual([]);
});

test('the bar at the bottom never hides the page that has the focus', async ({
  page,
}) => {
  await open(page, '/es/apps/taller-pdf/');
  await page.getByTestId('tp-files').setInputFiles({
    name: 'Treinta.pdf',
    mimeType: 'application/pdf',
    buffer: await shapesPdf(30),
  });
  await expect(cards(page)).toHaveCount(30);
  await thumb(page, 0).focus();
  for (let step = 0; step < 12; step++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(120);
    const covered = await page.evaluate(() => {
      const focused = document.activeElement!.getBoundingClientRect();
      const bar = document.querySelector('.tp-bar')!.getBoundingClientRect();
      return Math.round(focused.bottom - bar.top);
    });
    expect(covered).toBeLessThanOrEqual(0);
  }
});
