import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import { labels } from '../i18n/es';
import { fill } from '../summary';

// Spec v04: «Deshacer» closes on any other change, waits while the keyboard
// or the mouse is on it, and two quick removals remove both (plan SP-03).

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
}

const stage = (page: Page) => page.locator('.sp-panel:not(.sp-leaving)');
const headline = (page: Page) => stage(page).locator('[data-step-title]');
const undoButton = (page: Page) =>
  page.locator('.sp-toast').getByRole('button', { name: labels.undo });
const removeButton = (page: Page, name: string) =>
  stage(page).getByRole('button', { name: fill(labels.remove, { name }) });
const optionsLeft = (page: Page) =>
  stage(page)
    .locator('[data-item] .sp-remove')
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('aria-label')),
    );
const focusedElement = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    if (!active || active === document.body) return 'BODY';
    return active.hasAttribute('data-step-title')
      ? 'step title'
      : (active.getAttribute('aria-label') ?? active.textContent?.trim());
  });

async function goToStep(page: Page, n: number) {
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: `${n + 1}. ${labels.steps[n]}` })
    .click();
  await expect(headline(page)).toBeFocused();
  await expect(page.locator('.sp-panel.sp-leaving')).toHaveCount(0);
}

test('a later change closes «Deshacer», so undoing never takes it back', async ({
  page,
}) => {
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await goToStep(page, 1);
  const barrio = stage(page).getByRole('radiogroup', {
    name: fill(labels.weightQuestion, { name: 'Barrio' }),
  });
  await expect(barrio).toHaveAttribute('data-value', '4');

  await removeButton(page, 'Luz').click();
  await expect(undoButton(page)).toBeVisible();
  await barrio.getByRole('radio', { name: labels.weights[4] }).check();
  await expect(barrio).toHaveAttribute('data-value', '5');

  // Before v04 the note stayed: undoing brought Luz back and Barrio to 4.
  // The wait stays well under the 6 s the note lasts on its own.
  await expect(undoButton(page)).toHaveCount(0, { timeout: 1000 });
  await expect(barrio).toHaveAttribute('data-value', '5');
  await expect(removeButton(page, 'Luz')).toHaveCount(0);

  // A removal after another one offers to undo only the last.
  await removeButton(page, 'Barrio').click();
  await expect(page.locator('.sp-toast')).toContainText(
    fill(labels.removed, { name: 'Barrio' }),
  );
  await undoButton(page).click();
  await expect(barrio).toHaveAttribute('data-value', '5');
  await expect(removeButton(page, 'Luz')).toHaveCount(0);
});

test('two removals in quick succession remove both', async ({ page }) => {
  await open(page, '/es/apps/sopesa/?ejemplo=laptop');
  await goToStep(page, 0);
  expect(await optionsLeft(page)).toEqual([
    'Quitar Laptop A',
    'Quitar Laptop B',
    'Quitar Laptop C',
  ]);

  // Both clicks land inside the 120 ms exit of the first removal.
  await page.evaluate(() => {
    const remove = (name: string) =>
      document
        .querySelector<HTMLButtonElement>(
          `.sp-panel:not(.sp-leaving) [aria-label="Quitar ${name}"]`,
        )
        ?.click();
    remove('Laptop A');
    remove('Laptop B');
  });
  await expect(page.locator('.sp-toast')).toContainText(
    fill(labels.removed, { name: 'Laptop B' }),
  );
  // Before v04, Laptop A came back: ["Quitar Laptop A", "Quitar Laptop C"].
  await expect.poll(() => optionsLeft(page)).toEqual(['Quitar Laptop C']);

  await undoButton(page).click();
  await expect
    .poll(() => optionsLeft(page))
    .toEqual(['Quitar Laptop B', 'Quitar Laptop C']);
});

test.describe('the countdown', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await open(page, '/es/apps/sopesa/?ejemplo=laptop');
    await goToStep(page, 0);
  });

  test('waits while the keyboard is on «Deshacer» and goes on with the time left', async ({
    page,
  }) => {
    await removeButton(page, 'Laptop C').focus();
    await page.keyboard.press('Enter');
    await expect(removeButton(page, 'Laptop B')).toBeFocused();
    await page.clock.runFor(3000);

    await undoButton(page).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(undoButton(page)).toBeFocused();
    expect(
      await undoButton(page).evaluate((node) => node.matches(':focus-visible')),
    ).toBe(true);
    // Before v04 it went after 6 s anyway, and the focus fell to the page.
    await page.clock.runFor(10_000);
    await expect(undoButton(page)).toBeVisible();
    await expect(undoButton(page)).toBeFocused();

    // Leaving it, the three seconds that were left run out.
    await page.keyboard.press('Shift+Tab');
    await expect(undoButton(page)).not.toBeFocused();
    await page.clock.runFor(2500);
    await expect(undoButton(page)).toBeVisible();
    await page.clock.runFor(1000);
    await expect(undoButton(page)).toHaveCount(0);
  });

  test('waits while the mouse is over the note', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A phone has no pointer that hovers.');
    await removeButton(page, 'Laptop C').click();
    await expect(undoButton(page)).toBeVisible();
    await page.locator('.sp-toast').hover();
    await page.clock.runFor(10_000);
    await expect(undoButton(page)).toBeVisible();

    await headline(page).hover();
    await page.clock.runFor(6000);
    await expect(undoButton(page)).toHaveCount(0);
  });

  test('moves the focus to the step title when it goes with the focus in it', async ({
    page,
  }) => {
    await removeButton(page, 'Laptop C').click();
    // Focus that came from a script, not the keyboard, does not hold it.
    await undoButton(page).evaluate((node) => (node as HTMLElement).focus());
    expect(
      await undoButton(page).evaluate((node) => node.matches(':focus-visible')),
    ).toBe(false);
    await page.clock.runFor(6000);
    await expect(undoButton(page)).toHaveCount(0);
    // Before v04 the focus fell to the page: "BODY".
    expect(await focusedElement(page)).toBe('step title');
  });
});
