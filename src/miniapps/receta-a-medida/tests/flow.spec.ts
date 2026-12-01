import { test, expect } from '../../../../tests/e2e/fixtures';
import {
  createIsolatedBuild,
  type IsolatedBuild,
} from '../../../../tests/e2e/isolated-build';

let build: IsolatedBuild;
let origin: string;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  build = await createIsolatedBuild('published', 'app', 'receta-a-medida');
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

test('ES pastes without losing focus and edits the reference using the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 850 });
  await page.goto('/es/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace')).toHaveAttribute(
    'data-ready',
    'true',
  );
  const source = page.getByLabel('Pega los ingredientes');
  await source.fill('3 huevos\n200 g de harina\n1,500 g de sal');
  await expect(source).toBeFocused();
  await expect(page.getByText('Revisar separador')).toBeVisible();
  await page.getByRole('button', { name: 'Revisar 1 línea' }).click();
  await expect(
    page.getByRole('listitem').filter({ hasText: '1,500 g de sal' }),
  ).toBeFocused();
  const eggs = page.getByRole('button', {
    name: /Ajustar receta usando huevos/,
  });
  await eggs.press('Enter');
  const available = page.getByLabel('Tengo · huevos');
  await expect(available).toBeFocused();
  await available.fill('2');
  await expect(page.getByText('×⅔')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 480 });
  const form = page.locator('#rm-available-form');
  const cancel = form.getByRole('button', { name: 'Cancelar' });
  const submit = form.getByRole('button', { name: 'Usar cantidad' });
  await expect(submit).toBeInViewport({ ratio: 1 });
  const fieldBox = (await available.boundingBox())!;
  const cancelBox = (await cancel.boundingBox())!;
  const submitBox = (await submit.boundingBox())!;
  expect(submitBox.y).toBeGreaterThan(fieldBox.y + fieldBox.height);
  expect(submitBox.y).toBeCloseTo(cancelBox.y);
  expect(submitBox.x).toBeGreaterThan(cancelBox.x + cancelBox.width);
  const fieldInView = () =>
    available.evaluate((input) => {
      const { top, bottom } = input.getBoundingClientRect();
      return (
        input === document.activeElement && top >= 0 && bottom <= innerHeight
      );
    });
  await expect.poll(fieldInView).toBe(true);
  await available.fill('0');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect.poll(fieldInView).toBe(true);
  await expect(page.getByText('×⅔')).toBeVisible();
  await available.press('Escape');
  await expect(eggs).toBeFocused();
  await expect(page.getByText('×1', { exact: true })).toBeVisible();
  await eggs.press('Enter');
  await available.fill('2');
  await available.press('Enter');
  await expect(page.getByText('Según 2 huevos')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => document.fonts.ready);
  const rounded = page.getByRole('listitem').filter({ hasText: 'g de harina' });
  expect(
    await rounded.locator('.rm-amount-value').evaluate((label) => {
      const amount = document.createRange();
      amount.selectNodeContents(label);
      return amount.getClientRects().length;
    }),
  ).toBe(1);
  await page.getByText('Ver cantidad exacta').press('Enter');
  await expect(page.getByText('133⅓', { exact: true })).toBeVisible();
});

test('EN scales servings, retains the last valid result and reflows', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace')).toHaveAttribute(
    'data-ready',
    'true',
  );
  await page.getByRole('button', { name: 'Try the pancake recipe' }).click();
  const goal = page.getByLabel('Servings I want');
  await goal.fill('11');
  await expect(page.getByText('×2¾')).toBeVisible();
  await goal.fill('100');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText('×2¾')).toBeVisible();
  for (const width of [320, 393, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(
      page.getByRole('button', { name: 'See measuring guide · cups milk' }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 393, height: 850 });
  await page.getByRole('button', { name: 'Edit ingredients' }).click();
  await page.getByRole('button', { name: 'See adjustment' }).click();
  await expect(
    page.getByRole('heading', { name: 'Adjusted ingredients' }),
  ).toBeFocused();
  await expect(page.getByLabel('Paste your ingredients')).toBeHidden();
  await page.getByRole('button', { name: 'Edit ingredients' }).click();
  await expect(page.getByLabel('Paste your ingredients')).toBeFocused();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Paste your ingredients')).toHaveValue(
    /cups flour/,
  );
  await expect(page.getByText('×2¾')).toBeVisible();
});
