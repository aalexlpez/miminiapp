import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App, { fill } from '../App';
import { Cropper } from '../components/Cropper';
import { Scale } from '../components/Scale';
import { centredView, type CropView } from '../domain/geometry';
import * as en from '../i18n/en';
import * as es from '../i18n/es';

const links = {
  app: { title: 'Minifoto', text: 'Reduce.', path: '/es/apps/minifoto/' },
  site: { title: 'MiMiniApp', text: 'Catálogo.', path: '/es/' },
};

// Phone width, with motion reduced so counts settle at once.
beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query.includes('reduce'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
});

describe('App before a photo', () => {
  it.each([
    ['es', es.labels],
    ['en', en.labels],
  ] as const)(
    '%s offers a photo, an example and the privacy promise',
    (locale, labels) => {
      render(<App locale={locale} labels={labels} links={links} />);
      expect(
        screen.getByRole('heading', { name: labels.pickTitle }),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: labels.choose })).toBeEnabled();
      expect(
        screen.getByRole('button', { name: labels.tryExample }),
      ).toBeEnabled();
      expect(screen.getByText(labels.privacy)).toBeInTheDocument();
      // Nothing to go back to and no way ahead without a photo.
      expect(screen.queryByRole('button', { name: labels.back })).toBeNull();
      const steps = screen.getByRole('navigation', {
        name: fill(labels.stepOf, { n: 1 }),
      });
      for (const title of labels.steps.slice(1))
        expect(
          within(steps).getByRole('button', { name: title }),
        ).toBeDisabled();
    },
  );

  it('accepts only images and HEIC from the file picker', () => {
    const { container } = render(
      <App locale="es" labels={es.labels} links={links} />,
    );
    const input = container.querySelector('input[type="file"]');
    expect(input).toHaveAttribute('accept', 'image/*,.heic,.heif');
    expect(input).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Scale', () => {
  it('shows the weight against the limit, over it in coral', () => {
    const { container, rerender } = render(
      <Scale
        locale="es"
        bytes={4_400_000}
        limit={200_000}
        label={es.labels.weighs}
        limitLabel={fill(es.labels.limitMark, { limit: '200 KB' })}
      />,
    );
    expect(screen.getByText('4,4 MB')).toBeInTheDocument();
    expect(screen.getByText('Límite 200 KB')).toBeInTheDocument();
    expect(container.querySelector('[data-over]')).not.toBeNull();
    rerender(
      <Scale
        locale="es"
        bytes={199_000}
        limit={200_000}
        label={es.labels.ready}
        limitLabel={fill(es.labels.limitMark, { limit: '200 KB' })}
      />,
    );
    expect(screen.getByText('199 KB')).toBeInTheDocument();
    expect(container.querySelector('[data-over]')).toBeNull();
  });
});

describe('Cropper', () => {
  const source = { width: 4000, height: 3000 };
  const target = { width: 295, height: 354 };

  function setup(view: CropView = centredView) {
    const onChange = vi.fn<(view: CropView) => void>();
    const utils = render(
      <Cropper
        url="blob:photo"
        source={source}
        target={target}
        view={view}
        onChange={onChange}
        labels={es.labels}
        alt={es.labels.photoLabel}
      />,
    );
    const frame = screen.getByRole('group', { name: es.labels.frameLabel });
    return { ...utils, onChange, frame };
  }
  const last = (onChange: ReturnType<typeof setup>['onChange']) =>
    onChange.mock.calls.at(-1)?.[0];

  it('starts with the largest centred frame, described for the keyboard', () => {
    const { frame } = setup();
    expect(frame.style.getPropertyValue('--mf-fx')).toBe('0.5');
    expect(frame.style.getPropertyValue('--mf-fy')).toBe('0.5');
    expect(frame.style.width).toBe('62.5%');
    expect(frame.style.height).toBe('100%');
    expect(frame).toHaveAttribute('tabindex', '0');
    expect(frame).toHaveAccessibleDescription(es.labels.frameHelp);
    // Marked, not disabled, so the keyboard stays on it (MF-02).
    expect(
      screen.getByRole('button', { name: es.labels.zoomOut }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('moves with the arrows, faster with Shift, and zooms with + and −', () => {
    const { frame, onChange } = setup();
    fireEvent.keyDown(frame, { key: 'ArrowRight' });
    expect(last(onChange)?.cx).toBeCloseTo(0.52);
    fireEvent.keyDown(frame, { key: 'ArrowDown', shiftKey: true });
    // The frame already fills the height: it cannot go down.
    expect(last(onChange)?.cy).toBeCloseTo(0.5);
    fireEvent.keyDown(frame, { key: '+' });
    expect(last(onChange)?.zoom).toBeCloseTo(1.25);
    fireEvent.keyDown(frame, { key: '-' });
    expect(last(onChange)?.zoom).toBe(1);
  });

  it('zooms with the buttons and the wheel, between 1× and 5×', () => {
    const { container, onChange } = setup({ cx: 0.5, cy: 0.5, zoom: 5 });
    const zoomIn = screen.getByRole('button', { name: es.labels.zoomIn });
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
    // At 5×, «Acercar» keeps the keyboard and does nothing.
    fireEvent.click(zoomIn);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: es.labels.zoomOut }));
    expect(last(onChange)?.zoom).toBeCloseTo(4);
    const box = container.querySelector('.mf-crop');
    if (!box) throw new Error('No photo box');
    // The wheel zooms, and the page does not scroll meanwhile.
    expect(fireEvent.wheel(box, { deltaY: 500 })).toBe(false);
    expect(last(onChange)?.zoom).toBeCloseTo(5 / Math.E);
    // Already at 5×, closer has nothing to do: the page scrolls.
    const calls = onChange.mock.calls.length;
    expect(fireEvent.wheel(box, { deltaY: -5000 })).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(calls);
  });

  it('grows and shrinks from a dot on each corner', () => {
    const { container, frame, onChange } = setup();
    const box = container.querySelector<HTMLElement>('.mf-crop');
    if (!box) throw new Error('No photo box');
    // The photo box on screen: 400 × 300, like the 4000 × 3000 photo.
    box.getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);
    box.setPointerCapture = () => undefined;
    const dots = frame.querySelectorAll<HTMLElement>('[data-corner]');
    expect([...dots].map((dot) => dot.dataset.corner)).toEqual([
      'nw',
      'ne',
      'sw',
      'se',
    ]);
    for (const dot of dots) expect(dot).toHaveAttribute('aria-hidden', 'true');
    const se = frame.querySelector('[data-corner="se"]');
    if (!se) throw new Error('No corner');
    // The 295 × 354 frame spans x 75–325 on screen; its bottom right corner
    // moves to the middle and the top left one stays.
    fireEvent.pointerDown(se, {
      pointerId: 1,
      button: 0,
      clientX: 325,
      clientY: 300,
    });
    fireEvent.pointerMove(box, { pointerId: 1, clientX: 200, clientY: 150 });
    fireEvent.pointerUp(box, { pointerId: 1 });
    expect(last(onChange)).toEqual({ cx: 0.34375, cy: 0.25, zoom: 2 });
  });

  it('centres again', () => {
    const { onChange } = setup({ cx: 0.9, cy: 0.5, zoom: 3 });
    fireEvent.click(screen.getByRole('button', { name: es.labels.centre }));
    expect(last(onChange)).toEqual(centredView);
  });
});
