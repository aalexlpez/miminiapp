import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

for (const [locale, scheme] of [
  ['es', 'light'],
  ['en', 'light'],
  ['es', 'dark'],
  ['en', 'dark'],
] as const) {
  test(`has no detected WCAG 2.2 AA violations on the ${locale} home and catalogue in ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`/${locale}/`);
    // Let the rows finish their entrance before measuring contrast.
    await page.locator('#catalogo').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations,
      `Accessibility violations on /${locale}/ (${scheme})`,
    ).toEqual([]);
  });
}

const legalPaths = [
  '/es/privacidad/',
  '/es/aviso-legal/',
  '/es/creditos/',
  '/en/privacy/',
  '/en/legal-notice/',
  '/en/credits/',
];

for (const scheme of ['light', 'dark'] as const) {
  test(`has no detected WCAG 2.2 AA violations on the institutional pages in ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of legalPaths) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations,
        `Accessibility violations on ${path} (${scheme})`,
      ).toEqual([]);
    }
  });
}

test.describe('404 accessibility', () => {
  test.use({ expected404Paths: ['/es/missing-a11y-page/'] });

  test('has no detected WCAG 2.2 AA violations on the bilingual 404', async ({
    page,
  }) => {
    const response = await page.goto('/es/missing-a11y-page/');
    expect(response?.status()).toBe(404);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations, 'Accessibility violations on the 404').toEqual(
      [],
    );
  });
});
