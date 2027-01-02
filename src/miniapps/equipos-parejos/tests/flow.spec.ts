/**
 * Equipos parejos in a real browser (EP-01/I3): the pasted list (EP-A03), what
 * leaves the page (EP-A04), saving (EP-A05), access (EP-A06) and no requests
 * (EP-A08).
 */
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import { labels as en } from '../i18n/en';
import { labels as es } from '../i18n/es';

const key = 'miminiapp.equipos-parejos.v1';
const words = { es, en };
type Locale = keyof typeof words;

async function open(page: Page, locale: Locale = 'es') {
  await page.goto(`/${locale}/apps/equipos-parejos/`);
  await expect(page.locator('.ep-app')).toHaveAttribute('data-ready', 'true');
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const notice = (page: Page) => page.locator('.ep-notice');
const names = (page: Page) => page.locator('.ep-people [data-person]');
const saved = (page: Page) =>
  page.evaluate((name) => localStorage.getItem(name), key);
/** The teams as they are on the page: `[name, ...people]`. */
const teams = (page: Page) =>
  page
    .locator('.ep-team')
    .evaluateAll((all) =>
      all.map((team) => [
        team.getAttribute('aria-label') ?? '',
        ...[...team.querySelectorAll('li > span:first-child')].map(
          (person) => person.textContent ?? '',
        ),
      ]),
    );

async function paste(page: Page, text: string) {
  await page.getByRole('textbox').fill(text);
  await page.getByRole('button', { name: /^(?:Agregar|Add) \d/ }).click();
}

const chat = [
  'Fútbol del jueves ⚽',
  'Cancha 2, 8 pm',
  '1. Ana ✅',
  '2) Beto',
  '3- Carla 👍🏽',
  '4.',
  'Suplentes:',
  '1. Dani',
  '2. Eli',
].join('\n');

test('a chat list becomes teams, without requests or levels on the way out', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.getByRole('textbox').fill(chat);
  await expect(page.locator('.ep-reading li')).toHaveText([
    'Ana',
    'Beto',
    'Carla',
    'Dani',
    'Eli',
  ]);
  // What was understood can still be corrected in the same field.
  await page.getByRole('textbox').fill(chat.replace('Eli', 'Elisa\n3. Fer'));
  await button(page, 'Agregar 6 personas').click();
  await expect(names(page)).toHaveText([
    'Ana',
    'Beto',
    'Carla',
    'Dani',
    'Elisa',
    'Fer',
  ]);
  await page
    .getByRole('group', { name: 'Nivel de Ana' })
    .locator('label')
    .nth(4)
    .click();
  await button(page, 'Opciones de Ana').click();
  await page.getByRole('checkbox', { name: es.list.apart }).check();
  await button(page, es.teams.make).click();
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();

  const made = await teams(page);
  await button(page, es.result.copy).click();
  await expect(notice(page)).toHaveText(es.result.copied);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    made
      .map(([name, ...people]) =>
        [name, ...people.map((one) => `- ${one}`)].join('\n'),
      )
      .join('\n\n'),
  );

  // The image: only names are drawn, and it is a PNG of the right width.
  await page.evaluate(() => {
    const drawn: string[] = [];
    Object.assign(window, { drawn });
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      drawn.push(text);
      fillText.call(this, text, ...rest);
    };
  });
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button(page, es.image.save).click(),
  ]);
  expect(file.suggestedFilename()).toBe('equipos-parejos.png');
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  expect(bytes.readUInt32BE(16)).toBe(1080);
  expect(
    await page.evaluate(() => (window as unknown as { drawn: string[] }).drawn),
  ).toEqual([es.image.title, ...made.flat(), es.image.credit]);

  expect(requests.filter((url) => !url.startsWith('blob:'))).toEqual([]);
  expect(page.url()).toMatch(/\/es\/apps\/equipos-parejos\/$/);
});

test('«Compartir imagen» hands the file to the native menu, and closing it keeps all', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared, menu: 'share' });
    navigator.canShare = () => true;
    navigator.share = async (data?: ShareData) => {
      const { menu } = window as unknown as { menu: string };
      if (menu !== 'share') throw new DOMException('No', menu);
      const [file] = data?.files ?? [];
      shared.push(`${file?.name} ${file?.type} ${Object.keys(data ?? {})}`);
    };
  });
  await open(page, 'en');
  await button(page, en.add.example).click();
  await button(page, en.teams.make).click();
  const share = button(page, en.image.share);
  await share.click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { shared: string[] }).shared),
    )
    .toEqual(['even-teams.png image/png files']);
  await page.evaluate(() => Object.assign(window, { menu: 'AbortError' }));
  await share.click();
  await expect(notice(page)).toHaveText('');
  // Without the menu after all, the image is saved instead of lost.
  await page.evaluate(() => Object.assign(window, { menu: 'NotAllowedError' }));
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    share.click(),
  ]);
  expect(file.suggestedFilename()).toBe('even-teams.png');
  await expect(notice(page)).toHaveText(en.result.imageSaved);
});

test('the list comes back after a reload and in the other language; the example is never saved', async ({
  page,
}) => {
  await open(page);
  await button(page, es.add.example).click();
  await button(page, 'Opciones de Ana').click();
  await button(page, es.list.remove).click();
  await button(page, es.teams.make).click();
  await button(page, es.example.exit).click();
  expect(await saved(page)).toBeNull();

  await paste(page, 'Ana\nBeto\nCarla\nDani\nEli\nFer');
  await button(page, es.teams.more).click();
  await page
    .getByRole('group', { name: 'Nivel de Beto' })
    .locator('label')
    .first()
    .click();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([key]);
  await page.reload();
  await expect(names(page)).toHaveCount(6);
  await page.locator('.locale-navigation a[hreflang="en"]').click();
  await expect(names(page)).toHaveCount(6);
  await expect(page.getByText('3 teams')).toBeVisible();
  await expect(
    page
      .getByRole('group', { name: 'Beto’s level' })
      .getByRole('radio', { name: '1 of 5' }),
  ).toBeChecked();
});

test('deleting takes the list out at once, and «Deshacer» lasts six seconds', async ({
  page,
}) => {
  const start = Date.now();
  await page.clock.install({ time: start });
  await open(page);
  await paste(page, 'Ana\nBeto\nCarla\nDani');
  await button(page, es.storage.erase).click();
  expect(await saved(page)).toBeNull();
  await button(page, es.undo.action).click();
  await expect(names(page)).toHaveCount(4);
  await expect(button(page, es.storage.erase)).toBeFocused();
  expect(await saved(page)).not.toBeNull();

  // Stopped, so a slow machine does not use up the six seconds on its own.
  await page.clock.pauseAt(start + 60 * 60 * 1000);
  await button(page, es.storage.erase).click();
  await page.mouse.move(0, 0);
  await page.getByRole('textbox').focus();
  await page.clock.runFor(5_900);
  await expect(button(page, es.undo.action)).toBeVisible();
  await page.clock.runFor(200);
  await expect(button(page, es.undo.action)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: es.add.title })).toBeVisible();
});

test('old, broken and blocked storage never stop the page', async ({
  page,
  context,
}) => {
  await open(page);
  await paste(page, 'Ana\nBeto\nCarla\nDani');
  await page.evaluate((name) => {
    const stored = JSON.parse(localStorage.getItem(name) ?? '{}');
    stored.changedAt = Date.now() - 91 * 24 * 60 * 60 * 1000;
    localStorage.setItem(name, JSON.stringify(stored));
  }, key);
  await page.reload();
  await expect(page.getByRole('heading', { name: es.add.title })).toBeVisible();
  expect(await saved(page)).toBeNull();

  await page.evaluate((name) => localStorage.setItem(name, '{"a":1}'), key);
  await page.reload();
  await expect(page.getByText(es.storage.invalid)).toBeVisible();
  expect(await saved(page)).toBeNull();

  const blocked = await context.newPage();
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await open(blocked);
  await expect(blocked.getByText(es.storage.failed)).toBeVisible();
  await paste(blocked, 'Ana\nBeto\nCarla\nDani');
  await button(blocked, es.teams.make).click();
  await expect(blocked.locator('.ep-team')).toHaveCount(2);
});

test('the whole journey works with the keyboard alone', async ({ page }) => {
  await open(page);
  await page.getByRole('textbox').focus();
  // One name after another with Enter, without leaving the field.
  for (const name of ['Ana', 'Beto', 'Carla', 'Dani']) {
    await page.keyboard.type(name);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox')).toBeFocused();
    await expect(page.getByRole('textbox')).toHaveValue('');
  }
  await page
    .getByRole('group', { name: 'Nivel de Ana' })
    .getByRole('radio', { name: '3 de 5' })
    .focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(
    page.getByRole('radio', { name: '5 de 5' }).first(),
  ).toBeFocused();
  await button(page, es.teams.make).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'La diferencia es de 2 puntos.' }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Rojos');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Rojos' })).toBeVisible();
  await button(page, es.result.back).focus();
  await page.keyboard.press('Enter');
  await expect(button(page, es.teams.make)).toBeFocused();
});

for (const locale of ['es', 'en'] as const)
  for (const colorScheme of ['light', 'dark'] as const)
    test(`${locale}/${colorScheme}: every state passes axe and fits, with 48 px controls`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const text = words[locale];
      const check = async () => {
        const { violations } = await new AxeBuilder({ page })
          .include('.ep-app')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(violations).toEqual([]);
        const layout = await page.evaluate(() => ({
          over:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          small: [
            ...document.querySelectorAll('.ep-app :is(button, label)'),
          ].filter((node) => {
            const { height } = node.getBoundingClientRect();
            // The label of the text field is a sentence, not a target.
            return height < 47.5 && !node.matches('.ep-add > label');
          }).length,
        }));
        expect(layout).toEqual({ over: 0, small: 0 });
      };
      for (const width of [320, 393, 1440]) {
        await page.setViewportSize({ width, height: 851 });
        await open(page, locale);
        await page.evaluate((name) => localStorage.removeItem(name), key);
        await open(page, locale);
        await page
          .getByRole('textbox')
          .fill('Ana\nana\nMaría Fernanda Gutiérrez\nBeto\nCarla\nDani\nEli');
        await check();
        await page.getByRole('button', { name: /^(?:Agregar|Add) \d/ }).click();
        await page.locator('[data-options]').nth(1).click();
        await page.getByRole('checkbox', { name: text.list.apart }).check();
        await check();
        await button(page, text.teams.more).click();
        await button(page, text.teams.make).click();
        await button(page, text.result.showLevels).click();
        await check();
        await page.locator('.ep-team h3 button').first().click();
        await page.keyboard.type(text.teams.name.replace('{number}', '2'));
        await page.keyboard.press('Enter');
        await check();
      }
    });

test('with text at 200 % nothing scrolls sideways or covers the list', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 851 });
  await open(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await button(page, es.add.example).click();
  const over = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
  expect(await over()).toBe(0);
  const covered = await page
    .locator('.ep-foot')
    .evaluate((foot) =>
      getComputedStyle(foot).position === 'sticky'
        ? foot.getBoundingClientRect().height / innerHeight
        : 0,
    );
  expect(covered).toBeLessThan(0.4);
  await button(page, es.teams.make).click();
  expect(await over()).toBe(0);
});

test('the deal lasts less than 600 ms and moves only with transforms', async ({
  page,
}) => {
  await open(page);
  await button(page, es.add.example).click();
  const animations = await page.evaluate(async (name) => {
    [...document.querySelectorAll('button')]
      .find((one) => one.textContent === name)
      ?.click();
    await Promise.resolve();
    return document
      .getAnimations()
      .filter((one) => {
        const { target } = one.effect as KeyframeEffect;
        return target?.closest('.ep-teams, .ep-level');
      })
      .map((one) => ({
        end: Number(one.effect?.getComputedTiming().endTime),
        properties: (one.effect as KeyframeEffect)
          .getKeyframes()
          .flatMap((frame) =>
            Object.keys(frame).filter(
              (name) =>
                !['offset', 'computedOffset', 'easing', 'composite'].includes(
                  name,
                ),
            ),
          ),
      }));
  }, es.teams.make);
  expect(animations.length).toBeGreaterThan(8);
  for (const { end, properties } of animations) {
    expect(end).toBeLessThan(600);
    expect(new Set(properties)).toEqual(new Set(['transform']));
  }
});
