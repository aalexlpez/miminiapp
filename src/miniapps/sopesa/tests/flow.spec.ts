import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../../../../tests/e2e/fixtures';
import * as en from '../i18n/en';
import * as es from '../i18n/es';
import { fill } from '../summary';

const locales = [
  { locale: 'es', path: '/es/apps/sopesa/', labels: es.labels },
  { locale: 'en', path: '/en/apps/sopesa/', labels: en.labels },
] as const;
const storageKey = 'miminiapp.sopesa.v1';

async function open(page: Page, path = '/es/apps/sopesa/') {
  await page.goto(path);
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
}

const stage = (page: Page) => page.locator('.sp-panel:not(.sp-leaving)');
const headline = (page: Page) => stage(page).locator('[data-step-title]');
const current = (page: Page) => page.locator('.sp-steps [aria-current="step"]');
const primary = (page: Page) => page.locator('.sp-nav .sp-primary');
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('ES full example reveals the result and the what-if turns it around', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  await expect(current(page)).toHaveAttribute('aria-label', '4. Resultado');
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  await expect(page.locator('.sp-ranking:visible').first()).toContainText(
    'Mudarme',
  );
  await expect(stage(page)).toContainText(
    'Lo que más pesa a favor: Tiempo de traslado.',
  );
  await page
    .locator('.sp-ask:visible', {
      hasText: '¿Y si Barrio te importara un poco más?',
    })
    .click();
  const sheet = page.getByRole('dialog', { name: '¿Y si…?' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('listitem').first()).toHaveAttribute(
    'aria-label',
    'Quedarme: 58 de 100',
  );
  await sheet.getByRole('button', { name: 'Aplicar' }).click();
  await expect(sheet).toBeHidden();
  await expect(headline(page)).toHaveText('Gana Quedarme.');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  expect(await overflow(page)).toBe(0);
  // Let the reveal settle before measuring contrast.
  await page.waitForTimeout(1000);
  const axe = await new AxeBuilder({ page }).include('.sp-app').analyze();
  expect(axe.violations).toEqual([]);
});

test('EN starter is rated completely with the keyboard', async ({ page }) => {
  await open(page, '/en/apps/sopesa/');
  await page
    .getByRole('button', { name: 'Which laptop should I buy?' })
    .click();
  await expect(current(page)).toHaveAttribute('aria-label', '2. Importance');
  for (const criterion of ['Price', 'Battery', 'Weight', 'Performance']) {
    await page
      .getByRole('radiogroup', {
        name: `How much does ${criterion} matter to you?`,
      })
      .getByRole('radio', { name: 'A lot' })
      .focus();
    await page.keyboard.press('Space');
  }
  await primary(page).click();
  await expect(headline(page)).toHaveText('Price');
  await stage(page)
    .getByRole('radiogroup', { name: 'Laptop A on Price' })
    .getByRole('radio', { name: 'Okay' })
    .focus();
  // Enter rates and moves on: to the next option, then the next criterion.
  for (const criterion of ['Price', 'Battery', 'Weight', 'Performance']) {
    await expect(headline(page)).toHaveText(criterion);
    for (let option = 0; option < 3; option += 1) {
      if (option === 1) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
    }
  }
  await expect(current(page)).toHaveAttribute('aria-label', '4. Result');
  await expect(headline(page)).toHaveText(/wins\.|It’s a tie\./);
  expect(await overflow(page)).toBe(0);
});

test('nothing leaves the page while deciding', async ({ page }) => {
  const requests: string[] = [];
  await open(page);
  page.on('request', (request) => requests.push(request.url()));
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '3. Califica' })
    .click();
  await stage(page)
    .getByRole('radiogroup', { name: 'Quedarme en Costo mensual' })
    .getByRole('radio', { name: 'Muy bien' })
    .check();
  await expect(page.locator('.sp-steps')).toBeVisible();
  expect(requests).toEqual([]);
  expect(page.url()).not.toContain('Mudarme');
  expect(await page.title()).toBe('Sopesa · MiMiniApp');
});

test('fits five options and eight criteria at 320 px and at 1440 × 900', async ({
  page,
}) => {
  await open(page);
  const option = page.getByPlaceholder('Escribe una opción');
  for (const name of [
    'Primera opción',
    'Segunda',
    'Tercera',
    'Cuarta',
    'Quinta',
  ])
    await option.fill(name).then(() => option.press('Enter'));
  await primary(page).click();
  const criterion = page.getByPlaceholder('Escribe algo que te importe');
  for (const name of [
    'Costo mensual total',
    'Tiempo',
    'Ubicación',
    'Espacio',
    'Tranquilidad',
    'Futuro',
    'Me emociona',
    'Un criterio con un nombre bastante largo',
  ])
    await criterion.fill(name).then(() => criterion.press('Enter'));
  await expect(
    page.getByText('Llegaste al máximo de 8 criterios.'),
  ).toBeVisible();
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 700 });
    expect(await overflow(page)).toBe(0);
  }
});

test('the step buttons stay in reach on a phone while rating', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The sticky navigation is a phone layout.');
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '3. Califica' })
    .click();
  await expect(headline(page)).toBeVisible();
  const box = await primary(page).boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(box && box.y + box.height).toBeLessThanOrEqual(height);
  await expect(page.locator('.sp-strip')).toContainText('Resultado');
});

test('reduced motion still shows the result at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.getByRole('button', { name: 'Ver un ejemplo completo' }).click();
  const bar = page.locator('.sp-ranking:visible .sp-rank-bar span').first();
  await expect(bar).toHaveCSS('animation-name', 'none');
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  await expect(page.locator('.sp-leaving')).toHaveCount(0);
});

test('example link, reload and language switch keep the same dilemma', async ({
  page,
}) => {
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await expect(page).toHaveURL(/\/es\/apps\/sopesa\/$/);
  await expect(headline(page)).toHaveText('Gana Mudarme.');
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '2. Importancia' })
    .click();
  await stage(page)
    .getByRole('radiogroup', { name: '¿Qué tanto te importa Barrio?' })
    .getByRole('radio', { name: 'Muchísimo' })
    .check();
  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '4. Resultado' })
    .click();
  await expect(headline(page)).toHaveText('Gana Quedarme.');
  await page.reload();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(headline(page)).toHaveText('Gana Quedarme.');
  await page.getByRole('link', { name: 'EN · Ver en inglés' }).click();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(headline(page)).toHaveText('Quedarme wins.');
  await page.getByRole('button', { name: 'Start over' }).click();
  expect(
    await page.evaluate(() => sessionStorage.getItem('miminiapp.sopesa.v1')),
  ).toBeNull();
});

test('copies the exact summary to the clipboard', async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(isMobile, 'Clipboard permissions are exercised on desktop.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/en/apps/sopesa/?ejemplo=mudanza');
  await page.getByRole('button', { name: 'Copy summary' }).click();
  await expect(page.getByText('Summary copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    [
      'Should I move?',
      '',
      '1. Move — 58',
      '2. Stay — 56',
      '',
      'In favor: Commute time. Against: Neighborhood.',
      'Close result.',
      '',
      'Made with Weigh It Up · MiMiniApp',
    ].join('\n'),
  );
});

test('keeps working offline after loading', async ({ page, context }) => {
  await open(page);
  await context.setOffline(true);
  await page
    .getByRole('button', { name: '¿Acepto la oferta de trabajo?' })
    .click();
  const weight = stage(page)
    .getByRole('radiogroup', { name: '¿Qué tanto te importa Sueldo?' })
    .getByRole('radio', { name: 'Mucho' });
  await weight.check();
  await expect(weight).toBeChecked();
  // The blocked button is aria-disabled on purpose: pressing it says why.
  await primary(page).click({ force: true });
  await expect(page.locator('.sp-nav-hint')).toHaveText(
    'Falta decir qué tanto te importa cada cosa.',
  );
  await context.setOffline(false);
});

test('the catalogue shows the Sopesa icon and opens the tool', async ({
  page,
}) => {
  await page.goto('/es/');
  const link = page.getByRole('link', { name: 'Sopesa' });
  await expect(link.locator('[data-icon="sopesa"] svg')).toBeVisible();
  await link.click();
  await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sopesa');
});

for (const { locale, path, labels } of locales) {
  test(`${locale}: names, limits, locked steps and undo with the keyboard`, async ({
    page,
  }) => {
    await open(page, path);
    const steps = page.locator('.sp-steps');
    const stepButton = (n: number) =>
      steps.getByRole('button', { name: `${n + 1}. ${labels.steps[n]}` });
    const option = page.getByPlaceholder(labels.optionPlaceholder);
    const alert = stage(page).getByRole('alert');

    await option.fill('Quedarme');
    await option.press('Enter');
    await expect(option).toBeFocused();
    await option.fill('  QUÉDARME ');
    await option.press('Enter');
    await expect(alert).toHaveText(labels.nameErrors.duplicate);
    await expect(option).toHaveAttribute('aria-invalid', 'true');
    await option.fill('   ');
    await option.press('Enter');
    await expect(alert).toHaveText(labels.nameErrors.empty);
    await option.fill('x'.repeat(41));
    await option.press('Enter');
    await expect(alert).toHaveText(labels.nameErrors.tooLong);
    await option.press('Escape');
    await expect(option).toHaveValue('');
    await expect(alert).toHaveCount(0);

    // One option is not enough: later steps stay locked and Next explains why.
    for (const n of [1, 2, 3]) await expect(stepButton(n)).toBeDisabled();
    // Blocked on purpose (aria-disabled): pressing it says why.
    await primary(page).click({ force: true });
    await expect(page.locator('.sp-nav-hint')).toHaveText(labels.needOptions);
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `1. ${labels.steps[0]}`,
    );

    await option.fill('Mudarme');
    await option.press('Enter');
    await expect(stepButton(1)).toBeEnabled();
    await expect(stepButton(2)).toBeDisabled();

    // Removing keeps the focus on the page; undoing brings it back.
    const removeMudarme = page.getByRole('button', {
      name: fill(labels.remove, { name: 'Mudarme' }),
    });
    await removeMudarme.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByText(fill(labels.removed, { name: 'Mudarme' })),
    ).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: fill(labels.remove, { name: 'Quedarme' }),
      }),
    ).toBeFocused();
    await expect(stepButton(1)).toBeDisabled();
    await page.getByRole('button', { name: labels.undo }).focus();
    await page.keyboard.press('Enter');
    await expect(removeMudarme).toBeFocused();

    await primary(page).click();
    await expect(headline(page)).toBeFocused();
    await expect(page.locator('.sp-app [aria-live="polite"]')).toHaveText(
      fill(labels.stepAnnounce, { n: 2, step: labels.steps[1] }),
    );
    const criterion = page.getByPlaceholder(labels.criterionPlaceholder);
    await criterion.fill('Costo');
    await criterion.press('Enter');
    const weights = stage(page).getByRole('radiogroup', {
      name: fill(labels.weightQuestion, { name: 'Costo' }),
    });
    await weights.getByRole('radio', { name: labels.weights[0] }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(
      weights.getByRole('radio', { name: labels.weights[1] }),
    ).toBeChecked();
    await primary(page).click();

    // Rating step: the result waits until every cell is filled.
    await expect(headline(page)).toHaveText('Costo');
    // Blocked on purpose (aria-disabled): pressing it says why.
    await primary(page).click({ force: true });
    await expect(page.locator('.sp-nav-hint')).toHaveText(
      fill(labels.missingOther, { n: 2 }),
    );
    await expect(stepButton(3)).toBeDisabled();

    // Going back keeps everything.
    await page.getByRole('button', { name: labels.back }).click();
    await expect(
      weights.getByRole('radio', { name: labels.weights[1] }),
    ).toBeChecked();
    await stepButton(0).click();
    await expect(
      page.getByRole('textbox', {
        name: fill(labels.nameLabel, { name: 'Mudarme' }),
      }),
    ).toHaveValue('Mudarme');
    expect(await overflow(page)).toBe(0);
  });

  test(`${locale}: unreadable saved work starts empty and says so`, async ({
    page,
  }) => {
    await open(page, path);
    await page.evaluate(
      (key) => sessionStorage.setItem(key, '{"version":1,"options":'),
      storageKey,
    );
    await page.reload();
    await expect(page.locator('.sp-app')).toHaveAttribute('data-ready', 'true');
    await expect(page.getByText(labels.storageInvalid)).toBeVisible();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `1. ${labels.steps[0]}`,
    );
    await expect(stage(page).locator('.sp-item')).toHaveCount(0);
  });

  test(`${locale}: blocked storage still decides in memory`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new DOMException('Blocked', 'SecurityError');
        },
      });
    });
    await open(page, path);
    await page.getByRole('button', { name: labels.fullExample }).click();
    await expect(page.getByText(labels.storageUnavailable)).toBeVisible();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `4. ${labels.steps[3]}`,
    );
    await expect(headline(page)).toHaveText(
      fill(labels.wins, {
        option: locale === 'es' ? 'Mudarme' : 'Move',
      }),
    );
  });

  test(`${locale}: starting over can be undone`, async ({ page }) => {
    await open(page, `${path}?ejemplo=mudanza`);
    const saved = await page.evaluate(
      (key) => sessionStorage.getItem(key),
      storageKey,
    );
    expect(saved).not.toBeNull();
    await page.getByRole('button', { name: labels.reset }).click();
    await expect(page.getByText(labels.cleared)).toBeVisible();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `1. ${labels.steps[0]}`,
    );
    expect(
      await page.evaluate((key) => sessionStorage.getItem(key), storageKey),
    ).toBeNull();
    await page.getByRole('button', { name: labels.undo }).click();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `4. ${labels.steps[3]}`,
    );
    expect(
      await page.evaluate((key) => sessionStorage.getItem(key), storageKey),
    ).toBe(saved);
  });

  test(`${locale}: example links replace work with an undo; unknown ones are ignored`, async ({
    page,
  }) => {
    await open(page, `${path}?ejemplo=nada`);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `1. ${labels.steps[0]}`,
    );
    const option = page.getByPlaceholder(labels.optionPlaceholder);
    await option.fill('Mía');
    await option.press('Enter');
    await open(page, `${path}?ejemplo=trabajo`);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByText(labels.replaced)).toBeVisible();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `2. ${labels.steps[1]}`,
    );
    await page.getByRole('button', { name: labels.undo }).click();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `1. ${labels.steps[0]}`,
    );
    await expect(
      page.getByRole('textbox', {
        name: fill(labels.nameLabel, { name: 'Mía' }),
      }),
    ).toBeVisible();
  });

  test(`${locale}: a starter is decided by touch`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Touch is exercised on the phone.');
    await open(page, path);
    const starter = locale === 'es' ? es.examples : en.examples;
    await page
      .getByRole('button', { name: starter.starters.laptop.question })
      .tap();
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `2. ${labels.steps[1]}`,
    );
    for (const name of starter.starters.laptop.criteria)
      await stage(page)
        .getByRole('radiogroup', {
          name: fill(labels.weightQuestion, { name }),
        })
        .locator('label')
        .nth(3)
        .tap();
    await primary(page).tap();
    // A tap rates and moves on: next option, next criterion, then the result.
    for (const name of starter.starters.laptop.criteria) {
      await expect(headline(page)).toHaveText(name);
      const groups = stage(page).locator('.sp-rating');
      const count = await groups.count();
      for (let index = 0; index < count; index += 1)
        await groups
          .nth(index)
          .locator('label')
          .nth((index + 2) % 5)
          .tap();
    }
    await expect(current(page)).toHaveAttribute(
      'aria-label',
      `4. ${labels.steps[3]}`,
    );
    expect(await overflow(page)).toBe(0);
  });
}

test('steps fit a 393 × 851 phone with five options and eight criteria', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 851 });
  await open(page);
  // Natural height from the step bar to the main action, sticky bars at rest.
  const span = () =>
    page.evaluate(() => {
      const top = document.querySelector<HTMLElement>('.sp-top');
      const nav = document.querySelector<HTMLElement>('.sp-nav');
      if (!top || !nav) return Infinity;
      top.style.position = nav.style.position = 'static';
      const from = top.getBoundingClientRect().top;
      const to =
        nav.querySelector('.sp-primary')?.getBoundingClientRect().bottom ??
        Infinity;
      top.style.position = nav.style.position = '';
      return to - from;
    });
  const option = page.getByPlaceholder('Escribe una opción');
  for (const name of [
    'Primera opción',
    'Segunda',
    'Tercera',
    'Cuarta',
    'Quinta',
  ])
    await option.fill(name).then(() => option.press('Enter'));
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  expect(await span()).toBeLessThanOrEqual(851);
  await primary(page).click();
  const criterion = page.getByPlaceholder('Escribe algo que te importe');
  for (const name of [
    'Costo mensual total',
    'Tiempo',
    'Ubicación',
    'Espacio',
    'Tranquilidad',
    'Futuro',
    'Me emociona',
    'Un criterio con un nombre bastante largo',
  ])
    await criterion.fill(name).then(() => criterion.press('Enter'));
  for (const group of await stage(page).locator('.sp-weight').all())
    await group.getByRole('radio', { name: 'Bastante' }).check();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  expect(await span()).toBeLessThanOrEqual(851);
  // Sample every frame of the move: the travelling panel must stay clipped.
  const widest = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let most = 0;
        const end = performance.now() + 600;
        const sample = () => {
          most = Math.max(
            most,
            document.documentElement.scrollWidth - window.innerWidth,
          );
          if (performance.now() < end) requestAnimationFrame(sample);
          else resolve(most);
        };
        requestAnimationFrame(sample);
      }),
  );
  await primary(page).click();
  expect(await widest).toBe(0);
  await expect(headline(page)).toHaveText('Costo mensual total');
  expect(await span()).toBeLessThanOrEqual(851);
  expect(await overflow(page)).toBe(0);
});

for (const { locale, path, labels } of locales)
  test(`${locale}: shares through the native menu and falls back to copying by hand`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const shared: string[] = [];
      Object.assign(window, { shared });
      Object.defineProperty(navigator, 'share', {
        value: async ({ text }: { text: string }) => {
          shared.push(text);
          // The person closes the menu the second time.
          if (shared.length > 1)
            throw new DOMException('Cancelled', 'AbortError');
        },
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('Denied')) },
      });
    });
    await open(page, `${path}?ejemplo=mudanza`);
    await expect(page.getByText(labels.shareNote)).toBeVisible();
    const share = page.getByRole('button', { name: labels.share });
    await share.click();
    await share.click();
    const shared = await page.evaluate(
      () => (window as unknown as { shared: string[] }).shared,
    );
    expect(shared).toHaveLength(2);
    expect(shared[0]).toContain(labels.summary.madeWith);
    // Cancelling is not an error.
    await expect(page.locator('.sp-error')).toHaveCount(0);

    await page.getByRole('button', { name: labels.copy }).first().click();
    await expect(page.getByText(labels.copyFailed)).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: labels.manualLabel }),
    ).toHaveValue(shared[0] ?? '');
  });

test('motion follows the contract and never restarts mid-way', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Timings are the same on both layouts.');
  // Every animation that starts, with its timing and animated properties.
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { motionLog: log });
    const seen = new WeakSet<Animation>();
    const sweep = () => {
      for (const animation of document.getAnimations()) {
        if (seen.has(animation)) continue;
        seen.add(animation);
        const effect = animation.effect as KeyframeEffect;
        const target = effect.target as HTMLElement | null;
        if (!target?.closest('.sp-app')) continue;
        const timing = effect.getComputedTiming();
        const props = new Set(
          effect
            .getKeyframes()
            .flatMap((frame) => Object.keys(frame))
            .filter(
              (key) =>
                !['offset', 'computedOffset', 'easing', 'composite'].includes(
                  key,
                ),
            ),
        );
        const name =
          (animation as CSSAnimation).animationName ??
          (animation as CSSTransition).transitionProperty ??
          'script';
        log.push(
          `${name} ${Math.round(Number(timing.duration))} ${Math.round(Number(timing.endTime))} ${[...props].join('+')}`,
        );
      }
      requestAnimationFrame(sweep);
    };
    requestAnimationFrame(sweep);
  });
  const take = async () => {
    await page.waitForTimeout(900);
    return page.evaluate(() => {
      const log = (window as unknown as { motionLog: string[] }).motionLog;
      return log.splice(0, log.length);
    });
  };
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  const reveal = await take();
  expect(reveal.some((line) => line.startsWith('sp-grow 480'))).toBe(true);
  expect(reveal.some((line) => line.startsWith('sp-from-centre 240'))).toBe(
    true,
  );
  for (const line of reveal)
    expect(Number(line.split(' ')[2]), line).toBeLessThan(800);

  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '3. Califica' })
    .click();
  const step = await take();
  expect(step).toContain('sp-out-back 160 160 transform+opacity');
  expect(step).toContain('sp-in-back 280 280 transform+opacity');

  await stage(page)
    .getByRole('button', { name: /^Siguiente: / })
    .click();
  const slide = await take();
  expect(slide).toContain('sp-slide-in-fwd 240 240 transform+opacity');
  expect(slide).toContain('sp-slide-out-fwd 160 160 transform+opacity');
  // The step entrance must not take over once the leaving copy is gone.
  expect(slide.filter((line) => line.startsWith('sp-in-'))).toEqual([]);

  await page
    .locator('.sp-steps')
    .getByRole('button', { name: '1. Opciones' })
    .click();
  await take();
  await page.getByRole('button', { name: 'Quitar Quedarme' }).click();
  const removal = await take();
  // Out in 120 ms, then the neighbour closes the gap in 200 ms.
  expect(removal).toContain('script 120 120 transform+opacity');
  expect(removal).toContain('script 200 200 transform');
  for (const line of [...step, ...slide, ...removal]) {
    const props = line.split(' ')[3] ?? '';
    if (/^(sp-|script)/.test(line))
      expect(props, line).toMatch(
        /^(transform|opacity)(\+(transform|opacity))*$/,
      );
  }
});

for (const { locale, path, labels } of locales)
  for (const colorScheme of ['light', 'dark'] as const)
    test(`${locale}/${colorScheme}: every step and the what-if pass axe`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, 'Contrast does not depend on the layout.');
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await open(page, `${path}?ejemplo=mudanza`);
      // Contrast is read at rest, never halfway through a fade.
      const settled = () =>
        page.waitForFunction(() =>
          document
            .getAnimations()
            .every(
              (animation) =>
                animation.playState !== 'running' ||
                !(
                  (animation.effect as KeyframeEffect | null)
                    ?.target as Element | null
                )?.closest('.sp-app, .sp-sheet'),
            ),
        );
      const check = async (where: string) => {
        await settled();
        const axe = await new AxeBuilder({ page }).include('.sp-app').analyze();
        expect(axe.violations, where).toEqual([]);
      };
      await check(labels.steps[3] ?? '');
      for (const step of [0, 1, 2]) {
        await page
          .locator('.sp-steps')
          .getByRole('button', { name: `${step + 1}. ${labels.steps[step]}` })
          .click();
        await expect(headline(page)).toBeFocused();
        await check(labels.steps[step] ?? '');
      }
      await page
        .locator('.sp-steps')
        .getByRole('button', { name: `4. ${labels.steps[3]}` })
        .click();
      await page.locator('.sp-ask:visible').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await settled();
      const axe = await new AxeBuilder({ page }).include('.sp-sheet').analyze();
      expect(axe.violations, labels.whatIf).toEqual([]);
    });

test('every control offers at least a 48 px touch target', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch targets are measured on the phone.');
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  const small: string[] = [];
  for (const step of ['1. Opciones', '2. Importancia', '3. Califica']) {
    await page.locator('.sp-steps').getByRole('button', { name: step }).click();
    await expect(headline(page)).toBeVisible();
    await page.waitForTimeout(400);
    small.push(
      ...(await page.evaluate(() => {
        // What a finger actually hits 24 px from the centre, invisible
        // rings included. Scale steps and dots sit side by side in one
        // group (with arrows as an equivalent), so only their height counts.
        const found: string[] = [];
        const reaches = (node: Element, x: number, y: number) => {
          const hit = document.elementFromPoint(x, y);
          const own = node.closest('label') ?? node;
          return !!hit && (own === hit || own.contains(hit));
        };
        for (const node of document.querySelectorAll<HTMLElement>(
          '.sp-app .sp-panel:not(.sp-leaving) :is(button, input), .sp-app .sp-nav button',
        )) {
          const own = node.closest('label') ?? node;
          if (
            !own.getBoundingClientRect().width ||
            getComputedStyle(node).visibility === 'hidden'
          )
            continue;
          // Away from the sticky bars, as a finger would reach it.
          own.scrollIntoView({ block: 'center', behavior: 'instant' });
          const box = own.getBoundingClientRect();
          const x = box.left + box.width / 2;
          const y = box.top + box.height / 2;
          const inRow = !!node.closest('.sp-scale, .sp-dots');
          const field = node.matches('input:not([type="radio"])');
          // Text fields keep the 44 px the ficha sets for them (G6).
          const half = field ? 21.5 : 23.5;
          const ok =
            reaches(node, x, y - half) &&
            reaches(node, x, y + half) &&
            (inRow ||
              (reaches(node, x - half, y) && reaches(node, x + half, y)));
          if (!ok)
            found.push(
              `${node.getAttribute('aria-label') ?? node.textContent ?? ''} ${node.className} ${Math.round(box.width)}×${Math.round(box.height)}`,
            );
        }
        return found;
      })),
    );
  }
  expect(small).toEqual([]);
});

test('text at 200 % still reflows without sideways scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 900 });
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  for (const step of ['1. Opciones', '2. Importancia', '3. Califica']) {
    await page.locator('.sp-steps').getByRole('button', { name: step }).click();
    await expect(headline(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(await overflow(page), step).toBe(0);
  }
});

test('the sticky bars never cover the focused control', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The bars are sticky on the phone.');
  await open(page, '/es/apps/sopesa/?ejemplo=mudanza');
  for (const step of ['2. Importancia', '3. Califica']) {
    await page.locator('.sp-steps').getByRole('button', { name: step }).click();
    await expect(headline(page)).toBeFocused();
    const covered: string[] = [];
    for (let press = 0; press < 30; press += 1) {
      await page.keyboard.press('Tab');
      const hidden = await page.evaluate(() => {
        const node = document.activeElement as HTMLElement | null;
        if (!node?.closest('.sp-main')) return '';
        const box = node.getBoundingClientRect();
        const top = document.querySelector('.sp-top')?.getBoundingClientRect();
        const nav = document.querySelector('.sp-nav')?.getBoundingClientRect();
        if (!top || !nav || node.closest('.sp-nav')) return '';
        return box.top < top.bottom - 1 || box.bottom > nav.top + 1
          ? (node.getAttribute('aria-label') ?? node.textContent ?? '')
          : '';
      });
      if (hidden) covered.push(hidden);
    }
    expect(covered, step).toEqual([]);
  }
});
