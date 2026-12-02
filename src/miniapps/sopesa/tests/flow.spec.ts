import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';

async function open(page: Page, path = '/es/apps/sopesa/') {
  await page.goto(path);
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
}

const balance = (page: Page) => page.getByRole('complementary');
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('ES full example reveals the result and the what-if turns it around', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  await expect(balance(page).getByText('Gana Mudarme.')).toBeVisible();
  await expect(balance(page).getByRole('listitem').first()).toHaveAttribute(
    'aria-label',
    'Mudarme: 58 de 100',
  );
  await expect(balance(page)).toContainText(
    'Lo que más pesa a favor: Tiempo de traslado.',
  );
  await page
    .getByRole('button', { name: '¿Y si Barrio te importara un poco más?' })
    .click();
  await expect(balance(page)).toHaveAttribute('data-preview', 'true');
  await expect(balance(page).getByRole('listitem').first()).toHaveAttribute(
    'aria-label',
    'Quedarme: 58 de 100',
  );
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(balance(page).getByText('Gana Quedarme.')).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(balance(page).getByText('Gana Mudarme.')).toBeVisible();
  expect(await overflow(page)).toBe(0);
  const axe = await new AxeBuilder({ page }).include('.sp-app').analyze();
  expect(axe.violations).toEqual([]);
});

test('EN starter is rated completely with the keyboard', async ({ page }) => {
  await open(page, '/en/apps/sopesa/');
  await page
    .getByRole('button', { name: 'Which laptop should I buy?' })
    .click();
  await expect(balance(page)).toContainText('16 to go');
  for (const criterion of ['Price', 'Battery', 'Weight', 'Performance']) {
    const weight = page.getByRole('radiogroup', {
      name: `How much does ${criterion} matter to you?`,
    });
    await weight.getByRole('radio', { name: 'A lot' }).focus();
    await page.keyboard.press('Space');
  }
  // Enter rates and jumps to the next empty cell, in reading order.
  const first = page
    .getByRole('radiogroup', { name: 'Laptop A on Price' })
    .getByRole('radio', { name: 'Okay' });
  await first.focus();
  await page.keyboard.press('Enter');
  for (let cell = 1; cell < 12; cell += 1) {
    await page.keyboard.press(cell % 3 === 0 ? 'ArrowRight' : 'ArrowLeft');
    await page.keyboard.press('Enter');
  }
  await expect(balance(page).getByRole('listitem')).toHaveCount(3);
  await expect(balance(page)).toContainText(/wins\.|It’s a tie\./);
  expect(await overflow(page)).toBe(0);
});

test('nothing leaves the page while deciding', async ({ page }) => {
  const requests: string[] = [];
  await open(page);
  page.on('request', (request) => requests.push(request.url()));
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  await page
    .getByRole('radiogroup', { name: 'Quedarme en Luz' })
    .getByRole('radio', {
      name: 'Muy bien',
    })
    .check();
  await expect(balance(page)).toContainText('Gana');
  expect(requests).toEqual([]);
  expect(page.url()).not.toContain('Mudarme');
  expect(await page.title()).toBe('Sopesa · MiMiniApp');
});

test('fits five options and eight criteria at 320 px and at 1440 × 900', async ({
  page,
}) => {
  await open(page);
  const option = page.getByPlaceholder('Escribe una opción');
  for (const name of [
    'Primera opción',
    'Segunda',
    'Tercera',
    'Cuarta',
    'Quinta',
  ])
    await option.fill(name).then(() => option.press('Enter'));
  const criterion = page.getByPlaceholder('Escribe algo que te importe');
  for (const name of [
    'Costo mensual total',
    'Tiempo',
    'Ubicación',
    'Espacio',
    'Tranquilidad',
    'Futuro',
    'Me emociona',
    'Un criterio con un nombre bastante largo',
  ])
    await criterion.fill(name).then(() => criterion.press('Enter'));
  await expect(
    page.getByText('Llegaste al máximo de 8 criterios.'),
  ).toBeVisible();
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 700 });
    expect(await overflow(page)).toBe(0);
  }
});

test('reduced motion still shows the result at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  const bar = balance(page).locator('.sp-rank-bar span').first();
  await expect(bar).toHaveCSS('animation-name', 'none');
  await expect(balance(page).getByText('Gana Mudarme.')).toBeVisible();
});

test('the compact ranking steps aside when the full result is in view', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The compact ranking only exists on phones.');
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  const mini = page.locator('.sp-mini');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(mini).toBeVisible();
  await balance(page).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await expect(mini).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(mini).toBeVisible();
});

test('example link, reload and language switch keep the same dilemma', async ({
  page,
}) => {
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await expect(page).toHaveURL(/\/es\/apps\/sopesa\/$/);
  await expect(balance(page).getByText('Gana Mudarme.')).toBeVisible();
  await page
    .getByRole('radiogroup', { name: '¿Qué tanto te importa Barrio?' })
    .getByRole('radio', { name: 'Muchísimo' })
    .check();
  await expect(balance(page).getByText('Gana Quedarme.')).toBeVisible();
  await page.reload();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(balance(page).getByText('Gana Quedarme.')).toBeVisible();
  await page.getByRole('link', { name: 'EN · Ver en inglés' }).click();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(balance(page).getByText('Quedarme wins.')).toBeVisible();
  await page.getByRole('button', { name: 'Start over' }).click();
  expect(
    await page.evaluate(() => sessionStorage.getItem('miminiapp.sopesa.v1')),
  ).toBeNull();
});

test('copies the exact summary to the clipboard', async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(isMobile, 'Clipboard permissions are exercised on desktop.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/en/apps/sopesa/?ejemplo=mudanza');
  await page.getByRole('button', { name: 'Copy summary' }).click();
  await expect(balance(page).getByText('Summary copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    [
      'Should I move?',
      '',
      '1. Move — 58',
      '2. Stay — 56',
      '',
      'In favor: Commute time. Against: Neighborhood.',
      'Close result.',
      '',
      'Made with Weigh It Up · MiMiniApp',
    ].join('\n'),
  );
});

test('keeps working offline after loading', async ({ page, context }) => {
  await open(page);
  await context.setOffline(true);
  await page
    .getByRole('button', { name: '¿Acepto la oferta de trabajo?' })
    .click();
  await page
    .getByRole('radiogroup', { name: '¿Qué tanto te importa Sueldo?' })
    .getByRole('radio', { name: 'Mucho' })
    .check();
  await expect(balance(page)).toContainText('Faltan 11');
  await context.setOffline(false);
});

test('the catalogue shows the Sopesa icon and opens the tool', async ({
  page,
}) => {
  await page.goto('/es/');
  const link = page.getByRole('link', { name: 'Sopesa' });
  await expect(link.locator('img')).toHaveAttribute(
    'src',
    '/brand/sopesa/icon.svg',
  );
  await link.click();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sopesa');
});
