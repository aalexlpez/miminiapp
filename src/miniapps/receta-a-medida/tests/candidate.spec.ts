import { expect, test } from '../../../../tests/e2e/fixtures';
import { sessionKey } from '../browser/session';

test('shows the measuring cup and keeps the mobile summary and first two ingredients in view', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 850 });
  await page.goto('/es/');
  const card = page.getByRole('link', { name: 'Receta a medida' });
  await expect(card.locator('[data-icon="receta-a-medida"] svg')).toBeVisible();
  await card.click();
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await expect(
    page.locator('h1 [data-icon="receta-a-medida"] svg'),
  ).toBeVisible();

  const summaryAndRows = async () => {
    const summary = await page.locator('.rm-adjustment').boundingBox();
    const rows = await page.locator('.rm-lines > li').nth(1).boundingBox();
    const dock = await page.locator('.rm-toolbar').boundingBox();
    expect(summary!.y).toBeGreaterThanOrEqual(0);
    expect(rows!.y + rows!.height).toBeLessThanOrEqual(dock!.y);
    await expect(
      page.getByRole('heading', { name: 'Ingredientes ajustados' }),
    ).toBeFocused();
  };

  await page.getByRole('button', { name: 'Probar con 2 huevos' }).click();
  await expect(page.getByLabel('Pega los ingredientes')).toBeHidden();
  await summaryAndRows();
  await page.getByRole('button', { name: 'Editar ingredientes' }).click();
  const input = page.getByLabel('Pega los ingredientes');
  await expect(input).toBeFocused();
  await input.fill('3 huevos\n100 g harina\n1,500 g azúcar');
  await expect(input).toBeFocused();
  // PEND-012: no painted frame may show the summary above the screen.
  await page.evaluate(() => {
    const frames: number[] = [];
    (window as unknown as { summaryFrames: number[] }).summaryFrames = frames;
    const started = performance.now();
    const sample = () => {
      const summary = document.querySelector('.rm-adjustment');
      if (summary) frames.push(summary.getBoundingClientRect().y);
      if (performance.now() - started < 1000) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.getByRole('button', { name: 'Ver ajuste' }).click();
  await summaryAndRows();
  await page.waitForTimeout(1000);
  const frames = await page.evaluate(
    () => (window as unknown as { summaryFrames: number[] }).summaryFrames,
  );
  expect(Math.min(...frames)).toBeGreaterThanOrEqual(0);

  await page.setViewportSize({ width: 320, height: 720 });
  const sourceHeading = await page.locator('.rm-source-heading').boundingBox();
  expect(sourceHeading!.height).toBeLessThanOrEqual(48);
  await page.getByRole('button', { name: 'Revisar 1 línea' }).click();
  await expect(
    page.getByRole('listitem').filter({ hasText: '1,500 g azúcar' }),
  ).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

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
    'Ajusta una receta a tus porciones o a la cantidad que tienes de un ingrediente.',
  );
  await expect(page.locator('.rm-workspace')).toHaveAttribute(
    'data-ready',
    'true',
  );

  const recipe =
    '3 huevos\n100 g harina\n1,500 g azúcar\nPreparación:\nMezclar';
  await page.getByLabel('Pega los ingredientes').fill(recipe);
  await page.getByLabel('Porciones de la receta (opcional)').fill('8');
  await page.getByLabel('Porciones que quiero').fill('6');
  const copy = page.getByRole('button', { name: 'Copiar ingredientes' });
  await page
    .getByRole('button', { name: 'Ajustar receta usando huevos' })
    .click();
  const available = page.getByLabel('Tengo · huevos');
  await available.fill('2');
  await expect(copy).toBeDisabled();
  await available.press('Enter');
  await copy.click();
  await expect(page.getByRole('button', { name: 'Copiado' })).toBeVisible();
  await expect(page.locator('#rm-copy-status')).toHaveText(
    'Ingredientes copiados.',
  );
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(
      'Ingredientes ajustados · ×⅔ · Rinde ≈ 5,3 porciones\n' +
        'Las líneas marcadas para revisar se conservaron sin ajustar.\n\n' +
        '2 huevos\n≈ 66,67 g harina\n1,500 g azúcar',
    );

  await page
    .getByRole('button', { name: /Ajustar receta usando huevos/ })
    .click();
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
  await page.getByRole('button', { name: 'Try the pancake recipe' }).click();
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
  await expect(manual).toHaveAccessibleDescription(
    'Copy the selected text manually.',
  );
  await page.getByRole('button', { name: 'Back to ingredients' }).click();
  await expect(manual).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Copy ingredients' }),
  ).toBeFocused();
});

test('scales, announces and copies a private 60-line recipe with the browser offline', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const title = await page.title();
  const url = page.url();
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await context.setOffline(true);

  const source = page.getByLabel('Paste your ingredients');
  await source.fill('flour 200 g');
  await expect(page.getByText(/No quantities were recognized/)).toBeVisible();
  const copy = page.getByRole('button', { name: 'Copy ingredients' });
  await expect(copy).toBeDisabled();

  const sentinel = 'private recipe sentinel';
  await source.fill(
    ['3 eggs', ...Array<string>(59).fill('100 g ' + sentinel)].join('\n'),
  );
  await expect(source).toBeFocused();
  await expect(page.getByRole('listitem')).toHaveCount(60);
  await page.getByLabel('Original servings (optional)').fill('3');
  const target = page.getByLabel('Servings I want');
  await target.fill('1');
  const result = page.getByRole('region', { name: 'Adjusted ingredients' });
  const summary = result.getByRole('status').filter({ hasText: 'By servings' });
  await expect(summary).toHaveAttribute('aria-atomic', 'true');
  await expect(summary).toContainText('×⅓');

  const more = page.getByRole('button', { name: 'Add one serving' });
  const bounds = await more.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(48);
  expect(bounds?.height).toBeGreaterThanOrEqual(48);
  await more.press('Enter');
  await expect(summary).toContainText('×⅔');
  await expect(more).toBeFocused();
  await expect(page.locator('.rm-factor')).toHaveCSS('animation-name', 'none');

  await copy.click();
  await expect(result.getByRole('button', { name: 'Copied' })).toBeVisible();
  await expect(result.locator('#rm-copy-status')).toHaveText(
    'Ingredients copied.',
  );
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toBe(
    'Adjusted ingredients · ×⅔ · 2 servings\n\n2 eggs\n' +
      Array<string>(59)
        .fill('≈ 66.67 g ' + sentinel)
        .join('\n'),
  );
  expect(page.url()).toBe(url);
  await expect(page).toHaveTitle(title);
  expect(requests).toEqual([]);
});
