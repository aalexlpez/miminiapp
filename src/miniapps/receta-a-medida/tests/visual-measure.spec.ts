import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../../../../tests/e2e/fixtures';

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
    help: 'Ver cuánto usar',
    adjust: 'Tengo…',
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
    help: 'See how much to use',
    adjust: 'I have…',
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
      name: `${item.adjust} · ${item.name}`,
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
