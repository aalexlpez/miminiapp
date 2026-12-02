import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

const balance = () => screen.getByRole('complementary');

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

describe('Sopesa interface', () => {
  it('starts a dilemma with names only and counts what is missing', () => {
    renderSopesa();
    expect(screen.getByPlaceholderText('¿Qué estás decidiendo?')).toHaveValue(
      '',
    );
    expect(balance()).toHaveTextContent(
      'Escribe al menos dos opciones para comparar.',
    );
    fireEvent.click(screen.getByRole('button', { name: '¿Me mudo o no?' }));
    expect(screen.getByPlaceholderText('¿Qué estás decidiendo?')).toHaveValue(
      '¿Me mudo o no?',
    );
    expect(
      screen.getByRole('radiogroup', { name: '¿Qué tanto te importa Barrio?' }),
    ).toBeVisible();
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    // 4 importances + 4 × 2 ratings.
    expect(balance()).toHaveTextContent('Faltan 12');
    expect(
      screen.queryByRole('button', { name: 'Ver un ejemplo completo' }),
    ).toBeNull();
  });

  it('reveals the result once complete and explains where it comes from', () => {
    renderSopesa();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
    const panel = balance();
    expect(within(panel).getByText('Gana Mudarme.')).toBeVisible();
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('aria-label')),
    ).toContain('Mudarme: 58 de 100');
    expect(panel).toHaveTextContent(
      'Lo que más pesa a favor: Tiempo de traslado.',
    );
    expect(panel).toHaveTextContent('Lo que más pesa en contra: Barrio.');
    expect(panel).toHaveTextContent('Ganas por poco.');
    expect(screen.getByText('Gana Mudarme. Ganas por poco.')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('previews the what-if without changing anything until applied, and undoes it', () => {
    renderSopesa();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: '¿Y si Barrio te importara un poco más?',
      }),
    );
    expect(balance()).toHaveAttribute('data-preview');
    expect(within(balance()).getByText('Gana Quedarme.')).toBeVisible();
    expect(balance()).toHaveTextContent(
      'Vista previa: Barrio pasa a “Muchísimo”.',
    );
    const barrio = screen.getByRole('radiogroup', {
      name: '¿Qué tanto te importa Barrio?',
    });
    expect(within(barrio).getByRole('radio', { name: 'Mucho' })).toBeChecked();
    // Escape returns to the real state.
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(balance()).not.toHaveAttribute('data-preview');
    expect(within(balance()).getByText('Gana Mudarme.')).toBeVisible();

    fireEvent.click(
      screen.getByRole('button', {
        name: '¿Y si Barrio te importara un poco más?',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(
      within(barrio).getByRole('radio', { name: 'Muchísimo' }),
    ).toBeChecked();
    expect(within(balance()).getByText('Gana Quedarme.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(within(barrio).getByRole('radio', { name: 'Mucho' })).toBeChecked();
  });

  it('cancels a preview when something is edited directly', () => {
    renderSopesa();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: '¿Y si Barrio te importara un poco más?',
      }),
    );
    pick('Quedarme en Luz', 'Regular');
    expect(balance()).not.toHaveAttribute('data-preview');
  });

  it('moves the focus to the next empty rating after a tap', () => {
    renderSopesa();
    fireEvent.click(screen.getByRole('button', { name: '¿Me mudo o no?' }));
    const group = screen.getByRole('radiogroup', {
      name: 'Quedarme en Costo mensual',
    });
    fireEvent.pointerDown(group);
    fireEvent.click(within(group).getByRole('radio', { name: 'Bien' }));
    expect(
      within(
        screen.getByRole('radiogroup', { name: 'Mudarme en Costo mensual' }),
      ).getAllByRole('radio')[0],
    ).toHaveFocus();
  });

  it('keeps the focus in place when a rating changes with the arrows', () => {
    renderSopesa();
    fireEvent.click(screen.getByRole('button', { name: '¿Me mudo o no?' }));
    const radio = within(
      screen.getByRole('radiogroup', { name: 'Quedarme en Costo mensual' }),
    ).getByRole('radio', { name: 'Bien' });
    radio.focus();
    fireEvent.keyDown(radio, { key: 'ArrowRight' });
    fireEvent.click(radio);
    expect(radio).toHaveFocus();
  });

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

  it('renames in place and keeps the old name when the new one is taken', () => {
    renderSopesa();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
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
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
    expect(screen.queryByRole('button', { name: 'Espacio' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Me emociona' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Espacio' }));
    expect(screen.getByRole('status')).toHaveTextContent('Se quitó “Espacio”.');
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(
      screen.getByRole('textbox', { name: 'Nombre de Espacio' }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Luz' }));
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });

  it('replaces work only with an undo and starts over the same way', () => {
    renderSopesa();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Empezar otra vez' }));
    expect(screen.getByRole('status')).toHaveTextContent('Se borró todo.');
    expect(
      screen.getByRole('button', { name: '¿Qué laptop compro?' }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(within(balance()).getByText('Gana Mudarme.')).toBeVisible();
  });

  it('asks how the result feels and validates a disappointing gut feeling', () => {
    renderSopesa();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver un ejemplo completo' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Me decepciona' }));
    expect(
      screen.getByText(
        'A veces la corazonada sabe algo que la tabla no. ¿Falta algo que te importe?',
      ),
    ).toBeVisible();
    fireEvent.click(
      within(balance()).getByRole('button', { name: '+ Criterio' }),
    );
    expect(
      screen.getByPlaceholderText('Escribe algo que te importe'),
    ).toHaveFocus();
  });

  it('offers a tie-break and reports a tie with nothing to separate it', () => {
    renderSopesa();
    const option = screen.getByPlaceholderText('Escribe una opción');
    for (const name of ['A', 'B']) {
      fireEvent.change(option, { target: { value: name } });
      fireEvent.submit(option);
    }
    const criterion = screen.getByPlaceholderText(
      'Escribe algo que te importe',
    );
    for (const name of ['X', 'Y']) {
      fireEvent.change(criterion, { target: { value: name } });
      fireEvent.submit(criterion);
    }
    pick('¿Qué tanto te importa X?', 'Algo');
    pick('¿Qué tanto te importa Y?', 'Algo');
    pick('A en X', 'Muy bien');
    pick('B en X', 'Muy mal');
    pick('A en Y', 'Muy mal');
    pick('B en Y', 'Muy bien');
    expect(balance()).toHaveTextContent('Empate.');
    fireEvent.click(screen.getByRole('button', { name: 'X un poco más' }));
    expect(within(balance()).getByText('Gana A.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    pick('A en X', 'Muy mal');
    pick('A en Y', 'Muy bien');
    pick('B en X', 'Muy mal');
    expect(balance()).toHaveTextContent(
      'Empatan en todo. ¿Falta algo que te importe?',
    );
  });

  it('speaks English with the same numbers', () => {
    renderSopesa('en');
    fireEvent.click(screen.getByRole('button', { name: 'See a full example' }));
    expect(within(balance()).getByText('Move wins.')).toBeVisible();
    expect(balance()).toHaveTextContent('Weighs most in favor: Commute time.');
    expect(
      screen.getByRole('button', {
        name: 'What if Neighborhood mattered a bit more?',
      }),
    ).toBeVisible();
  });
});
