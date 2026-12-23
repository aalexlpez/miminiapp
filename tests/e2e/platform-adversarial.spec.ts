import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { miniappRegistry } from '../../src/miniapps/registry';
import { getPublishedMetadata } from '../../src/lib/miniapp-registry';
import {
  institutionalPageIds,
  institutionalPath,
  locales,
  miniappPath,
} from '../../src/lib/locales';
import { getCommon } from '../../src/i18n/common';

// PL-01 · fixes from the platform adversarial round of 2026-12-23.
const published = getPublishedMetadata(miniappRegistry);
const missing = '/es/apps/no-existe/';
const legalPaths = locales.flatMap((locale) =>
  institutionalPageIds.map((id) => institutionalPath(locale, id)),
);
const toolPaths = locales.flatMap((locale) =>
  published.map((app) => miniappPath(locale, app.slug)),
);

/** Large text as a phone's text size setting gives it (PEND-013). */
async function enlargeText(page: Page, size = '200%') {
  await page.addStyleTag({
    content: `html { font-size: ${size} !important; }`,
  });
  await page.evaluate(() => document.fonts.ready);
}

async function sidewaysOverflow(page: Page, paths: readonly string[]) {
  const overflow: Record<string, number> = {};
  for (const width of [320, 393])
    for (const path of paths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await enlargeText(page);
      // Against the requested width: a phone widens its layout to the content.
      // Content cut off past the edge counts too: it is as unreadable.
      const extra = await page.evaluate((screen) => {
        const meantToHide = (element: Element) => {
          for (
            let node = element.parentElement;
            node;
            node = node.parentElement
          ) {
            const style = getComputedStyle(node);
            if (
              style.clipPath !== 'none' ||
              /auto|scroll/.test(style.overflowX)
            )
              return true;
          }
          return false;
        };
        let right = document.documentElement.scrollWidth;
        for (const element of document.querySelectorAll('body *')) {
          const box = element.getBoundingClientRect();
          if (
            box.width > 0 &&
            box.right > right &&
            element.checkVisibility() &&
            !meantToHide(element)
          )
            right = box.right;
        }
        return Math.round(right - screen);
      }, width);
      if (extra > 0) overflow[`${path} at ${width}px`] = extra;
    }
  return overflow;
}

test.describe('platform adversarial round fixes (PL-01)', () => {
  test.use({ expected404Paths: [missing] });

  // P1: the text column shrank to 0 px and the rows never appeared.
  const largeTextPhones = [
    [320, '150%'],
    [320, '200%'],
    [360, '200%'],
    [393, '200%'],
    [412, '200%'],
  ] as const;

  test('catalogue rows leave room for their text with large text', async ({
    page,
  }) => {
    for (const [width, size] of largeTextPhones) {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/es/');
      await enlargeText(page, size);
      const shares = await page
        .locator('.catalogue-card')
        .evaluateAll((cards) =>
          cards.map((card) => {
            const row = card.querySelector('.card-link')!;
            const text = card.querySelector('.card-text')!;
            return Math.round(
              (text.getBoundingClientRect().width /
                row.getBoundingClientRect().width) *
                100,
            );
          }),
        );
      expect
        .soft(
          Math.min(...shares),
          `${width}px at ${size}: share of the row left for its text (%)`,
        )
        .toBeGreaterThanOrEqual(50);
    }
  });

  test('catalogue rows appear when scrolled to with large text', async ({
    page,
  }) => {
    for (const [width, size] of largeTextPhones) {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/es/');
      await enlargeText(page, size);
      const cards = page.locator('.catalogue-card');
      for (const card of await cards.all()) await card.scrollIntoViewIfNeeded();
      await expect
        .configure({ soft: true })
        .poll(
          () =>
            cards.evaluateAll(
              (all) =>
                all.filter((card) => getComputedStyle(card).opacity !== '1')
                  .length,
            ),
          {
            message: `${width}px at ${size}: rows still hidden`,
            timeout: 5_000,
          },
        )
        .toBe(0);
    }
  });

  test('the header never stacks one target on another with large text', async ({
    page,
  }) => {
    // P2: the logo sat under «ES» and the controls over the menu links.
    for (const width of [320, 360, 393])
      for (const path of ['/es/', '/en/apps/sopesa/', '/es/privacidad/']) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await enlargeText(page);
        const problems = await page.evaluate(() => {
          const targets = [
            ...document.querySelectorAll<HTMLElement>(
              '.site-header a, .site-header button',
            ),
          ].filter(
            (target) =>
              !target.hidden &&
              !target.closest('[popover]') &&
              target.getClientRects().length > 0,
          );
          const name = (target: HTMLElement) =>
            target.textContent?.trim() ||
            target.getAttribute('aria-label') ||
            '?';
          const found: string[] = [];
          for (const target of targets) {
            const range = document.createRange();
            range.selectNodeContents(target);
            const text = range.getBoundingClientRect();
            const box = target.getBoundingClientRect();
            if (
              text.width &&
              (text.left < box.left - 1 || text.right > box.right + 1)
            )
              found.push(`«${name(target)}» spills out of its target`);
          }
          for (const [index, first] of targets.entries())
            for (const second of targets.slice(index + 1)) {
              const a = first.getBoundingClientRect();
              const b = second.getBoundingClientRect();
              const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (x > 1 && y > 1)
                found.push(
                  `«${name(first)}» × «${name(second)}» (${Math.round(x)}×${Math.round(y)} px)`,
                );
            }
          return found;
        });
        expect.soft(problems, `${path} at ${width}px`).toEqual([]);
      }
  });

  test('legal pages and the 404 reflow with large text', async ({ page }) => {
    // P3: Privacy, the legal notice and the 404 scrolled sideways.
    expect(await sidewaysOverflow(page, [...legalPaths, missing])).toEqual({});
  });

  test('every tool page reflows with large text', async ({ page }) => {
    // P4: Weigh It Up scrolled 8 px sideways at 320 px.
    expect(await sidewaysOverflow(page, toolPaths)).toEqual({});
  });

  test('the language links are read in the language of their labels', async ({
    page,
  }) => {
    // P5: «EN · Ver en inglés» was marked as English, and vice versa.
    for (const path of [
      '/es/',
      '/en/',
      '/es/apps/plan-b/',
      '/en/credits/',
      missing,
    ]) {
      await page.goto(path);
      const pageLanguage = await page.locator('html').getAttribute('lang');
      const languages = await page
        .locator('.locale-navigation a')
        .evaluateAll((links) =>
          links.map((link) => link.closest('[lang]')?.getAttribute('lang')),
        );
      expect.soft(languages, path).toEqual([pageLanguage, pageLanguage]);
    }
  });

  test('«El proyecto» leads to a few words about the project', async ({
    page,
  }) => {
    // P7: the link landed on a footer that only said «Hecho para explorar».
    const about = {
      es: 'MiMiniApp es un proyecto personal: herramientas pequeñas y gratuitas para resolver, explorar y jugar. No necesitas cuenta, y lo que escribes, eliges o subes se procesa en tu navegador y no se envía a nuestros servidores.',
      en: 'MiMiniApp is a personal project: small, free tools to solve, explore and play. You don’t need an account, and what you type, choose or upload is processed in your browser and isn’t sent to our servers.',
    } as const;
    for (const locale of locales) {
      await page.goto(miniappPath(locale, 'plan-b'));
      await page
        .locator('.primary-navigation')
        .getByRole('link', {
          name: getCommon(locale).navigation.project,
          exact: true,
        })
        .click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/#proyecto$`));
      const text = page.locator('#proyecto p');
      await expect(text).toHaveText(about[locale]);
      await expect(text).toBeInViewport();
    }
  });

  test('pages only hold their first paint for an element they have', async ({
    page,
  }) => {
    // P8: legal pages and the 404 waited for a catalogue they do not have.
    for (const path of ['/es/', toolPaths[0]!, ...legalPaths, missing]) {
      await page.goto(path);
      const absent = await page
        .locator('link[rel="expect"]')
        .evaluateAll((links) =>
          links
            .map((link) => link.getAttribute('href') ?? '')
            .filter((href) => !document.querySelector(href)),
        );
      expect.soft(absent, path).toEqual([]);
    }
  });
});
