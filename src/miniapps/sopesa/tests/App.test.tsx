import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as en from '../i18n/en';
import * as es from '../i18n/es';

const dictionaries = { es, en } as const;

function renderSopesa(locale: 'es' | 'en' = 'es') {
  const { labels, examples } = dictionaries[locale];
  return render(<App locale={locale} labels={labels} examples={examples} />);
}

function pick(group: string, option: string) {
  fireEvent.click(
    within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', {
      name: option,
    }),
  );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const side = () => screen.getByRole('complementary');
const currentStep = () =>
  document
    .querySelector('.sp-steps [aria-current="step"]')
    ?.getAttribute('aria-label');

// Steps swap at once with reduced motion, so only one copy is in the page.
beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query.includes('reduce'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('Sopesa guided steps', () => {
  it('starts on Options and walks forward only when each step is ready', () => {
    renderSopesa();
    expect(currentStep()).toBe('1. Opciones');
    expect(screen.getByPlaceholderText('¿Qué estás decidiendo?')).toHaveValue(
      '',
    );
    expect(button('3. Califica')).toBeDisabled();
    fireEvent.click(button('Siguiente'));
    expect(
      screen.getByText('Escribe al menos dos opciones para comparar.', {
        selector: '.sp-nav-hint',
      }),
    ).toBeVisible();
    expect(currentStep()).toBe('1. Opciones');

    const option = screen.getByPlaceholderText('Escribe una opción');
    for (const name of ['A', 'B']) {
      fireEvent.change(option, { target: { value: name } });
      fireEvent.submit(option);
    }
    fireEvent.click(button('Siguiente'));
    expect(currentStep()).toBe('2. Importancia');
    expect(
      screen.getByRole('heading', { name: '¿Qué te importa?' }),
    ).toHaveFocus();
    expect(screen.getByText('Paso 2 de 4: Importancia')).toHaveAttribute(
      'aria-live',
      'polite',
    );

    const criterion = screen.getByPlaceholderText(
      'Escribe algo que te importe',
    );
    fireEvent.change(criterion, { target: { value: 'X' } });
    fireEvent.submit(criterion);
    fireEvent.click(button('Siguiente'));
    expect(
      screen.getByText('Falta decir qué tanto te importa cada cosa.'),
    ).toBeVisible();
    pick('¿Qué tanto te importa X?', 'Algo');
    fireEvent.click(button('Siguiente'));
    expect(currentStep()).toBe('3. Califica');
    expect(screen.getByRole('heading', { name: 'X' })).toHaveFocus();
    expect(button('Ver resultado')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('Atrás'));
    expect(currentStep()).toBe('2. Importancia');
  });

  it('opens a starter on Importance with nothing rated', () => {
    renderSopesa();
    fireEvent.click(button('¿Me mudo o no?'));
    expect(currentStep()).toBe('2. Importancia');
    expect(
      screen.getByRole('radiogroup', { name: '¿Qué tanto te importa Barrio?' }),
    ).toBeVisible();
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    fireEvent.click(button('1. Opciones'));
    expect(screen.getByPlaceholderText('¿Qué estás decidiendo?')).toHaveValue(
      '¿Me mudo o no?',
    );
    expect(
      screen.queryByRole('button', { name: 'Ver un ejemplo completo' }),
    ).toBeNull();
  });

  it('rates one criterion at a time and moves on by itself', () => {
    vi.useFakeTimers();
    renderSopesa();
    fireEvent.click(button('¿Me mudo o no?'));
    for (const name of ['Costo mensual', 'Tiempo de traslado', 'Espacio'])
      pick(`¿Qué tanto te importa ${name}?`, 'Mucho');
    pick('¿Qué tanto te importa Barrio?', 'Algo');
    fireEvent.click(button('Siguiente'));
    expect(
      screen.getByRole('heading', { name: 'Costo mensual' }),
    ).toBeVisible();
    expect(screen.getByText('1 de 4')).toBeVisible();

    // A tap moves the focus to the next option still to rate.
    const first = screen.getByRole('radiogroup', {
      name: 'Quedarme en Costo mensual',
    });
    fireEvent.pointerDown(first);
    fireEvent.click(within(first).getByRole('radio', { name: 'Bien' }));
    expect(
      within(
        screen.getByRole('radiogroup', { name: 'Mudarme en Costo mensual' }),
      ).getAllByRole('radio')[0],
    ).toHaveFocus();
    pick('Mudarme en Costo mensual', 'Mal');
    act(() => vi.advanceTimersByTime(400));
    expect(
      screen.getByRole('heading', { name: 'Tiempo de traslado' }),
    ).toBeVisible();
    expect(
      within(side()).getByRole('heading', { name: 'Hasta ahora' }),
    ).toBeVisible();

    // Correcting an earlier rating does not move on.
    fireEvent.click(button('Anterior: Costo mensual'));
    pick('Mudarme en Costo mensual', 'Regular');
    act(() => vi.advanceTimersByTime(800));
    expect(
      screen.getByRole('heading', { name: 'Costo mensual' }),
    ).toBeVisible();

    fireEvent.click(button('Ir a Barrio'));
    pick('Quedarme en Barrio', 'Muy bien');
    pick('Mudarme en Barrio', 'Mal');
    act(() => vi.advanceTimersByTime(400));
    // Wraps around to the first criterion still missing ratings.
    expect(
      screen.getByRole('heading', { name: 'Tiempo de traslado' }),
    ).toBeVisible();
    pick('Quedarme en Tiempo de traslado', 'Mal');
    pick('Mudarme en Tiempo de traslado', 'Muy bien');
    act(() => vi.advanceTimersByTime(400));
    pick('Quedarme en Espacio', 'Regular');
    pick('Mudarme en Espacio', 'Bien');
    act(() => vi.advanceTimersByTime(400));
    expect(currentStep()).toBe('4. Resultado');
    expect(
      screen.getByRole('heading', { name: /^Gana (Quedarme|Mudarme)\.$/ }),
    ).toHaveFocus();
  });

  it('keeps the focus in place when a rating changes with the arrows', () => {
    renderSopesa();
    fireEvent.click(button('¿Me mudo o no?'));
    for (const name of ['Costo mensual', 'Tiempo de traslado', 'Espacio'])
      pick(`¿Qué tanto te importa ${name}?`, 'Algo');
    pick('¿Qué tanto te importa Barrio?', 'Algo');
    fireEvent.click(button('3. Califica'));
    const radio = within(
      screen.getByRole('radiogroup', { name: 'Quedarme en Costo mensual' }),
    ).getByRole('radio', { name: 'Bien' });
    radio.focus();
    fireEvent.keyDown(radio, { key: 'ArrowRight' });
    fireEvent.click(radio);
    expect(radio).toHaveFocus();
  });

  it('reveals the result and explains where it comes from', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    expect(currentStep()).toBe('4. Resultado');
    expect(
      screen.getByRole('heading', { name: 'Gana Mudarme.' }),
    ).toBeVisible();
    expect(
      within(side())
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('aria-label')),
    ).toEqual(['Mudarme: 58 de 100', 'Quedarme: 56 de 100']);
    expect(document.body).toHaveTextContent(
      'Lo que más pesa a favor: Tiempo de traslado.',
    );
    expect(document.body).toHaveTextContent(
      'Lo que más pesa en contra: Barrio.',
    );
    expect(within(side()).getByText('Ganas por poco.')).toBeVisible();
    expect(screen.getByText('Gana Mudarme. Ganas por poco.')).toHaveAttribute(
      'aria-live',
      'polite',
    );
    // A criterion in «De dónde sale» opens it for rating.
    fireEvent.click(button('Barrio. Cambiar calificaciones'));
    expect(currentStep()).toBe('3. Califica');
    expect(screen.getByRole('heading', { name: 'Barrio' })).toBeVisible();
  });

  it('previews the what-if without changing anything until applied, and undoes it', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(
      within(side()).getByRole('button', {
        name: '¿Y si Barrio te importara un poco más?',
      }),
    );
    const sheet = screen.getByRole('dialog', { name: '¿Y si…?' });
    expect(sheet).toHaveTextContent('Vista previa: Barrio pasa a “Muchísimo”.');
    expect(within(sheet).getByText('Gana Quedarme.')).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Gana Mudarme.' }),
    ).toBeVisible();
    fireEvent(sheet, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(
      within(side()).getByRole('button', {
        name: '¿Y si Barrio te importara un poco más?',
      }),
    );
    fireEvent.click(button('Aplicar'));
    expect(
      screen.getByRole('heading', { name: 'Gana Quedarme.' }),
    ).toBeVisible();
    fireEvent.click(button('2. Importancia'));
    expect(
      within(
        screen.getByRole('radiogroup', {
          name: '¿Qué tanto te importa Barrio?',
        }),
      ).getByRole('radio', { name: 'Muchísimo' }),
    ).toBeChecked();
    fireEvent.click(button('Deshacer'));
    expect(
      within(
        screen.getByRole('radiogroup', {
          name: '¿Qué tanto te importa Barrio?',
        }),
      ).getByRole('radio', { name: 'Mucho' }),
    ).toBeChecked();
  });

  it('goes back to the first incomplete step when an earlier one empties', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('1. Opciones'));
    fireEvent.click(button('Quitar Quedarme'));
    expect(currentStep()).toBe('1. Opciones');
    expect(button('2. Importancia')).toBeDisabled();
  });
});

describe('Sopesa lists and names', () => {
  it('rejects repeated and empty names kindly and enforces the option limit', () => {
    renderSopesa();
    const input = screen.getByPlaceholderText('Escribe una opción');
    fireEvent.change(input, { target: { value: 'Quedarme' } });
    fireEvent.submit(input);
    fireEvent.change(input, { target: { value: 'quédarme' } });
    fireEvent.submit(input);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ese nombre ya está. ¿Le pones otro?',
    );
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.submit(input);
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe un nombre.');
    for (const name of ['B', 'C', 'D', 'E']) {
      fireEvent.change(input, { target: { value: name } });
      fireEvent.submit(input);
    }
    expect(screen.queryByPlaceholderText('Escribe una opción')).toBeNull();
    expect(screen.getByText('Llegaste al máximo de 5 opciones.')).toBeVisible();
  });

  it('limits names to 40 characters and criteria to eight', () => {
    renderSopesa();
    const input = screen.getByPlaceholderText('Escribe una opción');
    fireEvent.change(input, { target: { value: 'a'.repeat(41) } });
    fireEvent.submit(input);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Usa 40 caracteres o menos.',
    );
    // Typing again clears the message.
    fireEvent.change(input, { target: { value: 'a'.repeat(40) } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.submit(input);
    fireEvent.change(input, { target: { value: 'Otra' } });
    fireEvent.submit(input);
    fireEvent.click(button('Siguiente'));
    const criterion = screen.getByPlaceholderText(
      'Escribe algo que te importe',
    );
    for (const name of ['1', '2', '3', '4', '5', '6', '7', '8']) {
      fireEvent.change(criterion, { target: { value: name } });
      fireEvent.submit(criterion);
    }
    expect(
      screen.queryByPlaceholderText('Escribe algo que te importe'),
    ).toBeNull();
    expect(
      screen.getByText('Llegaste al máximo de 8 criterios.'),
    ).toBeVisible();
    // No suggestion can go over the limit either.
    expect(screen.queryByRole('button', { name: '+ Costo' })).toBeNull();
  });

  it('moves focus to the add field after removing the last item', () => {
    renderSopesa();
    const input = screen.getByPlaceholderText('Escribe una opción');
    fireEvent.change(input, { target: { value: 'Sola' } });
    fireEvent.submit(input);
    fireEvent.click(button('Quitar Sola'));
    expect(document.activeElement).toBe(
      screen.getByPlaceholderText('Escribe una opción'),
    );
  });

  it('renames in place and keeps the old name when the new one is taken', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('2. Importancia'));
    const field = screen.getByRole('textbox', { name: 'Nombre de Luz' });
    fireEvent.change(field, { target: { value: 'barrio' } });
    fireEvent.blur(field);
    expect(screen.getByRole('alert')).toHaveTextContent('Ese nombre ya está.');
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(field).toHaveValue('Luz');
    fireEvent.change(field, { target: { value: '  Luz   natural ' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(
      screen.getByRole('textbox', { name: 'Nombre de Luz natural' }),
    ).toHaveValue('Luz natural');
  });

  it('removes with a six-second undo and offers suggestions not used yet', () => {
    vi.useFakeTimers();
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('2. Importancia'));
    expect(screen.queryByRole('button', { name: '+ Espacio' })).toBeNull();
    expect(button('+ Me emociona')).toBeVisible();
    fireEvent.click(button('Quitar Espacio'));
    expect(screen.getByText('Se quitó “Espacio”.')).toBeVisible();
    // Focus moves to a neighbour's remove button, never to the page.
    expect(document.activeElement).toHaveClass('sp-remove');
    fireEvent.click(button('Deshacer'));
    expect(
      screen.getByRole('textbox', { name: 'Nombre de Espacio' }),
    ).toBeVisible();
    expect(document.activeElement).toBe(button('Quitar Espacio'));
    fireEvent.click(button('Quitar Luz'));
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });

  it('starts over with an undo that returns to the result', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('Empezar otra vez'));
    expect(screen.getByText('Se borró todo.')).toBeVisible();
    expect(currentStep()).toBe('1. Opciones');
    expect(button('¿Qué laptop compro?')).toBeVisible();
    fireEvent.click(button('Deshacer'));
    expect(currentStep()).toBe('4. Resultado');
    expect(
      screen.getByRole('heading', { name: 'Gana Mudarme.' }),
    ).toBeVisible();
  });

  it('asks how the result feels and validates a disappointing gut feeling', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('Me decepciona'));
    expect(
      screen.getByText(
        'A veces la corazonada sabe algo que la tabla no. ¿Falta algo que te importe?',
      ),
    ).toBeVisible();
    fireEvent.click(button('+ Criterio'));
    expect(currentStep()).toBe('2. Importancia');
    expect(
      screen.getByPlaceholderText('Escribe algo que te importe'),
    ).toHaveFocus();
  });

  it('offers a tie-break and reports a tie with nothing to separate it', () => {
    vi.useFakeTimers();
    renderSopesa();
    const option = screen.getByPlaceholderText('Escribe una opción');
    for (const name of ['A', 'B']) {
      fireEvent.change(option, { target: { value: name } });
      fireEvent.submit(option);
    }
    fireEvent.click(button('Siguiente'));
    const criterion = screen.getByPlaceholderText(
      'Escribe algo que te importe',
    );
    for (const name of ['X', 'Y']) {
      fireEvent.change(criterion, { target: { value: name } });
      fireEvent.submit(criterion);
    }
    pick('¿Qué tanto te importa X?', 'Algo');
    pick('¿Qué tanto te importa Y?', 'Algo');
    fireEvent.click(button('Siguiente'));
    pick('A en X', 'Muy bien');
    pick('B en X', 'Muy mal');
    act(() => vi.advanceTimersByTime(400));
    pick('A en Y', 'Muy mal');
    pick('B en Y', 'Muy bien');
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByRole('heading', { name: 'Empate.' })).toBeVisible();
    fireEvent.click(
      within(side()).getByRole('button', { name: 'X un poco más' }),
    );
    expect(
      within(screen.getByRole('dialog')).getByText('Gana A.'),
    ).toBeVisible();
    fireEvent.click(button('Cancelar'));
    fireEvent.click(button('3. Califica'));
    fireEvent.click(button('Ir a X'));
    pick('A en X', 'Muy mal');
    fireEvent.click(button('Ir a Y'));
    pick('A en Y', 'Muy bien');
    fireEvent.click(button('Ir a X'));
    pick('B en X', 'Muy mal');
    fireEvent.click(button('Ver resultado'));
    expect(
      within(side()).getByText('Empatan en todo. ¿Falta algo que te importe?'),
    ).toBeVisible();
  });

  it('speaks English with the same numbers', () => {
    renderSopesa('en');
    fireEvent.click(button('See a full example'));
    expect(screen.getByRole('heading', { name: 'Move wins.' })).toBeVisible();
    expect(document.body).toHaveTextContent(
      'Weighs most in favor: Commute time.',
    );
    expect(
      within(side()).getByRole('button', {
        name: 'What if Neighborhood mattered a bit more?',
      }),
    ).toBeVisible();
    expect(currentStep()).toBe('4. Result');
  });
});

describe('Sopesa outputs and session', () => {
  const key = 'miminiapp.sopesa.v1';

  afterEach(() => {
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'share');
  });

  it('copies the summary and confirms only after the browser does', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('Copiar resumen'));
    expect(await screen.findByText('Resumen copiado.')).toBeVisible();
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('1. Mudarme — 58\n2. Quedarme — 56'),
    );
  });

  it('shows the same text to copy by hand when the clipboard fails', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('blocked')) },
    });
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    fireEvent.click(button('Copiar resumen'));
    const manual = await screen.findByRole('textbox', {
      name: 'Resumen para copiar',
    });
    expect((manual as HTMLTextAreaElement).value).toContain(
      'Hecho con Sopesa · MiMiniApp',
    );
    expect(
      screen.getByText('No se pudo copiar. Selecciona el texto y cópialo.'),
    ).toBeVisible();
  });

  it('offers sharing only where the browser can, with its notice', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('', 'AbortError'));
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    expect(
      screen.getByText('La app que elijas recibirá el resumen.'),
    ).toBeVisible();
    fireEvent.click(button('Compartir'));
    expect(share).toHaveBeenCalledWith({
      text: expect.stringContaining('¿Me mudo o no?'),
    });
    await Promise.resolve();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('has no share button when the browser lacks one', () => {
    renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    expect(screen.queryByRole('button', { name: 'Compartir' })).toBeNull();
  });

  it('restores the tab session on its first open step', () => {
    const { unmount } = renderSopesa();
    fireEvent.click(button('¿Me mudo o no?'));
    pick('¿Qué tanto te importa Costo mensual?', 'Algo');
    expect(JSON.parse(sessionStorage.getItem(key) ?? '{}')).toMatchObject({
      question: '¿Me mudo o no?',
    });
    unmount();
    renderSopesa('en');
    // The person's text is kept as written when the language changes.
    expect(currentStep()).toBe('2. Importance');
    expect(
      within(
        screen.getByRole('radiogroup', {
          name: 'How much does Costo mensual matter to you?',
        }),
      ).getByRole('radio', { name: 'Some' }),
    ).toBeChecked();
  });

  it('restores a finished decision on its result and starts over from there', () => {
    const { unmount } = renderSopesa();
    fireEvent.click(button('Ver un ejemplo completo'));
    unmount();
    renderSopesa('en');
    expect(currentStep()).toBe('4. Result');
    expect(
      screen.getByRole('heading', { name: 'Mudarme wins.' }),
    ).toBeVisible();
    fireEvent.click(button('Start over'));
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it('starts empty and explains when the saved state cannot be read', () => {
    sessionStorage.setItem(key, '{"question":3}');
    renderSopesa();
    expect(
      screen.getByText(
        'No se pudo recuperar lo anterior, así que empezamos de cero.',
      ),
    ).toBeVisible();
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it('keeps working in memory when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderSopesa();
    expect(
      screen.getByText(/Tu navegador no permite guardar el progreso/),
    ).toBeVisible();
    fireEvent.click(button('Ver un ejemplo completo'));
    expect(
      screen.getByRole('heading', { name: 'Gana Mudarme.' }),
    ).toBeVisible();
  });

  it('opens a fixed example from the link, keeps an undo and clears the parameter', () => {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        question: 'Lo mío',
        options: [{ id: 'o1', name: 'A' }],
        criteria: [],
        ratings: {},
        next: 2,
      }),
    );
    window.history.replaceState(
      null,
      '',
      '/es/apps/sopesa/?ejemplo=mudanza&x=1',
    );
    renderSopesa();
    expect(currentStep()).toBe('4. Resultado');
    expect(
      screen.getByRole('heading', { name: 'Gana Mudarme.' }),
    ).toBeVisible();
    expect(window.location.search).toBe('?x=1');
    fireEvent.click(button('Deshacer'));
    expect(currentStep()).toBe('1. Opciones');
    expect(screen.getByPlaceholderText('¿Qué estás decidiendo?')).toHaveValue(
      'Lo mío',
    );
  });

  it('ignores an unknown example id', () => {
    window.history.replaceState(null, '', '/es/apps/sopesa/?ejemplo=Mudarme');
    renderSopesa();
    expect(button('Ver un ejemplo completo')).toBeVisible();
    expect(window.location.search).toBe('');
  });
});
