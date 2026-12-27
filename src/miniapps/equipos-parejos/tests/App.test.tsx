import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { teamsImage } from '../browser/image';
import { storageKey } from '../domain/roster';
import * as en from '../i18n/en';
import { labels } from '../i18n/es';

vi.mock('../browser/image', () => ({
  download: vi.fn(),
  teamsImage: vi.fn(() =>
    Promise.resolve(new File(['png'], 'x.png', { type: 'image/png' })),
  ),
}));

const saved = () =>
  JSON.parse(localStorage.getItem(storageKey) ?? 'null') as {
    roster: { people: { name: string }[] };
  } | null;

/** Pastes a list and gets to the levels. */
async function write(names: readonly string[]) {
  const user = userEvent.setup();
  render(<App labels={labels} />);
  await user.click(screen.getByRole('textbox'));
  await user.paste(names.join('\n'));
  await user.click(screen.getByRole('button', { name: /^Agregar \d/ }));
  return user;
}

const teamsOnScreen = () =>
  screen.getAllByRole('region', { name: /^Equipo \d$/ }).map((team) =>
    within(team)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  );

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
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
    // After one name, the field waits for the next one.
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(screen.getByRole('textbox')).toHaveValue('');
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

  it('puts the marked people in different teams, or says what to change', async () => {
    const user = await write(['Ana', 'Beto', 'Carla', 'Dani', 'Eli', 'Fer']);
    const mark = async (name: string) => {
      await user.click(
        screen.getByRole('button', { name: `Opciones de ${name}` }),
      );
      await user.click(
        screen.getByRole('checkbox', { name: labels.list.apart }),
      );
    };
    await mark('Ana');
    await mark('Beto');
    for (let i = 0; i < 6; i += 1) {
      await user.click(screen.getByRole('button', { name: labels.teams.make }));
      const withMark = teamsOnScreen().map(
        (team) => team.filter((name) => /Ana|Beto/.test(name ?? '')).length,
      );
      expect(withMark).toEqual([1, 1]);
      await user.click(
        screen.getByRole('button', { name: labels.result.back }),
      );
    }
    await mark('Carla');
    const blocked = screen.getByRole('button', { name: labels.teams.make });
    expect(blocked).toHaveAccessibleDescription(
      'Hay 3 personas con “Uno por equipo” y solo 2 equipos. Quita una marca o agrega un equipo.',
    );
    await user.click(blocked);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: labels.teams.more }));
    await user.click(blocked);
    expect(screen.getAllByRole('region')).toHaveLength(3);
  });

  it('gives up after the last mix and says so', async () => {
    // Everyone at level 3: the three ways of pairing them are just as even.
    const user = await write(['Ana', 'Beto', 'Carla', 'Dani']);
    await user.click(screen.getByRole('button', { name: labels.teams.make }));
    const another = screen.getByRole('button', { name: labels.result.another });
    await user.click(another);
    await user.click(another);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    const last = teamsOnScreen();
    await user.click(another);
    expect(screen.getByRole('status')).toHaveTextContent(
      labels.result.exhausted,
    );
    expect(teamsOnScreen()).toEqual(last);
  });

  it('renames a team, in the chat too, and refuses a repeated name', async () => {
    const user = await write(['Ana', 'Beto', 'Carla', 'Dani']);
    await user.click(screen.getByRole('button', { name: labels.teams.make }));
    await user.click(
      screen.getByRole('button', { name: 'Cambiar el nombre de Equipo 1' }),
    );
    const field = screen.getByRole('textbox', { name: labels.result.teamName });
    expect(field).toHaveFocus();
    await user.clear(field);
    await user.type(field, 'equipo 2{Enter}');
    expect(field).toHaveAccessibleDescription(labels.result.repeated);
    await user.clear(field);
    await user.type(field, '  3   Amigos {Enter}');
    expect(
      screen.getByRole('region', { name: '3 Amigos' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: labels.result.copy }));
    expect(await navigator.clipboard.readText()).toMatch(/^3 Amigos\n- /);
    expect(saved()?.roster).toMatchObject({ names: ['3 Amigos'] });

    // An empty name goes back to the usual one, and Escape changes nothing.
    await user.click(
      screen.getByRole('button', { name: 'Cambiar el nombre de 3 Amigos' }),
    );
    await user.keyboard('Otro{Escape}');
    await user.click(
      screen.getByRole('button', { name: 'Cambiar el nombre de 3 Amigos' }),
    );
    await user.clear(screen.getByRole('textbox'));
    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('region', { name: 'Equipo 1' }),
    ).toBeInTheDocument();
  });

  it('gives the image only names, and says when it could not make it', async () => {
    const user = userEvent.setup();
    render(<App labels={labels} />);
    await user.click(screen.getByRole('button', { name: labels.add.example }));
    await user.click(screen.getByRole('button', { name: labels.teams.make }));
    const image = screen.getByRole('button', { name: labels.image.save });
    await user.click(image);
    const [teams] = vi.mocked(teamsImage).mock.calls[0] ?? [];
    expect(teams?.map((team) => Object.keys(team))).toEqual([
      ['name', 'people'],
      ['name', 'people'],
    ]);
    expect(teams?.flatMap((team) => team.people)).toHaveLength(10);
    expect(await screen.findByText(labels.result.imageSaved)).toBeVisible();
    vi.mocked(teamsImage).mockRejectedValueOnce(new Error('no canvas'));
    await user.click(image);
    expect(await screen.findByText(labels.result.imageFailed)).toBeVisible();
  });

  it('shows the text to copy by hand when the clipboard is closed', async () => {
    const user = await write(['Ana', 'Beto', 'Carla', 'Dani']);
    await user.click(screen.getByRole('button', { name: labels.teams.make }));
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(
      new Error('denied'),
    );
    await user.click(screen.getByRole('button', { name: labels.result.copy }));
    const manual = await screen.findByRole('textbox', {
      name: labels.result.copyText,
    });
    expect(manual).toHaveFocus();
    expect((manual as HTMLTextAreaElement).value).toMatch(/^Equipo 1\n- /);
  });
});

describe('the saved list', () => {
  it('keeps what the person writes, and never the example', async () => {
    const user = userEvent.setup();
    const first = render(<App labels={labels} />);
    await user.click(screen.getByRole('button', { name: labels.add.example }));
    await user.click(
      within(screen.getByRole('group', { name: 'Nivel de Ana' })).getByRole(
        'radio',
        { name: '1 de 5' },
      ),
    );
    await user.click(screen.getByRole('button', { name: labels.example.exit }));
    expect(localStorage).toHaveLength(0);
    first.unmount();

    await write(['Luz', 'Beto']);
    expect(saved()?.roster.people.map(({ name }) => name)).toEqual([
      'Luz',
      'Beto',
    ]);
  });

  it('removes a person or the whole list, and brings them back', async () => {
    const user = await write(['Ana', 'Beto']);
    await user.click(screen.getByRole('button', { name: 'Opciones de Ana' }));
    await user.click(screen.getByRole('button', { name: labels.list.remove }));
    expect(screen.getByText('Quitaste a Ana.')).toBeVisible();
    const undo = () => screen.getByRole('button', { name: labels.undo.action });
    expect(undo()).toHaveFocus();
    expect(saved()?.roster.people).toHaveLength(1);
    await user.click(undo());
    expect(
      screen.getByRole('button', { name: 'Opciones de Ana' }),
    ).toHaveFocus();
    expect(saved()?.roster.people).toHaveLength(2);

    await user.click(
      screen.getByRole('button', { name: labels.storage.erase }),
    );
    expect(localStorage).toHaveLength(0);
    expect(
      screen.getByRole('heading', { name: labels.add.title }),
    ).toBeInTheDocument();
    await user.click(undo());
    expect(
      screen.getByRole('heading', { name: '2 personas' }),
    ).toBeInTheDocument();
    expect(saved()?.roster.people).toHaveLength(2);
  });

  it('goes on in memory when the browser does not allow saving', async () => {
    const blocked = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError');
      });
    await write(['Ana', 'Beto']);
    expect(screen.getByText(labels.storage.failed)).toBeVisible();
    expect(
      screen.getByRole('heading', { name: '2 personas' }),
    ).toBeInTheDocument();
    blocked.mockRestore();
  });
});
