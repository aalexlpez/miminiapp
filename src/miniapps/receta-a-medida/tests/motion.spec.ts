import { expect, test } from '../../../../tests/e2e/fixtures';

for (const motion of ['no-preference', 'reduce'] as const) {
  test(`explains kitchen fractions and guides editor changes with ${motion}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 850 });
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto('/es/apps/receta-a-medida/');
    await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();

    const source = page.getByLabel('Pega los ingredientes');
    await source.fill(
      '½ bote de tomate frito\n2 kilo de muslos\n1½ cebolla\n2 tazas de arroz',
    );
    await page.locator('#rm-original').fill('4');
    await page.getByRole('button', { name: 'Ver ajuste' }).click();
    await expect(source).toBeHidden();
    await expect(page.locator('.rm-summary')).toHaveCSS(
      'animation-name',
      motion === 'reduce' ? 'none' : 'rm-editor-panel-in',
    );
    const edit = page.getByRole('button', { name: 'Editar ingredientes' });
    await expect(edit).toHaveCSS(
      'animation-name',
      motion === 'reduce' ? 'none' : 'rm-editor-control-in',
    );

    await page.locator('#rm-target').fill('7');
    const onionMeasure = page.getByRole('button', {
      name: 'Ver guía de medida · cebolla',
    });
    await expect(onionMeasure).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: 'Ver guía de medida · bote de tomate frito',
      }),
    ).toBeVisible();
    await expect(page.getByText('3 y medio', { exact: true })).toHaveCount(2);
    const adjustOnion = page.getByRole('button', {
      name: 'Ajustar receta usando cebolla',
    });
    const adjustRice = page.getByRole('button', {
      name: 'Ajustar receta usando tazas de arroz',
    });
    await expect(adjustOnion).toHaveText('Ajustar');
    await expect(adjustRice).toHaveText('Ajustar');
    await expect(onionMeasure).toHaveText('Ver guía');
    const onion = (await adjustOnion.boundingBox())!;
    const rice = (await adjustRice.boundingBox())!;
    expect(onion.x + onion.width).toBeCloseTo(rice.x + rice.width);
    for (const control of [onion, (await onionMeasure.boundingBox())!]) {
      expect(control.height).toBeGreaterThanOrEqual(48);
      expect(control.width).toBeGreaterThanOrEqual(48);
    }

    await edit.click();
    await expect(source).toBeFocused();
    await expect(page.locator('#rm-source-body')).toHaveCSS(
      'animation-name',
      motion === 'reduce' ? 'none' : 'rm-editor-panel-in',
    );
    await page.getByRole('button', { name: 'Empezar otra vez' }).click();
    await expect(source).toHaveValue('');
    await expect(source).toBeFocused();
    const undo = page.getByRole('button', { name: 'Deshacer' });
    await expect(undo).toHaveCSS(
      'animation-name',
      motion === 'reduce' ? 'none' : 'rm-editor-control-in',
    );
    await undo.click();
    await expect(onionMeasure).toBeVisible();
    await expect(source).toBeFocused();
  });
}

test('keeps the touch target still and marks only confirmed measures', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 850 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/es/apps/receta-a-medida/');
  await expect(page.locator('.rm-workspace[data-ready]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: 'Probar con 2 huevos' }).click();

  const eggs = page.getByRole('button', {
    name: /Ajustar receta usando huevos/,
  });
  const label = eggs.getByText('Ajustar', { exact: true });
  if (
    await page.evaluate(
      () => matchMedia('(hover: hover) and (pointer: fine)').matches,
    )
  ) {
    const background = await eggs.evaluate(
      (button) => getComputedStyle(button).backgroundColor,
    );
    await eggs.hover();
    await expect(eggs).not.toHaveCSS('background-color', background);
    const box = await eggs.boundingBox();
    await page.mouse.down();
    await expect(label).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
    expect(await eggs.boundingBox()).toEqual(box);
    await page.mouse.up();
  } else {
    const box = (await eggs.boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await expect(label).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
    expect(await eggs.boundingBox()).toEqual(box);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchCancel',
      touchPoints: [],
    });
    await touch.detach();
    await expect(eggs).not.toHaveAttribute('data-pressed');
    await eggs.tap();
  }

  const ruler = page.locator('.rm-rule b');
  const point = eggs.locator('.rm-reference-point');
  const available = page.getByLabel('Tengo · huevos');
  await expect(available).toBeFocused();
  const fieldOffset = () =>
    available.evaluate((input) => input.getBoundingClientRect().top + scrollY);
  const beforePreview = await fieldOffset();
  await available.fill('1');
  await available.fill('2');
  expect(Math.abs((await fieldOffset()) - beforePreview)).toBeLessThanOrEqual(
    1,
  );
  await expect(page.locator('.rm-measure-value strong')).toHaveText('≈ 5,3');
  await expect(page.locator('.rm-measure-value strong')).toHaveCSS(
    'animation-name',
    'rm-number-in',
  );
  await expect(ruler).not.toHaveAttribute('data-pulse');
  await expect(point).toHaveCSS('visibility', 'hidden');

  await available.press('Enter');
  await expect(eggs).toBeFocused();
  await expect(point).toHaveCSS('visibility', 'visible');
  await expect(page.locator('.rm-reference-label')).toHaveText('Referencia');
  for (const marker of [ruler, point]) {
    await expect(marker).toHaveAttribute('data-pulse', '');
    expect(
      await marker.evaluate(
        (node) => getComputedStyle(node, '::after').animationDuration,
      ),
    ).toBe('0.195s');
  }

  // Restoring a confirmed value after Escape keeps the existing pulse node.
  const committedMarker = await ruler.elementHandle();
  await eggs.press('Enter');
  await available.fill('1');
  await available.press('Escape');
  await expect(eggs).toBeFocused();
  await expect(page.locator('.rm-measure-value strong')).toHaveText('≈ 5,3');
  expect(
    await ruler.evaluate(
      (node, previous) => node === previous,
      committedMarker,
    ),
  ).toBe(true);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await eggs.press('Enter');
  await available.fill('1');
  await available.press('Enter');
  await expect(page.locator('.rm-measure-value strong')).toHaveText('≈ 2,7');
  await expect(page.locator('.rm-measure-value strong')).toHaveCSS(
    'animation-name',
    'none',
  );
  await expect(eggs).toBeFocused();
  await expect(point).toHaveCSS('visibility', 'visible');
  expect(
    await ruler.evaluate(
      (node) => getComputedStyle(node, '::after').animationName,
    ),
  ).toBe('none');
});
