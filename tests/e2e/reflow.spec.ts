import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

// PEND-012: the shared layout reflows with text enlarged to 200 % (WCAG 1.4.4
// and 1.4.10) without horizontal scrolling, and the wordmark keeps its size.
// Sopesa is left out: its own panel still overflows at 320 px (PEND-013).
const pages = ['/es/', '/en/', '/es/apps/plan-b/', '/en/apps/plan-b/'];

type TextSize = 'css' | 'setting';

/** 'css' is the reported reproduction; 'setting' is the browser's own
 * default font size, which also moves the rem breakpoints. */
async function enlargeText(page: Page, how: TextSize) {
  if (how === 'css') {
    await page.addStyleTag({
      content: 'html { font-size: 200% !important; }',
    });
  } else {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.setFontSizes', {
      fontSizes: { standard: 32, fixed: 26 },
    });
  }
  await page.evaluate(() => document.fonts.ready);
}

async function layout(page: Page) {
  return page.evaluate(() => {
    const box = (el: Element) => el.getBoundingClientRect();
    const overlaps = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const header = [...document.querySelectorAll('.site-header > *')].map(
      (el) => ({ name: el.className, rect: box(el) }),
    );
    const headerOverlaps = header.flatMap((a, i) =>
      header
        .slice(i + 1)
        .filter((b) => overlaps(a.rect, b.rect))
        .map((b) => `${a.name} × ${b.name}`),
    );
    const rowOverlaps = [...document.querySelectorAll('.card-link')]
      .filter((row) =>
        overlaps(
          box(row.querySelector('.card-text')!),
          box(row.querySelector('.card-arrow')!),
        ),
      )
      .map((row) => row.getAttribute('href'));
    const mark = box(document.querySelector('.site-header .brand-wordmark')!);
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      headerOverlaps,
      rowOverlaps,
      mark: { left: mark.left, right: mark.right, width: mark.width },
    };
  });
}

for (const how of ['css', 'setting'] as const) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`reflows the shared layout at 200 % text (${how}, ${colorScheme})`, async ({
      page,
    }) => {
      // Rows enter without motion, so their boxes are final when measured.
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      for (const width of [320, 393]) {
        await page.setViewportSize({ width, height: 800 });
        for (const path of pages) {
          await page.goto(path);
          await enlargeText(page, how);
          const result = await layout(page);
          const where = `${path} at ${width} px`;
          expect(result.overflow, where).toBeLessThanOrEqual(0);
          expect(result.headerOverlaps, where).toEqual([]);
          expect(result.rowOverlaps, where).toEqual([]);
          // A logo, not text: its approved size, whole and on screen. The
          // narrow-phone breakpoint (21.875rem) moves with the browser setting.
          const narrow = how === 'css' ? width <= 350 : width <= 700;
          expect(result.mark.width, where).toBeCloseTo(narrow ? 142 : 180, 0);
          expect(result.mark.left, where).toBeGreaterThanOrEqual(0);
          expect(result.mark.right, where).toBeLessThanOrEqual(width);
        }
      }
    });
  }
}

test.describe('404 page', () => {
  test.use({ expected404Paths: ['/es/missing-reflow-page/'] });
  test('reflows at 200 % text', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/es/missing-reflow-page/');
    await enlargeText(page, 'css');
    const result = await layout(page);
    expect(result.overflow).toBeLessThanOrEqual(0);
    expect(result.headerOverlaps).toEqual([]);
  });
});

test('keeps the two-row header at normal text size', async ({ page }) => {
  for (const width of [320, 393]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/es/');
    const rows = await page.evaluate(() => {
      const top = (s: string) =>
        Math.round(document.querySelector(s)!.getBoundingClientRect().top);
      return {
        display: getComputedStyle(document.querySelector('.site-header')!)
          .display,
        brand: top('.brand'),
        locale: top('.locale-navigation'),
        nav: top('.primary-navigation'),
      };
    });
    expect(rows.display).toBe('grid');
    expect(rows.locale).toBe(rows.brand);
    expect(rows.nav).toBeGreaterThan(rows.brand);
  }
});
