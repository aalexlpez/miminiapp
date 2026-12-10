/**
 * Cuentas claras in a real browser (CC-01/I3): the wizard by keyboard and by
 * touch in Spanish and English, every step on one screen, accessibility of
 * each step and reflow at 320 px and with text at 200 %.
 */
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../../../../tests/e2e/fixtures';
import {
  createIsolatedBuild,
  type IsolatedBuild,
} from '../../../../tests/e2e/isolated-build';

let build: IsolatedBuild;
let origin: string;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  build = await createIsolatedBuild('published', 'app', 'cuentas-claras');
  origin = await build.startPreview();
});
test.afterAll(async () => {
  await build?.close();
});
test.describe.configure({ mode: 'default' });
test.use({
  baseURL: async ({ browserName }, provide) => {
    expect(browserName).toBe('chromium');
    await provide(origin);
  },
});

async function open(page: Page, locale: 'es' | 'en') {
  await page.goto(`/${locale}/apps/cuentas-claras/`);
  await expect(page.locator('.cc-app')).toHaveAttribute('data-ready', 'true');
}

const title = (page: Page) => page.locator('[data-step-title]');
const payments = (page: Page) => page.locator('.cc-transfers li > span');

/** Choices are drawn on their labels: a person taps the label, not the dot. */
async function choose(
  scope: Page | Locator,
  role: 'radio' | 'checkbox',
  name: string | RegExp,
) {
  const page = 'page' in scope ? scope.page() : scope;
  await scope
    .locator('label')
    .filter({ has: page.getByRole(role, { name }) })
    .click();
}

/**
 * The step card fits the screen without lateral scroll. Height rather than
 * position: Playwright scrolls a target into view before it clicks.
 */
async function expectOneScreen(page: Page) {
  const layout = await page.evaluate(() => ({
    card: document.querySelector('.cc-wizard')!.getBoundingClientRect().height,
    height: innerHeight,
    lateral: document.documentElement.scrollWidth - innerWidth,
  }));
  expect(layout.card).toBeLessThanOrEqual(layout.height);
  expect(layout.lateral).toBe(0);
}

async function expectAccessible(page: Page) {
  // Contrast is measured once the step has finished fading in.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((animation) => animation.playState !== 'running'),
  );
  const results = await new AxeBuilder({ page })
    .include('.cc-app')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test('ES settles one bill by keyboard, marks payments and copies the summary', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 393, height: 851 });
  await open(page, 'es');
  await expect(title(page)).toHaveText('¿Quiénes estaban?');
  await expectOneScreen(page);
  await expectAccessible(page);

  const name = page.getByLabel('Nombre', { exact: true });
  await name.focus();
  for (const person of ['Ana', 'Luis', 'Marta']) {
    await page.keyboard.type(person);
    await page.keyboard.press('Enter');
  }
  await page.keyboard.type('luis');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cc-error')).toContainText('Luis');
  await expect(name).toBeFocused();
  await name.fill('');
  await expectOneScreen(page);
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Siguiente' }).press('Enter');
  await expect(title(page)).toHaveText('¿En qué moneda y cómo pagaron?');
  await expect(title(page)).toBeFocused();
  await choose(page, 'radio', /COP/);
  await expectOneScreen(page);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Siguiente' }).press('Enter');

  await expect(title(page)).toHaveText('¿Cuánto puso cada quien?');
  const amount = page.getByLabel(/¿Cuánto puso Ana\?/);
  await expect(amount).toBeFocused();
  await page.keyboard.type('60.000');
  await page.keyboard.press('Enter');
  await expect(amount).toHaveAttribute('aria-invalid', 'true');
  await expect(
    page.getByText('Escribe el monto sin puntos ni comas: 1200.'),
  ).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('60000');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel(/¿Cuánto puso Luis\?/)).toBeFocused();
  await page.keyboard.type('20000+10000');
  await page.keyboard.press('Enter');
  await expectOneScreen(page);
  await page.keyboard.type('0');
  await page.keyboard.press('Enter');

  await expect(title(page)).toHaveText('Para quedar a mano');
  await expect(payments(page)).toHaveText(['Marta le paga 30.000 COP a Ana']);
  await expect(
    page.getByText(
      'Sin simplificar serían 4 pagos. Con este único pago quedan a mano.',
    ),
  ).toBeVisible();
  await expectOneScreen(page);
  await expectAccessible(page);
  const mark = page.getByRole('button', {
    name: 'Marcar como pagado: Marta le paga 30.000 COP a Ana',
  });
  await mark.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Listo, quedaron a mano.')).toBeVisible();
  await expect(page.getByText('Marta le pagó 30.000 COP a Ana')).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Copiar resumen' }).press('Enter');
  await expect(page.getByText('Resumen copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    [
      'Cuentas claras',
      'Total: 90.000 COP (30.000 COP por persona)',
      '',
      'Ya pagados:',
      '- Marta le pagó 30.000 COP a Ana',
      '',
      'Listo, quedaron a mano.',
      '',
      'Ya está a mano: Luis',
    ].join('\n'),
  );

  // Going back keeps everything; the currency stays locked.
  await page.getByRole('button', { name: 'Atrás', exact: true }).click();
  await page.getByRole('button', { name: 'Atrás', exact: true }).click();
  await expect(page.getByRole('radio', { name: /USD/ })).toBeDisabled();
});

test('EN shares several expenses by touch, edits one and adds a tip elsewhere', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 393, height: 851 });
  await open(page, 'en');
  const name = page.getByLabel('Name', { exact: true });
  for (const person of ['Ana', 'Luis', 'Marta']) {
    await name.fill(person);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Next' }).click();
  await choose(page, 'radio', /USD/);
  await choose(page, 'radio', /Several expenses/);
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(title(page)).toHaveText('New expense');
  await expect(page.getByRole('textbox', { name: 'Amount' })).toBeFocused();
  await expectOneScreen(page);
  await expectAccessible(page);
  await page.getByRole('textbox', { name: 'Amount' }).fill('90.5');
  await page.getByLabel(/^What for/).fill('Cinema');
  await page.getByRole('button', { name: 'Save expense' }).click();
  await expect(title(page)).toHaveText('Expenses');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await page.getByRole('textbox', { name: 'Amount' }).fill('30');
  await choose(page.getByRole('group', { name: 'Who paid?' }), 'radio', 'Luis');
  const who = page.getByRole('group', { name: 'Who is it for?' });
  await choose(who, 'checkbox', 'Marta');
  await page.getByLabel(/^What for/).fill('Taxi');
  await page.getByRole('button', { name: 'Save expense' }).click();
  await expect(page.locator('.cc-live')).toHaveText(
    'Total: 120.50 USD · 2 payments',
  );
  await expectOneScreen(page);
  await expectAccessible(page);

  await page.getByRole('button', { name: /Edit:\s*Cinema/ }).click();
  await expect(title(page)).toHaveText('Edit expense');
  await page.getByRole('textbox', { name: 'Amount' }).fill('120');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.cc-live')).toHaveText(
    'Total: 150 USD · 2 payments',
  );

  await page.getByRole('button', { name: 'Remove Taxi' }).click();
  await expect(page.getByText('You removed Taxi.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(
    page.getByRole('button', { name: /Edit:\s*Taxi/ }),
  ).toBeFocused();

  await page.getByRole('button', { name: 'See payments' }).click();
  await expect(payments(page)).toHaveText([
    'Marta pays Ana 40 USD',
    'Luis pays Ana 25 USD',
  ]);
  await expectOneScreen(page);
  await page.getByRole('button', { name: 'See details' }).click();
  await expectAccessible(page);

  // The bill keeps its own amounts and takes a tip.
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await choose(page, 'radio', /One bill/);
  await page.getByRole('button', { name: 'Next' }).click();
  for (const value of ['100', '0', '0']) {
    await page.keyboard.type(value);
    await page.keyboard.press('Enter');
  }
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Add a tip' }).click();
  await expect(title(page)).toHaveText('Tip');
  await choose(page, 'radio', '15%');
  await choose(page, 'radio', 'Marta');
  await expectOneScreen(page);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'See payments' }).click();
  await expect(page.getByText('Includes a 15 USD tip.')).toBeVisible();
});

test('the example and the detail reflow at 320 px and with text at 200 %', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, 'es');
  await page.getByRole('button', { name: 'Ver un ejemplo' }).click();
  await page.getByRole('button', { name: 'El viaje' }).click();
  await expect(payments(page)).toHaveCount(3);
  const lateral = () =>
    page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await lateral()).toBe(0);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await lateral()).toBe(0);
  await page.getByRole('button', { name: 'Ver detalle' }).click();
  expect(await lateral()).toBe(0);
  await page.getByRole('button', { name: 'Salir del ejemplo' }).click();
  await expect(title(page)).toHaveText('¿Quiénes estaban?');
  expect(await lateral()).toBe(0);
});
