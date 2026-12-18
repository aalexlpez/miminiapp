/**
 * Cuentas claras in a real browser (CC-01/I4): saving in this browser only
 * (CC-A06), examples by URL (CC-A07), sharing (CC-A08), motion without jumps
 * (CC-A10) and no requests or writes outside its own key (CC-A11).
 */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from '../../../../tests/e2e/fixtures';

const key = 'miminiapp.cuentas-claras.v1';
const path = '/es/apps/cuentas-claras/';

async function ready(page: Page) {
  await expect(page.locator('.cc-app')).toHaveAttribute('data-ready', 'true');
}

const title = (page: Page) => page.locator('[data-step-title]');
const payments = (page: Page) => page.locator('.cc-transfers li > span');
const saved = (page: Page) =>
  page.evaluate((name) => window.localStorage.getItem(name), key);
const keys = (page: Page) =>
  page.evaluate(() => Object.keys(window.localStorage).sort());

/** Two people and one bill, by keyboard, up to the payments. */
async function writeBill(page: Page) {
  const name = page.getByLabel('Nombre', { exact: true });
  for (const person of ['Ana', 'Beto']) {
    await name.fill(person);
    await name.press('Enter');
  }
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  for (const amount of ['100', '0']) {
    await page.keyboard.type(amount);
    await page.keyboard.press('Enter');
  }
  await expect(payments(page)).toHaveText(['Beto le paga $50 a Ana']);
}

test('ES saves only what is written, under its own key, without requests', async ({
  page,
}) => {
  await page.goto(path);
  await ready(page);
  const before = await keys(page);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  expect(await saved(page)).toBeNull();
  await page.getByRole('button', { name: 'Ver un ejemplo' }).click();
  await page.getByRole('button', { name: 'El viaje' }).click();
  await page.getByRole('button', { name: 'Salir del ejemplo' }).click();
  expect(await saved(page)).toBeNull();

  await writeBill(page);
  await page
    .getByRole('button', {
      name: 'Marcar como pagado: Beto le paga $50 a Ana',
    })
    .click();
  const stored = JSON.parse((await saved(page)) ?? 'null');
  expect(stored).toMatchObject({
    version: 2,
    accounts: {
      people: [{ name: 'Ana' }, { name: 'Beto' }],
      mode: 'bill',
      paid: { bill: [{ amount: 5000 }], expenses: [] },
    },
  });
  expect(stored.accounts).not.toHaveProperty('currency');
  expect(await keys(page)).toEqual([...new Set([...before, key])].sort());
  expect(requests).toEqual([]);
  // Nothing of the group in the address or the title.
  expect(page.url()).toMatch(/\/es\/apps\/cuentas-claras\/$/);
  expect(await page.title()).not.toMatch(/Ana|Beto|50/);
});

test('a reload and the other language reopen the accounts at once', async ({
  page,
}) => {
  await page.goto(path);
  await ready(page);
  await writeBill(page);
  await page.reload();
  await ready(page);
  await expect(title(page)).toHaveText('Para quedar a mano');
  await page.locator('.locale-navigation a[hreflang="en"]').click();
  await ready(page);
  await expect(title(page)).toHaveText('To get square');
  await expect(payments(page)).toHaveText(['Beto pays Ana $50']);
});

test('a later visit asks first, and «Empezar unas nuevas» erases at once', async ({
  page,
  context,
}) => {
  await page.goto(path);
  await ready(page);
  await writeBill(page);
  const later = await context.newPage();
  await later.clock.install();
  await later.goto(path);
  await ready(later);
  await expect(title(later)).toHaveText('Tienes unas cuentas guardadas');
  await expect(later.getByText('Total: $100 · 1 pago')).toBeVisible();
  const audit = await new AxeBuilder({ page: later })
    .include('.cc-app')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
  await later.getByRole('button', { name: 'Empezar unas nuevas' }).click();
  await expect(later.getByText('Empezaste unas cuentas nuevas.')).toBeVisible();
  await expect(later.getByRole('button', { name: 'Deshacer' })).toBeFocused();
  // Ficha v06 (CC-02): the key goes at once, not when «Deshacer» does.
  expect(await saved(later)).toBeNull();
  await later.clock.runFor(6_000);
  await expect(later.getByText('Empezaste unas cuentas nuevas.')).toBeHidden();
  expect(await saved(later)).toBeNull();
});

// PEND-018, ficha v07: before, the payments had no way to start again, and
// the count of «Empezar unas nuevas» there was 0.
test('the payments start new ones at once, and «Deshacer» brings them back', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(path);
  await ready(page);
  await writeBill(page);
  const fresh = page.getByRole('button', { name: 'Empezar unas nuevas' });
  await expect(fresh).toHaveCount(1);
  await fresh.click();
  await expect(title(page)).toHaveText('¿Quiénes estaban?');
  await expect(page.getByText('Empezaste unas cuentas nuevas.')).toBeVisible();
  expect(await saved(page)).toBeNull();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(title(page)).toHaveText('Para quedar a mano');
  await expect(payments(page)).toHaveText(['Beto le paga $50 a Ana']);
  await expect(fresh).toBeFocused();
  expect(await saved(page)).not.toBeNull();
  await fresh.click();
  // «Deshacer» can appear right under the resting pointer, and it waits
  // while the pointer is over it (ficha v06): the pointer moves away first.
  await page.mouse.move(0, 0);
  await page.clock.runFor(6_000);
  await expect(page.getByText('Empezaste unas cuentas nuevas.')).toBeHidden();
  await page.reload();
  await ready(page);
  await expect(title(page)).toHaveText('¿Quiénes estaban?');
  expect(await saved(page)).toBeNull();
});

test('saved accounts that cannot be read are discarded with a warning', async ({
  page,
}) => {
  await page.addInitScript((name) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(name, '{"version":1,"changedAt":1,"accounts":{}}');
      localStorage.setItem(
        name,
        JSON.stringify({ version: 1, changedAt: Date.now(), accounts: {} }),
      );
    }
  }, key);
  await page.goto(path);
  await ready(page);
  await expect(
    page.getByText('No se pudieron recuperar las cuentas guardadas.'),
  ).toBeVisible();
  expect(await saved(page)).toBeNull();
});

test('accounts untouched for more than 30 days are not shown again', async ({
  page,
}) => {
  await page.goto(path);
  await ready(page);
  await writeBill(page);
  await page.evaluate((name) => {
    const stored = JSON.parse(localStorage.getItem(name) ?? '{}');
    stored.changedAt = Date.now() - 31 * 24 * 60 * 60 * 1000;
    localStorage.setItem(name, JSON.stringify(stored));
  }, key);
  await page.goto(path);
  await ready(page);
  await expect(title(page)).toHaveText('¿Quiénes estaban?');
  await expect(page.getByText(/No se pudieron/)).toHaveCount(0);
  expect(await saved(page)).toBeNull();
});

test('with storage blocked, the accounts work in memory and say so', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.goto(path);
  await ready(page);
  const warning = page.getByText(
    'Tu navegador no permite guardar estas cuentas. Se conservarán mientras esta página siga abierta.',
  );
  await expect(warning).toBeVisible();
  await writeBill(page);
  await expect(title(page)).toHaveText('Para quedar a mano');
});

for (const { locale, id, expected } of [
  { locale: 'es', id: 'cena', expected: 'Fer le paga $200 a Ana' },
  { locale: 'en', id: 'viaje', expected: 'Pablo pays Ana $1,100' },
] as const) {
  test(`${locale.toUpperCase()} ?ejemplo=${id} opens the example and leaves the address`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/apps/cuentas-claras/?ejemplo=${id}`);
    await ready(page);
    expect(new URL(page.url()).search).toBe('');
    await expect(payments(page).first()).toHaveText(expected);
    expect(await saved(page)).toBeNull();
    await page.goto(`/${locale}/apps/cuentas-claras/?ejemplo=boda`);
    await ready(page);
    expect(new URL(page.url()).search).toBe('');
    await expect(page.locator('.cc-example')).toHaveCount(0);
  });
}

test('«Compartir» hands the summary to the native menu, and cancelling keeps all', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared });
    let cancel = false;
    Object.assign(window, { cancelShare: () => (cancel = true) });
    navigator.share = async (data?: ShareData) => {
      if (cancel) throw new DOMException('Cancelled', 'AbortError');
      shared.push(data?.text ?? '');
    };
    navigator.canShare = () => true;
  });
  await page.goto('/es/apps/cuentas-claras/?ejemplo=cena');
  await ready(page);
  const share = page.getByRole('button', { name: 'Compartir' });
  await expect(share).toHaveAccessibleDescription(
    'La app que elijas recibirá el resumen con nombres y montos.',
  );
  await share.click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { shared: string[] }).shared),
    )
    .toEqual([
      [
        'Cuentas claras',
        'Total: $1.200 ($200 por persona)',
        '',
        'Pagos:',
        '- Fer le paga $200 a Ana',
        '- Eli le paga $100 a Beto',
        '',
        'Ya están a mano: Carla y Dani',
      ].join('\n'),
    ]);
  await page.evaluate(() =>
    (window as unknown as { cancelShare: () => void }).cancelShare(),
  );
  await share.click();
  await expect(page.locator('.cc-live')).toHaveText('');
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(payments(page)).toHaveCount(2);
});

test('with «Compartir», each payment keeps its box beside it and the step fits', async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.share = async () => {};
  });
  await page.setViewportSize({ width: 393, height: 851 });
  await page.goto(path);
  await ready(page);
  const name = page.getByLabel('Nombre', { exact: true });
  for (const person of ['Ana', 'Luis', 'Marta', 'Pablo']) {
    await name.fill(person);
    await name.press('Enter');
  }
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  for (const amount of ['80000', '30000', '0', '10000']) {
    await page.keyboard.type(amount);
    await page.keyboard.press('Enter');
  }
  await expect(payments(page)).toHaveText([
    'Marta le paga $30.000 a Ana',
    'Pablo le paga $20.000 a Ana',
  ]);
  const layout = await page.evaluate(() => ({
    card: document.querySelector('.cc-wizard')!.getBoundingClientRect().height,
    height: innerHeight,
    rows: [...document.querySelectorAll('.cc-transfers li')].map((row) => {
      const text = row.querySelector('span')!.getBoundingClientRect();
      const box = row.querySelector('.cc-mark')!.getBoundingClientRect();
      return box.left >= text.right && box.top < text.bottom;
    }),
  }));
  expect(layout.rows).toEqual([true, true]);
  expect(layout.card).toBeLessThanOrEqual(layout.height);
});

test('the payments appear without anything changing place in any frame', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 851 });
  await page.goto(path);
  await ready(page);
  // Layout positions (transforms aside) of what is on screen, every frame.
  const frames = page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const seen: string[] = [];
        const start = performance.now();
        const sample = () => {
          const app = document.querySelector<HTMLElement>('.cc-wizard');
          if (app?.dataset.step === 'result') {
            const parts = [
              '.cc-total',
              '.cc-map',
              '.cc-transfers',
              '.cc-wizard__actions',
            ].map((selector) => {
              const element = document.querySelector<HTMLElement>(selector);
              return element
                ? `${element.offsetTop}:${element.offsetHeight}`
                : 'none';
            });
            seen.push(parts.join(' '));
          }
          if (performance.now() - start < 3_000) requestAnimationFrame(sample);
          else resolve(seen);
        };
        requestAnimationFrame(sample);
      }),
  );
  await page.getByRole('button', { name: 'Ver un ejemplo' }).click();
  const seen = await frames;
  expect(seen.length).toBeGreaterThan(20);
  expect(new Set(seen).size).toBe(1);
});
