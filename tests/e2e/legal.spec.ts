import { expect, test } from './fixtures';

// LG-01 · PROD-15, PRIV-01 and ADR-MMA-030.
const pages = [
  {
    id: 'privacy',
    es: { path: '/es/privacidad/', heading: 'Privacidad', link: 'Privacidad' },
    en: { path: '/en/privacy/', heading: 'Privacy', link: 'Privacy' },
  },
  {
    id: 'legal',
    es: {
      path: '/es/aviso-legal/',
      heading: 'Aviso legal y términos de uso',
      link: 'Aviso legal',
    },
    en: {
      path: '/en/legal-notice/',
      heading: 'Legal notice and terms of use',
      link: 'Legal notice',
    },
  },
  {
    id: 'credits',
    es: {
      path: '/es/creditos/',
      heading: 'Créditos y licencias',
      link: 'Créditos',
    },
    en: {
      path: '/en/credits/',
      heading: 'Credits and licenses',
      link: 'Credits',
    },
  },
] as const;

const storageKeys = [
  'miminiapp.appearance',
  'miminiapp.cuentas-claras.v1',
  'miminiapp.equipos-parejos.v1',
  'miminiapp.plan-b.v1',
  'miminiapp.receta-a-medida.v1',
  'miminiapp.sopesa.v1',
];

for (const page of pages)
  for (const locale of ['es', 'en'] as const) {
    const current = page[locale];
    const other = page[locale === 'es' ? 'en' : 'es'];

    test(`serves the ${page.id} page in ${locale} and switches to its equivalent`, async ({
      page: browser,
    }) => {
      const response = await browser.goto(current.path);
      expect(response?.status()).toBe(200);
      await expect(browser.locator('html')).toHaveAttribute('lang', locale);
      await expect(browser).toHaveTitle(`${current.heading} · MiMiniApp`);
      await expect(browser.locator('h1')).toHaveText(current.heading);
      await expect(browser.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        /\S/,
      );

      const footerLink = browser
        .locator('footer nav a')
        .filter({ hasText: current.link });
      await expect(footerLink).toHaveAttribute('aria-current', 'page');

      await browser
        .locator(`header a[hreflang="${locale === 'es' ? 'en' : 'es'}"]`)
        .click();
      await expect(browser).toHaveURL(new RegExp(`${other.path}$`));
      await expect(browser.locator('h1')).toHaveText(other.heading);
    });
  }

for (const locale of ['es', 'en'] as const) {
  test(`links the three ${locale} institutional pages from every page footer`, async ({
    page,
  }) => {
    for (const path of [`/${locale}/`, `/${locale}/apps/plan-b/`]) {
      await page.goto(path);
      const links = page.locator('footer nav a');
      await expect(links).toHaveCount(3);
      for (const [index, item] of pages.entries()) {
        await expect(links.nth(index)).toHaveText(item[locale].link);
        await expect(links.nth(index)).toHaveAttribute(
          'href',
          item[locale].path,
        );
      }
    }
  });
}

test('publishes the browser storage inventory and marks pending owner details', async ({
  page,
}) => {
  await page.goto('/es/privacidad/');
  const keys = page.locator('[data-storage-inventory] [data-storage-key]');
  await expect(keys).toHaveCount(storageKeys.length);
  expect(
    await keys.evaluateAll((items) =>
      items.map((item) => item.getAttribute('data-storage-key')),
    ),
  ).toEqual(storageKeys);
  await expect(page.locator('mark.legal-pending').first()).toBeVisible();
  await page.goto('/en/legal-notice/');
  await expect(
    page.locator('mark.legal-pending', { hasText: 'PENDING' }).first(),
  ).toBeVisible();
});

test('shows no banner, cookie or storage writes when reading the pages', async ({
  page,
  context,
}) => {
  for (const item of pages) await page.goto(item.es.path);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
  await expect(page.locator('dialog[open], [role="dialog"]')).toHaveCount(0);
});

test('keeps the institutional pages and footer inside narrow viewports', async ({
  page,
}) => {
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/es/privacidad/', '/en/legal-notice/', '/es/']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `${path} at ${width}px`).toBe(0);
      for (const box of await page
        .locator('footer nav a')
        .evaluateAll((links) =>
          links.map((link) => link.getBoundingClientRect()),
        )) {
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.height).toBeGreaterThanOrEqual(48);
      }
    }
  }
});
