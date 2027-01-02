/**
 * Copia segura in a real browser (CS-01/I3): what is inside the copy (CS-A01,
 * CS-A02, CS-A04, CS-A05), nothing kept or sent (CS-A06), files that cannot be
 * used (CS-A07) and access (CS-A08).
 */
import { open as openFile, readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import { labels as en } from '../i18n/en';
import { labels as es } from '../i18n/es';
import { draw, look, withExif } from './photos';

const words = { es, en };
type Locale = keyof typeof words;

async function open(page: Page, locale: Locale = 'es') {
  await page.goto(`/${locale}/apps/copia-segura/`);
  await expect(page.locator('.cs-app')).toHaveAttribute('data-ready', 'true');
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const zones = (page: Page) => page.locator('.cs-zone');
const purpose = (page: Page) => page.locator('[data-use]');

const choose = (page: Page, buffer: Buffer, name = 'foto.jpg') =>
  page
    .locator('input[type=file]')
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer });

async function save(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.cs-deliver button').first().click(),
  ]);
  return {
    name: file.suggestedFilename(),
    bytes: await readFile(await file.path()),
  };
}

/** The same mark every time, to compare two copies byte by byte. */
const fixMark = (page: Page) =>
  page.addInitScript(() => {
    crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T) => {
      if (array instanceof Uint32Array) array.fill(20261227);
      return array;
    };
  });

/**
 * The least marked square of a fifth of the width: which part of its pixels
 * differs from the photo by more than what JPG changes on its own.
 */
const leastMarked = (page: Page, photo: Buffer, copy: Buffer) =>
  page.evaluate(
    async (sources) => {
      const [before, after] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image();
          image.src = source;
          await image.decode();
          const element = document.createElement('canvas');
          element.width = image.naturalWidth;
          element.height = image.naturalHeight;
          const ctx = element.getContext('2d');
          if (!ctx) throw new Error('No 2D context');
          ctx.drawImage(image, 0, 0);
          return ctx.getImageData(0, 0, element.width, element.height);
        }),
      );
      if (!before || !after || before.width !== after.width)
        throw new Error('Other size');
      const { width, height } = before;
      const sums = new Uint32Array((width + 1) * (height + 1));
      const at = (x: number, y: number) => sums[y * (width + 1) + x] ?? 0;
      for (let y = 0; y < height; y += 1)
        for (let x = 0, row = 0; x < width; x += 1) {
          const i = (y * width + x) * 4;
          const change = [0, 1, 2].reduce(
            (sum, c) =>
              sum +
              Math.abs((before.data[i + c] ?? 0) - (after.data[i + c] ?? 0)),
            0,
          );
          if (change > 60) row += 1;
          sums[(y + 1) * (width + 1) + x + 1] = at(x + 1, y) + row;
        }
      const side = Math.floor(width / 5);
      const step = Math.floor(side / 8);
      let least = 1;
      for (let y = 0; y + side <= height; y += step)
        for (let x = 0; x + side <= width; x += step) {
          const marked =
            at(x + side, y + side) -
            at(x, y + side) -
            at(x + side, y) +
            at(x, y);
          least = Math.min(least, marked / side ** 2);
        }
      return least;
    },
    [
      `data:image/png;base64,${photo.toString('base64')}`,
      `data:image/jpeg;base64,${copy.toString('base64')}`,
    ],
  );

for (const background of ['white', 'black', 'mixed'] as const)
  test(`the mark leaves no clean square over a ${background} photo (CS-A01)`, async ({
    page,
  }) => {
    await open(page);
    for (const [width, height] of [
      [1200, 760],
      [760, 1200],
    ] as const) {
      const photo = await draw(page, {
        width,
        height,
        look: background,
        type: 'image/png',
      });
      await choose(page, photo, 'foto.png');
      await purpose(page).fill('Renta');
      for (const strength of [
        es.strength.soft,
        es.strength.medium,
        es.strength.strong,
      ]) {
        await page.getByText(strength, { exact: true }).click();
        const { bytes } = await save(page);
        expect(
          await leastMarked(page, photo, bytes),
          `${strength} ${width} × ${height}`,
        ).toBeGreaterThan(0.03);
      }
      await button(page, es.another).click();
    }
  });

test('nothing of a covered detail stays in the copy (CS-A02)', async ({
  page,
}) => {
  await fixMark(page);
  await open(page);
  // The place of a new rectangle; the photo is reduced to make the copy.
  const place = { x: 0.3, y: 0.42, width: 0.4, height: 0.12 };
  const copies: Record<'covered' | 'clear', string[]> = {
    covered: [],
    clear: [],
  };
  for (const [width, height] of [
    [3000, 1900],
    [1200, 760],
  ] as const)
    for (const seed of [1, 99]) {
      const photo = await draw(page, {
        width,
        height,
        look: 'white',
        type: 'image/png',
        detail: { seed, ...place },
      });
      await choose(page, photo, 'foto.png');
      await purpose(page).fill('Renta');
      copies.clear.push((await save(page)).bytes.toString('base64'));
      await button(page, es.cover.add).click();
      copies.covered.push((await save(page)).bytes.toString('base64'));
      await button(page, es.another).click();
    }
  const [large, otherLarge, small, otherSmall] = copies.covered;
  expect(large === otherLarge, 'reduced photo').toBe(true);
  expect(small === otherSmall, 'photo at its size').toBe(true);
  expect(copies.clear[0] === copies.clear[1], 'without covering').toBe(false);
});

test('front and back come out upright in one JPG without hidden data, and no two copies are alike (CS-A04, CS-A05, CS-A06)', async ({
  page,
  context,
}) => {
  await open(page);
  const front = await draw(page, { width: 1500, height: 2400, look: 'corner' });
  const back = await draw(page, { width: 5000, height: 3600, look: 'white' });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.evaluate(() => document.fonts.ready);
  await context.setOffline(true);

  // Held on its side: the camera says it needs a quarter turn to the right.
  await choose(page, withExif(front, 6));
  const box = await page.locator('.cs-frame').boundingBox();
  expect(box!.width).toBeGreaterThan(box!.height);
  await purpose(page).fill('Renta <b>del</b> departamento');
  await choose(page, back);
  await expect(page.getByText(es.sides.together)).toBeVisible();

  const first = await save(page);
  await expect(page.locator('.cs-notice')).toHaveText(es.saved);
  const second = await save(page);
  expect(first.name).toMatch(/^copia-segura-\d{4}-\d{2}-\d{2}\.jpg$/);
  expect(first.bytes.equals(second.bytes)).toBe(false);
  for (const hidden of ['Exif', 'MIMI-CAMERA', 'Renta'])
    expect(first.bytes.includes(hidden)).toBe(false);
  // 2000 × 1250 and 2000 × 1440, one over the other with a white line.
  const copy = await look(page, first.bytes, [
    [0.99, 0.01],
    [0.01, 0.01],
  ]);
  expect([copy.width, copy.height]).toEqual([2000, 1250 + 30 + 1440]);
  // Red comes out in the upper right corner; with the mark over it or not.
  expect(copy.pixels[0]![0]! - copy.pixels[0]![1]!).toBeGreaterThan(60);
  expect(Math.abs(copy.pixels[1]![0]! - copy.pixels[1]![1]!)).toBeLessThan(60);

  await context.setOffline(false);
  expect(requests.filter((url) => !/^(?:blob|data):/.test(url))).toEqual([]);
  expect(
    await page.evaluate(async () => [
      localStorage.length,
      sessionStorage.length,
      document.cookie,
      (await indexedDB.databases()).length,
      (await caches.keys()).length,
    ]),
  ).toEqual([0, 0, '', 0, 0]);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: es.start.title }),
  ).toBeVisible();
});

for (const locale of ['es', 'en'] as const)
  test(`${locale}: files that are not a photo get a clear answer (CS-A07)`, async ({
    page,
  }, info) => {
    await open(page, locale);
    const { problems, start, sides } = words[locale];
    const error = page.locator('.cs-error');
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    for (const [content, answer] of [
      [Buffer.from('%PDF-1.7\n'), problems.pdf],
      [Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1', 'latin1'), problems.heic],
      [Buffer.concat([jpg, Buffer.alloc(4000, 7)]), problems.unreadable],
      [
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
        problems.unreadable,
      ],
      [Buffer.from('GIF89a'), problems.unreadable],
      [Buffer.alloc(0), problems.unreadable],
    ] as const) {
      await choose(page, content);
      await expect(error).toHaveText(answer);
    }
    const heavy = info.outputPath('heavy.jpg');
    const handle = await openFile(heavy, 'w');
    await handle.write(jpg);
    await handle.truncate(50 * 1024 * 1024 + 1);
    await handle.close();
    await page.locator('input[type=file]').setInputFiles(heavy);
    await expect(error).toHaveText(problems.tooLarge);
    await expect(button(page, start.choose)).toBeVisible();

    // A photo with more pixels than are worked with, and one of the smallest.
    await choose(
      page,
      await draw(page, { width: 6000, height: 4500, look: 'mixed' }),
    );
    await expect(button(page, sides.add)).toBeVisible();
    await expect(error).toHaveCount(0);
    await choose(
      page,
      await draw(page, { width: 60, height: 40, look: 'white' }),
    );
    await purpose(page).fill('Renta');
    const { bytes } = await save(page);
    expect(await look(page, bytes)).toMatchObject({ width: 2000 });
  });

test('a finger along a detail covers it, and up or down scrolls the page', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  await open(page);
  await choose(
    page,
    await draw(page, { width: 1600, height: 1000, look: 'corner' }),
  );
  await expect(zones(page)).toHaveCount(0);
  await page.locator('.cs-frame').scrollIntoViewIfNeeded();
  const box = (await page.locator('.cs-frame').boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const swipe = async (from: [number, number], to: [number, number]) => {
    const at = (part: number) => ({
      x: box.x + box.width * (from[0] + (to[0] - from[0]) * part),
      y: box.y + box.height * (from[1] + (to[1] - from[1]) * part),
    });
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [at(0)],
    });
    for (let step = 1; step <= 12; step += 1)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [at(step / 12)],
      });
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  };
  await swipe([0.3, 0.5], [0.8, 0.52]);
  await expect(zones(page)).toHaveCount(1);
  const zone = (await zones(page).boundingBox())!;
  expect((zone.x - box.x) / box.width).toBeCloseTo(0.3, 1);
  expect(zone.width / box.width).toBeCloseTo(0.5, 1);
  await swipe([0.15, 0.95], [0.16, 0.1]);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40);
  await expect(zones(page)).toHaveCount(1);
});

test('the whole journey works with the keyboard alone (CS-A08)', async ({
  page,
}) => {
  // Listening before the page opens: the first key could arrive too early.
  const picker = page.waitForEvent('filechooser');
  await open(page);
  await button(page, es.start.choose).focus();
  await page.keyboard.press('Enter');
  await (
    await picker
  ).setFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: await draw(page, {
      width: 1200,
      height: 760,
      look: 'mixed',
      type: 'image/png',
    }),
  });
  await expect(page.getByRole('region', { name: es.preview })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, es.sides.turn)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(button(page, es.sides.turn)).toBeFocused();
  await purpose(page).focus();
  await page.keyboard.type('Empleo');

  await button(page, es.cover.add).focus();
  await page.keyboard.press('Enter');
  const move = button(page, es.cover.move.replace('{number}', '1'));
  await expect(move).toBeFocused();
  const before = (await zones(page).boundingBox())!;
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+ArrowRight');
  const after = (await zones(page).boundingBox())!;
  expect(after.x).toBeGreaterThan(before.x);
  expect(after.y).toBeGreaterThan(before.y);
  expect(after.width).toBeGreaterThan(before.width);
  await page.keyboard.press('Delete');
  await expect(zones(page)).toHaveCount(0);
  await expect(button(page, es.cover.add)).toBeFocused();

  await button(page, es.save).focus();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.keyboard.press('Enter'),
  ]);
  expect(file.suggestedFilename()).toMatch(/\.jpg$/);
  await button(page, es.another).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: es.start.title }),
  ).toBeFocused();
});

for (const locale of ['es', 'en'] as const)
  for (const colorScheme of ['light', 'dark'] as const)
    test(`${locale}/${colorScheme}: every state passes axe and fits, with 48 px controls (CS-A08)`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const text = words[locale];
      const check = async () => {
        const { violations } = await new AxeBuilder({ page })
          .include('.cs-app')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(violations).toEqual([]);
        const layout = await page.evaluate(() => ({
          over:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          small: [
            ...document.querySelectorAll(
              '.cs-app :is(button, .cs-check, .cs-segmented label, input[type="text"])',
            ),
          ]
            .filter((node) => node.getBoundingClientRect().height < 47.5)
            .map((node) => node.outerHTML),
        }));
        expect(layout).toEqual({ over: 0, small: [] });
      };
      for (const width of [320, 393, 1440]) {
        await page.setViewportSize({ width, height: 851 });
        await open(page, locale);
        await choose(page, Buffer.from('%PDF-1.7'));
        await expect(page.locator('.cs-error')).toBeVisible();
        await check();
        await button(page, text.start.example).click();
        await check();
        await button(page, text.example.exit).click();
        const photo = await draw(page, {
          width: 900,
          height: 1400,
          look: 'mixed',
        });
        await choose(page, photo);
        await expect(button(page, text.sides.add)).toBeVisible();
        await check();
        await purpose(page).fill('Renta del departamento en la calle Luna 12');
        await choose(page, photo);
        await expect(page.getByText(text.sides.together)).toBeVisible();
        await button(page, text.cover.add).click();
        await check();
      }
    });

test('with text at 200 % nothing scrolls sideways and the copy leaves room to write', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 851 });
  await open(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const over = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
  expect(await over()).toBe(0);
  await choose(
    page,
    await draw(page, { width: 900, height: 1400, look: 'mixed' }),
  );
  await expect(button(page, es.sides.add)).toBeVisible();
  await choose(
    page,
    await draw(page, { width: 900, height: 1400, look: 'white' }),
  );
  await expect(page.getByText(es.sides.together)).toBeVisible();
  expect(await over()).toBe(0);
  const stage = await page
    .locator('.cs-stage')
    .evaluate((node) =>
      getComputedStyle(node).position === 'sticky'
        ? node.getBoundingClientRect().height / innerHeight
        : 0,
    );
  expect(stage).toBeLessThan(0.65);
});
