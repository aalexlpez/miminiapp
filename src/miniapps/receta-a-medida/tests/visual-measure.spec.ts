import AxeBuilder from '@axe-core/playwright';
import { labels } from '../copy';
import { expect, test } from '../../../../tests/e2e/fixtures';

test('recognizes eggs, a spoon and a butter bar at six and eight servings', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await page
    .locator('#rm-text')
    .fill(
      '1 taza de harina\n4 huevos\n2 tazas de azucar\nuna cuchara de vainilla\n1 barra de mantequilla',
    );
  await page.locator('#rm-original').fill('6');
  const row = (name: string) =>
    page
      .locator('.rm-lines > li')
      .filter({ has: page.getByText(name, { exact: true }) });
  for (const [name, kind] of [
    ['huevos', 'egg'],
    ['cuchara de vainilla', 'spoon'],
    ['barra de mantequilla', 'bar'],
  ]) {
    await expect(
      row(name).locator(`.rm-portion-icon[data-kind=${kind}] svg`),
    ).toBeVisible();
  }
  await page.locator('#rm-target').fill('8');
  const eggs = row('huevos').locator('.rm-portion-drawing');
  await expect(eggs.getByText('×5', { exact: true })).toBeVisible();
  await expect(eggs.locator('svg')).toHaveCount(2);
  await expect(eggs.locator('use[href="#rm-egg-shell"]')).toBeVisible();
  for (const [name, kind] of [
    ['cuchara de vainilla', 'spoon'],
    ['barra de mantequilla', 'bar'],
  ]) {
    const measure = row(name).locator(`.rm-portion-drawing[data-kind=${kind}]`);
    await expect(measure.locator('svg')).toHaveCount(2);
    await expect(
      measure
        .locator(`use.rm-portion-outline[href="#rm-shape-${kind}"]`)
        .first(),
    ).toBeVisible();
    const trigger = page.getByRole('button', {
      name: 'Ver guía de medida · ' + name,
    });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name });
    await dialog.getByText('Cantidad exacta', { exact: true }).click();
    await expect(dialog.getByText('1⅓ · ' + name)).toBeVisible();
    await dialog.getByRole('button', { name: 'Cerrar' }).click();
    await expect(trigger).toBeFocused();
  }
  await page.getByRole('button', { name: 'Copiar ingredientes' }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(
      [
        'Ingredientes ajustados · ×1⅓ · 8 porciones',
        '',
        '1⅓ taza de harina',
        '5⅓ huevos',
        '2⅔ tazas de azucar',
        '1⅓ cuchara de vainilla',
        '1⅓ barra de mantequilla',
      ].join('\n'),
    );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

const cases = [
  {
    locale: 'es',
    width: 320,
    height: 720,
    name: 'bote de salsa',
    ingredient: '1/2 bote de salsa',
    original: '8',
    target: '11',
    viewResult: 'Ver ajuste',
    help: 'Ver guía de medida',
    adjust: 'Ajustar receta usando',
    editor: 'Tengo',
    close: 'Cerrar',
    exactLabel: 'Cantidad exacta',
    instruction: 'Usa la parte marcada.',
    exact: '11/16',
  },
  {
    locale: 'en',
    width: 393,
    height: 850,
    name: 'onions',
    ingredient: '1 1/2 onions',
    original: '4',
    target: '7',
    viewResult: 'See adjustment',
    help: 'See measuring guide',
    adjust: 'Adjust recipe using',
    editor: 'I have',
    close: 'Close',
    exactLabel: 'Exact amount',
    instruction: 'Use 2 whole onions and the marked part of another.',
    exact: '2⅝',
  },
] as const;

for (const item of cases) {
  test(`reads a visual measure in ${item.locale} at ${item.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: item.width, height: item.height });
    await page.emulateMedia({
      colorScheme: item.locale === 'es' ? 'dark' : 'light',
    });
    await page.goto(`/${item.locale}/apps/receta-a-medida/`);
    await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
    await page.locator('#rm-text').fill(item.ingredient);
    await page.locator('#rm-original').fill(item.original);
    await page.locator('#rm-target').fill(item.target);
    await page.getByRole('button', { name: item.viewResult }).click();

    const trigger = page.getByRole('button', {
      name: `${item.help} · ${item.name}`,
    });
    const row = trigger.locator('xpath=ancestor::li');
    await expect(row.getByText(item.instruction)).toBeVisible();
    await expect(row).not.toContainText(item.exact);
    await expect(row.locator('svg')).toHaveCount(item.locale === 'es' ? 1 : 3);
    if (item.locale === 'es') {
      await expect(row.locator('.rm-portion-level')).toHaveAttribute(
        'height',
        '27.5',
      );
    }

    await trigger.scrollIntoViewIfNeeded();
    await trigger.focus();
    const initialScroll = await page.evaluate(() => scrollY);
    if (testInfo.project.use.hasTouch) await trigger.tap();
    else await trigger.press('Enter');

    const dialog = page.getByRole('dialog', { name: item.name });
    await expect(dialog).toHaveAccessibleDescription(item.instruction);
    await expect(dialog).toHaveCSS('animation-name', 'rm-sheet-in');
    await expect(
      dialog.getByRole('button', { name: item.close }),
    ).toBeFocused();
    await expect(dialog.getByText(item.exact, { exact: false })).toBeHidden();
    await dialog.getByText(item.exactLabel, { exact: true }).click();
    await expect(
      dialog.getByText(`${item.exact} · ${item.name}`),
    ).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).include('.rm-portion-dialog').analyze())
        .violations,
    ).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(initialScroll);
    await expect(page.locator('#rm-target')).toHaveValue(item.target);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    // Reopening starts with the exact detail closed and uses instant motion.
    await trigger.click();
    await expect(dialog).toHaveCSS('animation-name', 'none');
    await expect(dialog.getByText(`${item.exact} · ${item.name}`)).toBeHidden();
    await dialog.getByRole('button', { name: item.close }).click();
    await expect(trigger).toBeFocused();

    const adjust = page.getByRole('button', {
      name: `${item.adjust} ${item.name}`,
    });
    await adjust.click();
    const available = page.getByRole('textbox', {
      name: `${item.editor} · ${item.name}`,
    });
    await expect(available).toBeFocused();
    await available.fill('1');
    await expect(trigger).toHaveCount(0);
    await available.press('Escape');
    await expect(adjust).toBeFocused();
    await expect(trigger).toBeVisible();
  });
}

const kitchenCases = {
  es: {
    recipe:
      '1/2 bote de 400 g de salsa\n1/2 sobre de levadura (16 g por sobre)\n1 huevo\n1/2 taza de harina\n1/2 cucharada de aceite\n1/2 vaso de yogur de leche\n1 manzana\n1/2 lata de tomates\n1/2 lata de caldo (320 ml por lata)\n200 ml de agua\n2–3 limones\n1/2 alga kombu\nuna pizca de sal\nalbahaca al gusto\n1,500 g de azúcar',
    names: [
      'bote de 400 g de salsa',
      'sobre de levadura',
      'huevo',
      'taza de harina',
      'cucharada de aceite',
      'vaso de yogur de leche',
      'manzana',
      'lata de tomates',
      'lata de caldo (320 ml por lata)',
    ],
    practical: ['Pesa 275 g', 'Pesa 11 g', 'Mide 220 ml'],
    unknown: 'alga kombu',
    decimal: '≈ 0,69',
    fallbacks: ['una pizca de sal', 'albahaca al gusto', '1,500 g de azúcar'],
  },
  en: {
    recipe:
      '1/2 jar of 400 g sauce\n1/2 packet of yeast (16 g per packet)\n1 egg\n1/2 cup flour\n1/2 tablespoon oil\n1/2 yogurt cup milk\n1 apple\n1/2 can of tomatoes\n1/2 can of broth (320 ml per can)\n200 ml water\n2–3 lemons\n1/2 kombu\na pinch of salt\nbasil to taste\n1,500 g sugar',
    names: [
      'jar of 400 g sauce',
      'packet of yeast',
      'egg',
      'cup flour',
      'tablespoon oil',
      'yogurt cup milk',
      'apple',
      'can of tomatoes',
      'can of broth (320 ml per can)',
    ],
    practical: ['Weigh out 275 g', 'Weigh out 11 g', 'Measure out 220 ml'],
    unknown: 'kombu',
    decimal: '≈ 0.69',
    fallbacks: ['a pinch of salt', 'basil to taste', '1,500 g sugar'],
  },
} as const;

for (const locale of ['es', 'en'] as const) {
  test(`covers the mixed kitchen list in ${locale}`, async ({ page }) => {
    const words = labels[locale];
    const item = kitchenCases[locale];
    const width = locale === 'es' ? 320 : 393;
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({
      reducedMotion: 'reduce',
      colorScheme: locale === 'es' ? 'dark' : 'light',
    });
    await page.goto(`/${locale}/apps/receta-a-medida/`);
    await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
    await page.locator('#rm-text').fill(item.recipe);
    await page.locator('#rm-original').fill('8');
    await page.locator('#rm-target').fill('11');
    await page.getByRole('button', { name: words.viewResult }).click();
    const row = (name: string) =>
      page.locator('.rm-lines > li').filter({
        has: page.getByText(name, { exact: true }),
      });
    const kinds = [
      'jar',
      'packet',
      'egg',
      'cup',
      'spoon',
      'yogurt',
      'piece',
      'can',
      'can',
    ];
    for (const [index, name] of item.names.entries()) {
      await expect(row(name).locator('.rm-portion-drawing')).toHaveAttribute(
        'data-kind',
        kinds[index],
      );
    }
    await expect(
      row(item.names[2]).getByText(words.visualMeasure.egg.one),
    ).toBeVisible();
    await expect(row(item.names[2]).locator('svg')).toHaveCount(2);
    for (const instruction of item.practical)
      await expect(page.getByText(instruction, { exact: true })).toBeVisible();
    await expect(
      row(item.names[7]).getByText(words.visualMeasure.marked),
    ).toBeVisible();
    const unknown = row(item.unknown);
    await expect(
      unknown.getByText(item.decimal, { exact: true }),
    ).toBeVisible();
    await expect(
      unknown.getByRole('button', {
        name: `${words.adjustUsing} ${item.unknown}`,
      }),
    ).toBeVisible();
    await expect(unknown.getByText('11/16')).toBeHidden();
    await unknown.getByText(words.exactLabel).click();
    await expect(unknown.getByText('11/16')).toBeVisible();
    for (const text of item.fallbacks) {
      const fallback = page.locator('.rm-lines > li').filter({ hasText: text });
      await expect(fallback).toBeVisible();
      await expect(fallback.locator('.rm-portion-drawing')).toHaveCount(0);
    }
    await expect(page.locator('.rm-lines').getByText('2¾–4⅛')).toBeVisible();
    await expect(
      page.locator('.rm-lines').getByText('275', { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect(
      (
        await new AxeBuilder({ page })
          .include('.rm-lines')
          .withRules(['label-content-name-mismatch'])
          .analyze()
      ).violations,
    ).toEqual([]);

    const focusRow = row(locale === 'es' ? item.names[1] : item.names[2]);
    const trigger = focusRow.getByRole('button', {
      name: new RegExp(words.visualMeasure.open),
    });
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByText(words.visualMeasure.exact, { exact: true }).click();
    await expect(
      dialog.getByText(locale === 'es' ? /^11\/16 ·/ : /^1⅜ ·/),
    ).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).include('.rm-portion-dialog').analyze())
        .violations,
    ).toEqual([]);
    await dialog
      .getByRole('button', { name: words.visualMeasure.close })
      .click();
    await expect(trigger).toBeFocused();

    await page.locator('#rm-target').fill('8');
    await expect(
      row(item.names[3]).getByText(locale === 'es' ? 'La mitad' : 'Half'),
    ).toBeVisible();
    await expect(row(item.names[3]).locator('.rm-portion-drawing')).toHaveCount(
      0,
    );
  });
}
