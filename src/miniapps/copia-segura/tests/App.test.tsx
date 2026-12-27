/** The journey around the canvas; what is painted is checked in the browser. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { download, makeCopy } from '../browser/draw';
import { labels } from '../i18n/es';

vi.mock('../browser/draw', () => ({
  markFontReady: () => Promise.resolve([]),
  paintMark: vi.fn(),
  paintZones: vi.fn(),
  makeCopy: vi.fn(() => Promise.resolve(new Blob(['copy']))),
  download: vi.fn(),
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
    const [, zones, mark] = vi.mocked(makeCopy).mock.calls[0] ?? [];
    expect(zones).toHaveLength(1);
    expect(mark?.strength).toBe('medium');
    expect(mark?.text).toMatch(
      /^Solo para Renta del departamento · Casa Luz · \d{1,2} \S+ \d{4}$/,
    );
    // The name says nothing about the use or the recipient.
    expect(vi.mocked(download).mock.calls[0]?.[1]).toMatch(
      /^copia-segura-\d{4}-\d{2}-\d{2}\.jpg$/,
    );
    expect(await screen.findByText(labels.saved)).toBeInTheDocument();

    // The next copy never carries the same mark.
    await user.click(screen.getByRole('button', { name: labels.save }));
    const second = vi.mocked(makeCopy).mock.calls[1]?.[2];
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
    expect(vi.mocked(makeCopy).mock.calls[0]?.[2].text).toBe(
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
