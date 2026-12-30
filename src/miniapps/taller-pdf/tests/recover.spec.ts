/**
 * Second adversarial round (TP-01/I6, 2026-12-21): «Deshacer» undoes only
 * what it names and waits for the keyboard and the mouse, the last pages can
 * come back, the table stays in the Tab order after undo and redo, the focus
 * never falls to the top of the page, «Empezar de nuevo» waits for a save,
 * and the same notice is shown once. Since 2026-12-26, also on a slow device:
 * a page never takes the focus from a control chosen in the meantime.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as es from '../i18n/es';
import { markerPdf } from './pdfs';

const labels = es.labels;
const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

const cards = (page: Page) => page.locator('.tp-card');
const thumb = (page: Page, index: number) =>
  page.locator('.tp-thumb').nth(index);
const toast = (page: Page) => page.locator('.tp-toast');

/** The focused element's accessible name, or `BODY` when nothing has it. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return 'BODY';
    return (
      element.getAttribute('aria-label') ?? element.textContent?.trim() ?? ''
    );
  });

async function open(page: Page) {
  await page.goto('/es/apps/taller-pdf/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.tp-app')).toBeVisible();
}

async function add(
  page: Page,
  name: string,
  pages: number,
  total: number,
  { thumbs = true } = {},
) {
  await page.getByTestId('tp-files').setInputFiles({
    name,
    mimeType: 'application/pdf',
    buffer: await markerPdf(name[0]!.toUpperCase(), pages),
  });
  await expect(cards(page)).toHaveCount(total);
  if (thumbs)
    await expect(page.locator('.tp-thumb img')).toHaveCount(total, {
      timeout: 15_000,
    });
}

const desktopOnly = (name: string) =>
  test.skip(name !== 'chromium-desktop', 'One device is enough.');

test('another change closes «Quitaste…», so «Deshacer» never undoes something else', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await add(page, 'a.pdf', 3, 3);

  // Remove page 1, then turn the page that took the focus.
  await thumb(page, 0).focus();
  await page.keyboard.press('Delete');
  await expect(toast(page)).toContainText(labels.removedOne);
  await expect.poll(() => focused(page)).toMatch(/^Página 1, de/);
  await page.keyboard.press('r');
  await expect(page.locator('.tp-card[data-turned]')).toHaveCount(1);
  // The note would last 6 s by itself: it must be gone well before.
  await expect(toast(page)).toHaveCount(0, { timeout: 1_000 });

  // Undo goes back one step at a time: the turn, then the removal.
  await page.keyboard.press('Control+z');
  await expect(page.locator('.tp-card[data-turned]')).toHaveCount(0);
  await expect(cards(page)).toHaveCount(2);
  await page.keyboard.press('Control+z');
  await expect(cards(page)).toHaveCount(3);

  // Adding a file closes it too.
  await thumb(page, 0).focus();
  await page.keyboard.press('Delete');
  await expect(toast(page)).toContainText(labels.removedOne);
  await add(page, 'b.pdf', 1, 3, { thumbs: false });
  await expect(toast(page)).toHaveCount(0, { timeout: 1_000 });
});

test('removing the last pages still offers «Deshacer», which brings them back', async ({
  page,
}) => {
  await open(page);
  await add(page, 'a.pdf', 1, 1);
  await page.locator('.tp-more').click();
  await page
    .locator('.tp-menu')
    .getByRole('button', { name: labels.table.remove })
    .click();
  await expect(cards(page)).toHaveCount(0);
  await expect(toast(page)).toContainText(labels.removedOne);
  await toast(page).getByRole('button', { name: labels.tools.undo }).click();
  await expect(cards(page)).toHaveCount(1);

  await add(page, 'b.pdf', 3, 4);
  await page.getByRole('button', { name: labels.tools.selectAll }).click();
  await page
    .locator('.tp-bar')
    .getByRole('button', { name: labels.table.remove })
    .click();
  await expect(cards(page)).toHaveCount(0);
  await expect(toast(page)).toContainText(fill(labels.removed, { n: 4 }));
  await toast(page).getByRole('button', { name: labels.tools.undo }).click();
  await expect(cards(page)).toHaveCount(4);
});

test('after undo and redo a page keeps the focus and the Tab stop, and the viewer stays closed', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await add(page, 'a.pdf', 2, 2);
  await add(page, 'b.pdf', 1, 3);
  const tabStops = page.locator('.tp-thumb[tabindex="0"]');

  // Undo the file whose page has the focus.
  await thumb(page, 2).focus();
  await page.keyboard.press('Control+z');
  await expect(cards(page)).toHaveCount(2);
  await expect(tabStops).toHaveCount(1);
  await expect.poll(() => focused(page)).toMatch(/^Página \d, de/);

  // The viewer of a page that goes away closes for good.
  await page.keyboard.press('Control+Shift+z');
  await expect(cards(page)).toHaveCount(3);
  await thumb(page, 2).click();
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect.poll(() => focused(page)).toMatch(/^Página \d, de/);
  await page.keyboard.press('Control+Shift+z');
  await expect(cards(page)).toHaveCount(3);
  await expect(tabStops).toHaveCount(1);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('«Quitaste…» waits while the keyboard or the mouse is on it, and «Deshacer» returns the focus to the page', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await page.clock.install();
  await open(page);
  await add(page, 'a.pdf', 3, 3);

  // The keyboard on «Deshacer» holds the note; leaving it lets it go.
  await thumb(page, 0).focus();
  await page.keyboard.press('Delete');
  await expect(toast(page)).toBeVisible();
  for (let tabs = 0; tabs < 10; tabs++) {
    if ((await focused(page)) === labels.tools.undo) break;
    await page.keyboard.press('Tab');
  }
  expect(await focused(page)).toBe(labels.tools.undo);
  await page.clock.runFor(10_000);
  await expect(toast(page)).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await page.clock.runFor(6_000);
  await expect(toast(page)).toHaveCount(0);

  // So does the mouse over the note.
  await thumb(page, 0).focus();
  await page.keyboard.press('Delete');
  await toast(page).hover();
  await page.clock.runFor(10_000);
  await expect(toast(page)).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(6_000);
  await expect(toast(page)).toHaveCount(0);

  // «Deshacer» brings the page back and puts the focus on it.
  await thumb(page, 0).focus();
  await page.keyboard.press('Delete');
  await toast(page).getByRole('button', { name: labels.tools.undo }).focus();
  await page.keyboard.press('Enter');
  await expect(cards(page)).toHaveCount(1);
  await expect.poll(() => focused(page)).toMatch(/^Página 1, de/);
});

test('the focus goes back to where each action started, never to the top of the page', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await add(page, 'a.pdf', 3, 3);
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  const download = fill(labels.bar.download, { n: 3 });
  const more = (n: number) => fill(labels.table.more, { n });
  const menuItem = (name: string) =>
    page.locator('.tp-menu').getByRole('button', { name });

  // «Listo» after «Descargar PDF» and after «Separar».
  await button(download).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog.tp-done[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect.poll(() => focused(page)).toBe(download);
  await button(labels.bar.more).focus();
  await page.keyboard.press('Enter');
  await page
    .locator('dialog.tp-save')
    .getByRole('button', { name: labels.save.splitButton })
    .focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog.tp-done[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect.poll(() => focused(page)).toBe(labels.bar.more);

  // «Cancelar» in the confirmation.
  await button(labels.tools.startOver).focus();
  await page.keyboard.press('Enter');
  expect(await focused(page)).toBe(labels.tools.cancel);
  await page.keyboard.press('Enter');
  await expect.poll(() => focused(page)).toBe(labels.tools.startOver);

  // The page's menu: `Esc`, «Girar», «Mover después» and «Quitar».
  await button(more(1)).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect.poll(() => focused(page)).toBe(more(1));
  await page.keyboard.press('Enter');
  await menuItem(labels.table.rotate).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.tp-card[data-turned]')).toHaveCount(1);
  await expect.poll(() => focused(page)).toBe(more(1));
  await page.keyboard.press('Enter');
  await menuItem(labels.table.later).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => focused(page)).toMatch(/^Página 2, de .*girada/);
  await button(more(2)).focus();
  await page.keyboard.press('Enter');
  await menuItem(labels.table.remove).focus();
  await page.keyboard.press('Enter');
  await expect(cards(page)).toHaveCount(2);
  await expect.poll(() => focused(page)).toMatch(/^Página 2, de/);

  // «Vaciar la mesa».
  await button(labels.tools.startOver).focus();
  await page.keyboard.press('Enter');
  await button(labels.tools.startOverYes).focus();
  await page.keyboard.press('Enter');
  await expect(cards(page)).toHaveCount(0);
  await expect.poll(() => focused(page)).toBe(labels.drop.choose);
});

/**
 * Holds every frame the tool asks for, as a slow device would, until the
 * returned function lets them run.
 */
async function holdFrames(page: Page) {
  const frames = await page.evaluateHandle(() => {
    const held = new Map<number, FrameRequestCallback>();
    let last = 0;
    window.requestAnimationFrame = (callback) => {
      held.set(++last, callback);
      return last;
    };
    window.cancelAnimationFrame = (id) => void held.delete(id);
    return held;
  });
  return () =>
    frames.evaluate((held) => {
      const ready = [...held.values()];
      held.clear();
      for (const callback of ready) callback(performance.now());
    });
}

test('a page that gets the focus late never takes it from the control chosen meanwhile', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await add(page, 'a.pdf', 3, 3);
  const button = (name: string) => page.getByRole('button', { name });
  const more = (n: number) => fill(labels.table.more, { n });
  const runFrames = await holdFrames(page);

  // «Mover después», then «Más» of that page before the next frame.
  await button(more(1)).focus();
  await page.keyboard.press('Enter');
  await page
    .locator('.tp-menu')
    .getByRole('button', { name: labels.table.later })
    .focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => focused(page)).toMatch(/^Página 2, de/);
  await button(more(2)).focus();
  await runFrames();
  expect(await focused(page)).toBe(more(2));
  // So `Enter` opens the menu, not the page's viewer.
  await page.keyboard.press('Enter');
  await expect(page.locator('.tp-menu')).toHaveCount(1);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.keyboard.press('Escape');

  // The same after an arrow and after closing the viewer.
  await thumb(page, 0).focus();
  await page.keyboard.press('ArrowRight');
  await button(labels.tools.startOver).focus();
  await runFrames();
  expect(await focused(page)).toBe(labels.tools.startOver);
  await thumb(page, 0).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.tp-viewer')).toHaveCount(0);
  await button(labels.tools.startOver).focus();
  await runFrames();
  expect(await focused(page)).toBe(labels.tools.startOver);
});

test('with late frames the keys and the viewer still leave the focus on their page', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await add(page, 'a.pdf', 4, 4);
  const runFrames = await holdFrames(page);

  // Two arrows in one frame go two pages on; `Inicio` and `Fin`, to the ends.
  await thumb(page, 0).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await runFrames();
  expect(await focused(page)).toMatch(/^Página 3, de/);
  await page.keyboard.press('Home');
  await runFrames();
  expect(await focused(page)).toMatch(/^Página 1, de/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('End');
  await runFrames();
  expect(await focused(page)).toMatch(/^Página 4, de/);

  // `Alt` + arrow keeps the focus on the page it moves.
  await page.keyboard.press('Alt+ArrowLeft');
  await runFrames();
  expect(await focused(page)).toMatch(/^Página 3, de/);

  // Closing the viewer gives the focus to the page seen last.
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(page.locator('.tp-viewer')).toHaveCount(0);
  await runFrames();
  expect(await focused(page)).toMatch(/^Página 2, de/);
});

test('«Empezar de nuevo» waits while a PDF is written', async ({
  page,
}, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await add(page, 'a.pdf', 200, 200, { thumbs: false });
  await page.getByRole('button', { name: labels.tools.startOver }).click();

  // With the confirmation open, start a save and look while it runs.
  const whileWriting = await page.evaluate(
    async ({ working, startOver, yes }) => {
      const find = (text: string) =>
        [...document.querySelectorAll('button')].find(
          (button) => button.textContent?.trim() === text,
        )!;
      document.querySelector<HTMLButtonElement>('.tp-bar .tp-primary')!.click();
      for (let frame = 0; frame < 120; frame++) {
        if (find(working)) break;
        await new Promise(requestAnimationFrame);
      }
      return {
        writing: Boolean(find(working)),
        startOver: find(startOver).disabled,
        yes: find(yes).disabled,
      };
    },
    {
      working: labels.bar.working,
      startOver: labels.tools.startOver,
      yes: labels.tools.startOverYes,
    },
  );
  expect(whileWriting).toEqual({ writing: true, startOver: true, yes: true });
  await expect(page.locator('dialog.tp-done[open]')).toHaveCount(1, {
    timeout: 30_000,
  });
  await page.keyboard.press('Escape');
  await expect(cards(page)).toHaveCount(200);
  await expect(
    page.getByRole('button', { name: labels.tools.startOverYes }),
  ).toBeEnabled();
});

test('the same notice is shown once', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name);
  await open(page);
  await page.getByTestId('tp-files').setInputFiles([
    {
      name: 'x.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 one'),
    },
    {
      name: 'x.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 two'),
    },
  ]);
  await expect(page.locator('.tp-notices')).toBeVisible();
  await expect(page.locator('.tp-notices p')).toHaveText([
    fill(labels.errors.damaged, { name: 'x.pdf' }),
  ]);
});
