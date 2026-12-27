import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as en from '../i18n/en';
import { labels } from '../i18n/es';

const teamsOnScreen = () =>
  screen.getAllByRole('region', { name: /^Equipo \d$/ }).map((team) =>
    within(team)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  );

beforeEach(() => {
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: true }) as unknown as typeof matchMedia;
  Element.prototype.scrollIntoView = vi.fn();
});

describe('Equipos parejos', () => {
  it('makes two even teams from the example without showing any level', async () => {
    const user = userEvent.setup();
    render(<App labels={labels} />);
    await user.click(screen.getByRole('button', { name: labels.add.example }));
    expect(
      screen.getByRole('group', { name: 'Nivel de Ana' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Nivel de Beto' })).getByRole(
        'radio',
        { name: '4 de 5' },
      ),
    ).toBeChecked();

    await user.click(screen.getByRole('button', { name: labels.teams.make }));
    expect(
      screen.getByRole('heading', { name: labels.result.even }),
    ).toHaveFocus();
    const teams = teamsOnScreen();
    expect(teams.map((team) => team.length)).toEqual([5, 5]);
    // Only names: no numbers next to anyone until «Ver niveles».
    expect(teams.flat().join('')).not.toMatch(/\d/);
    expect(screen.queryByText('16 puntos')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: labels.result.showLevels }),
    );
    expect(screen.getAllByText('16 puntos')).toHaveLength(2);
  });

  it('gives another mix that is not the same, and copies only names', async () => {
    const user = userEvent.setup();
    render(<App labels={labels} />);
    await user.click(screen.getByRole('button', { name: labels.add.example }));
    await user.click(screen.getByRole('button', { name: labels.teams.make }));
    const key = () =>
      teamsOnScreen()
        .map((team) => team.join())
        .sort()
        .join('|');
    const first = key();
    await user.click(
      screen.getByRole('button', { name: labels.result.another }),
    );
    expect(key()).not.toBe(first);

    await user.click(screen.getByRole('button', { name: labels.result.copy }));
    const copied = await navigator.clipboard.readText();
    expect(copied.split('\n')[0]).toBe('Equipo 1');
    expect(copied.replace(/Equipo \d/g, '')).not.toMatch(/\d/);
    expect(screen.getByRole('status')).toHaveTextContent(labels.result.copied);
  });

  it('starts from a pasted list, says who is missing and keeps levels', async () => {
    const user = userEvent.setup();
    render(<App labels={labels} />);
    await user.click(screen.getByRole('textbox'));
    await user.paste('1. Ana\n2. Beto\n3. Carla');
    await user.click(
      screen.getByRole('button', { name: 'Agregar 3 personas' }),
    );
    expect(
      screen.getByRole('heading', { name: '3 personas' }),
    ).toBeInTheDocument();
    const make = screen.getByRole('button', { name: labels.teams.make });
    expect(make).toHaveAccessibleDescription(labels.teams.missing.one);
    await user.click(make);
    expect(
      screen.queryByRole('region', { name: 'Equipo 1' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: labels.list.add }));
    await user.type(screen.getByRole('textbox'), 'Dani{Enter}');
    expect(
      screen.getByRole('heading', { name: '4 personas' }),
    ).toBeInTheDocument();
    await user.click(
      within(screen.getByRole('group', { name: 'Nivel de Dani' })).getByRole(
        'radio',
        { name: '5 de 5' },
      ),
    );
    await user.click(make);
    // 3 + 3 against 3 + 5: nothing closer is possible.
    expect(
      screen.getByRole('heading', { name: 'La diferencia es de 2 puntos.' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: labels.result.back }));
    expect(
      within(screen.getByRole('group', { name: 'Nivel de Dani' })).getByRole(
        'radio',
        { name: '5 de 5' },
      ),
    ).toBeChecked();
  });

  it('offers up to half as many teams as people, and leaves the example', async () => {
    const user = userEvent.setup();
    render(<App labels={en.labels} />);
    await user.click(
      screen.getByRole('button', { name: en.labels.add.example }),
    );
    const more = screen.getByRole('button', { name: en.labels.teams.more });
    for (let i = 0; i < 6; i += 1) await user.click(more);
    expect(screen.getByText('5 teams')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: en.labels.teams.make }),
    );
    expect(screen.getAllByRole('region', { name: /^Team \d$/ })).toHaveLength(
      5,
    );
    await user.click(
      screen.getByRole('button', { name: en.labels.example.exit }),
    );
    expect(
      screen.getByRole('heading', { name: en.labels.add.title }),
    ).toBeInTheDocument();
  });
});
