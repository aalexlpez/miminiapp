/**
 * Failures found by the adversarial tests of 2026-12-18 (CC-02): every test
 * here failed before its fix, with the number noted beside it. Names and
 * amounts are made up in the test.
 */
import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';

const key = 'miminiapp.cuentas-claras.v1';
const path = '/es/apps/cuentas-claras/';

async function open(page: Page, url = path) {
  await page.goto(url);
  await expect(page.locator('.cc-app')).toHaveAttribute('data-ready', 'true');
}

const title = (page: Page) => page.locator('[data-step-title]');
const payments = (page: Page) => page.locator('.cc-transfers li > span');
const undo = (page: Page) => page.locator('[data-undo]');
const saved = (page: Page) =>
  page.evaluate((name) => window.localStorage.getItem(name), key);
const people = (page: Page) =>
  page
    .locator('[data-person]')
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-label')),
    );
const lateral = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function addPeople(page: Page, names: readonly string[]) {
  const field = page.getByRole('textbox', { name: /^(Nombre|Name)$/ });
  for (const name of names) {
    await field.fill(name);
    await field.press('Enter');
  }
}

/** People, «Una cuenta» and each amount by keyboard, up to the payments. */
async function writeBill(
  page: Page,
  names: readonly string[],
  amounts: readonly string[],
  next = 'Siguiente',
) {
  await addPeople(page, names);
  await page.getByRole('button', { name: next, exact: true }).click();
  await page.getByRole('button', { name: next, exact: true }).click();
  for (const amount of amounts) {
    await page.keyboard.type(amount);
    await page.keyboard.press('Enter');
  }
}

async function toPeople(page: Page) {
  while ((await title(page).textContent()) !== '¿Quiénes estaban?') {
    await page.getByRole('button', { name: 'Atrás', exact: true }).click();
  }
}

/** «Varios gastos» with one expense of each amount, all paid by the first. */
async function writeExpenses(
  page: Page,
  names: readonly string[],
  expenses: readonly (readonly [concept: string, amount: string])[],
) {
  await addPeople(page, names);
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await page.locator('label').filter({ hasText: 'Varios gastos' }).click();
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  for (const [index, [concept, amount]] of expenses.entries()) {
    if (index > 0) await page.locator('[data-add-expense]').click();
    await page.getByLabel('Monto', { exact: true }).fill(amount);
    await page.getByLabel(/^Concepto/).fill(concept);
    await page.getByRole('button', { name: 'Guardar gasto' }).click();
  }
}

/** A double click, or two quick taps, in the middle of the target. */
async function twice(page: Page, target: Locator, touch: boolean) {
  const box = (await target.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (touch) {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.dblclick(x, y);
  }
}

test('erasing takes the accounts out of the browser at once', async ({
  page,
  context,
}) => {
  await open(page);
  await writeBill(page, ['Ana', 'Beto'], ['100', '0']);
  await toPeople(page);
  await page.getByRole('button', { name: 'Borrar estas cuentas' }).click();
  await expect(page.getByText('Borraste estas cuentas.')).toBeVisible();
  // Before CC-02 the key stayed for six seconds, and a reload brought back
  // «Beto le paga $50 a Ana» without asking.
  expect(await saved(page)).toBeNull();
  await page.reload();
  await expect(page.locator('.cc-app')).toHaveAttribute('data-ready', 'true');
  await expect(title(page)).toHaveText('¿Quiénes estaban?');
  expect(await people(page)).toEqual([]);

  // «Deshacer» writes them back from memory.
  await writeBill(page, ['Ana', 'Beto'], ['100', '0']);
  await toPeople(page);
  await page.getByRole('button', { name: 'Borrar estas cuentas' }).click();
  await undo(page).click();
  expect(await saved(page)).not.toBeNull();
  await page.reload();
  await expect(payments(page)).toHaveText(['Beto le paga $50 a Ana']);

  // «Empezar unas nuevas» too: closing the tab leaves nothing to offer.
  const later = await context.newPage();
  await open(later);
  await later.getByRole('button', { name: 'Empezar unas nuevas' }).click();
  expect(await saved(later)).toBeNull();
  await later.close();
  await page.close();
  const next = await context.newPage();
  await open(next);
  await expect(title(next)).toHaveText('¿Quiénes estaban?');
});

test('«Deshacer» closes with the next change instead of taking it back', async ({
  page,
}) => {
  await open(page);
  await addPeople(page, ['Ana', 'Beto', 'Caro']);
  await page.getByRole('button', { name: 'Quitar a Beto' }).click();
  await addPeople(page, ['Dani']);
  await expect(
    page.getByRole('button', { name: 'Quitar a Dani' }),
  ).toBeVisible();
  // Read at once: the notice goes by itself after six seconds. Before CC-02
  // «Deshacer» was still offered (1), and it dropped Dani.
  expect(await undo(page).count()).toBe(0);
  expect(await people(page)).toEqual([
    'Quitar a Ana',
    'Quitar a Caro',
    'Quitar a Dani',
  ]);
});

test('a double click or two quick taps on a × removes one', async ({
  page,
  isMobile,
}) => {
  await open(page);
  await addPeople(page, ['Ana', 'Beto', 'Caro', 'Dani']);
  await twice(
    page,
    page.getByRole('button', { name: 'Quitar a Beto' }),
    isMobile,
  );
  // Before CC-02: Ana and Dani left, and «Deshacer» brought back only Caro.
  expect(await people(page)).toEqual([
    'Quitar a Ana',
    'Quitar a Caro',
    'Quitar a Dani',
  ]);
  await undo(page).click();
  expect(await people(page)).toEqual([
    'Quitar a Ana',
    'Quitar a Beto',
    'Quitar a Caro',
    'Quitar a Dani',
  ]);

  await page.getByRole('button', { name: 'Quitar a Caro' }).click();
  await page.getByRole('button', { name: 'Quitar a Dani' }).click();
  await writeExpenses(
    page,
    [],
    [
      ['Taxi', '30'],
      ['Pan', '12'],
      ['Cine', '45'],
    ],
  );
  await twice(
    page,
    page.getByRole('button', { name: 'Quitar Taxi' }),
    isMobile,
  );
  // Before CC-02: Taxi and Pan went, and «Deshacer» brought back only Pan.
  await expect(page.locator('[data-expense]')).toHaveCount(2);
  await expect(page.getByText('Quitaste Taxi.')).toBeVisible();
});

test('a double click or two quick taps on ✓ marks one payment', async ({
  page,
  isMobile,
}) => {
  await open(page);
  await writeBill(page, ['Ana', 'Beto', 'Caro'], ['90', '0', '0']);
  await expect(payments(page)).toHaveCount(2);
  await twice(page, page.locator('[data-mark]').first(), isMobile);
  // Before CC-02 both were marked, with «Listo, quedaron a mano».
  await expect(page.locator('[data-unmark]')).toHaveCount(1);
  await expect(payments(page)).toHaveCount(1);
  await expect(page.getByText('Listo, quedaron a mano.')).toHaveCount(0);
});

test('amounts with cents keep working in the other language', async ({
  page,
}) => {
  await open(page);
  await writeBill(page, ['Ana', 'Beto'], ['1234,50', '0']);
  await expect(payments(page)).toHaveText(['Beto le paga $617,25 a Ana']);
  await page.locator('.locale-navigation a[hreflang="en"]').click();
  await expect(page.locator('.cc-app')).toHaveAttribute('data-ready', 'true');
  // Before CC-02: «Fix the marked amounts to see the payments.», no payment.
  await expect(payments(page)).toHaveText(['Beto pays Ana $617.25']);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('textbox', { name: /Ana/ })).toHaveValue(
    '1234.50',
  );

  // A fixed tip, written in English and read in Spanish.
  await page.getByRole('button', { name: 'Add a tip' }).click();
  await page.locator('label').filter({ hasText: 'Fixed amount' }).click();
  await page.getByLabel('Tip amount').fill('15.5');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'See payments' }).click();
  await expect(payments(page)).toHaveText(['Beto pays Ana $625']);
  await page.locator('.locale-navigation a[hreflang="es"]').click();
  await expect(page.locator('.cc-app')).toHaveAttribute('data-ready', 'true');
  await expect(payments(page)).toHaveText(['Beto le paga $625 a Ana']);
});

test('a saved amount that cannot be read is pointed out on arrival', async ({
  page,
}) => {
  await page.addInitScript((name) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(
      name,
      JSON.stringify({
        version: 2,
        changedAt: Date.now(),
        accounts: {
          people: [
            { id: 'p1', name: 'Ana' },
            { id: 'p2', name: 'Beto' },
          ],
          mode: 'bill',
          bill: { p1: '1,234.5', p2: '0' },
          tip: { kind: 'fixed', amount: '1.000,5', payer: 'p1' },
          expenses: [],
          paid: { bill: [], expenses: [] },
        },
      }),
    );
  }, key);
  await open(page);
  await page.getByRole('button', { name: 'Seguir con estas cuentas' }).click();
  await expect(title(page)).toHaveText('¿Cuánto puso cada quien?');
  // Before CC-02 the error waited for the field to lose the focus.
  await expect(
    page.getByRole('textbox', { name: /Ana/ }),
  ).toHaveAccessibleDescription(
    'Escribe los centavos con coma, sin separar miles: 1234,50.',
  );
  await page.getByRole('textbox', { name: /Ana/ }).fill('1234,5');
  // With the bill fixed, only the tip is left; before CC-02 the link said
  // «Agregar propina» and nothing was marked.
  await expect(page.locator('.cc-live')).toHaveText(
    'Corrige los montos marcados para ver los pagos.',
  );
  await expect(
    page.getByRole('button', { name: 'Propina: revisa el monto' }),
  ).toBeVisible();
});

test('when «Deshacer» runs out, the focus goes to the step, not the page', async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await addPeople(page, ['Ana', 'Beto', 'Caro']);
  await page.getByRole('button', { name: 'Quitar a Beto' }).click();
  await expect(undo(page)).toBeFocused();
  await page.clock.runFor(6_000);
  await expect(undo(page)).toHaveCount(0);
  // Before CC-02 the focus fell to the page (`body`).
  await expect(page.getByRole('textbox', { name: 'Nombre' })).toBeFocused();
});

test('«Deshacer» waits while the keyboard is on it', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await addPeople(page, ['Ana', 'Beto', 'Caro']);
  await page.getByRole('button', { name: 'Quitar a Beto' }).focus();
  await page.keyboard.press('Enter');
  await expect(undo(page)).toBeFocused();
  await page.clock.runFor(20_000);
  // Before CC-02 it was gone after six seconds.
  await expect(undo(page)).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await page.clock.runFor(6_000);
  await expect(undo(page)).toHaveCount(0);
});

test('«Deshacer» waits while the pointer rests over it', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A pointer that rests over the notice needs a mouse.');
  await page.clock.install();
  await open(page);
  await addPeople(page, ['Ana', 'Beto', 'Caro']);
  await page.getByRole('button', { name: 'Quitar a Caro' }).click();
  await page.locator('.cc-undo').hover();
  await page.clock.runFor(20_000);
  // Before CC-02 it was gone after six seconds.
  await expect(undo(page)).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(6_000);
  await expect(undo(page)).toHaveCount(0);
});

test('a total in the millions leaves room for «Ver detalle» at 320 px', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The width is set here; measured once.');
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  await writeBill(page, ['Ana', 'Beto'], ['2469135,78', '0']);
  await expect(payments(page)).toHaveCount(1);
  const overlap = await page.evaluate(async () => {
    await document.fonts.ready;
    const value = document.querySelector('.cc-total__value')!;
    const link = document
      .querySelector('.cc-total__detail')!
      .getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(value);
    let widest = 0;
    for (const line of text.getClientRects()) {
      const across =
        Math.min(line.right, link.right) - Math.max(line.left, link.left);
      const down =
        Math.min(line.bottom, link.bottom) - Math.max(line.top, link.top);
      if (across > 0 && down > 0) widest = Math.max(widest, across);
    }
    return Math.round(widest);
  });
  // Before CC-02 the number ran 17 px into the link.
  expect.soft(overlap).toBe(0);
  expect(await lateral(page)).toBe(0);
});

test('names without spaces wrap at 320 px', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The width is set here; measured once.');
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const wide = 'W'.repeat(40);
  await addPeople(page, [wide, 'mariana.fernandez.fuente@correo.mx', 'Ana']);
  // Before CC-02 the × next to forty W was 16 px wide.
  const remove = await page
    .getByRole('button', { name: `Quitar a ${wide}` })
    .boundingBox();
  expect.soft(remove!.width).toBeGreaterThanOrEqual(48);
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await page.locator('label').filter({ hasText: 'Varios gastos' }).click();
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  // Before CC-02 the expense form scrolled 407 px sideways.
  expect.soft(await lateral(page)).toBe(0);
  await page.getByLabel('Monto', { exact: true }).fill('100');
  await page.getByRole('button', { name: 'Guardar gasto' }).click();
  // Before CC-02 the list scrolled 294 px sideways (measured on staging).
  expect.soft(await lateral(page)).toBe(0);
  await page.getByRole('button', { name: 'Ver pagos' }).click();
  await page.getByRole('button', { name: 'Ver detalle' }).click();
  // Before CC-02 the detail scrolled 313 px sideways.
  expect(await lateral(page)).toBe(0);
});
