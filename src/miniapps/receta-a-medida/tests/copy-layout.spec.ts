import type { Locator } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';

const locales = {
  es: {
    example: 'Probar con 2 huevos',
    target: 'Porciones que quiero',
    download: 'Descargar imagen',
    copy: 'Copiar ingredientes',
    pending: 'Copiando…',
    confirmation: 'Copiado',
    copied: 'Ingredientes copiados.',
  },
  en: {
    example: 'Try the pancake recipe',
    target: 'Servings I want',
    download: 'Download image',
    copy: 'Copy ingredients',
    pending: 'Copying…',
    confirmation: 'Copied',
    copied: 'Ingredients copied.',
  },
} as const;

const viewports = [
  { width: 320, height: 720, position: 'fixed' },
  { width: 362, height: 685, position: 'fixed' },
  { width: 393, height: 850, position: 'fixed' },
  { width: 459, height: 620, position: 'static' },
];

async function geometry(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

for (const [locale, words] of Object.entries(locales)) {
  for (const { width, height, position } of viewports) {
    test(`keeps copy and ingredients in place in ${locale} at ${width}px (${position})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText() {
              const root = document.documentElement;
              root.dataset.clipboardWrites = String(
                Number(root.dataset.clipboardWrites ?? 0) + 1,
              );
              return new Promise<void>((resolve) => {
                window.addEventListener('finish-copy', () => resolve(), {
                  once: true,
                });
              });
            },
          },
        });
      });
      await page.goto(`/${locale}/apps/receta-a-medida/`);
      await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole('button', { name: words.example }).click();
      const target = page.getByLabel(words.target);
      const toolbar = page.locator('.rm-toolbar');
      await target.fill('13');
      await expect(toolbar).toHaveCSS('position', 'static');
      if (position === 'fixed') await page.locator('.rm-measure-basis').click();
      await expect(toolbar).toHaveCSS('position', position);
      const download = toolbar.getByRole('button', { name: words.download });
      await expect(download).toBeEnabled();
      await expect(toolbar.getByRole('button')).toHaveCount(1);
      const copy = page.locator('.rm-copy-button');
      const first = page.locator('.rm-lines > li').first();
      const last = await geometry(page.locator('.rm-lines > li').last());
      expect((await geometry(copy)).y).toBeGreaterThanOrEqual(
        last.y + last.height,
      );
      const status = page.locator('#rm-copy-status');
      await status.evaluate((node) => {
        let announcements = 0;
        new MutationObserver(() => {
          if (node.textContent)
            node.dataset.announcements = String(++announcements);
        }).observe(node, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      });
      const writes = page.locator('html');
      await copy.focus();
      await copy.scrollIntoViewIfNeeded();
      await expect(copy).toHaveAccessibleName(words.copy);
      if (position === 'fixed') await expect(download).toBeInViewport();

      const elements = [toolbar, target, copy, first];
      const original = await Promise.all(elements.map(geometry));
      const scroll = await page.evaluate(() => scrollY);
      const expectStable = async (state: string) => {
        const current = await Promise.all(elements.map(geometry));
        for (const [index, box] of current.entries()) {
          for (const property of ['x', 'y', 'width', 'height'] as const)
            expect(
              Math.abs(box[property] - original[index][property]),
              `${state} · element ${index} · ${property}`,
            ).toBeLessThanOrEqual(1);
        }
        expect(
          Math.abs((await page.evaluate(() => scrollY)) - scroll),
        ).toBeLessThanOrEqual(1);
        await expect(copy).toBeFocused();
      };

      for (const attempt of [1, 2]) {
        const motion = attempt === 1 ? 'no-preference' : 'reduce';
        await page.emulateMedia({ reducedMotion: motion });
        await page.keyboard.press('Enter');
        await expect(copy).toHaveAttribute('aria-disabled', 'true');
        await expect(status).toBeEmpty();
        await page.keyboard.press('Enter');
        await expect(writes).toHaveAttribute(
          'data-clipboard-writes',
          String(attempt),
        );
        await expectStable('pending');
        await expect(copy).toHaveAccessibleName(words.pending);
        await page.evaluate(() =>
          window.dispatchEvent(new Event('finish-copy')),
        );
        await expect(status).toHaveText(words.copied);
        await expect(status).toHaveAttribute(
          'data-announcements',
          String(attempt),
        );
        await expectStable('copied');
        await expect(copy).toHaveAccessibleName(words.confirmation);
        await expect(copy.locator('.rm-copy-confirmation')).toHaveCSS(
          'animation-name',
          motion === 'reduce' ? 'none' : 'rm-number-in',
        );
      }
      await expect(status).toBeEmpty();
      await expectStable('idle');
      await expect(copy).toHaveAccessibleName(words.copy);
    });
  }
}
