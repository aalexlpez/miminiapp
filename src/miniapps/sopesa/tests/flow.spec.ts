import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';

async function open(page: Page, path = '/es/apps/sopesa/') {
  await page.goto(path);
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
}

const stage = (page: Page) => page.locator('.sp-panel:not(.sp-leaving)');
const headline = (page: Page) => stage(page).locator('[data-step-title]');
const current = (page: Page) => page.locator('.sp-steps [aria-current="step"]');
const primary = (page: Page) => page.locator('.sp-nav .sp-primary');
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('ES full example reveals the result and the what-if turns it around', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  await expect(current(page)).toHaveAttribute('aria-label', '4. Resultado');
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  await expect(page.locator('.sp-ranking:visible').first()).toContainText(
    'Mudarme',
  );
  await expect(stage(page)).toContainText(
    'Lo que más pesa a favor: Tiempo de traslado.',
  );
  await page
    .locator('.sp-ask:visible', {
      hasText: '¿Y si Barrio te importara un poco más?',
    })
    .click();
  const sheet = page.getByRole('dialog', { name: '¿Y si…?' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('listitem').first()).toHaveAttribute(
    'aria-label',
    'Quedarme: 58 de 100',
  );
  await sheet.getByRole('button', { name: 'Aplicar' }).click();
  await expect(sheet).toBeHidden();
  await expect(headline(page)).toHaveText('Gana Quedarme.');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  expect(await overflow(page)).toBe(0);
  // Let the reveal settle before measuring contrast.
  await page.waitForTimeout(1000);
  const axe = await new AxeBuilder({ page }).include('.sp-app').analyze();
  expect(axe.violations).toEqual([]);
});

test('EN starter is rated completely with the keyboard', async ({ page }) => {
  await open(page, '/en/apps/sopesa/');
  await page
    .getByRole('button', { name: 'Which laptop should I buy?' })
    .click();
  await expect(current(page)).toHaveAttribute('aria-label', '2. Importance');
  for (const criterion of ['Price', 'Battery', 'Weight', 'Performance']) {
    await page
      .getByRole('radiogroup', {
        name: `How much does ${criterion} matter to you?`,
      })
      .getByRole('radio', { name: 'A lot' })
      .focus();
    await page.keyboard.press('Space');
  }
  await primary(page).click();
  await expect(headline(page)).toHaveText('Price');
  await stage(page)
    .getByRole('radiogroup', { name: 'Laptop A on Price' })
    .getByRole('radio', { name: 'Okay' })
    .focus();
  // Enter rates and moves on: to the next option, then the next criterion.
  for (const criterion of ['Price', 'Battery', 'Weight', 'Performance']) {
    await expect(headline(page)).toHaveText(criterion);
    for (let option = 0; option < 3; option += 1) {
      if (option === 1) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
    }
  }
  await expect(current(page)).toHaveAttribute('aria-label', '4. Result');
  await expect(headline(page)).toHaveText(/wins\.|It’s a tie\./);
  expect(await overflow(page)).toBe(0);
});

test('nothing leaves the page while deciding', async ({ page }) => {
  const requests: string[] = [];
  await open(page);
  page.on('request', (request) => requests.push(request.url()));
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '3. Califica' })
    .click();
  await stage(page)
    .getByRole('radiogroup', { name: 'Quedarme en Costo mensual' })
    .getByRole('radio', { name: 'Muy bien' })
    .check();
  await expect(page.locator('.sp-steps')).toBeVisible();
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
  await primary(page).click();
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

test('the step buttons stay in reach on a phone while rating', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The sticky navigation is a phone layout.');
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '3. Califica' })
    .click();
  await expect(headline(page)).toBeVisible();
  const box = await primary(page).boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(box && box.y + box.height).toBeLessThanOrEqual(height);
  await expect(page.locator('.sp-strip')).toContainText('Resultado');
});

test('reduced motion still shows the result at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  const bar = page.locator('.sp-ranking:visible .sp-rank-bar span').first();
  await expect(bar).toHaveCSS('animation-name', 'none');
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  await expect(page.locator('.sp-leaving')).toHaveCount(0);
});

test('example link, reload and language switch keep the same dilemma', async ({
  page,
}) => {
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await expect(page).toHaveURL(/\/es\/apps\/sopesa\/$/);
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '2. Importancia' })
    .click();
  await stage(page)
    .getByRole('radiogroup', { name: '¿Qué tanto te importa Barrio?' })
    .getByRole('radio', { name: 'Muchísimo' })
    .check();
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '4. Resultado' })
    .click();
  await expect(headline(page)).toHaveText('Gana Quedarme.');
  await page.reload();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(headline(page)).toHaveText('Gana Quedarme.');
  await page.getByRole('link', { name: 'EN · Ver en inglés' }).click();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(headline(page)).toHaveText('Quedarme wins.');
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
  await expect(page.getByText('Summary copied.')).toBeVisible();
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
  const weight = stage(page)
    .getByRole('radiogroup', { name: '¿Qué tanto te importa Sueldo?' })
    .getByRole('radio', { name: 'Mucho' });
  await weight.check();
  await expect(weight).toBeChecked();
  // The blocked button is aria-disabled on purpose: pressing it says why.
  await primary(page).click({ force: true });
  await expect(page.locator('.sp-nav-hint')).toHaveText(
    'Falta decir qué tanto te importa cada cosa.',
  );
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
