import { expect, test } from '../../../../tests/e2e/fixtures';
import { sessionKey } from '../browser/session';

test('copies the confirmed recipe on the candidate and restores it on reload and locale navigation', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const spanishPath = '/es/apps/receta-a-medida/';
  const englishPath = '/en/apps/receta-a-medida/';
  expect((await page.goto(spanishPath))?.ok()).toBe(true);
  await expect(page).toHaveTitle(/Receta a medida/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Ajusta una receta a tus raciones o a la cantidad que tienes de un ingrediente.',
  );
  await expect(page.locator('.rm-workspace')).toHaveAttribute(
    'data-ready',
    'true',
  );

  const recipe =
    '3 huevos\n100 g harina\n1,500 g azúcar\nPreparación:\nMezclar';
  await page.getByLabel('Pega los ingredientes').fill(recipe);
  await page.getByLabel('Raciones de la receta (opcional)').fill('8');
  await page.getByLabel('Raciones que quiero').fill('6');
  const copy = page.getByRole('button', { name: 'Copiar ingredientes' });
  await page.getByRole('button', { name: /Cambiar cantidad huevos/ }).click();
  const available = page.getByLabel('Tengo · huevos');
  await available.fill('2');
  await expect(copy).toBeDisabled();
  await available.press('Enter');
  await copy.click();
  await expect(page.getByText('Ingredientes copiados.')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(
      'Ingredientes ajustados · ×⅔ · Rinde ≈ 5,3 raciones\n' +
        'Las líneas marcadas para revisar se conservaron sin ajustar.\n\n' +
        '2 huevos\n≈ 66,67 g harina\n1,500 g azúcar',
    );

  await page.getByRole('button', { name: /Cambiar cantidad huevos/ }).click();
  await available.fill('1');
  await expect(page.getByText('×⅓', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('×⅔', { exact: true })).toBeVisible();
  await expect(available).toHaveCount(0);
  const language = page.locator('header a[hreflang="en"]');
  await expect(language).toHaveAttribute('href', englishPath);
  await language.click();
  await expect(page).toHaveURL(new RegExp(englishPath + '$'));
  await expect(page).toHaveTitle(/Recipe Resizer/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByLabel('Paste your ingredients')).toHaveValue(recipe);
  await expect(page.getByText('Based on 2 huevos')).toBeVisible();
  await expect(page.getByText('≈ 66.67', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to servings' }).click();
  await expect(page.getByLabel('Servings I want')).toHaveValue('6');

  await page.getByRole('button', { name: 'Start over' }).click();
  expect(
    await page.evaluate((key) => sessionStorage.getItem(key), sessionKey),
  ).toBeNull();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.reload();
  await expect(page.getByLabel('Paste your ingredients')).toHaveValue(recipe);
  await expect(page.getByLabel('Servings I want')).toHaveValue('6');
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
});

test('offers manual copy when the Clipboard API is absent and keeps mobile controls in reach', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.setViewportSize({ width: 393, height: 850 });
  await page.goto('/en/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace')).toHaveAttribute(
    'data-ready',
    'true',
  );
  await page.getByRole('button', { name: 'Try an example' }).click();
  const toolbar = page.locator('.rm-toolbar');
  await expect(toolbar).toHaveCSS('position', 'fixed');
  const target = page.getByLabel('Servings I want');
  await target.focus();
  await expect(toolbar).toHaveCSS('position', 'static');
  await target.fill('2');
  await page.getByRole('button', { name: 'Copy ingredients' }).click();
  const manual = page.getByLabel('Ingredients ready to copy');
  await expect(manual).toBeFocused();
  await expect(manual).toHaveValue(/^Adjusted ingredients · ×½ · 2 servings/);
  await expect(toolbar).toHaveCSS('position', 'static');
  expect(
    await manual.evaluate((node: HTMLTextAreaElement) => [
      node.selectionStart,
      node.selectionEnd,
    ]),
  ).toEqual([0, (await manual.inputValue()).length]);
  await expect(page.getByText('Ingredients copied.')).toHaveCount(0);
});
