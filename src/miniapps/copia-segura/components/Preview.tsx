import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  markFontReady,
  paintMark,
  paintZones,
  type Mark,
} from '../browser/draw';
import { context, release, scaled } from '../browser/photo';
import { looks, type Size } from '../domain/mark';
import { moveZone, resizeZone, type Zone } from '../domain/zones';
import type { labels as Labels } from '../i18n/es';

interface PreviewProps {
  readonly labels: typeof Labels;
  readonly photo: HTMLCanvasElement;
  readonly zones: readonly Zone[];
  readonly mark: Mark | null;
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  readonly onZone: (zone: Zone) => void;
}

const arrows: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * The copy as it will be saved, smaller. Photo and covered zones are one
 * canvas and the mark another, so typing only repaints the mark and moving a
 * zone only repaints the photo.
 */
export function Preview({
  labels,
  photo,
  zones,
  mark,
  selected,
  onSelect,
  onZone,
}: PreviewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  const drag = useRef<{ x: number; y: number; zone: Zone } | null>(null);
  const [pixels, setPixels] = useState<Size | null>(null);
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void markFontReady().then(() => alive && setFontReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const watch = new ResizeObserver(() => {
      const density = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.round(element.clientWidth * density);
      const height = Math.round(element.clientHeight * density);
      if (width > 0 && height > 0) setPixels({ width, height });
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!pixels) return;
    small.current = scaled(photo, pixels);
    return () => {
      release(small.current);
      small.current = null;
    };
  }, [photo, pixels]);

  useLayoutEffect(() => {
    const element = base.current;
    if (!element || !small.current || !pixels) return;
    if (element.width !== pixels.width) element.width = pixels.width;
    if (element.height !== pixels.height) element.height = pixels.height;
    const ctx = context(element);
    ctx.drawImage(small.current, 0, 0);
    paintZones(ctx, pixels, zones);
  }, [photo, pixels, zones]);

  useLayoutEffect(() => {
    const element = layer.current;
    if (!element || !pixels || !mark || !fontReady) return;
    if (element.width !== pixels.width) element.width = pixels.width;
    if (element.height !== pixels.height) element.height = pixels.height;
    paintMark(element, mark);
  }, [mark, pixels, fontReady]);

  function start(event: PointerEvent<HTMLButtonElement>, zone: Zone) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, zone };
    onSelect(zone.id);
  }

  function pull(
    event: PointerEvent<HTMLButtonElement>,
    change: typeof moveZone,
  ) {
    const from = drag.current;
    const box = frame.current?.getBoundingClientRect();
    if (!from || !box) return;
    onZone(
      change(
        from.zone,
        (event.clientX - from.x) / box.width,
        (event.clientY - from.y) / box.height,
      ),
    );
  }

  function nudge(
    event: KeyboardEvent<HTMLButtonElement>,
    zone: Zone,
    change: typeof moveZone,
  ) {
    const arrow = arrows[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.05 : 0.01;
    onZone(change(zone, arrow[0] * step, arrow[1] * step));
  }

  const drop = () => {
    drag.current = null;
  };

  return (
    <div
      className="cs-frame"
      ref={frame}
      style={{ '--cs-ratio': photo.width / photo.height } as CSSProperties}
    >
      <canvas ref={base} role="img" aria-label={labels.preview} />
      <canvas
        ref={layer}
        aria-hidden="true"
        style={{
          opacity: mark && fontReady ? looks[mark.strength].opacity : 0,
        }}
      />
      {zones.map((zone, index) => {
        const name = (phrase: string) =>
          phrase.replace('{number}', String(index + 1));
        return (
          <div
            key={zone.id}
            className="cs-zone"
            data-selected={zone.id === selected || undefined}
            style={{
              left: `${zone.x * 100}%`,
              top: `${zone.y * 100}%`,
              width: `${zone.width * 100}%`,
              height: `${zone.height * 100}%`,
            }}
          >
            <button
              type="button"
              className="cs-zone__move"
              aria-label={name(labels.cover.move)}
              onFocus={() => onSelect(zone.id)}
              onPointerDown={(event) => start(event, zone)}
              onPointerMove={(event) => pull(event, moveZone)}
              onPointerUp={drop}
              onPointerCancel={drop}
              onKeyDown={(event) => nudge(event, zone, moveZone)}
            />
            <button
              type="button"
              className="cs-zone__corner"
              aria-label={name(labels.cover.resize)}
              onFocus={() => onSelect(zone.id)}
              onPointerDown={(event) => start(event, zone)}
              onPointerMove={(event) => pull(event, resizeZone)}
              onPointerUp={drop}
              onPointerCancel={drop}
              onKeyDown={(event) => nudge(event, zone, resizeZone)}
            >
              <span />
            </button>
          </div>
        );
      })}
    </div>
  );
}
