import { expect, test } from './fixtures';
import { miniappRegistry } from '../../src/miniapps/registry';
import { getPublishedMetadata } from '../../src/lib/miniapp-registry';
import { miniappPath } from '../../src/lib/locales';
import { getCommon } from '../../src/i18n/common';
import { newestApp } from '../../src/lib/catalogue-news';

const published = getPublishedMetadata(miniappRegistry);

const homes = [
  {
    locale: 'es',
    otherLocale: 'en',
    heading: 'Ideas que se vuelven herramientas.',
    catalogue: 'El catálogo',
    cta: 'Ver el catálogo',
  },
  {
    locale: 'en',
    otherLocale: 'es',
    heading: 'Ideas become little tools.',
    catalogue: 'The catalogue',
    cta: 'Explore the catalogue',
  },
] as const;

for (const home of homes) {
  test(`lists every app as a readable row in ${home.locale}`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(`/${home.locale}/`);
    const copy = getCommon(home.locale).catalogue;
    for (const app of published) {
      const card = page.locator('.catalogue-card').filter({
        has: page.getByRole('heading', {
          name: app.copy[home.locale].title,
          exact: true,
        }),
      });
      const link = card.getByRole('link');
      await card.scrollIntoViewIfNeeded();
      // The whole row is one link; its name is its visible text (WCAG 2.5.3).
      const words = [
        app.copy[home.locale].title,
        copy.categories[app.category],
        app.copy[home.locale].description,
      ].map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      await expect(link).toHaveAccessibleName(
        // The newest app's row starts with its «new» badge.
        new RegExp(`^(?:${copy.new}\\s+)?${words.join('\\s+')}$`),
      );
      await expect(card.getByRole('button')).toHaveCount(0);
      await expect(
        card.getByRole('tooltip', { includeHidden: true }),
      ).toHaveCount(0);
      await expect(card.locator('.card-category')).toHaveText(
        copy.categories[app.category],
      );
      await expect(card.locator('p')).toBeVisible();
      await expect(card.locator('.app-icon-placeholder')).toHaveCount(0);
      // Line art is inlined so its parts can move; raster art stays an image.
      const art = card.locator('.app-icon-art');
      if (app.icon?.endsWith('.svg')) {
        await expect(art.locator('svg')).toBeVisible();
        await expect(art.locator('svg')).toHaveAttribute('aria-hidden', 'true');
      } else {
        const logo = art.locator('img');
        await expect(logo).toHaveAttribute('src', app.icon!);
        expect(
          await logo.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        ).toBe(true);
      }
      const bounds = await link.boundingBox();
      expect(bounds?.height).toBeGreaterThanOrEqual(48);
      expect(bounds?.width).toBeGreaterThanOrEqual(isMobile ? 300 : 400);
    }

    const rows = page.locator('.catalogue-card');
    // Layout positions, unaffected by the entrance transform; the featured
    // new app spans both columns, so measure the regular rows.
    const regular = page.locator('.catalogue-card:not([data-new-until])');
    const [first, second] = await regular.evaluateAll((cards) =>
      cards.slice(0, 2).map((card) => ({
        top: (card as HTMLElement).offsetTop,
        height: (card as HTMLElement).offsetHeight,
      })),
    );
    // One column on a phone, two side by side from 48rem.
    if (second && isMobile)
      expect(second.top).toBeGreaterThanOrEqual(first.top + first.height);
    else if (second) expect(second.top).toBe(first.top);

    const link = rows.first().getByRole('link');
    const href = await link.getAttribute('href');
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test(`opens the truthful ${home.locale} home and navigates the published catalogue`, async ({
    page,
  }) => {
    const response = await page.goto(`/${home.locale}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', home.locale);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      home.heading,
    );
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(
      home.catalogue,
    );
    await expect(page.locator('.empty-catalogue')).toHaveCount(0);
    for (const app of published) {
      const card = page.locator('article').filter({
        has: page.getByRole('heading', {
          name: app.copy[home.locale].title,
          exact: true,
        }),
      });
      await expect(card).toContainText(app.copy[home.locale].description);
      await expect(
        card.locator(`a[href="${miniappPath(home.locale, app.slug)}"]`),
      ).toBeVisible();
    }
    await expect(page).toHaveTitle(/MiMiniApp/);
    expect(
      await page.locator('meta[name="description"]').getAttribute('content'),
    ).toBeTruthy();
    await expect(page.locator('a[href*="/apps/"]')).toHaveCount(
      published.length,
    );
    await expect(page.locator('article')).toHaveCount(published.length);
    await expect(page.locator('astro-island')).toHaveCount(0);

    await page.getByRole('link', { name: home.cta, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${home.locale}/#catalogo$`));
    await expect(page.locator('#catalogo')).toBeInViewport();

    const language = page.locator(`header a[hreflang="${home.otherLocale}"]`);
    await language.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/${home.otherLocale}/$`));
    await expect(page.locator('html')).toHaveAttribute(
      'lang',
      home.otherLocale,
    );
  });

  test(`supports complete keyboard navigation and visible focus in ${home.locale}`, async ({
    page,
  }) => {
    await page.goto(`/${home.locale}/`);
    await page.keyboard.press('Tab');
    const skip = page.locator('a[href="#contenido"]');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();

    // Traverse the DOM's actual focus order, including visible mobile navigation.
    await page.goto(`/${home.locale}/`);
    const links = page.locator('a:visible, button:visible:not(:disabled)');
    for (let index = 0; index < (await links.count()); index += 1) {
      await page.keyboard.press('Tab');
      const link = links.nth(index);
      await expect(link).toBeFocused();
      await expect(link).toBeVisible();
      const focus = await link.evaluate((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: Number.parseFloat(style.outlineWidth),
          height: rect.height,
          width: rect.width,
          left: rect.left,
          right: rect.right,
          viewport: document.documentElement.clientWidth,
        };
      });
      expect(focus.outlineStyle).toBe('solid');
      expect(focus.outlineWidth).toBeGreaterThanOrEqual(3);
      expect(focus.height).toBeGreaterThanOrEqual(48);
      expect(focus.width).toBeGreaterThanOrEqual(48);
      expect(focus.left).toBeGreaterThanOrEqual(0);
      expect(focus.right).toBeLessThanOrEqual(focus.viewport);
    }
  });

  test(`keeps the ${home.locale} home and an app page in view with text at 200 %`, async ({
    page,
  }) => {
    // PEND-013: header, hero and catalogue reflow instead of scrolling sideways.
    await page.goto(`/${home.locale}/`);
    const app = await page.locator('.card-link').first().getAttribute('href');
    for (const path of [`/${home.locale}/`, app ?? `/${home.locale}/`])
      for (const width of [320, 393, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.addStyleTag({
          content: 'html { font-size: 200% !important; }',
        });
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
  });

  test(`reflows the ${home.locale} design across mobile, tablet and desktop widths`, async ({
    page,
  }) => {
    for (const width of [320, 393, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`/${home.locale}/`);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(
        dimensions.scroll,
        `${width}px: horizontal overflow`,
      ).toBeLessThanOrEqual(dimensions.viewport);
      for (const selector of ['header', 'main', '#catalogo', 'footer']) {
        const region = page.locator(selector);
        await expect(region).toBeVisible();
        const bounds = await region.boundingBox();
        expect(bounds?.x).toBeGreaterThanOrEqual(0);
        expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(
          width,
        );
      }
      const navLinks = page.locator('header nav a');
      for (const link of await navLinks.all()) {
        await expect(link).toBeVisible();
        const bounds = await link.boundingBox();
        expect(bounds?.height).toBeGreaterThanOrEqual(48);
      }
    }

    // A 1280px desktop zoomed to 400% has a 320 CSS px layout viewport.
    // The 320px pass above checks reflow, while the capture report records the
    // complementary visual zoom review rather than pretending deviceScaleFactor
    // changes browser zoom.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('link', { name: home.cta, exact: true }).click();
    await expect(page.locator('#catalogo')).toBeInViewport();
  });

  test(`loads local typefaces and leaves no stored user state in ${home.locale}`, async ({
    page,
    context,
  }) => {
    await page.goto(`/${home.locale}/`);
    await page.evaluate(() => document.fonts.ready);
    const resources = await page.evaluate(() => ({
      headingFont: getComputedStyle(document.querySelector('h1')!).fontFamily,
      bodyFont: getComputedStyle(document.body).fontFamily,
      loadedFonts: [...document.fonts].map((face) => ({
        family: face.family,
        status: face.status,
      })),
      localStorage: localStorage.length,
      sessionStorage: sessionStorage.length,
    }));
    expect(resources.headingFont).toMatch(/Space Grotesk/);
    expect(resources.bodyFont).toMatch(/DM Sans/);
    expect(
      resources.loadedFonts.filter((face) => face.status === 'loaded').length,
    ).toBeGreaterThanOrEqual(2);
    expect(resources.localStorage).toBe(0);
    expect(resources.sessionStorage).toBe(0);
    expect(await context.cookies()).toEqual([]);
    await expect(page.locator('script[src]')).toHaveCount(0);
  });
}

test.describe('static default entry', () => {
  test.use({ locale: 'en-US' });

  test('serves a 200 HTML redirect and a usable link to Spanish without language detection', async ({
    page,
    request,
  }) => {
    const response = await request.get('/');
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toMatch(/http-equiv=["']refresh["']/i);
    expect(html).toMatch(/content=["']0;\s*url=\/es\/["']/i);
    expect(html).toMatch(/href=["']\/es\/["']/);
    expect(html).not.toMatch(/<script\b/i);

    await page.goto('/');
    await expect(page).toHaveURL(/\/es\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});

const missingPaths = [
  '/fr/',
  '/es/no-existe/',
  '/en/apps/no-such-tool/',
  '/es/apps/i02-fixture-draft/',
];

test.describe('real static 404 recovery', () => {
  test.use({ expected404Paths: missingPaths });

  test('returns 404 for unknown locales, pages and unpublished tools with bilingual recovery', async ({
    page,
  }) => {
    for (const path of missingPaths) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('[lang="es"]')).not.toHaveCount(0);
      await expect(page.locator('[lang="en"]')).not.toHaveCount(0);
      await expect(page.locator('main a[href="/es/"]')).toBeVisible();
      await expect(page.locator('main a[href="/en/"]')).toBeVisible();
      await expect(page.locator('astro-island')).toHaveCount(0);
    }

    await page.locator('main a[href="/en/"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test('icons breathe only while seen and stop with the pause button', async ({
  page,
}) => {
  await page.goto('/es/');
  const icons = page.locator('.catalogue-card [data-motion="app-icon"]');
  await page.locator('#catalogo').scrollIntoViewIfNeeded();
  const animated = icons.locator(
    '.icon-beam, .icon-wave, .icon-shrink, .icon-coin, .icon-deal, .icon-level, img',
  );
  await expect(animated).toHaveCount(published.length);
  // The list no longer fits on a phone: each icon breathes once it is reached.
  for (const part of await animated.all()) {
    await part.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    await expect(part).not.toHaveCSS('animation-name', 'none');
    await expect(part).toHaveCSS('animation-play-state', 'running');
  }
  const pause = page.locator('[data-motion-control]');
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  for (const part of await animated.all())
    await expect(part).toHaveCSS('animation-play-state', 'paused');
});

test('the «Nueva» sticker pops on the corner, pauses with the button and rests when asked', async ({
  page,
}) => {
  await page.goto('/es/');
  await page.locator('#catalogo').scrollIntoViewIfNeeded();
  const pill = page.locator('.new-badge-pill');
  const gloss = (property: string) =>
    pill.evaluate(
      (node, name) => getComputedStyle(node, '::after').getPropertyValue(name),
      property,
    );
  await expect(pill).toHaveCSS('animation-name', 'new-pop');
  await expect(pill).toHaveCSS('animation-play-state', 'running');
  expect(await gloss('animation-name')).toBe('new-gloss');
  expect(await gloss('animation-play-state')).toBe('running');

  // Stuck on the card's top-left corner, overhanging it.
  const card = await page.locator('[data-new-until] .card-link').boundingBox();
  const sticker = await page.locator('.new-badge').boundingBox();
  expect(sticker!.y).toBeLessThan(card!.y);
  expect(sticker!.x).toBeLessThan(card!.x);
  expect(sticker!.x + sticker!.width).toBeGreaterThan(card!.x);
  expect(sticker!.y + sticker!.height).toBeGreaterThan(card!.y);

  await page.locator('[data-motion-control]').click();
  await expect(pill).toHaveCSS('animation-play-state', 'paused');
  expect(await gloss('animation-play-state')).toBe('paused');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.locator('#catalogo').scrollIntoViewIfNeeded();
  await expect(pill).toHaveCSS('animation-name', 'none');
  // Still tilted, so it still reads as a sticker.
  expect(
    await pill.evaluate((node) => getComputedStyle(node).transform),
  ).not.toBe('none');
});

test('reduced motion shows the rows at once, still and in place', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/');
  const list = page.locator('[data-catalogue-list]');
  await expect(list).not.toHaveAttribute('data-catalogue-motion', /.*/);
  const card = page.locator('.catalogue-card').first();
  await expect(card).toHaveCSS('opacity', '1');
  await expect(card).toHaveCSS('animation-name', 'none');
  await card.getByRole('link').hover();
  await expect(card.getByRole('link')).toHaveCSS('transform', 'none');
  await expect(card.locator('.app-icon')).toHaveCSS(
    'view-transition-name',
    'none',
  );
});

test('each icon shares its transition name between the row and the tool', async ({
  page,
}) => {
  for (const app of published) {
    await page.goto('/es/');
    const name = `app-icon-${app.slug}`;
    await expect(
      page
        .locator('.catalogue-card .app-icon')
        .filter({ has: page.locator(`[data-icon="${app.slug}"]`) }),
    ).toHaveCSS('view-transition-name', name);
    await page.goto(miniappPath('es', app.slug));
    await expect(page.locator('h1 .app-icon')).toHaveCSS(
      'view-transition-name',
      name,
    );
  }
});

for (const locale of ['es', 'en'] as const) {
  test(`the newest app leads the ${locale} catalogue while new, then the badge expires`, async ({
    page,
  }) => {
    const newApp = newestApp(published);
    await page.goto(`/${locale}/`);
    const marked = page.locator('[data-new-until]');
    if (!newApp) {
      await expect(marked).toHaveCount(0);
      return;
    }
    const app = published.find((entry) => entry.slug === newApp.slug)!;
    const first = page.locator('.catalogue-card').first();
    await expect(first).toHaveAttribute('data-new-until', newApp.until);
    await expect(first.getByRole('heading')).toHaveText(app.copy[locale].title);
    await expect(first.locator('.new-badge')).toHaveText(
      getCommon(locale).catalogue.new,
    );
    await expect(page.locator('.new-badge:visible')).toHaveCount(1);
    const width = await first.evaluate(
      (card) => card.getBoundingClientRect().width,
    );
    const list = await page
      .locator('[data-catalogue-list]')
      .evaluate((grid) => grid.getBoundingClientRect().width);
    expect(width).toBeCloseTo(list, 0);

    // The browser re-checks the date: no deploy needed for it to expire.
    await page.clock.setFixedTime(new Date(`${newApp.until}T00:00:00Z`));
    await page.reload();
    await expect(marked).toHaveCount(0);
    await expect(page.locator('.new-badge:visible')).toHaveCount(0);
  });
}
