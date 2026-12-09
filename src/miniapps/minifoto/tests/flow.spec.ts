/**
 * The whole journey in ES and EN, on a phone (touch, three steps) and on a
 * computer (keyboard, mouse, drag and paste): MF-03, MF-05 to MF-08.
 */
import { writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as en from '../i18n/en';
import * as es from '../i18n/es';
import { draw } from './photos';

const locales = [
  { locale: 'es', path: '/es/apps/minifoto/', labels: es.labels },
  { locale: 'en', path: '/en/apps/minifoto/', labels: en.labels },
] as const;
type Labels = (typeof locales)[number]['labels'];

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.mf-app')).toBeVisible();
}

async function openExample(page: Page, labels: Labels) {
  await page.getByRole('button', { name: labels.tryExample }).click();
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

async function axe(page: Page) {
  // Let the count and the reveal finish before measuring contrast.
  await page.waitForTimeout(1000);
  const result = await new AxeBuilder({ page }).include('.mf-app').analyze();
  expect(result.violations).toEqual([]);
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** Everything a page could keep or send about the photo. */
async function traces(page: Page) {
  return page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
    caches: 'caches' in window ? (await caches.keys()).length : 0,
    cookies: document.cookie,
    url: location.href,
    title: document.title,
  }));
}

for (const { locale, path, labels } of locales) {
  test(`${locale}: the journey from photo to saved copy, with nothing kept or sent`, async ({
    page,
    isMobile,
  }) => {
    // Notes which temporary addresses are released, without reading them.
    await page.addInitScript(() => {
      const revoked: string[] = [];
      Object.assign(window, { revoked });
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = (url: string) => {
        revoked.push(url);
        revoke(url);
      };
    });
    await open(page, path);
    const before = await traces(page);
    const requests: string[] = [];
    page.on('request', (request) => {
      if (!/^(?:blob|data):/.test(request.url())) requests.push(request.url());
    });
    const logs: string[] = [];
    page.on('console', (message) => logs.push(message.text()));
    await axe(page);

    await openExample(page, labels);
    await expect(page.getByText(labels.hidden.ldv)).toBeVisible();
    const photoUrl = await page.locator('.mf-photo img').getAttribute('src');
    expect(photoUrl).toMatch(/^blob:/);
    await page.getByRole('button', { name: '200 KB' }).click();
    if (isMobile) {
      await expect(page.locator('.mf-steps-now')).toContainText(
        labels.steps[1],
      );
      await axe(page);
      await page.getByRole('button', { name: labels.reduce }).click();
      await expect(page.locator('.mf-steps-now')).toContainText(
        labels.steps[2],
      );
    }
    await settled(page);
    await expect(page.getByText(labels.hiddenAfter)).toBeVisible();
    await expect(
      page.getByText(labels.checkWeight.replace('{limit}', '200 KB')),
    ).toBeVisible();
    await axe(page);
    expect(await overflow(page)).toBe(0);

    // MF-07: the file has the name of the language and the share is only a link.
    const save = page.getByRole('link', { name: labels.save });
    const resultUrl = await save.getAttribute('href');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      save.click(),
    ]);
    expect(download.suggestedFilename()).toBe(labels.fileName);
    await expect(page.getByText(labels.afterSave)).toBeVisible();
    await page.evaluate(() => {
      const shared: unknown[] = [];
      Object.assign(window, { shared });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: (data: ShareData) => {
          shared.push({
            ...data,
            files: data.files?.length ?? 0,
          });
          return Promise.resolve();
        },
      });
      Object.defineProperty(navigator, 'canShare', {
        configurable: true,
        value: () => true,
      });
    });
    await page.getByRole('button', { name: labels.shareApp }).click();
    await page.getByRole('button', { name: labels.shareSite }).click();
    const origin = new URL(page.url()).origin;
    expect(
      await page.evaluate(
        () => (window as unknown as { shared: unknown[] }).shared,
      ),
    ).toEqual([
      {
        title: locale === 'es' ? 'Minifoto' : 'Photo Shrinker',
        text:
          locale === 'es'
            ? 'Reduce tus fotos al peso que te piden.'
            : 'Shrink photos to the size a form asks for.',
        url: `${origin}/${locale}/apps/minifoto/`,
        files: 0,
      },
      expect.objectContaining({ url: `${origin}/${locale}/`, files: 0 }),
    ]);

    // MF-08: «Otra foto» keeps what they asked for and frees both copies.
    await page.getByRole('button', { name: labels.another }).first().click();
    await expect(
      page.getByRole('button', { name: labels.choose }),
    ).toBeVisible();
    const revoked = await page.evaluate(
      () => (window as unknown as { revoked: string[] }).revoked,
    );
    expect(revoked).toContain(photoUrl);
    expect(revoked).toContain(resultUrl);
    await openExample(page, labels);
    await expect(page.locator('#mf-weight')).toHaveValue('200');

    expect(requests).toEqual([]);
    expect(await traces(page)).toEqual(before);
    expect(logs.filter((text) => /ejemplo|example|blob:/i.test(text))).toEqual(
      [],
    );
  });

  test(`${locale}: wrong files and wrong values explain themselves`, async ({
    page,
  }, testInfo) => {
    await open(page, path);
    const input = page.locator('input[type="file"]');
    await input.setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not a photo'),
    });
    await expect(page.getByRole('alert')).toHaveText(labels.errors.unreadable);
    // An iPhone HEIC photo: an ISO-BMFF box with the heic brand.
    const heic = Buffer.alloc(64);
    heic.write('\0\0\0\x18ftypheic', 0, 'latin1');
    await input.setInputFiles({
      name: 'IMG_0001.HEIC',
      mimeType: '',
      buffer: heic,
    });
    await expect(page.getByRole('alert')).toHaveText(labels.errors.heic);
    // Over Playwright's own limit for buffers, so it goes through a file.
    const huge = testInfo.outputPath('huge.jpg');
    await writeFile(huge, Buffer.alloc(50_000_001));
    await input.setInputFiles(huge);
    await expect(page.getByRole('alert')).toHaveText(
      labels.errors['too-large'],
    );

    await openExample(page, labels);
    await expect(page.getByRole('alert')).toHaveCount(0);
    const weight = page.locator('#mf-weight');
    // Empty from the start asks nothing; emptied by the person, it asks.
    await expect(page.locator('#mf-weight-error')).toHaveCount(0);
    await weight.fill('200');
    await weight.fill('');
    await expect(page.locator('#mf-weight-error')).toHaveText(
      labels.weightErrors.empty,
    );
    await expect(weight).toHaveAttribute('aria-invalid', 'true');
    // Thousands as forms write them: 10 000 KB, never 10 KB.
    await weight.fill(locale === 'es' ? '10.000' : '10,000');
    await expect(weight).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.mf-scale')).toContainText('10 MB');
    await weight.fill('abc');
    await expect(page.locator('#mf-weight-error')).toHaveText(
      labels.weightErrors.number,
    );
    await expect(weight).toHaveAttribute('aria-invalid', 'true');
    await weight.fill('5');
    await expect(page.locator('#mf-weight-error')).toHaveText(
      labels.weightErrors.range,
    );
    await weight.fill(locale === 'es' ? '1,5 MB' : '1.5 MB');
    await expect(weight).not.toHaveAttribute('aria-invalid', 'true');
    await page
      .getByRole('button', { name: new RegExp(labels.measure) })
      .click();
    await page.getByRole('radio', { name: labels.modes.px }).check();
    await page
      .getByRole('textbox', { name: new RegExp(`^${labels.width}`) })
      .fill('10');
    await page
      .getByRole('textbox', { name: new RegExp(`^${labels.height}`) })
      .fill('600');
    await expect(page.getByText(labels.pxErrors.range)).toBeVisible();
  });
}

test('the frame moves with the keyboard, zooms with + and − and centres again', async ({
  page,
}) => {
  await open(page, '/es/apps/minifoto/');
  await openExample(page, es.labels);
  await page
    .getByRole('button', { name: new RegExp(es.labels.measure) })
    .click();
  await page.getByRole('button', { name: es.labels.shortcuts.idCard }).click();
  const frame = page.getByRole('group', { name: es.labels.frameLabel });
  await expect(frame).toBeVisible();
  const style = () => frame.getAttribute('style');
  const centred = await style();
  // 2,5 × 3 cm on 4000 × 3000: a 2500 × 3000 frame in the middle.
  expect(centred).toContain('--mf-fx: 0.5;');
  expect(centred).toContain('width: 62.5%');
  await frame.focus();
  await page.keyboard.press('ArrowRight');
  await expect(frame).toHaveAttribute('style', /--mf-fx: 0\.52;/);
  for (let i = 0; i < 40; i += 1) await page.keyboard.press('Shift+ArrowRight');
  // Never outside the photo: its right edge stops at the photo's,
  // so its centre at (1500 + 1250) ÷ 4000.
  await expect(frame).toHaveAttribute('style', /--mf-fx: 0\.6875;/);
  await page.keyboard.press('+');
  await expect(frame).toHaveAttribute('style', /width: 50%/);
  for (let i = 0; i < 12; i += 1) await page.keyboard.press('+');
  await expect(
    page.getByRole('button', { name: es.labels.zoomIn }),
  ).toBeDisabled();
  await expect(frame).toHaveAttribute('style', /width: 12\.5%/);
  await page.keyboard.press('-');
  await expect(frame).toHaveAttribute('style', /width: 15\.625%/);
  await page.getByRole('button', { name: es.labels.centre }).click();
  expect(await style()).toBe(centred);
  await expect(
    page.getByRole('button', { name: es.labels.zoomOut }),
  ).toBeDisabled();
});

test('the frame follows the finger or the mouse, grows from its corners and zooms with a pinch or the wheel', async ({
  page,
  isMobile,
  context,
}) => {
  await open(page, '/es/apps/minifoto/');
  await openExample(page, es.labels);
  await page
    .getByRole('button', { name: new RegExp(es.labels.measure) })
    .click();
  await page.getByRole('button', { name: es.labels.shortcuts.idCard }).click();
  const frame = page.getByRole('group', { name: es.labels.frameLabel });
  await frame.scrollIntoViewIfNeeded();
  const box = async () => {
    const found = await frame.boundingBox();
    if (!found) throw new Error('No frame');
    return found;
  };
  const start = await box();
  const cx = start.x + start.width / 2;
  const cy = start.y + start.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 40, cy, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await box()).x).toBeLessThan(start.x - 30);

  // The bottom right dot pulled up and left: smaller, top left corner fixed.
  const moved = await box();
  const dot = frame.locator('[data-corner="se"]');
  const dotBox = await dot.boundingBox();
  if (!dotBox) throw new Error('No corner dot');
  // Centred on the frame's corner, even where it meets the photo's edge.
  expect(
    Math.abs(dotBox.x + dotBox.width / 2 - (moved.x + moved.width)),
  ).toBeLessThan(2);
  expect(
    Math.abs(dotBox.y + dotBox.height / 2 - (moved.y + moved.height)),
  ).toBeLessThan(2);
  await page.mouse.move(
    dotBox.x + dotBox.width / 2,
    dotBox.y + dotBox.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(moved.x + moved.width / 2, moved.y + moved.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect
    .poll(async () => (await box()).width)
    .toBeLessThan(moved.width * 0.6);
  const shrunk = await box();
  expect(Math.abs(shrunk.x - moved.x)).toBeLessThan(2);
  expect(Math.abs(shrunk.y - moved.y)).toBeLessThan(2);
  // And back out to the largest frame.
  await page.mouse.move(
    shrunk.x + shrunk.width - 4,
    shrunk.y + shrunk.height - 4,
  );
  await page.mouse.down();
  await page.mouse.move(moved.x + moved.width * 2, moved.y + moved.height * 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect
    .poll(async () => (await box()).width)
    .toBeGreaterThan(start.width - 2);

  if (isMobile) {
    const cdp = await context.newCDPSession(page);
    const now = await box();
    const x = now.x + now.width / 2;
    const y = now.y + now.height / 2;
    const touch = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      spread: number,
    ) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [
                { x: x - spread, y, id: 1 },
                { x: x + spread, y, id: 2 },
              ],
      });
    await touch('touchStart', 20);
    for (const spread of [30, 45, 60, 80]) await touch('touchMove', spread);
    await touch('touchEnd', 0);
    // Fingers four times apart: four times closer, so a quarter of the frame.
    await expect
      .poll(async () => (await box()).width)
      .toBeLessThan(now.width / 3);
  } else {
    // At the largest frame, the wheel away has nothing to zoom: it scrolls.
    const now = await box();
    await page.mouse.move(now.x + now.width / 2, now.y + now.height / 2);
    const top = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top);
    expect((await box()).width).toBeCloseTo(now.width, 0);
    // Closer: e^(350 ÷ 500) ≈ 2× closer, about half the frame.
    const then = await box();
    await page.mouse.move(then.x + then.width / 2, then.y + then.height / 2);
    await page.mouse.wheel(0, -350);
    await expect
      .poll(async () => (await box()).width)
      .toBeLessThan(then.width * 0.6);
  }
});

test('on a computer a photo can be dropped or pasted', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Dragging and pasting files are computer gestures.');
  await open(page, '/es/apps/minifoto/');
  const jpg = await draw(page, { width: 640, height: 480, type: 'image/jpeg' });
  const give = (kind: 'drop' | 'paste') =>
    page.evaluate(
      ({ kind, base64 }) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const transfer = new DataTransfer();
        transfer.items.add(
          new File([bytes], 'foto.jpg', { type: 'image/jpeg' }),
        );
        if (kind === 'paste') {
          document.body.dispatchEvent(
            new ClipboardEvent('paste', {
              clipboardData: transfer,
              bubbles: true,
            }),
          );
          return;
        }
        const target = document.querySelector('.mf-pick');
        if (!target) throw new Error('No drop area');
        target.dispatchEvent(
          new DragEvent('dragover', { dataTransfer: transfer, bubbles: true }),
        );
        target.dispatchEvent(
          new DragEvent('drop', { dataTransfer: transfer, bubbles: true }),
        );
      },
      { kind, base64: jpg.toString('base64') },
    );
  await give('drop');
  await expect(page.locator('.mf-photo-info')).toContainText('640 × 480');
  await page.getByRole('button', { name: es.labels.another }).first().click();
  await give('paste');
  await expect(page.locator('.mf-photo-info')).toContainText('640 × 480');
});

test('it keeps working with the connection lost after loading', async ({
  page,
  context,
  isMobile,
}) => {
  await open(page, '/en/apps/minifoto/');
  await context.setOffline(true);
  await openExample(page, en.labels);
  await page.getByRole('button', { name: '100 KB' }).click();
  if (isMobile)
    await page.getByRole('button', { name: en.labels.reduce }).click();
  await settled(page);
  await expect(page.getByRole('link', { name: en.labels.save })).toBeVisible();
  await context.setOffline(false);
});

test('sharing the file appears only when it can be shared, and cancelling is quiet', async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => {
    const names: string[] = [];
    Object.assign(window, { names });
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: (data: ShareData) => (data.files?.length ?? 0) > 0,
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: (data: ShareData) => {
        names.push(...(data.files ?? []).map((file) => file.name));
        return Promise.reject(new DOMException('Cancelled', 'AbortError'));
      },
    });
  });
  await open(page, '/en/apps/minifoto/');
  await openExample(page, en.labels);
  await page.getByRole('button', { name: '200 KB' }).click();
  if (isMobile)
    await page.getByRole('button', { name: en.labels.reduce }).click();
  await settled(page);
  await page
    .getByRole('button', { name: en.labels.share, exact: true })
    .click();
  expect(
    await page.evaluate(() => (window as unknown as { names: string[] }).names),
  ).toEqual([en.labels.fileName]);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText(en.labels.failed)).toHaveCount(0);
});

test('a 48 MP photo opens worked under 16 MP and still shrinks', async ({
  page,
  isMobile,
}, testInfo) => {
  test.skip(isMobile, 'Measured once; the phone run uses the same code.');
  test.setTimeout(120_000);
  await open(page, '/es/apps/minifoto/');
  const jpg = await draw(page, {
    width: 8000,
    height: 6000,
    type: 'image/jpeg',
  });
  const started = Date.now();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'grande.jpg',
    mimeType: 'image/jpeg',
    buffer: jpg,
  });
  await expect(page.locator('.mf-photo-info')).toContainText('8000 × 6000', {
    timeout: 60_000,
  });
  const opened = Date.now() - started;
  await page.getByRole('button', { name: '200 KB' }).click();
  const asked = Date.now();
  await settled(page);
  const shrunk = Date.now() - asked;
  testInfo.annotations.push({
    type: 'measure',
    description: `48 MP (${(jpg.length / 1e6).toFixed(1)} MB): opened in ${opened} ms, 200 KB in ${shrunk} ms`,
  });
  await expect(page.getByRole('link', { name: es.labels.save })).toBeVisible();
});

for (const { locale, path, labels } of locales)
  for (const colorScheme of ['light', 'dark'] as const)
    test(`${locale}/${colorScheme}: every step passes axe with reduced motion`, async ({
      page,
      isMobile,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await open(page, path);
      await axe(page);
      await openExample(page, labels);
      await page
        .getByRole('button', { name: new RegExp(labels.measure) })
        .click();
      await page.getByRole('button', { name: labels.shortcuts.idCard }).click();
      await page.getByRole('button', { name: '200 KB' }).click();
      await axe(page);
      if (isMobile)
        await page.getByRole('button', { name: labels.reduce }).click();
      await settled(page);
      await page.getByRole('link', { name: labels.save }).click();
      await expect(page.getByText(labels.afterSave)).toBeVisible();
      await axe(page);
      expect(await overflow(page)).toBe(0);
    });

test('the tool reflows at 320 px and with text at 200 %, never scrolling sideways', async ({
  page,
}) => {
  // Only the tool is measured: the platform header is checked elsewhere.
  const sideways = () =>
    page.evaluate(() => {
      const app = document.querySelector('.mf-app');
      if (!app) return -1;
      const right = Math.max(
        ...[...app.querySelectorAll('*')]
          .filter((element) => !element.closest('.mf-frame'))
          .map((element) => element.getBoundingClientRect().right),
      );
      return Math.max(0, Math.round(right - window.innerWidth));
    });
  for (const [width, text] of [
    [320, '100%'],
    [393, '200%'],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, '/es/apps/minifoto/');
    await page.addStyleTag({
      content: `html { font-size: ${text} !important; }`,
    });
    expect(await sideways()).toBe(0);
    await openExample(page, es.labels);
    await page
      .getByRole('button', { name: new RegExp(es.labels.measure) })
      .click();
    await page
      .getByRole('button', { name: es.labels.shortcuts.idCard })
      .click();
    await page.getByRole('button', { name: '200 KB' }).click();
    expect(await sideways()).toBe(0);
    await page.getByRole('button', { name: es.labels.reduce }).click();
    await settled(page);
    await page.getByRole('link', { name: es.labels.save }).click();
    await expect(page.getByText(es.labels.afterSave)).toBeVisible();
    expect(await sideways()).toBe(0);
  }
});
