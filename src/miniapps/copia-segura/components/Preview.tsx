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
import { moveZone, resizeZone, strokeZone, type Zone } from '../domain/zones';
import type { labels as Labels } from '../i18n/es';

interface PreviewProps {
  readonly labels: typeof Labels;
  readonly photo: HTMLCanvasElement;
  readonly zones: readonly Zone[];
  readonly mark: Mark | null;
  readonly selected: string | null;
  /** Whether one more zone fits, for a stroke over the photo. */
  readonly roomLeft: boolean;
  readonly onSelect: (id: string | null) => void;
  /** Adds the zone or changes the one with its id. */
  readonly onZone: (zone: Zone) => void;
  readonly onRemove: (id: string) => void;
}

/** What tells a stroke from a tap, and its thickness, in CSS pixels. */
const strokeStart = 8;
const strokeThickness = 26;

const arrows: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const warmUp = ({ use, sample }: typeof Labels) =>
  `${use.phrase.replace('{use}', sample.use)} · 1234567890`;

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
  roomLeft,
  onSelect,
  onZone,
  onRemove,
}: PreviewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  const drag = useRef<{ x: number; y: number; zone: Zone } | null>(null);
  const stroke = useRef<{ x: number; y: number; id: string | null } | null>(
    null,
  );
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

  // The first letters of a mark are the slow ones: they are drawn once out of
  // sight after opening the photo, so writing answers at once (CS-A09).
  const warm = useRef(false);
  const written = mark !== null;
  useEffect(() => {
    const element = layer.current;
    if (warm.current || !element || !pixels || !fontReady) return;
    if (written) {
      warm.current = true;
      return;
    }
    const later = window.setTimeout(() => {
      warm.current = true;
      element.width = pixels.width;
      element.height = pixels.height;
      const text = warmUp(labels);
      paintMark(element, { text, strength: 'medium', seed: 1 });
      // Reading one pixel makes the browser draw it now, not when it shows.
      context(element).getImageData(0, 0, 1, 1);
    }, 60);
    return () => window.clearTimeout(later);
  }, [pixels, fontReady, written, labels]);

  function startStroke(event: PointerEvent<HTMLDivElement>) {
    // Zones have their own buttons; a second finger is for zooming.
    if (event.button !== 0 || !event.isPrimary) return;
    if (!(event.target instanceof HTMLCanvasElement)) return;
    stroke.current = { x: event.clientX, y: event.clientY, id: null };
    onSelect(null);
  }

  function pullStroke(event: PointerEvent<HTMLDivElement>) {
    const from = stroke.current;
    const box = frame.current?.getBoundingClientRect();
    if (!from || !box || !event.isPrimary) return;
    if (!from.id) {
      const across = Math.abs(event.clientX - from.x);
      const along = Math.abs(event.clientY - from.y);
      if (Math.hypot(across, along) < strokeStart || !roomLeft) return;
      // A finger going up or down is scrolling the page, not covering.
      if (event.pointerType === 'touch' && along > across) {
        stroke.current = null;
        return;
      }
      from.id = crypto.randomUUID();
      event.currentTarget.setPointerCapture(event.pointerId);
      onSelect(from.id);
    }
    const at = (x: number, y: number) => ({
      x: (x - box.left) / box.width,
      y: (y - box.top) / box.height,
    });
    onZone(
      strokeZone(
        from.id,
        at(from.x, from.y),
        at(event.clientX, event.clientY),
        strokeThickness / box.height,
      ),
    );
  }

  function start(event: PointerEvent<HTMLButtonElement>, zone: Zone) {
    if (event.button !== 0 || !event.isPrimary) return;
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
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onRemove(zone.id);
      return;
    }
    const arrow = arrows[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.05 : 0.01;
    onZone(change(zone, arrow[0] * step, arrow[1] * step));
  }

  const drop = () => {
    drag.current = null;
    stroke.current = null;
  };

  return (
    <div
      className="cs-frame"
      ref={frame}
      style={{ '--cs-ratio': photo.width / photo.height } as CSSProperties}
      onPointerDown={startStroke}
      onPointerMove={pullStroke}
      onPointerUp={drop}
      onPointerCancel={drop}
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
              data-move={zone.id}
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
