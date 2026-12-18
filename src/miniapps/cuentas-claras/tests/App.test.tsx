/**
 * The step-by-step flow of Cuentas claras in jsdom (CC-01/I3): every state of
 * the ficha that a person reaches with the keyboard or a tap.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as en from '../i18n/en';
import * as es from '../i18n/es';

const dictionaries = { es, en } as const;

function renderApp(locale: 'es' | 'en' = 'es') {
  return render(<App locale={locale} labels={dictionaries[locale].labels} />);
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const title = () => screen.getByRole('heading', { level: 2 }).textContent;
const live = () => document.querySelector('.cc-live')?.textContent ?? '';
const payments = () =>
  [...document.querySelectorAll('.cc-transfers li > span')].map(
    (item) => item.textContent,
  );

function addPeople(...names: string[]) {
  const field = screen.getByRole('textbox', { name: /Nombre|Name/ });
  for (const name of names) {
    fireEvent.change(field, { target: { value: name } });
    fireEvent.submit(field.closest('form')!);
  }
}

function choose(label: RegExp | string) {
  fireEvent.click(screen.getByRole('radio', { name: label }));
}

/** Types each amount and presses Enter, as the keyboard flow does. */
function typeAmounts(...amounts: string[]) {
  for (const amount of amounts) {
    const field = document.activeElement as HTMLInputElement;
    fireEvent.change(field, { target: { value: amount } });
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
  }
}

function toBill(names: string[]) {
  addPeople(...names);
  fireEvent.click(button(/^(Siguiente|Next)$/));
  fireEvent.click(button(/^(Siguiente|Next)$/));
}

let clipboard: string[];

beforeEach(() => {
  // With reduced motion the result is shown at once.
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
  // Each test starts as a first visit, with nothing saved.
  localStorage.clear();
  clipboard = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string) => {
        clipboard.push(text);
        return Promise.resolve();
      },
    },
  });
});

afterEach(() => {
  Object.defineProperty(document, 'referrer', {
    configurable: true,
    value: '',
  });
  window.history.replaceState(null, '', '/');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('people', () => {
  it('needs two people and asks to tell repeated names apart', () => {
    renderApp();
    expect(title()).toBe('¿Quiénes estaban?');
    addPeople('Ana');
    fireEvent.click(button('Siguiente'));
    expect(title()).toBe('¿Quiénes estaban?');
    addPeople('ana');
    expect(
      screen.getByText(
        'Ya hay alguien llamado Ana. Agrega una distinción, como “Ana G.”.',
      ),
    ).toBeInTheDocument();
    addPeople('Ana G.');
    expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue('');
    fireEvent.click(button('Siguiente'));
    expect(title()).toBe('¿Cómo pagaron?');
  });

  it('undoes removing a person for six seconds and gives the focus back', () => {
    vi.useFakeTimers();
    renderApp();
    addPeople('Ana', 'Beto', 'Carla');
    fireEvent.click(button('Quitar a Beto'));
    expect(screen.getByText('Quitaste a Beto.')).toBeInTheDocument();
    expect(button('Deshacer')).toHaveFocus();
    fireEvent.click(button('Deshacer'));
    expect(button('Quitar a Beto')).toHaveFocus();
    fireEvent.click(button('Quitar a Carla'));
    act(() => vi.advanceTimersByTime(6_000));
    expect(screen.queryByText('Deshacer')).not.toBeInTheDocument();
    expect(screen.queryByText('Carla')).not.toBeInTheDocument();
  });
});

describe('one bill', () => {
  it('goes person by person with Enter and shows the fewest payments', () => {
    renderApp();
    toBill(['Ana', 'Beto', 'Carla', 'Dani', 'Eli', 'Fer']);
    expect(title()).toBe('¿Cuánto puso cada quien?');
    expect(screen.getByLabelText(/¿Cuánto puso Ana\?/)).toHaveFocus();
    typeAmounts('400', '300', '200', '200', '100', '0');
    expect(title()).toBe('Para quedar a mano');
    expect(screen.getByText('$1.200')).toBeInTheDocument();
    expect(screen.getByText('$200 por persona')).toBeInTheDocument();
    expect(payments()).toEqual([
      'Fer le paga $200 a Ana',
      'Eli le paga $100 a Beto',
    ]);
  });

  it('stays on an amount over the limit and says the limit', () => {
    renderApp();
    toBill(['Ana', 'Beto']);
    typeAmounts('999999999');
    expect(screen.getByLabelText(/¿Cuánto puso Ana\?/)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(
      screen.getByText('Usa hasta $100.000.000 por monto.'),
    ).toBeInTheDocument();
    typeAmounts('1200', '0');
    expect(payments()).toEqual(['Beto le paga $600 a Ana']);
  });

  it('keeps the last valid total while an amount is being fixed', () => {
    renderApp();
    toBill(['Ana', 'Beto']);
    typeAmounts('100');
    expect(live()).toBe('Total: $100 · 1 pago');
    fireEvent.change(document.activeElement!, {
      target: { value: '999999999' },
    });
    expect(live()).toBe('Total: $100 · corrige el monto marcado');
  });

  it('keeps only numbers and cents in the amount, with no + button (v05)', () => {
    renderApp();
    toBill(['Ana', 'Beto']);
    expect(
      screen.queryByRole('button', { name: 'Sumar otro monto' }),
    ).not.toBeInTheDocument();
    const field = screen.getByLabelText(/¿Cuánto puso Ana\?/);
    for (const [typed, kept] of [
      ['abc', ''],
      ['122+', '122'],
      ['12.5', '12,5'],
      ['12,505', '12505'],
      ['1.200', '1200'],
    ]) {
      fireEvent.change(field, { target: { value: typed } });
      expect(field).toHaveValue(kept);
    }
    expect(live()).toBe('Total: $1.200 · 1 pago');
    expect(
      screen.getByText('Enter pasa a la siguiente persona.'),
    ).toBeInTheDocument();
  });

  it('says once that an amount looks off, without blocking', () => {
    renderApp();
    toBill(['Ana', 'Beto', 'Carla']);
    typeAmounts('100', '200', '30000');
    expect(
      screen.getByText('Ese monto se ve raro. ¿Lo revisas?'),
    ).toBeInTheDocument();
    expect(title()).toBe('¿Cuánto puso cada quien?');
    expect(live()).toBe('Total: $30.300 · 2 pagos');
    typeAmounts('30000');
    expect(title()).toBe('Para quedar a mano');
  });

  it('adds a tip and explains its extra cent', () => {
    renderApp();
    toBill(['Ana', 'Beto', 'Carla']);
    typeAmounts('100');
    fireEvent.click(button('Agregar propina'));
    expect(title()).toBe('Propina');
    choose('10 %');
    choose('Carla');
    expect(live()).toBe('Total: $110 · 2 pagos');
    fireEvent.click(button('Listo'));
    expect(
      button('Propina: $10 · la puso Carla · Cambiar'),
    ).toBeInTheDocument();
    fireEvent.click(button('Ver pagos'));
    expect(screen.getByText('Incluye $10 de propina.')).toBeInTheDocument();
    fireEvent.click(button('Ver detalle'));
    expect(
      screen.getByText(
        'Por redondeo, a Beto le toca 1 centavo más de propina.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Por redondeo, a Ana le toca 1 centavo más.'),
    ).toBeInTheDocument();
  });

  it('asks only how they paid, in $, and keeps both ways', () => {
    renderApp();
    toBill(['Ana', 'Beto']);
    typeAmounts('100');
    fireEvent.click(button('Atrás'));
    expect(title()).toBe('¿Cómo pagaron?');
    expect(
      screen
        .getAllByRole('radio')
        .map((radio) => radio.closest('label')?.textContent),
    ).toEqual([
      expect.stringMatching(/^Una cuenta/),
      expect.stringMatching(/^Varios gastos/),
    ]);
    expect(screen.queryByText(/moneda/i)).not.toBeInTheDocument();
    choose(/Varios gastos/);
    choose(/Una cuenta/);
    fireEvent.click(button('Siguiente'));
    expect(live()).toBe('Total: $100 · 1 pago');
  });
});

describe('payments already made', () => {
  it('are marked and unmarked, and end in «all square»', async () => {
    renderApp();
    toBill(['Ana', 'Beto', 'Carla', 'Dani', 'Eli', 'Fer']);
    typeAmounts('400', '300', '200', '200', '100', '0');
    fireEvent.click(button('Marcar como pagado: Fer le paga $200 a Ana'));
    expect(payments()).toEqual(['Eli le paga $100 a Beto']);
    expect(screen.getByText('Fer le pagó $200 a Ana')).toBeInTheDocument();
    expect(button('Marcar como pagado: Eli le paga $100 a Beto')).toHaveFocus();
    fireEvent.click(button('Marcar como pagado: Eli le paga $100 a Beto'));
    expect(screen.getByText('Listo, quedaron a mano.')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(button('Copiar resumen'));
    });
    expect(clipboard[0]).toBe(
      [
        'Cuentas claras',
        'Total: $1.200 ($200 por persona)',
        '',
        'Ya pagados:',
        '- Fer le pagó $200 a Ana',
        '- Eli le pagó $100 a Beto',
        '',
        'Listo, quedaron a mano.',
        '',
        'Ya están a mano: Carla y Dani',
      ].join('\n'),
    );
    expect(screen.getByText('Resumen copiado.')).toBeInTheDocument();
    fireEvent.click(button('Desmarcar: Fer le pagó $200 a Ana'));
    expect(payments()).toEqual(['Fer le paga $200 a Ana']);
    fireEvent.click(button('Ver detalle'));
    expect(screen.getByText(/Pagó \$100 · recibió \$0/)).toBeInTheDocument();
  });

  it('show the summary to select by hand when copying fails', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    });
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    await act(async () => {
      fireEvent.click(button('Copiar resumen'));
    });
    expect(
      screen.getByText('No se pudo copiar. Selecciona el resumen y cópialo.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Resumen para el chat' }),
    ).toHaveValue(
      [
        'Cuentas claras',
        'Total: $1.200 ($200 por persona)',
        '',
        'Pagos:',
        '- Fer le paga $200 a Ana',
        '- Eli le paga $100 a Beto',
        '',
        'Ya están a mano: Carla y Dani',
      ].join('\n'),
    );
  });
});

describe('several expenses', () => {
  function toExpenses() {
    addPeople('Ana', 'Luis', 'Marta');
    fireEvent.click(button('Siguiente'));
    choose(/Varios gastos/);
    fireEvent.click(button('Siguiente'));
  }

  function saveExpense(amount: string, payer?: string, concept?: string) {
    fireEvent.change(screen.getByLabelText('Monto'), {
      target: { value: amount },
    });
    if (payer)
      fireEvent.click(
        within(screen.getByRole('group', { name: '¿Quién pagó?' })).getByRole(
          'radio',
          { name: payer },
        ),
      );
    if (concept)
      fireEvent.change(screen.getByLabelText(/Concepto/), {
        target: { value: concept },
      });
    fireEvent.click(button(/^(Guardar gasto|Guardar cambios)$/));
  }

  it('opens the first expense at once and asks for someone to share it', () => {
    renderApp();
    toExpenses();
    expect(title()).toBe('Nuevo gasto');
    expect(screen.getByLabelText('Monto')).toHaveFocus();
    const who = screen.getByRole('group', { name: '¿A quiénes les toca?' });
    for (const name of ['Ana', 'Luis', 'Marta'])
      fireEvent.click(within(who).getByRole('checkbox', { name }));
    saveExpense('90');
    expect(screen.getByText('Elige al menos una persona.')).toBeInTheDocument();
    fireEvent.click(within(who).getByRole('checkbox', { name: 'Ana' }));
    fireEvent.click(within(who).getByRole('checkbox', { name: 'Luis' }));
    saveExpense('90', 'Ana', 'Cine');
    expect(title()).toBe('Gastos');
    expect(live()).toBe('Gasto guardado. Total: $90 · 1 pago');
    expect(button('Agregar otro gasto')).toHaveFocus();
    expect(button('Agregar otro gasto')).toHaveTextContent(
      '+ Agregar otro gasto',
    );
  });

  it('edits an expense and suggests the last payer for the next one', () => {
    renderApp();
    toExpenses();
    saveExpense('90', 'Luis', 'Cine');
    fireEvent.click(button(/Editar:\s*Cine/));
    expect(title()).toBe('Editar gasto');
    expect(screen.getByLabelText('Monto')).toHaveValue('90');
    saveExpense('120,5');
    expect(screen.getByText('$120,50')).toBeInTheDocument();
    fireEvent.click(button('Agregar otro gasto'));
    expect(
      within(screen.getByRole('group', { name: '¿Quién pagó?' })).getByRole(
        'radio',
        { name: 'Luis' },
      ),
    ).toBeChecked();
  });

  it('removes an expense with undo, and keeps an expense left without people', () => {
    vi.useFakeTimers();
    renderApp();
    toExpenses();
    saveExpense('90', 'Ana', 'Cine');
    fireEvent.click(button('Agregar otro gasto'));
    const who = screen.getByRole('group', { name: '¿A quiénes les toca?' });
    fireEvent.click(within(who).getByRole('checkbox', { name: 'Ana' }));
    fireEvent.click(within(who).getByRole('checkbox', { name: 'Luis' }));
    saveExpense('30', 'Ana', 'Taxi');
    fireEvent.click(button('Quitar Cine'));
    expect(screen.getByText('Quitaste Cine.')).toBeInTheDocument();
    fireEvent.click(button('Deshacer'));
    expect(button(/Editar:\s*Cine/)).toHaveFocus();
    // Marta was the only one in the taxi.
    fireEvent.click(button('Atrás'));
    fireEvent.click(button('Atrás'));
    fireEvent.click(button('Quitar a Marta'));
    fireEvent.click(button('Siguiente'));
    fireEvent.click(button('Siguiente'));
    expect(
      screen.getByText(
        'Sin participantes: no cuenta hasta que se lo asignes a alguien.',
      ),
    ).toBeInTheDocument();
    expect(live()).toBe('Total: $90 · 1 pago');
  });
});

describe('the example', () => {
  it('opens the dinner, switches to the trip and gives back your own accounts', () => {
    renderApp();
    addPeople('Eva', 'Leo');
    fireEvent.click(button('Ver un ejemplo'));
    expect(title()).toBe('Para quedar a mano');
    expect(payments()).toHaveLength(2);
    fireEvent.click(button('El viaje'));
    expect(payments()).toEqual([
      'Pablo le paga $1.100 a Ana',
      'Marta le paga $200 a Ana',
      'Marta le paga $100 a Luis',
    ]);
    expect(
      screen.getByText(
        'Sin simplificar serían 9 pagos. Con estos 3 quedan a mano.',
      ),
    ).toBeInTheDocument();
    fireEvent.click(button('Salir del ejemplo'));
    expect(title()).toBe('¿Quiénes estaban?');
    expect(button('Quitar a Eva')).toBeInTheDocument();
    expect(button('Quitar a Leo')).toBeInTheDocument();
  });
});

describe('the summary of several expenses (D-C11)', () => {
  it('lists who paid what, and for what, before the payments', async () => {
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    fireEvent.click(button('El viaje'));
    await act(async () => {
      fireEvent.click(button('Copiar resumen'));
    });
    expect(clipboard[0]).toBe(
      [
        'Cuentas claras',
        'Total: $4.400 ($1.100 por persona)',
        '',
        'Gastos:',
        '- Ana pagó $2.400 · Hospedaje',
        '- Luis pagó $1.200 · Gasolina',
        '- Marta pagó $800 · Súper',
        '',
        'Pagos:',
        '- Pablo le paga $1.100 a Ana',
        '- Marta le paga $200 a Ana',
        '- Marta le paga $100 a Luis',
      ].join('\n'),
    );
  });

  it('leaves out the concept nobody wrote', async () => {
    renderApp('en');
    addPeople('Ana', 'Luis');
    fireEvent.click(button('Next'));
    choose(/Several expenses/);
    fireEvent.click(button('Next'));
    fireEvent.change(screen.getByLabelText('Amount'), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByLabelText(/What for/), {
      target: { value: 'gas' },
    });
    fireEvent.click(button('Save expense'));
    fireEvent.click(button('Add another expense'));
    fireEvent.change(screen.getByLabelText('Amount'), {
      target: { value: '150.5' },
    });
    fireEvent.click(button('Save expense'));
    fireEvent.click(button('See payments'));
    await act(async () => {
      fireEvent.click(button('Copy summary'));
    });
    expect(clipboard[0]).toContain(
      ['Expenses:', '- Ana paid $30 · gas', '- Ana paid $150.50', ''].join(
        '\n',
      ),
    );
  });
});

describe('in English', () => {
  it('walks the bill with English amounts and payments', () => {
    renderApp('en');
    expect(title()).toBe('Who was there?');
    toBill(['Ana', 'Beto']);
    typeAmounts('1,234.50', '0');
    expect(payments()).toEqual(['Beto pays Ana $617.25']);
    fireEvent.click(button('Mark as paid: Beto pays Ana $617.25'));
    expect(screen.getByText("Done, you're all square.")).toBeInTheDocument();
  });
});

describe('saved accounts', () => {
  const key = 'miminiapp.cuentas-claras.v1';
  const saved = () => JSON.parse(localStorage.getItem(key) ?? 'null');

  function saveTwo() {
    const first = renderApp();
    addPeople('Ana', 'Beto');
    fireEvent.click(button('Siguiente'));
    fireEvent.click(button('Siguiente'));
    typeAmounts('100', '0');
    first.unmount();
  }

  it('are written only when the person writes something', () => {
    renderApp();
    expect(localStorage.length).toBe(0);
    addPeople('Ana');
    expect(saved()).toMatchObject({
      version: 2,
      accounts: { people: [{ name: 'Ana' }] },
    });
    expect(saved().accounts).not.toHaveProperty('currency');
    expect(Object.keys(localStorage)).toEqual([key]);
    expect(
      screen.getByText(/Se guardan solo en este navegador\./),
    ).toBeInTheDocument();
  });

  it('offer to continue or to start new ones on a later visit', () => {
    saveTwo();
    renderApp();
    expect(title()).toBe('Tienes unas cuentas guardadas');
    expect(screen.getByText('Total: $100 · 1 pago')).toBeInTheDocument();
    fireEvent.click(button('Seguir con estas cuentas'));
    expect(title()).toBe('Para quedar a mano');
    expect(payments()).toEqual(['Beto le paga $50 a Ana']);
  });

  it('reopen at once in the other language of the app', () => {
    saveTwo();
    Object.defineProperty(document, 'referrer', {
      configurable: true,
      value: `${window.location.origin}/es/apps/cuentas-claras/`,
    });
    renderApp('en');
    expect(title()).toBe('To get square');
    expect(payments()).toEqual(['Beto pays Ana $50']);
  });

  // Ficha v06 (CC-02): the accounts leave the browser at once, and «Deshacer»
  // writes them back from memory for six seconds.
  it('start new ones and leave the browser at once, with six seconds to undo', () => {
    saveTwo();
    vi.useFakeTimers();
    renderApp();
    fireEvent.click(button('Empezar unas nuevas'));
    expect(title()).toBe('¿Quiénes estaban?');
    expect(
      screen.getByText('Empezaste unas cuentas nuevas.'),
    ).toBeInTheDocument();
    expect(saved()).toBeNull();
    fireEvent.click(button('Deshacer'));
    expect(button('Quitar a Beto')).toBeInTheDocument();
    expect(saved()).not.toBeNull();
    // A pointer focuses the button it clicks, as Chromium does; jsdom's click
    // does not, and the focus left in the name field would pass to «Deshacer»
    // as keyboard focus, which pauses it.
    const eraseButton = button(/Borrar estas cuentas/);
    eraseButton.focus();
    fireEvent.click(eraseButton);
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
    expect(saved()).toBeNull();
    act(() => vi.advanceTimersByTime(6_000));
    expect(screen.queryByText('Deshacer')).not.toBeInTheDocument();
    expect(saved()).toBeNull();
  });

  // PEND-018, ficha v07: the payments offer a way to start again, instead of
  // going back three steps to «Borrar estas cuentas». Before, there was none.
  it('start new ones from the payments, and «Deshacer» brings the payments back', () => {
    renderApp();
    toBill(['Ana', 'Beto']);
    typeAmounts('100', '0');
    expect(title()).toBe('Para quedar a mano');
    expect(saved()).not.toBeNull();
    const fresh = button('Empezar unas nuevas');
    fresh.focus();
    fireEvent.click(fresh);
    expect(title()).toBe('¿Quiénes estaban?');
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
    expect(
      screen.getByText('Empezaste unas cuentas nuevas.'),
    ).toBeInTheDocument();
    expect(saved()).toBeNull();
    fireEvent.click(button('Deshacer'));
    expect(title()).toBe('Para quedar a mano');
    expect(payments()).toEqual(['Beto le paga $50 a Ana']);
    expect(saved()).not.toBeNull();
    expect(button('Empezar unas nuevas')).toHaveFocus();
  });

  it('are not started anew from an example, which has its own way out', () => {
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    expect(title()).toBe('Para quedar a mano');
    expect(button('Salir del ejemplo')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Empezar unas nuevas' }),
    ).not.toBeInTheDocument();
  });

  it('keep what was written after erasing, instead of erasing it later', () => {
    saveTwo();
    vi.useFakeTimers();
    renderApp();
    fireEvent.click(button('Seguir con estas cuentas'));
    fireEvent.click(button('Atrás'));
    fireEvent.click(button('Atrás'));
    fireEvent.click(button('Atrás'));
    fireEvent.click(button(/Borrar estas cuentas/));
    addPeople('Eva');
    act(() => vi.advanceTimersByTime(6_000));
    expect(saved()).toMatchObject({
      accounts: { people: [{ name: 'Eva' }] },
    });
  });

  it('saved with a currency before the single $ are read in $', () => {
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        changedAt: Date.now(),
        accounts: {
          people: [
            { id: 'p1', name: 'Ana' },
            { id: 'p2', name: 'Beto' },
          ],
          currency: 'COP',
          mode: 'expenses',
          bill: {},
          tip: null,
          expenses: [
            {
              id: 'g1',
              payer: 'p1',
              amount: 30_000,
              participants: ['p1', 'p2'],
              concept: 'Taxi',
            },
          ],
          paid: { bill: [], expenses: [] },
        },
      }),
    );
    renderApp();
    expect(title()).toBe('Tienes unas cuentas guardadas');
    expect(screen.getByText('Total: $30.000 · 1 pago')).toBeInTheDocument();
    fireEvent.click(button('Seguir con estas cuentas'));
    expect(payments()).toEqual(['Beto le paga $15.000 a Ana']);
  });

  it('that cannot be read are discarded with a warning', () => {
    localStorage.setItem(key, '{"version":1,"changedAt":1,"accounts":"x"}');
    localStorage.setItem(
      key,
      JSON.stringify({ version: 1, changedAt: Date.now(), accounts: [] }),
    );
    renderApp();
    expect(title()).toBe('¿Quiénes estaban?');
    expect(
      screen.getByText('No se pudieron recuperar las cuentas guardadas.'),
    ).toBeInTheDocument();
    expect(saved()).toBeNull();
  });

  it('older than 30 days are removed without being shown', () => {
    saveTwo();
    const old = saved();
    old.changedAt = Date.now() - 31 * 24 * 60 * 60 * 1000;
    localStorage.setItem(key, JSON.stringify(old));
    renderApp();
    expect(title()).toBe('¿Quiénes estaban?');
    expect(screen.queryByText(/No se pudieron/)).not.toBeInTheDocument();
    expect(saved()).toBeNull();
  });

  it('stay in memory with a warning when the browser blocks saving', () => {
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError');
      });
    renderApp();
    addPeople('Ana', 'Beto');
    expect(
      screen.getByText(
        'Tu navegador no permite guardar estas cuentas. Se conservarán mientras esta página siga abierta.',
      ),
    ).toBeInTheDocument();
    fireEvent.click(button('Siguiente'));
    expect(title()).toBe('¿Cómo pagaron?');
    setItem.mockRestore();
  });

  it('are not touched by an example opened from the address', () => {
    saveTwo();
    const before = localStorage.getItem(key);
    window.history.replaceState(
      null,
      '',
      '/es/apps/cuentas-claras/?ejemplo=viaje',
    );
    renderApp();
    expect(window.location.search).toBe('');
    expect(title()).toBe('Para quedar a mano');
    expect(payments()).toHaveLength(3);
    fireEvent.click(button('Marcar como pagado: Pablo le paga $1.100 a Ana'));
    expect(localStorage.getItem(key)).toBe(before);
    fireEvent.click(button('Salir del ejemplo'));
    expect(title()).toBe('Tienes unas cuentas guardadas');
  });

  it('ignore an unknown example in the address', () => {
    window.history.replaceState(
      null,
      '',
      '/es/apps/cuentas-claras/?ejemplo=boda',
    );
    renderApp();
    expect(window.location.search).toBe('');
    expect(title()).toBe('¿Quiénes estaban?');
  });
});

describe('sharing', () => {
  function withShare(share: (data: ShareData) => Promise<void>) {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    });
  }

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });

  it('is not offered where the device cannot share text', () => {
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    expect(screen.queryByRole('button', { name: 'Compartir' })).toBeNull();
    expect(button('Copiar resumen')).toBeInTheDocument();
    expect(button('Ver detalle')).toBeInTheDocument();
  });

  it('hands the plain summary to the native menu, with its notice', async () => {
    const shared: ShareData[] = [];
    withShare(async (data) => {
      shared.push(data);
    });
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    const share = button('Compartir');
    expect(share).toHaveAccessibleDescription(
      'La app que elijas recibirá el resumen con nombres y montos.',
    );
    await act(async () => {
      fireEvent.click(share);
    });
    expect(shared).toEqual([
      {
        text: [
          'Cuentas claras',
          'Total: $1.200 ($200 por persona)',
          '',
          'Pagos:',
          '- Fer le paga $200 a Ana',
          '- Eli le paga $100 a Beto',
          '',
          'Ya están a mano: Carla y Dani',
        ].join('\n'),
      },
    ]);
  });

  it('keeps everything as it was when the menu is cancelled', async () => {
    withShare(() =>
      Promise.reject(new DOMException('cancelled', 'AbortError')),
    );
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    await act(async () => {
      fireEvent.click(button('Compartir'));
    });
    expect(live()).toBe('');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('leaves the summary to select when sharing fails', async () => {
    withShare(() => Promise.reject(new Error('blocked')));
    renderApp();
    fireEvent.click(button('Ver un ejemplo'));
    await act(async () => {
      fireEvent.click(button('Compartir'));
    });
    expect(
      screen.getByText(
        'No se pudo compartir. Selecciona el resumen y cópialo.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Resumen para el chat' }),
    ).toBeInTheDocument();
  });
});
