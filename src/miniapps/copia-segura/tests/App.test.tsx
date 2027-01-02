/** The journey around the canvas; what is painted is checked in the browser. */
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { download, makeCopy } from '../browser/draw';
import { openPhoto, PhotoError, turned } from '../browser/photo';
import { labels } from '../i18n/es';

vi.mock('../browser/draw', () => ({
  markFontReady: () => Promise.resolve([]),
  paintMark: vi.fn(),
  paintZones: vi.fn(),
  makeCopy: vi.fn(() => Promise.resolve(new Blob(['copy']))),
  download: vi.fn(),
}));
vi.mock('../browser/photo', async (original) => ({
  ...(await original<typeof import('../browser/photo')>()),
  openPhoto: vi.fn(),
  scaled: vi.fn(),
  turned: vi.fn(),
}));
vi.mock('../browser/example', () => ({
  exampleZone: { id: 'example', x: 0.4, y: 0.7, width: 0.3, height: 0.1 },
  drawExample: () => document.createElement('canvas'),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { load: () => Promise.resolve([]) },
  });
});

async function openExample() {
  const user = userEvent.setup();
  render(<App locale="es" labels={labels} />);
  await user.click(screen.getByRole('button', { name: labels.start.example }));
  await screen.findByRole('img', { name: labels.preview });
  return user;
}

describe('Copia segura', () => {
  it('opens the example marked and covered, with its limit in view', async () => {
    const user = await openExample();
    expect(screen.getByLabelText(labels.use.label)).toHaveValue(
      labels.sample.use,
    );
    expect(screen.getByText(labels.limit)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Mover el rectángulo 1' }),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(new RegExp(labels.recipient.label.slice(1, -1))),
      'Casa Luz',
    );
    await user.click(screen.getByRole('button', { name: labels.save }));
    const [sides, mark] = vi.mocked(makeCopy).mock.calls[0] ?? [];
    expect(sides).toHaveLength(1);
    expect(sides?.[0]?.zones).toHaveLength(1);
    expect(mark?.strength).toBe('medium');
    expect(mark?.text).toMatch(
      /^Solo para Renta del departamento · Casa Luz · \d{1,2} \S+ \d{4}$/,
    );
    // The name says nothing about the use or the recipient.
    expect(vi.mocked(download).mock.calls[0]?.[0].name).toMatch(
      /^copia-segura-\d{4}-\d{2}-\d{2}\.jpg$/,
    );
    expect(await screen.findByText(labels.saved)).toBeInTheDocument();

    // The next copy never carries the same mark.
    await user.click(screen.getByRole('button', { name: labels.save }));
    const second = vi.mocked(makeCopy).mock.calls[1]?.[1];
    expect(second?.seed).not.toBe(mark?.seed);
  });

  it('does not save an unmarked copy and takes you to what is missing', async () => {
    const user = await openExample();
    const use = screen.getByLabelText(labels.use.label);
    await user.clear(use);
    expect(use).toHaveAccessibleDescription(labels.use.needed);
    await user.click(screen.getByRole('button', { name: labels.save }));
    expect(makeCopy).not.toHaveBeenCalled();
    expect(use).toHaveFocus();
    await user.click(
      screen.getByRole('button', { name: labels.use.suggestions[1] }),
    );
    await user.click(screen.getByRole('checkbox', { name: labels.date }));
    await user.click(screen.getByRole('button', { name: labels.save }));
    expect(vi.mocked(makeCopy).mock.calls[0]?.[1].text).toBe(
      'Solo para Empleo',
    );
  });

  it('covers and uncovers details, and leaves nothing behind', async () => {
    const user = await openExample();
    await user.click(screen.getByRole('button', { name: labels.cover.add }));
    expect(
      screen.getByRole('button', { name: 'Ajustar el rectángulo 2' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: labels.cover.remove }));
    expect(
      screen.queryByRole('button', { name: 'Ajustar el rectángulo 2' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: labels.example.exit }));
    expect(
      screen.getByRole('heading', { name: labels.start.title }),
    ).toBeInTheDocument();
    expect(localStorage).toHaveLength(0);
    expect(sessionStorage).toHaveLength(0);
  });
});

const photo = (width: number, height: number) =>
  Object.assign(document.createElement('canvas'), { width, height });
const anyFile = (name = 'id.jpg') =>
  new File(['-'], name, { type: 'image/jpeg' });

function start() {
  const user = userEvent.setup();
  const { container } = render(<App locale="es" labels={labels} />);
  const choose = (file = anyFile()) =>
    user.upload(
      container.querySelector<HTMLInputElement>('[type=file]')!,
      file,
    );
  return { user, choose };
}

describe('the photos', () => {
  it('opens front and back, turns one with its zones, and takes the back out', async () => {
    const { user, choose } = start();
    vi.mocked(openPhoto).mockResolvedValueOnce(photo(200, 100));
    await choose();
    expect(
      await screen.findByRole('region', { name: labels.preview }),
    ).toHaveFocus();
    await user.click(screen.getByRole('button', { name: labels.cover.add }));
    expect(
      screen.getByRole('button', { name: 'Mover el rectángulo 1' }),
    ).toHaveFocus();
    vi.mocked(turned).mockReturnValueOnce(photo(100, 200));
    await user.click(screen.getByRole('button', { name: labels.sides.turn }));

    vi.mocked(openPhoto).mockResolvedValueOnce(photo(200, 100));
    await choose();
    expect(await screen.findByText(labels.sides.together)).toBeVisible();
    expect(
      screen.getByRole('radio', { name: labels.sides.back }),
    ).toBeChecked();
    expect(screen.queryByRole('button', { name: /^Mover/ })).toBeNull();

    await user.type(screen.getByLabelText(labels.use.label), 'Renta');
    await user.click(screen.getByRole('button', { name: labels.save }));
    const [front, back] = vi.mocked(makeCopy).mock.calls[0]?.[0] ?? [];
    expect([front?.photo.width, front?.photo.height]).toEqual([100, 200]);
    const [zone] = front?.zones ?? [];
    expect(zone?.x).toBeCloseTo(0.46);
    expect(zone?.y).toBeCloseTo(0.3);
    expect(zone?.width).toBeCloseTo(0.12);
    expect(zone?.height).toBeCloseTo(0.4);
    expect(back?.zones).toEqual([]);

    await user.click(screen.getByRole('button', { name: labels.sides.remove }));
    expect(
      screen.getByRole('button', { name: 'Mover el rectángulo 1' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: labels.sides.add }),
    ).toHaveFocus();
  });

  it('says what is wrong with each file and keeps what was there', async () => {
    const { user, choose } = start();
    for (const problem of ['pdf', 'heic', 'tooLarge', 'unreadable'] as const) {
      vi.mocked(openPhoto).mockRejectedValueOnce(new PhotoError(problem));
      await choose();
      expect(await screen.findByText(labels.problems[problem])).toBeVisible();
    }
    vi.mocked(openPhoto).mockResolvedValueOnce(photo(200, 100));
    await choose();
    await user.type(
      await screen.findByLabelText(labels.use.label),
      'Renta del departamento',
    );
    vi.mocked(openPhoto).mockRejectedValueOnce(new PhotoError('pdf'));
    await choose();
    expect(await screen.findByText(labels.problems.pdf)).toBeVisible();
    expect(screen.getByLabelText(labels.use.label)).toHaveValue(
      'Renta del departamento',
    );
    expect(
      screen.getByRole('button', { name: labels.sides.add }),
    ).toBeVisible();
  });

  it('forgets a photo that was still opening after leaving', async () => {
    const { user, choose } = start();
    vi.mocked(openPhoto).mockResolvedValueOnce(photo(200, 100));
    await choose();
    let finish: (canvas: HTMLCanvasElement) => void = () => undefined;
    vi.mocked(openPhoto).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await choose();
    expect(await screen.findByText(labels.start.opening)).toBeVisible();
    await user.click(screen.getByRole('button', { name: labels.another }));
    const late = photo(300, 100);
    await act(async () => {
      finish(late);
      await Promise.resolve();
    });
    expect(
      screen.getByRole('heading', { name: labels.start.title }),
    ).toHaveFocus();
    expect(late.width).toBe(0);
  });
});

describe('sharing', () => {
  const share = vi.fn();
  beforeEach(() => {
    share.mockReset();
    Object.assign(navigator, { share, canShare: () => true });
  });
  afterEach(() => {
    Object.assign(navigator, { share: undefined, canShare: undefined });
  });

  it('hands the copy over, keeps all if the menu is closed, and saves without it', async () => {
    const user = await openExample();
    const button = screen.getByRole('button', { name: labels.share });
    share.mockResolvedValueOnce(undefined);
    await user.click(button);
    expect(await screen.findByText(labels.shared)).toBeVisible();
    const sent = share.mock.calls[0]?.[0] as ShareData;
    expect(Object.keys(sent)).toEqual(['files']);
    expect(sent.files?.[0]?.type).toBe('image/jpeg');

    share.mockRejectedValueOnce(new DOMException('No', 'AbortError'));
    await user.click(button);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(download).not.toHaveBeenCalled();

    share.mockRejectedValueOnce(new DOMException('No', 'NotAllowedError'));
    await user.click(button);
    expect(await screen.findByText(labels.savedInstead)).toBeVisible();
    expect(download).toHaveBeenCalledOnce();
  });

  it('makes one copy with several quick clicks, and says when it fails', async () => {
    const user = await openExample();
    const button = screen.getByRole('button', { name: labels.save });
    let finish: (copy: Blob) => void = () => undefined;
    vi.mocked(makeCopy).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await user.tripleClick(button);
    expect(makeCopy).toHaveBeenCalledOnce();
    finish(new Blob(['copy']));
    expect(await screen.findByText(labels.saved)).toBeVisible();
    vi.mocked(makeCopy).mockRejectedValueOnce(new Error('encode'));
    await user.click(button);
    expect(await screen.findByText(labels.saveFailed)).toBeVisible();
  });
});

it('takes zones out with the keyboard and stops at twenty', async () => {
  const user = await openExample();
  for (let i = 0; i < 25; i += 1)
    await user.click(screen.getByRole('button', { name: labels.cover.add }));
  expect(screen.getAllByRole('button', { name: /^Mover/ })).toHaveLength(20);
  expect(screen.getByText('Caben hasta 20 rectángulos.')).toBeVisible();
  screen.getByRole('button', { name: 'Mover el rectángulo 20' }).focus();
  await user.keyboard('{Delete}');
  expect(screen.getAllByRole('button', { name: /^Mover/ })).toHaveLength(19);
  expect(screen.getByRole('button', { name: labels.cover.add })).toHaveFocus();
});
