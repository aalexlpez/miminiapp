import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { sessionKey } from '../browser/session';
import { examples, labels } from '../copy';

function renderRecipe(locale: keyof typeof labels) {
  return render(
    <App locale={locale} labels={labels[locale]} sample={examples[locale]} />,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('recipe resizer interface', () => {
  it('offers visual measures for supported pieces and jars with readable portions', () => {
    renderRecipe('en');
    fireEvent.change(screen.getByLabelText('Paste your ingredients'), {
      target: {
        value:
          '1/2 jar of sauce\n1 1/2 red onions\n2–3 onions\n150 g onions\n1 onion powder\n1/100 jar of jam',
      },
    });
    fireEvent.change(screen.getByLabelText('Original servings (optional)'), {
      target: { value: '8' },
    });
    expect(
      screen.queryByRole('button', { name: /See measuring guide/ }),
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Servings I want'), {
      target: { value: '11' },
    });
    const helps = screen.getAllByRole('button', {
      name: /See measuring guide/,
    });
    expect(helps).toHaveLength(2);
    expect(helps[0]).toHaveAccessibleName('See measuring guide · jar of sauce');
    expect(helps[1]).toHaveAccessibleName('See measuring guide · red onions');
    expect(
      screen.getByText('Use 2 whole onions and the marked part of another.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('11/16')).not.toBeInTheDocument();
  });

  it('keeps focus when pasting and allows keyboard preview, cancellation and confirmation', () => {
    renderRecipe('es');
    const source = screen.getByLabelText('Pega los ingredientes');
    source.focus();
    fireEvent.change(source, {
      target: { value: '3 huevos\n200 g de harina\n1,500 g de sal' },
    });
    expect(source).toHaveFocus();
    expect(screen.getByText('Revisar separador')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /Ajustar receta usando huevos/ }),
    );
    const available = screen.getByLabelText('Tengo · huevos');
    expect(available).toHaveFocus();
    fireEvent.change(available, { target: { value: '2' } });
    expect(screen.getByText('×⅔')).toBeInTheDocument();
    fireEvent.change(available, { target: { value: '0' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escribe una cantidad positiva.',
    );
    expect(screen.getByText('×⅔')).toBeInTheDocument();
    fireEvent.keyDown(available, { key: 'Escape' });
    expect(
      screen.getByRole('button', { name: /Ajustar receta usando huevos/ }),
    ).toHaveFocus();
    expect(screen.getByText('×1')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /Ajustar receta usando huevos/ }),
    );
    fireEvent.change(screen.getByLabelText('Tengo · huevos'), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Usar cantidad' }));
    expect(screen.getByText('Según 2 huevos')).toBeInTheDocument();
    fireEvent.change(source, {
      target: { value: '4 huevos\n200 g de harina' },
    });
    expect(screen.getByText(/Se quitó la referencia/)).toBeInTheDocument();
    expect(screen.getByText('×1')).toBeInTheDocument();
  });

  it('retains the confirmed English result on invalid input and restores the example after undo', () => {
    renderRecipe('en');
    fireEvent.click(
      screen.getByRole('button', { name: 'Try the pancake recipe' }),
    );
    const target = screen.getByLabelText('Servings I want');
    fireEvent.change(target, { target: { value: '11' } });
    expect(screen.getByText('×2¾')).toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(
      within(list).getByRole('button', {
        name: 'See measuring guide · cups milk',
      }),
    ).toBeInTheDocument();
    fireEvent.change(target, { target: { value: '100' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a whole number from 1 to 99.',
    );
    expect(screen.getByText('×2¾')).toBeInTheDocument();
    fireEvent.change(target, { target: { value: '11' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByLabelText('Paste your ingredients')).toHaveValue('');
    expect(sessionStorage.getItem(sessionKey)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('×2¾')).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem(sessionKey)!)).toMatchObject({
      original: '4',
      target: '11',
      isExample: true,
    });
  });

  it('loads the neutral Spanish cup example and scales it from 8 to 13 servings', async () => {
    renderRecipe('es');
    fireEvent.click(
      screen.getByRole('button', { name: 'Probar con 2 huevos' }),
    );
    fireEvent.change(screen.getByLabelText('Porciones que quiero'), {
      target: { value: '13' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Copiar ingredientes' }),
    );
    // 13/8 = 1⅝: 2 → 3¼, 1 → 1⅝, 3 → 4⅞, ½ → 13/16.
    expect(
      await screen.findByLabelText('Ingredientes listos para copiar'),
    ).toHaveValue(
      'Ingredientes ajustados · ×1⅝ · 13 porciones\n\n' +
        '3¼ tazas de harina\n1⅝ taza de azúcar\n4⅞ huevos\n1⅝ taza de leche\n' +
        '13/16 taza de aceite\n3¼ cdtas de polvo para hornear\nuna pizca de sal',
    );
  });

  it('explains fractional eggs and packets at 13 servings and keeps the copied recipe literal', async () => {
    renderRecipe('es');
    fireEvent.change(screen.getByLabelText('Pega los ingredientes'), {
      target: {
        value:
          '1 yogur natural\n3 huevos\n1 vaso de yogur de aceite\n2 vasos de yogur de azúcar\n3 vasos de yogur de harina\n1 sobre de levadura química (16 g por sobre)\nuna pizca de sal',
      },
    });
    fireEvent.change(
      screen.getByLabelText('Porciones de la receta (opcional)'),
      { target: { value: '8' } },
    );
    const target = screen.getByLabelText('Porciones que quiero');
    fireEvent.change(target, { target: { value: '13' } });

    const eggs = screen.getByRole('button', {
      name: 'Ver guía de medida · huevos',
    });
    expect(
      within(eggs.closest('li')!).getByText('Original 3'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Usa 4 huevos enteros. Bate otro y usa la parte marcada.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Pesa 26 g')).toBeInTheDocument();
    expect(screen.getByText('(16 g por sobre)')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Copiar ingredientes' }),
    );
    expect(
      await screen.findByLabelText('Ingredientes listos para copiar'),
    ).toHaveValue(
      'Ingredientes ajustados · ×1⅝ · 13 porciones\n\n' +
        '1⅝ yogur natural\n4⅞ huevos\n1⅝ vaso de yogur de aceite\n3¼ vasos de yogur de azúcar\n' +
        '4⅞ vasos de yogur de harina\n1⅝ sobre de levadura química (16 g por sobre)\nuna pizca de sal',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Volver al resultado' }),
    );

    fireEvent.change(target, { target: { value: '16' } });
    const eggRow = screen
      .getByRole('button', { name: 'Ajustar receta usando huevos' })
      .closest('li')!;
    expect(within(eggRow).getByText('6', { exact: true })).toBeVisible();
    expect(screen.queryByText(/de otro/)).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /Ajustar receta usando huevos/ }),
    );
    fireEvent.change(screen.getByLabelText('Tengo · huevos'), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Usar cantidad' }));
    const reference = screen.getByRole('button', {
      name: /Ajustar receta usando huevos/,
    });
    const activeRow = within(reference.closest('li')!);
    expect(activeRow.getByText('2', { exact: true })).toBeVisible();
    expect(activeRow.getByText('Referencia')).toBeInTheDocument();
    expect(screen.getByText('Pesa ≈ 10,67 g')).toBeInTheDocument();
    expect(
      screen.queryByText(/huevos? enteros?|Bate un huevo/),
    ).not.toBeInTheDocument();
  });

  it('keeps both ends of a range and gives a recovery instruction for each English review reason', () => {
    renderRecipe('en');
    fireEvent.change(screen.getByLabelText('Paste your ingredients'), {
      target: {
        value:
          '2–3 eggs\n3 large eggs\n2 egg whites\n2 packets of yeast (16 g per packet)\n1 packet of vanilla\n1,500 g sugar\n2 eggs and 1 yolk\nflour 100g\na pinch of salt',
      },
    });
    fireEvent.change(screen.getByLabelText('Original servings (optional)'), {
      target: { value: '4' },
    });
    fireEvent.change(screen.getByLabelText('Servings I want'), {
      target: { value: '3' },
    });

    const range = within(screen.getByText('1½–2¼').closest('li')!);
    expect(range.getByText('Original 2–3')).toBeInTheDocument();
    expect(range.queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Use 2 whole eggs. Beat another and use the marked part.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Weigh out 24 g')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'See measuring guide · packet of vanilla',
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByText('egg whites').closest('li')!).queryByText(
        /beaten|Beat/,
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Use a number without a thousands separator (1500) or a fraction.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Put each amount and its ingredient on a separate line.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Put a valid amount at the start of the line.'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByText('a pinch of salt').closest('li')!).getByText(
        'As written',
      ),
    ).toBeInTheDocument();
  });

  it('keeps the Clipboard API and manual fallback on the same text', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    try {
      renderRecipe('es');
      fireEvent.change(screen.getByLabelText('Pega los ingredientes'), {
        target: {
          value:
            '  - 100 g harina\n3 huevos\nuna pizca de sal\n1,500 g azúcar\nPreparación:\n3 mezclar',
        },
      });
      fireEvent.change(
        screen.getByLabelText('Porciones de la receta (opcional)'),
        { target: { value: '3' } },
      );
      fireEvent.change(screen.getByLabelText('Porciones que quiero'), {
        target: { value: '1' },
      });
      fireEvent.click(
        screen.getByRole('button', { name: 'Copiar ingredientes' }),
      );

      const manual = await screen.findByLabelText<HTMLTextAreaElement>(
        'Ingredientes listos para copiar',
      );
      const expected =
        'Ingredientes ajustados · ×⅓ · 1 porción\n' +
        'Las líneas marcadas para revisar se conservaron sin ajustar.\n\n' +
        '  - ≈ 33,33 g harina\n1 huevos\nuna pizca de sal\n1,500 g azúcar';
      expect(writeText).toHaveBeenCalledExactlyOnceWith(expected);
      expect(manual).toHaveValue(expected);
      expect(manual).toHaveAttribute('readonly');
      expect(manual).toHaveFocus();
      expect([manual.selectionStart, manual.selectionEnd]).toEqual([
        0,
        expected.length,
      ]);
      expect(
        screen.queryByText('Ingredientes copiados.'),
      ).not.toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(window.navigator, 'clipboard');
    }
  });

  it('blocks copying empty, ambiguous-only, invalid and unconfirmed results', () => {
    renderRecipe('en');
    const copy = screen.getByRole('button', { name: 'Copy ingredients' });
    const source = screen.getByLabelText('Paste your ingredients');
    expect(copy).toBeDisabled();
    fireEvent.change(source, { target: { value: '1,500 g sugar' } });
    expect(copy).toBeDisabled();
    fireEvent.change(source, { target: { value: '3 eggs' } });
    expect(copy).toBeEnabled();
    fireEvent.click(
      screen.getByRole('button', { name: /Adjust recipe using eggs/ }),
    );
    const available = screen.getByLabelText('I have · eggs');
    expect(copy).toBeDisabled();
    fireEvent.change(available, { target: { value: '2' } });
    expect(copy).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(copy).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Original servings (optional)'), {
      target: { value: '100' },
    });
    expect(screen.getByText('×1')).toBeInTheDocument();
    expect(copy).toBeDisabled();
  });

  it('restores only the confirmed adjustment and clears only its own key', () => {
    const es = renderRecipe('es');
    sessionStorage.setItem('miminiapp.plan-b.v1', 'another tool');
    const text = '3 huevos\n200 g harina';
    fireEvent.change(screen.getByLabelText('Pega los ingredientes'), {
      target: { value: text },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Ajustar receta usando huevos/ }),
    );
    fireEvent.change(screen.getByLabelText('Tengo · huevos'), {
      target: { value: '1/7' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Usar cantidad' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Ajustar receta usando huevos' }),
    );
    fireEvent.change(screen.getByLabelText('Tengo · huevos'), {
      target: { value: '2' },
    });
    expect(screen.getByText('×⅔')).toBeInTheDocument();
    es.unmount();

    const en = renderRecipe('en');
    expect(screen.getByLabelText('Paste your ingredients')).toHaveValue(text);
    expect(screen.getByText('×1/21')).toBeInTheDocument();
    expect(screen.queryByLabelText('I have · huevos')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(sessionStorage.getItem(sessionKey)).toBeNull();
    expect(sessionStorage.getItem('miminiapp.plan-b.v1')).toBe('another tool');
    en.unmount();
    renderRecipe('en');
    expect(screen.getByLabelText('Paste your ingredients')).toHaveValue('');
    expect(
      screen.queryByRole('button', { name: 'Undo' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    '{unclosed',
    JSON.stringify({
      text: '4000'.repeat(1001),
      original: '4',
      target: '2',
      reference: null,
      isExample: false,
    }),
    JSON.stringify({
      text: '3 eggs\n3 eggs',
      original: '4',
      target: '2',
      reference: { raw: '3 eggs', available: '2' },
      isExample: false,
    }),
    JSON.stringify({
      text: '3 eggs',
      original: '4',
      target: '2',
      reference: { raw: '3 eggs', available: '3/0' },
      isExample: false,
    }),
  ])('recovers an empty form from an invalid stored recipe', (raw) => {
    sessionStorage.setItem(sessionKey, raw);
    renderRecipe('en');
    expect(screen.getByLabelText('Paste your ingredients')).toHaveValue('');
    expect(
      screen.getByText(/saved recipe could not be restored/),
    ).toBeInTheDocument();
    expect(sessionStorage.getItem(sessionKey)).toBeNull();
  });

  it('continues editing in memory after a blocked storage read and write', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access blocked', 'SecurityError');
    });
    renderRecipe('en');
    expect(
      screen.getByText(/browser cannot save this recipe/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Try the pancake recipe' }),
    );
    expect(screen.getByText('×1')).toBeInTheDocument();
    expect(
      screen.getByText(/browser cannot save this recipe/),
    ).toBeInTheDocument();
  });

  it('warns when a reset cannot remove the saved recipe and can still undo', () => {
    renderRecipe('en');
    fireEvent.click(
      screen.getByRole('button', { name: 'Try the pancake recipe' }),
    );
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Access blocked', 'SecurityError');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByLabelText('Paste your ingredients')).toHaveValue('');
    expect(
      screen.getByText(/browser could not clear the saved recipe/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('×1')).toBeInTheDocument();
    expect(
      screen.queryByText(/browser could not clear the saved recipe/),
    ).not.toBeInTheDocument();
  });

  it('copies numbered ingredient lines scaled (plan RM-03)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    try {
      renderRecipe('es');
      fireEvent.change(screen.getByLabelText('Pega los ingredientes'), {
        target: {
          value:
            '1. 2 tazas de harina\n2. 3 huevos\n3) 100 g de azúcar\nPara la masa: 200 g de harina',
        },
      });
      fireEvent.change(
        screen.getByLabelText('Porciones de la receta (opcional)'),
        { target: { value: '4' } },
      );
      fireEvent.change(screen.getByLabelText('Porciones que quiero'), {
        target: { value: '8' },
      });
      fireEvent.click(
        screen.getByRole('button', { name: 'Copiar ingredientes' }),
      );
      await screen.findByText('Ingredientes copiados.');
      // Before amendment v05: "1. 2 tazas de harina", unscaled, no warning.
      expect(writeText).toHaveBeenCalledExactlyOnceWith(
        'Ingredientes ajustados · ×2 · 8 porciones\n' +
          'Las líneas marcadas para revisar se conservaron sin ajustar.\n\n' +
          '1. 4 tazas de harina\n2. 6 huevos\n3) 200 g de azúcar\n' +
          'Para la masa: 200 g de harina',
      );
    } finally {
      Reflect.deleteProperty(window.navigator, 'clipboard');
    }
  });

  it('offers to undo when the example replaces a recipe (plan RM-03)', () => {
    renderRecipe('es');
    const source = screen.getByLabelText('Pega los ingredientes');
    fireEvent.change(source, {
      target: { value: '500 g de lentejas\n2 zanahorias' },
    });
    fireEvent.change(
      screen.getByLabelText('Porciones de la receta (opcional)'),
      { target: { value: '6' } },
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Probar con 2 huevos' }),
    );
    expect(source).toHaveValue(examples.es.text);
    // Before amendment v05 there was no «Deshacer»: 0 buttons.
    const undo = screen.getByRole('button', { name: 'Deshacer' });
    expect(document.getElementById('rm-source-body')).not.toHaveClass(
      'rm-source-collapsed',
    );
    fireEvent.click(undo);
    expect(source).toHaveValue('500 g de lentejas\n2 zanahorias');
    expect(JSON.parse(sessionStorage.getItem(sessionKey)!)).toMatchObject({
      text: '500 g de lentejas\n2 zanahorias',
      original: '6',
      isExample: false,
    });

    // With nothing written, the example opens the result as before.
    fireEvent.click(screen.getByRole('button', { name: 'Empezar otra vez' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Probar con 2 huevos' }),
    );
    expect(
      screen.queryByRole('button', { name: 'Deshacer' }),
    ).not.toBeInTheDocument();
    expect(document.getElementById('rm-source-body')).toHaveClass(
      'rm-source-collapsed',
    );
  });

  it('lets the servings I want be cleared while typing (plan RM-03)', () => {
    renderRecipe('es');
    fireEvent.change(screen.getByLabelText('Pega los ingredientes'), {
      target: { value: '3 huevos' },
    });
    fireEvent.change(
      screen.getByLabelText('Porciones de la receta (opcional)'),
      { target: { value: '8' } },
    );
    const target = screen.getByLabelText('Porciones que quiero');
    expect(target).toHaveValue('8');
    fireEvent.change(target, { target: { value: '12' } });
    expect(screen.getByText('×1½')).toBeInTheDocument();
    target.focus();
    fireEvent.change(target, { target: { value: '' } });
    // Before amendment v05 the field showed "8" again at once.
    expect(target).toHaveValue('');
    expect(screen.getByText('×1½')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.change(target, { target: { value: '4' } });
    expect(target).toHaveValue('4');
    expect(screen.getByText('×½')).toBeInTheDocument();
    fireEvent.change(target, { target: { value: '' } });
    fireEvent.blur(target);
    expect(target).toHaveValue('4');
  });

  it('ignores spaces around the servings (plan RM-03)', () => {
    renderRecipe('es');
    fireEvent.change(screen.getByLabelText('Pega los ingredientes'), {
      target: { value: '3 huevos' },
    });
    const original = screen.getByLabelText('Porciones de la receta (opcional)');
    fireEvent.change(original, { target: { value: '8 ' } });
    // Before amendment v05: «Escribe un número entero del 1 al 99.»
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(original).toHaveValue('8');
    fireEvent.change(screen.getByLabelText('Porciones que quiero'), {
      target: { value: ' 12' },
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('×1½')).toBeInTheDocument();
  });
});
