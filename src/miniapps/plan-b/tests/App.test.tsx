import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { getPlanCopy } from '../i18n/copy';
import { sessionKey } from '../browser/session';
import { emptySession } from '../domain/session-state';
import { captureNarrativeDate } from '../domain/narrative-date';

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function start(locale: 'es' | 'en' = 'es') {
  const user = userEvent.setup();
  render(<App locale={locale} copy={getPlanCopy(locale)} />);
  await waitFor(() =>
    expect(screen.getByTestId('plan-b-app')).toHaveAttribute(
      'data-ready',
      'true',
    ),
  );
  return user;
}
async function example(
  user: ReturnType<typeof userEvent.setup>,
  locale: 'es' | 'en' = 'es',
) {
  const copy = getPlanCopy(locale);
  await user.click(screen.getByRole('button', { name: copy.ui.exampleButton }));
  await user.click(screen.getByRole('button', { name: copy.flow.nextPurpose }));
  await user.click(screen.getByRole('button', { name: copy.obstacles.time }));
  await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
}
async function finish(
  user: ReturnType<typeof userEvent.setup>,
  locale: 'es' | 'en' = 'es',
) {
  const copy = getPlanCopy(locale);
  await user.click(
    screen.getByRole('button', { name: copy.flow.nextSituation }),
  );
  await user.click(screen.getByRole('button', { name: copy.ui.viewPlan }));
}
describe('guided plan journey', () => {
  it.each(['es', 'en'] as const)(
    'completes the %s example, edits without losing text and resets only its key',
    async (locale) => {
      window.localStorage.setItem('miminiapp.appearance', 'dark');
      window.sessionStorage.setItem('another', 'keep');
      const copy = getPlanCopy(locale),
        user = await start(locale);
      expect(screen.getByLabelText(copy.ui.goalLabel)).toHaveValue('');
      expect(window.sessionStorage.getItem(sessionKey)).toBeNull();
      await example(user, locale);
      expect(screen.getByText(copy.ui.exampleTag)).toBeInTheDocument();
      expect(
        screen.getByLabelText(`${copy.ui.if} — ${copy.ui.situationLabel}`),
      ).toHaveValue(copy.example.situation);
      expect(
        screen.queryByLabelText(`${copy.ui.then} — ${copy.ui.actionLabel}`),
      ).not.toBeInTheDocument();
      await finish(user, locale);
      expect(screen.getByTestId('plan-sentence')).toHaveTextContent(
        copy.example.action,
      );
      await user.click(
        screen.getByRole('button', { name: copy.exports.editPlan }),
      );
      expect(
        screen.getByLabelText(`${copy.ui.then} — ${copy.ui.actionLabel}`),
      ).toHaveValue(copy.example.action);
      await user.click(screen.getByRole('button', { name: copy.ui.viewPlan }));
      await user.click(screen.getByRole('button', { name: copy.ui.reset }));
      expect(window.sessionStorage.getItem(sessionKey)).toBeNull();
      expect(window.sessionStorage.getItem('another')).toBe('keep');
      expect(window.localStorage.getItem('miminiapp.appearance')).toBe('dark');
      expect(screen.queryByText(copy.ui.exampleTag)).not.toBeInTheDocument();
    },
  );
  it('enforces Unicode limits and rejects pasted line breaks without rewriting', async () => {
    const user = await start(),
      copy = getPlanCopy('es');
    const input = screen.getByLabelText(copy.ui.goalLabel);
    fireEvent.change(input, { target: { value: 'ab' } });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('3');
    expect(input).toHaveFocus();
    await user.paste('hola\nmundo');
    expect(input).toHaveValue('ab');
    expect(screen.getByRole('alert')).toHaveTextContent(copy.ui.errorLine);
    fireEvent.change(input, { target: { value: '😊'.repeat(81) } });
    expect(screen.getByRole('alert')).toHaveTextContent('80');
    fireEvent.change(input, { target: { value: '😊'.repeat(80) } });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    expect(
      screen.getByRole('group', { name: copy.flow.obstacleTitle }),
    ).toBeInTheDocument();
  });
  it('preserves both phrases through purpose/obstacle edits and changes only the suggested field', async () => {
    const user = await start(),
      copy = getPlanCopy('es');
    await example(user);
    await user.click(screen.getByRole('button', { name: copy.ui.back }));
    await user.click(screen.getByRole('button', { name: copy.ui.back }));
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'Un propósito diferente' },
    });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    await user.click(
      screen.getByRole('button', { name: copy.obstacles.motivation }),
    );
    await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
    expect(
      screen.getByLabelText(`${copy.ui.if} — ${copy.ui.situationLabel}`),
    ).toHaveValue(copy.example.situation);
    await user.click(
      screen.getByRole('radio', {
        name: copy.suggestions.situation.motivation[0],
      }),
    );
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextSituation }),
    );
    expect(
      screen.getByLabelText(`${copy.ui.then} — ${copy.ui.actionLabel}`),
    ).toHaveValue(copy.example.action);
    await user.click(
      screen.getByRole('radio', {
        name: copy.suggestions.action.motivation[0],
      }),
    );
    expect(screen.queryByText(copy.ui.exampleTag)).not.toBeInTheDocument();
    const saved = JSON.parse(window.sessionStorage.getItem(sessionKey)!);
    expect(saved.inputs.situation).toBe(
      copy.suggestions.situation.motivation[0],
    );
    expect(saved.inputs.action).toBe(copy.suggestions.action.motivation[0]);
  });
  it('handles Other and keeps native schedule drafts out of saved results until preparation', async () => {
    const user = await start(),
      copy = getPlanCopy('es');
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'Leer más' },
    });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    await user.click(
      screen.getByRole('button', { name: copy.obstacles.other }),
    );
    await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(copy.ui.otherLabel), {
      target: { value: 'Mi horario' },
    });
    await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
    if (!screen.queryByLabelText(`${copy.ui.if} — ${copy.ui.situationLabel}`))
      await user.click(
        screen.getByRole('radio', { name: copy.flow.customChoice }),
      );
    fireEvent.change(
      screen.getByLabelText(`${copy.ui.if} — ${copy.ui.situationLabel}`),
      { target: { value: 'llego tarde' } },
    );
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextSituation }),
    );
    if (!screen.queryByLabelText(`${copy.ui.then} — ${copy.ui.actionLabel}`))
      await user.click(
        screen.getByRole('radio', { name: copy.flow.customChoice }),
      );
    fireEvent.change(
      screen.getByLabelText(`${copy.ui.then} — ${copy.ui.actionLabel}`),
      { target: { value: 'leo una página' } },
    );
    await user.click(screen.getByRole('button', { name: copy.ui.viewPlan }));
    await user.click(
      screen.getByRole('button', { name: copy.flow.calendarOptional }),
    );
    const time = screen.getByLabelText(copy.ui.timeQuestion);
    fireEvent.change(time, { target: { value: '21:30' } });
    expect(
      JSON.parse(window.sessionStorage.getItem(sessionKey)!).inputs.time,
    ).toBe('');
    for (const name of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'])
      await user.click(screen.getByRole('button', { name }));
    await user.click(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(copy.ui.errorDays);
    expect(screen.getByRole('button', { name: 'lunes' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'lunes' }));
    await user.click(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    );
    expect(
      JSON.parse(window.sessionStorage.getItem(sessionKey)!).inputs,
    ).toMatchObject({ time: '21:30', days: ['MO'] });
    expect(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    ).toBeVisible();
    fireEvent.change(time, { target: { value: '22:00' } });
    expect(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    ).toBeEnabled();
    await user.click(
      screen.getByRole('button', { name: copy.flow.scheduleWithoutTime }),
    );
    expect(
      JSON.parse(window.sessionStorage.getItem(sessionKey)!).inputs.time,
    ).toBe('');
  });
  it('blocks native badInput even when the time value appears empty', async () => {
    const user = await start(),
      copy = getPlanCopy('es');
    await example(user);
    await finish(user);
    await user.click(
      screen.getByRole('button', { name: copy.flow.calendarOptional }),
    );
    const time = screen.getByLabelText(copy.ui.timeQuestion);
    fireEvent.change(time, { target: { value: '' } });
    Object.defineProperty(time, 'validity', {
      configurable: true,
      value: { badInput: true },
    });
    await user.click(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(copy.ui.errorTime);
    expect(time).toHaveFocus();
    expect(
      JSON.parse(window.sessionStorage.getItem(sessionKey)!).inputs.time,
    ).toBe('20:00');
  });
  it('restores a legacy unfinished schedule without blocking or losing the main result', async () => {
    const copy = getPlanCopy('es');
    window.sessionStorage.setItem(
      sessionKey,
      JSON.stringify({
        ...emptySession(),
        step: 'plan',
        inputs: {
          ...copy.example,
          obstacle: 'time',
          otherObstacle: '',
          time: '20:00',
          days: [],
        },
        narrative: captureNarrativeDate(() => new Date(2026, 0, 31)),
      }),
    );
    const user = await start();
    expect(
      screen.getByLabelText(`${copy.ui.then} — ${copy.ui.actionLabel}`),
    ).toHaveValue(copy.example.action);
    await user.click(screen.getByRole('button', { name: copy.ui.viewPlan }));
    expect(screen.getByTestId('plan-sentence')).toHaveTextContent(
      copy.example.action,
    );
    await user.click(
      screen.getByRole('button', { name: copy.flow.calendarOptional }),
    );
    expect(screen.getByLabelText(copy.ui.timeQuestion)).toHaveValue('20:00');
    expect(
      JSON.parse(window.sessionStorage.getItem(sessionKey)!).inputs.time,
    ).toBe('20:00');
  });
  it('continues in memory with a truthful failed-reset warning when access is denied', async () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('Denied');
    });
    const user = await start(),
      copy = getPlanCopy('es');
    expect(screen.getByRole('status')).toHaveTextContent(copy.ui.memory);
    await example(user);
    await finish(user);
    await user.click(screen.getByRole('button', { name: copy.ui.reset }));
    expect(
      within(screen.getByTestId('plan-b-app')).getByRole('status'),
    ).toHaveTextContent(copy.ui.deleteFailed);
  });
});

it.each(['es', 'en'] as const)(
  'identifies whitespace-only preview clauses as an example in %s without rewriting the draft',
  async (locale) => {
    const copy = getPlanCopy(locale),
      user = await start(locale);
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'Leer más' },
    });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    await user.click(screen.getByRole('button', { name: copy.obstacles.time }));
    await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
    if (!screen.queryByLabelText(`${copy.ui.if} — ${copy.ui.situationLabel}`))
      await user.click(
        screen.getByRole('radio', { name: copy.flow.customChoice }),
      );
    fireEvent.change(
      screen.getByLabelText(`${copy.ui.if} — ${copy.ui.situationLabel}`),
      { target: { value: '   ' } },
    );
    expect(
      screen.getByRole('complementary', { name: copy.flow.previewExample }),
    ).toBeVisible();
    expect(
      JSON.parse(window.sessionStorage.getItem(sessionKey)!).inputs.situation,
    ).toBe('   ');
  },
);

it.each(['es', 'en'] as const)(
  'shows only the prepared schedule summary in %s, including weekdays, all days and an individual day',
  async (locale) => {
    const copy = getPlanCopy(locale),
      user = await start(locale);
    await example(user, locale);
    await finish(user, locale);
    await user.click(
      screen.getByRole('button', { name: copy.flow.calendarOptional }),
    );
    expect(screen.getByText(copy.flow.calendarHint)).toBeVisible();
    const summary = () => document.getElementById('pb-calendar-summary');
    expect(summary()).toHaveTextContent(copy.ui.workingDays);
    expect(summary()).toHaveTextContent(
      locale === 'es' ? '20:00, durante 4 semanas' : '8:00 PM, for 4 weeks',
    );
    const time = screen.getByLabelText(copy.ui.timeQuestion);
    fireEvent.change(time, { target: { value: '21:30' } });
    expect(summary()).toHaveTextContent(locale === 'es' ? '21:30' : '9:30 PM');
    await user.click(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    );
    expect(summary()).toHaveTextContent(locale === 'es' ? '21:30' : '9:30 PM');
    for (const name of locale === 'es'
      ? ['sábado', 'domingo']
      : ['Saturday', 'Sunday'])
      await user.click(screen.getByRole('button', { name }));
    await user.click(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    );
    expect(summary()).toHaveTextContent(copy.ui.allDays);
    for (const name of locale === 'es'
      ? ['martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
      : ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
      await user.click(screen.getByRole('button', { name }));
    await user.click(
      screen.getByRole('button', { name: copy.exports.calendarDownload }),
    );
    expect(summary()).toHaveTextContent(locale === 'es' ? 'lun' : 'Mon');
    expect(summary()).not.toHaveTextContent(copy.ui.allDays);
  },
);

describe('adversarial round fixes (PB-02)', () => {
  const copy = getPlanCopy('es');
  const situationLabel = `${copy.ui.if} — ${copy.ui.situationLabel}`;
  const actionLabel = `${copy.ui.then} — ${copy.ui.actionLabel}`;
  const view = () => screen.getByTestId('plan-b-app').dataset.view;
  const saved = () => JSON.parse(window.sessionStorage.getItem(sessionKey)!);
  async function reload(locale: 'es' | 'en' = 'es') {
    cleanup();
    return start(locale);
  }
  async function toSituation(
    user: ReturnType<typeof userEvent.setup>,
    purpose = 'Leer más cada noche',
  ) {
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: purpose },
    });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    await user.click(screen.getByRole('button', { name: copy.obstacles.time }));
    await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
  }
  async function toCustomAction(user: ReturnType<typeof userEvent.setup>) {
    await toSituation(user);
    await user.click(
      screen.getByRole('radio', { name: copy.suggestions.situation.time[0] }),
    );
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextSituation }),
    );
    await user.click(
      screen.getByRole('radio', { name: copy.flow.customChoice }),
    );
  }

  it('keeps an over-limit action through a reload, with its error', async () => {
    const user = await start();
    await toCustomAction(user);
    fireEvent.change(screen.getByLabelText(actionLabel), {
      target: { value: 'a'.repeat(91) },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('90');
    await reload();
    expect(view()).toBe('action');
    expect(screen.getByLabelText(actionLabel)).toHaveValue('a'.repeat(91));
    expect(screen.getByRole('alert')).toHaveTextContent('90');
    expect(screen.queryByText(copy.ui.invalid)).not.toBeInTheDocument();
  });

  it('keeps a pasted line break through a reload, with its error', async () => {
    const user = await start();
    await toCustomAction(user);
    fireEvent.change(screen.getByLabelText(actionLabel), {
      target: { value: 'leo\nuna página' },
    });
    await reload();
    expect(view()).toBe('action');
    expect(screen.getByLabelText(actionLabel)).toHaveValue('leo\nuna página');
    expect(screen.getByRole('alert')).toHaveTextContent(copy.ui.errorLine);
  });

  it('keeps an over-limit purpose through a language change', async () => {
    await start();
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'b'.repeat(81) },
    });
    await reload('en');
    const en = getPlanCopy('en');
    expect(screen.getByLabelText(en.ui.goalLabel)).toHaveValue('b'.repeat(81));
    expect(screen.getByRole('alert')).toHaveTextContent('80');
  });

  it('keeps a finished plan when an abandoned Other text was too long', async () => {
    const user = await start();
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'Leer más cada noche' },
    });
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextPurpose }),
    );
    await user.click(
      screen.getByRole('button', { name: copy.obstacles.other }),
    );
    fireEvent.change(screen.getByLabelText(copy.ui.otherLabel), {
      target: { value: 'o'.repeat(61) },
    });
    await user.click(screen.getByRole('button', { name: copy.obstacles.time }));
    await user.click(screen.getByRole('button', { name: copy.flow.nextOther }));
    await user.click(
      screen.getByRole('radio', { name: copy.suggestions.situation.time[0] }),
    );
    await user.click(
      screen.getByRole('button', { name: copy.flow.nextSituation }),
    );
    await user.click(
      screen.getByRole('radio', { name: copy.suggestions.action.time[0] }),
    );
    await user.click(screen.getByRole('button', { name: copy.ui.viewPlan }));
    expect(view()).toBe('result');
    await reload();
    expect(view()).toBe('result');
    expect(screen.getByTestId('plan-sentence')).toHaveTextContent(
      copy.suggestions.action.time[0],
    );
  });

  it('advances with Enter in Situation and Action instead of writing a line break', async () => {
    const user = await start();
    await toSituation(user);
    await user.click(
      screen.getByRole('radio', { name: copy.flow.customChoice }),
    );
    await user.type(
      screen.getByLabelText(situationLabel),
      'llego tarde{Enter}',
    );
    expect(view()).toBe('action');
    expect(saved().inputs.situation).toBe('llego tarde');
    await user.click(
      screen.getByRole('radio', { name: copy.flow.customChoice }),
    );
    const action = screen.getByLabelText(actionLabel);
    await user.type(action, 'leo una página');
    fireEvent.keyDown(action, { key: 'Enter', isComposing: true });
    expect(view()).toBe('action');
    // Safari fires compositionend just before the Enter that confirms it.
    fireEvent.compositionEnd(action);
    fireEvent.keyDown(action, { key: 'Enter' });
    expect(view()).toBe('action');
    await new Promise((resolve) => setTimeout(resolve, 150));
    await user.type(action, '{Enter}');
    expect(view()).toBe('result');
    expect(saved().inputs.action).toBe('leo una página');
  });

  it('offers Undo after the example replaces written work', async () => {
    const user = await start();
    await toCustomAction(user);
    fireEvent.change(screen.getByLabelText(actionLabel), {
      target: { value: 'salgo a caminar diez minutos' },
    });
    for (let step = 0; step < 3; step++)
      await user.click(screen.getByRole('button', { name: copy.ui.back }));
    const before = saved();
    await user.click(
      screen.getByRole('button', { name: copy.ui.exampleButton }),
    );
    expect(screen.getByLabelText(copy.ui.goalLabel)).toHaveValue(
      copy.example.purpose,
    );
    const undo = screen.queryAllByRole('button', { name: 'Deshacer' });
    expect(undo).toHaveLength(1);
    await user.click(undo[0]);
    expect(screen.getByLabelText(copy.ui.goalLabel)).toHaveValue(
      'Leer más cada noche',
    );
    expect(saved()).toEqual(before);
    expect(
      screen.queryByRole('button', { name: 'Deshacer' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(copy.ui.exampleTag)).not.toBeInTheDocument();
  });

  it('offers no Undo when the example replaces nothing, and closes it on any change', async () => {
    const user = await start();
    await user.click(
      screen.getByRole('button', { name: copy.ui.exampleButton }),
    );
    expect(
      screen.queryByRole('button', { name: 'Deshacer' }),
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'Correr los domingos' },
    });
    await user.click(
      screen.getByRole('button', { name: copy.ui.exampleButton }),
    );
    expect(screen.queryAllByRole('button', { name: 'Deshacer' })).toHaveLength(
      1,
    );
    fireEvent.change(screen.getByLabelText(copy.ui.goalLabel), {
      target: { value: 'Correr los sábados' },
    });
    expect(
      screen.queryByRole('button', { name: 'Deshacer' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the example tag when the same days are chosen again', async () => {
    const user = await start();
    await example(user);
    await finish(user);
    await user.click(
      screen.getByRole('button', { name: copy.flow.calendarOptional }),
    );
    const weekdays = screen.getByRole('button', { name: copy.ui.workingDays });
    expect(weekdays).toHaveAttribute('aria-pressed', 'true');
    await user.click(weekdays);
    expect(screen.queryAllByText(copy.ui.exampleTag)).toHaveLength(1);
    expect(saved().example).toBe(true);
    await user.click(screen.getByRole('button', { name: copy.ui.allDays }));
    expect(screen.queryAllByText(copy.ui.exampleTag)).toHaveLength(0);
  });

  it('rejects a control character in its field before the plan', async () => {
    const user = await start();
    await toCustomAction(user);
    fireEvent.change(screen.getByLabelText(actionLabel), {
      target: { value: 'leo una página\u0007' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Hay un carácter invisible que no se puede usar. Vuelve a escribir el texto.',
    );
    await user.click(screen.getByRole('button', { name: copy.ui.viewPlan }));
    expect(view()).toBe('action');
  });
});
