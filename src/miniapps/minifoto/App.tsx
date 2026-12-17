/**
 * Minifoto · Photo Shrinker (ficha v01, experiencia v01). Three steps on a
 * phone, everything together from 1100 px. The photo never leaves this page.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import type { Locale } from '../../lib/locales';
import { Compare } from './components/Compare';
import { Cropper } from './components/Cropper';
import { Scale } from './components/Scale';
import { hasHiddenData, type HiddenData } from './domain/exif';
import {
  centredView,
  cropRect,
  sameProportion,
  type CropView,
  type Rect,
} from './domain/geometry';
import {
  centimetresToPixels,
  formatBytes,
  parseCentimetres,
  parsePixels,
  parsePpi,
  parseWeight,
  percentLighter,
  sizeShortcuts,
  weightShortcuts,
  type MeasureMode,
  type Parsed,
  type Size,
  type SizeShortcut,
} from './domain/requirement';
import { createExample } from './browser/example';
import {
  loadPhoto,
  PhotoError,
  releasePhoto,
  rotatePhoto,
  type LoadedPhoto,
  type PhotoProblem,
} from './browser/image';
import { asIsSize, shrink, type ShrinkOutcome } from './browser/shrink';
import type { MinifotoLabels } from './i18n/es';

/** A page that can be passed on: the miniapp or the whole site. */
export interface ShareLink {
  readonly title: string;
  readonly text: string;
  readonly path: string;
}

export interface AppProps {
  readonly locale: Locale;
  readonly labels: MinifotoLabels;
  readonly links: { readonly app: ShareLink; readonly site: ShareLink };
}

type LinkNote = { readonly copied: boolean; readonly url: string };

type Step = 0 | 1 | 2;

interface Requirement {
  readonly weight: string;
  readonly mode: MeasureMode;
  readonly width: string;
  readonly height: string;
  readonly ppi: string;
}

const initialRequirement: Requirement = {
  weight: '',
  mode: 'as-is',
  width: '',
  height: '',
  ppi: '300',
};

/**
 * A finished result carries the key of what it was made for: the photo, the
 * limit, the size, the frame and the attempt. Once any of them changes it is
 * no longer shown, not even while the next calculation waits to start.
 */
type Result =
  | { readonly kind: 'idle' }
  | { readonly kind: 'working'; readonly slow: boolean }
  | {
      readonly kind: 'ready';
      readonly key: string;
      readonly outcome: Extract<ShrinkOutcome, { kind: 'fit' }>;
      readonly url: string;
      readonly file: File;
      readonly limit: number;
      readonly from: number;
    }
  | {
      readonly kind: 'too-big';
      readonly key: string;
      readonly size: Size;
      readonly proposal: Size | undefined;
      readonly limit: number;
    }
  | {
      readonly kind: 'impossible';
      readonly key: string;
      readonly limit: number;
    }
  | { readonly kind: 'failed'; readonly key: string };

export function fill(
  template: string,
  values: Readonly<Record<string, string | number>>,
) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

const wideQuery = '(min-width: 1100px)';
function useWide() {
  return useSyncExternalStore(
    (notify) => {
      const query = matchMedia(wideQuery);
      query.addEventListener('change', notify);
      return () => query.removeEventListener('change', notify);
    },
    () => matchMedia(wideQuery).matches,
    () => false,
  );
}

function holdsFocus(element: HTMLElement | null) {
  return element?.contains(document.activeElement) ?? false;
}

function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hiddenKey(hidden: HiddenData) {
  return `${hidden.location ? 'l' : ''}${hidden.date ? 'd' : ''}${
    hidden.device ? 'v' : ''
  }` as keyof MinifotoLabels['hidden'];
}

/** The size asked for, if the fields hold one. */
function targetSize(requirement: Requirement): {
  size?: Size;
  error?: {
    field: 'size' | 'ppi';
    /** The first field to correct. */
    input: 'mf-width' | 'mf-height' | 'mf-ppi';
    parsed: Parsed<number>;
  };
} {
  if (requirement.mode === 'as-is') return {};
  const parse = requirement.mode === 'px' ? parsePixels : parseCentimetres;
  const width = parse(requirement.width);
  const height = parse(requirement.height);
  if (!width.ok)
    return { error: { field: 'size', input: 'mf-width', parsed: width } };
  if (!height.ok)
    return { error: { field: 'size', input: 'mf-height', parsed: height } };
  if (requirement.mode === 'px')
    return { size: { width: width.value, height: height.value } };
  const ppi = parsePpi(requirement.ppi);
  if (!ppi.ok) return { error: { field: 'ppi', input: 'mf-ppi', parsed: ppi } };
  return {
    size: {
      width: centimetresToPixels(width.value, ppi.value),
      height: centimetresToPixels(height.value, ppi.value),
    },
  };
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

export default function App({ locale, labels, links }: AppProps) {
  const wide = useWide();
  const [step, setStep] = useState<Step>(0);
  const [photo, setPhoto] = useState<LoadedPhoto>();
  const [opening, setOpening] = useState<'photo' | 'example'>();
  const [problem, setProblem] = useState<PhotoProblem>();
  const [requirement, setRequirement] =
    useState<Requirement>(initialRequirement);
  const [measureOpen, setMeasureOpen] = useState(false);
  const [view, setView] = useState<CropView>(centredView);
  const [stored, setResult] = useState<Result>({ kind: 'idle' });
  const [dragging, setDragging] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [rotating, setRotating] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string>();
  const [linkNote, setLinkNote] = useState<LinkNote>();
  // An empty weight asks for one only once the person has typed in it; an
  // empty size, once «Reducir foto» was tried without one.
  const [weightEdited, setWeightEdited] = useState(false);
  const [sizeTried, setSizeTried] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const afterSaveRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<LoadedPhoto>(undefined);
  const resultUrl = useRef<string>(undefined);
  const lastShown = useRef<number>(undefined);
  const movedStep = useRef(false);
  // Only the photo given last is opened, whichever finishes first.
  const openTicket = useRef(0);
  // One copy per click, however fast the clicks come.
  const lastSave = useRef<{ url: string; at: number }>(undefined);
  // Where the keyboard goes after the next render if the button it was on
  // has gone with it.
  const focusNext = useRef<string>(undefined);

  const weight = parseWeight(requirement.weight);
  const limit = weight.ok ? weight.value * 1000 : undefined;
  const target = targetSize(requirement);
  const framed =
    photo !== undefined &&
    target.size !== undefined &&
    !sameProportion(target.size, photo.working);
  const crop: Rect | undefined = useMemo(() => {
    if (!photo) return undefined;
    if (!target.size || !framed) return { x: 0, y: 0, ...photo.working };
    return cropRect(photo.working, target.size, view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, framed, target.size?.width, target.size?.height, view]);
  const runnable =
    photo !== undefined &&
    limit !== undefined &&
    (requirement.mode === 'as-is' || target.size !== undefined);
  const sizeKey = target.size
    ? `${target.size.width}x${target.size.height}`
    : 'as-is';
  const cropKey = crop
    ? `${crop.x.toFixed(2)},${crop.y.toFixed(2)},${crop.width.toFixed(2)},${crop.height.toFixed(2)}`
    : '';
  const [attempt, setAttempt] = useState(0);
  const runKey = runnable
    ? `${photo?.url}|${limit}|${sizeKey}|${cropKey}|${attempt}`
    : '';
  // With no complete requirement there is nothing to show, whatever ran last;
  // a result made for anything else is on its way out.
  const result: Result = !runnable
    ? { kind: 'idle' }
    : 'key' in stored && stored.key !== runKey
      ? { kind: 'working', slow: false }
      : stored;
  const ready = result.kind === 'ready' ? result : undefined;
  const saved = ready !== undefined && savedUrl === ready.url;

  /* ---- Opening a photo ---- */

  const revokeResult = useCallback(() => {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = undefined;
  }, []);

  const open = useCallback(
    async (file: File | Promise<File>, kind: 'photo' | 'example') => {
      openTicket.current += 1;
      const ticket = openTicket.current;
      const current = () => ticket === openTicket.current;
      const hadFocus = holdsFocus(appRef.current);
      setOpening(kind);
      setProblem(undefined);
      const started = performance.now();
      try {
        const loaded = await loadPhoto(await file);
        performance.measure(`minifoto:${kind}`, { start: started });
        if (!current()) {
          releasePhoto(loaded);
          return;
        }
        releasePhoto(photoRef.current);
        revokeResult();
        photoRef.current = loaded;
        lastShown.current = undefined;
        setPhoto(loaded);
        setView(centredView);
        setResult({ kind: 'idle' });
        movedStep.current = true;
        setStep(1);
        if (hadFocus) focusNext.current = '#mf-weight';
      } catch (error) {
        if (current())
          setProblem(
            error instanceof PhotoError ? error.problem : 'unreadable',
          );
      } finally {
        if (current()) setOpening(undefined);
      }
    },
    [revokeResult],
  );

  // A quarter turn to the right, before the frame, which starts centred again.
  const rotate = async () => {
    const current = photoRef.current;
    if (!current || rotating) return;
    setRotating(true);
    try {
      const turned = await rotatePhoto(current);
      if (photoRef.current !== current) {
        releasePhoto(turned);
        return;
      }
      photoRef.current = turned;
      lastShown.current = undefined;
      setPhoto(turned);
      setView(centredView);
      releasePhoto(current);
    } catch {
      // The photo stays as it was.
    } finally {
      setRotating(false);
    }
  };

  const another = () => {
    releasePhoto(photoRef.current);
    photoRef.current = undefined;
    revokeResult();
    lastShown.current = undefined;
    setPhoto(undefined);
    setResult({ kind: 'idle' });
    setAnnouncement('');
    movedStep.current = true;
    setStep(0);
    if (holdsFocus(appRef.current)) focusNext.current = '[data-step-title]';
  };

  useEffect(
    () => () => {
      releasePhoto(photoRef.current);
      if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    },
    [],
  );

  // Paste a photo anywhere on the page, unless typing in a field.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const field = (event.target as HTMLElement | null)?.closest?.(
        'input, textarea',
      );
      if (field) return;
      const file = [...(event.clipboardData?.files ?? [])].find((item) =>
        item.type.startsWith('image/'),
      );
      if (!file) return;
      event.preventDefault();
      void open(file, 'photo');
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [open]);

  /* ---- The calculation: 250 ms after the last change ---- */

  useEffect(() => {
    if (!photo || !crop || limit === undefined || !runnable) return;
    const key = runKey;
    const controller = new AbortController();
    const size = target.size ?? asIsSize(crop);
    let slowTimer = 0;
    const timer = window.setTimeout(() => {
      setResult((current) =>
        current.kind === 'working' ? current : { kind: 'working', slow: false },
      );
      slowTimer = window.setTimeout(() => {
        setResult((current) =>
          current.kind === 'working'
            ? { kind: 'working', slow: true }
            : current,
        );
      }, 400);
      void shrink({
        photo,
        crop,
        size,
        fixed: target.size !== undefined,
        limitBytes: limit,
        signal: controller.signal,
      })
        .then((outcome) => {
          if (controller.signal.aborted) return;
          window.clearTimeout(slowTimer);
          performance.measure('minifoto:shrink', {
            start: performance.now() - outcome.ms,
            duration: outcome.ms,
          });
          revokeResult();
          if (outcome.kind === 'fit') {
            const url = URL.createObjectURL(outcome.file.blob);
            resultUrl.current = url;
            const file = new File([outcome.file.blob], labels.fileName, {
              type: 'image/jpeg',
            });
            const from = lastShown.current ?? photo.bytes;
            lastShown.current = outcome.file.bytes;
            setResult({ kind: 'ready', key, outcome, url, file, limit, from });
            setCanShareFiles(
              typeof navigator.canShare === 'function' &&
                navigator.canShare({ files: [file] }),
            );
            setAnnouncement(
              fill(labels.announce, {
                size: formatBytes(outcome.file.bytes, locale),
                width: outcome.size.width,
                height: outcome.size.height,
              }),
            );
          } else if (outcome.kind === 'too-big') {
            setResult({
              kind: 'too-big',
              key,
              size,
              proposal: outcome.proposal,
              limit,
            });
          } else if (outcome.kind === 'impossible') {
            setResult({ kind: 'impossible', key, limit });
          } else {
            setResult({ kind: 'failed', key });
          }
        })
        .catch(() => {
          // A newer change cancelled this run.
        });
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.clearTimeout(slowTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, limit, sizeKey, cropKey, runnable, attempt]);

  /* ---- After saving ---- */

  const save = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!ready) return;
    const now = performance.now();
    const last = lastSave.current;
    if (last?.url === ready.url && now - last.at < 1000) {
      event.preventDefault();
      return;
    }
    lastSave.current = { url: ready.url, at: now };
    setSavedUrl(ready.url);
    setLinkNote(undefined);
  };

  // Only the page is shared, never the photo; without a share sheet the
  // link is copied, or shown to copy by hand.
  const shareLink = async (link: ShareLink) => {
    const url = new URL(link.path, location.origin).href;
    const data = { title: link.title, text: link.text, url };
    setLinkNote(undefined);
    if (
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' || navigator.canShare(data))
    ) {
      await navigator.share(data).catch(() => {
        // Cancelling the share sheet is not an error.
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setLinkNote({ copied: true, url });
    } catch {
      setLinkNote({ copied: false, url });
    }
  };

  useEffect(() => {
    if (!saved || wide) return;
    afterSaveRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: reducedMotion() ? 'instant' : 'smooth',
    });
  }, [saved, wide]);

  /* ---- Steps on a phone ---- */

  useLayoutEffect(() => {
    if (!movedStep.current || wide) return;
    movedStep.current = false;
    const panel = stage.current;
    if (!panel) return;
    panel.querySelector<HTMLElement>('[data-step-title]')?.focus({
      preventScroll: true,
    });
    // The step starts right under the sticky step bar.
    const bar = panel.parentElement?.querySelector<HTMLElement>('.mf-steps');
    const top =
      panel.getBoundingClientRect().top -
      (bar?.getBoundingClientRect().height ?? 0) -
      12;
    if (top < 0 || top > innerHeight * 0.4) {
      window.scrollBy({ top, behavior: 'instant' });
    }
    if (reducedMotion()) return;
    panel.animate(
      [
        { transform: 'translateX(24px)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  }, [step, wide]);

  // After the step's own focus, so a new step keeps its title focused.
  useLayoutEffect(() => {
    const selector = focusNext.current;
    if (!selector) return;
    focusNext.current = undefined;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    appRef.current
      ?.querySelector<HTMLElement>(selector)
      ?.focus({ preventScroll: true });
  });

  const go = (next: Step) => {
    movedStep.current = true;
    setStep(next);
  };

  /* ---- Requirement ---- */

  const update = (patch: Partial<Requirement>) =>
    setRequirement((current) => ({ ...current, ...patch }));
  const chooseShortcut = (name: SizeShortcut) => {
    const shortcut = sizeShortcuts[name];
    update({
      mode: shortcut.mode,
      width:
        locale === 'en' ? shortcut.width.replace(',', '.') : shortcut.width,
      height:
        locale === 'en' ? shortcut.height.replace(',', '.') : shortcut.height,
    });
    setView(centredView);
  };
  const activeShortcut = (Object.keys(sizeShortcuts) as SizeShortcut[]).find(
    (name) => {
      const shortcut = sizeShortcuts[name];
      const norm = (text: string) => text.trim().replace(',', '.');
      return (
        requirement.mode === shortcut.mode &&
        norm(requirement.width) === norm(shortcut.width) &&
        norm(requirement.height) === norm(shortcut.height)
      );
    },
  );

  /* ---- Pieces ---- */

  const hidden =
    photo && hasHiddenData(photo.hidden) ? photo.hidden : undefined;
  const photoInfo = photo
    ? fill(labels.photoInfo, {
        size: formatBytes(photo.bytes, locale),
        width: photo.original.width,
        height: photo.original.height,
      })
    : '';

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void open(file, 'photo');
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (![...event.dataTransfer.types].includes('Files')) return;
    event.preventDefault();
    setDragging(true);
  };

  // A photo can be dropped anywhere on the tool, also over the current one.
  const dropTarget = {
    onDragOver,
    onDragLeave: () => setDragging(false),
    onDrop,
  };

  const picker = (
    <div className="mf-pick" data-dragging={dragging ? '' : undefined}>
      <svg className="mf-pick-art" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="6" y="10" width="44" height="36" rx="6" />
        <path d="m10 40 12-13 9 9 6-6 9 10" />
        <circle cx="38" cy="22" r="4" />
        <path className="mf-pick-arrow" d="M56 30v24M48 46l8 8 8-8" />
      </svg>
      <h2 data-step-title tabIndex={-1}>
        {labels.pickTitle}
      </h2>
      <input
        ref={input}
        className="mf-visually-hidden"
        type="file"
        accept="image/*,.heic,.heif"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void open(file, 'photo');
        }}
      />
      <button
        type="button"
        className="mf-button mf-primary mf-big"
        aria-disabled={opening !== undefined}
        onClick={() => {
          if (opening === undefined) input.current?.click();
        }}
      >
        {labels.choose}
      </button>
      <p className="mf-drop-hint">
        {dragging ? labels.dropHere : labels.dropHint}
      </p>
      <button
        type="button"
        className="mf-link"
        aria-disabled={opening !== undefined}
        onClick={() => {
          if (opening === undefined)
            void open(createExample(labels.exampleName), 'example');
        }}
      >
        {labels.tryExample}
      </button>
      <p className="mf-status" role="status">
        {opening === 'example'
          ? labels.preparingExample
          : opening === 'photo'
            ? labels.opening
            : ''}
      </p>
      {problem && (
        <p className="mf-alert" role="alert">
          {labels.errors[problem]}
        </p>
      )}
    </div>
  );

  const photoView = photo && crop && (
    <div className="mf-photo">
      {framed && target.size ? (
        <Cropper
          url={photo.url}
          source={photo.working}
          target={target.size}
          view={view}
          onChange={setView}
          labels={labels}
          alt={labels.photoLabel}
        />
      ) : (
        <div
          className="mf-still"
          style={{
            aspectRatio: `${photo.working.width} / ${photo.working.height}`,
            width: `min(100%, calc(var(--mf-max-h) * ${
              photo.working.width / photo.working.height
            }))`,
          }}
        >
          <img src={photo.url} alt={labels.photoLabel} />
        </div>
      )}
      <div className="mf-photo-bar">
        <p className="mf-photo-info">{photoInfo}</p>
        <button
          type="button"
          className="mf-button mf-quiet mf-small"
          aria-label={labels.rotateLabel}
          title={labels.rotateLabel}
          aria-disabled={rotating}
          onClick={() => void rotate()}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13 7.5A5 5 0 1 1 11.2 4M11.5 1.5V4.5H8.5" />
          </svg>
          {labels.rotate}
        </button>
        {wide && (
          <button
            type="button"
            className="mf-button mf-quiet mf-small"
            onClick={another}
          >
            {labels.another}
          </button>
        )}
      </div>
      {hidden && (
        <p className="mf-hidden">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 14.5s4.5-4.2 4.5-8a4.5 4.5 0 0 0-9 0c0 3.8 4.5 8 4.5 8Z" />
            <circle cx="8" cy="6.5" r="1.6" />
          </svg>
          {labels.hidden[hiddenKey(hidden)]}
        </p>
      )}
    </div>
  );

  const weightError =
    !weight.ok && (weightEdited || requirement.weight.trim() !== '')
      ? labels.weightErrors[weight.error]
      : undefined;
  const sizeError =
    requirement.mode !== 'as-is' &&
    target.error &&
    (target.error.parsed.ok === false &&
    (target.error.parsed.error !== 'empty' ||
      sizeTried ||
      requirement.width.trim() ||
      requirement.height.trim())
      ? (target.error.field === 'ppi'
          ? labels.ppiErrors
          : requirement.mode === 'px'
            ? labels.pxErrors
            : labels.cmErrors)[target.error.parsed.error]
      : undefined);
  const sizeInvalid = (field: 'size' | 'ppi') =>
    sizeError && target.error?.field === field
      ? { 'aria-invalid': true, 'aria-describedby': 'mf-size-error' }
      : {};

  const form = (
    <form className="mf-ask" onSubmit={(event) => event.preventDefault()}>
      <div className="mf-field">
        <label htmlFor="mf-weight" className="mf-question">
          {labels.weightQuestion}
        </label>
        <div className="mf-weight-input">
          <input
            id="mf-weight"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            value={requirement.weight}
            aria-invalid={weightError ? true : undefined}
            aria-describedby={weightError ? 'mf-weight-error' : undefined}
            onChange={(event) => {
              setWeightEdited(true);
              update({ weight: event.currentTarget.value });
            }}
          />
          <span aria-hidden="true">{labels.weightUnit}</span>
        </div>
        {weightError && (
          <span id="mf-weight-error" className="mf-error">
            {weightError}
          </span>
        )}
        <div
          className="mf-chips"
          role="group"
          aria-label={labels.weightShortcutsLabel}
        >
          {weightShortcuts.map((kb) => (
            <button
              key={kb}
              type="button"
              className="mf-chip"
              aria-pressed={weight.ok && weight.value === kb}
              onClick={() => update({ weight: String(kb) })}
            >
              {kb >= 1000 ? `${kb / 1000} MB` : `${kb} KB`}
            </button>
          ))}
        </div>
      </div>

      <div className="mf-field">
        <button
          type="button"
          className="mf-disclosure"
          aria-expanded={measureOpen}
          aria-controls="mf-measure"
          onClick={() => setMeasureOpen((open) => !open)}
        >
          <span>{labels.measure}</span>
          <span className="mf-disclosure-value">
            {requirement.mode === 'as-is'
              ? `${labels.modes['as-is']} · ${labels.measureOptional}`
              : target.size
                ? `${target.size.width} × ${target.size.height} px`
                : labels.modes[requirement.mode]}
          </span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
        <div id="mf-measure" className="mf-measure" hidden={!measureOpen}>
          <div
            className="mf-segments"
            role="radiogroup"
            aria-label={labels.measure}
          >
            {(['as-is', 'px', 'cm'] as const).map((mode) => (
              <label key={mode} className="mf-segment">
                <input
                  type="radio"
                  name="mf-mode"
                  value={mode}
                  checked={requirement.mode === mode}
                  onChange={() => {
                    update({ mode, width: '', height: '' });
                    setView(centredView);
                    setSizeTried(false);
                  }}
                />
                <span>{labels.modes[mode]}</span>
              </label>
            ))}
          </div>
          <div
            className="mf-chips"
            role="group"
            aria-label={labels.shortcutsLabel}
          >
            {(Object.keys(sizeShortcuts) as SizeShortcut[]).map((name) => (
              <button
                key={name}
                type="button"
                className="mf-chip mf-chip-small"
                aria-pressed={activeShortcut === name}
                onClick={() => chooseShortcut(name)}
              >
                {labels.shortcuts[name]}
              </button>
            ))}
          </div>
          <p className="mf-note">{labels.shortcutNote}</p>
          {requirement.mode !== 'as-is' && (
            <div className="mf-size-fields">
              <label>
                <span>{labels.width}</span>
                <span className="mf-unit-input">
                  <input
                    id="mf-width"
                    inputMode={
                      requirement.mode === 'px' ? 'numeric' : 'decimal'
                    }
                    autoComplete="off"
                    value={requirement.width}
                    {...sizeInvalid('size')}
                    onChange={(event) =>
                      update({ width: event.currentTarget.value })
                    }
                  />
                  <span aria-hidden="true">{requirement.mode}</span>
                </span>
              </label>
              <span className="mf-times" aria-hidden="true">
                ×
              </span>
              <label>
                <span>{labels.height}</span>
                <span className="mf-unit-input">
                  <input
                    id="mf-height"
                    inputMode={
                      requirement.mode === 'px' ? 'numeric' : 'decimal'
                    }
                    autoComplete="off"
                    value={requirement.height}
                    {...sizeInvalid('size')}
                    onChange={(event) =>
                      update({ height: event.currentTarget.value })
                    }
                  />
                  <span aria-hidden="true">{requirement.mode}</span>
                </span>
              </label>
              {requirement.mode === 'cm' && (
                <label className="mf-ppi">
                  <span>{labels.ppi}</span>
                  <input
                    id="mf-ppi"
                    inputMode="numeric"
                    autoComplete="off"
                    value={requirement.ppi}
                    {...sizeInvalid('ppi')}
                    onChange={(event) =>
                      update({ ppi: event.currentTarget.value })
                    }
                  />
                </label>
              )}
            </div>
          )}
          {requirement.mode === 'cm' && target.size && (
            <p className="mf-note">
              {fill(
                labels.inPixels,
                target.size as unknown as Record<string, number>,
              )}
            </p>
          )}
        </div>
        {/* Outside the folding part, so folding never hides a mistake. */}
        {sizeError && (
          <span id="mf-size-error" className="mf-error">
            {sizeError}
          </span>
        )}
      </div>
    </form>
  );

  const limitText = limit !== undefined ? formatBytes(limit, locale) : '';
  const lighter = ready
    ? percentLighter(photo?.bytes ?? 0, ready.outcome.file.bytes)
    : undefined;

  let outcomeBody: ReactNode = null;
  if (result.kind === 'too-big') {
    outcomeBody = (
      <div className="mf-problem" role="status">
        <p>
          {result.proposal
            ? fill(labels.tooBig, {
                width: result.size.width,
                height: result.size.height,
                limit: formatBytes(result.limit, locale),
                width2: result.proposal.width,
                height2: result.proposal.height,
              })
            : fill(labels.tooBigNoProposal, {
                width: result.size.width,
                height: result.size.height,
                limit: formatBytes(result.limit, locale),
              })}
        </p>
        {result.proposal && (
          <button
            type="button"
            className="mf-button"
            onClick={() => {
              const proposal = result.proposal;
              if (!proposal) return;
              resultRef.current?.focus({ preventScroll: true });
              update({
                mode: 'px',
                width: String(proposal.width),
                height: String(proposal.height),
              });
            }}
          >
            {fill(
              labels.applyProposal,
              result.proposal as unknown as Record<string, number>,
            )}
          </button>
        )}
      </div>
    );
  } else if (result.kind === 'impossible') {
    outcomeBody = (
      <p className="mf-problem" role="status">
        {fill(labels.impossible, { limit: formatBytes(result.limit, locale) })}
      </p>
    );
  } else if (result.kind === 'failed') {
    outcomeBody = (
      <div className="mf-problem" role="alert">
        <p>{labels.failed}</p>
        <button
          type="button"
          className="mf-button"
          onClick={() => {
            resultRef.current?.focus({ preventScroll: true });
            setAttempt((n) => n + 1);
          }}
        >
          {labels.retry}
        </button>
      </div>
    );
  }

  // On a phone, step 2 shows the photo as it is against the limit; the drop
  // happens on arriving at «Lista». From 1100 px, the result shows at once.
  const showsResult = ready !== undefined && (wide || step === 2);
  const scaleBytes =
    showsResult && ready ? ready.outcome.file.bytes : (photo?.bytes ?? 0);
  const scale = photo && (
    <Scale
      key={photo.url}
      locale={locale}
      bytes={scaleBytes}
      from={showsResult && !wide ? photo.bytes : undefined}
      limit={limit}
      label={showsResult ? labels.ready : labels.weighs}
      limitLabel={
        limit !== undefined
          ? fill(labels.limitMark, { limit: limitText })
          : undefined
      }
    />
  );

  const actions = ready && (
    <div className="mf-actions">
      <a
        className="mf-button mf-primary"
        href={ready.url}
        download={labels.fileName}
        onClick={save}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
        </svg>
        {labels.save}
      </a>
      {canShareFiles && (
        <button
          type="button"
          className="mf-button"
          onClick={() => {
            navigator.share({ files: [ready.file] }).catch(() => {
              // Cancelling the share sheet is not an error.
            });
          }}
        >
          {labels.share}
        </button>
      )}
    </div>
  );

  const outcome = (
    <div
      ref={resultRef}
      className="mf-result"
      tabIndex={-1}
      aria-busy={result.kind === 'working' ? true : undefined}
    >
      {scale}
      {result.kind === 'working' && result.slow && (
        <p className="mf-working">{labels.working}</p>
      )}
      {ready && (
        <div
          className="mf-details"
          data-reveal={!wide && step === 2 ? '' : undefined}
        >
          <p className="mf-summary">
            {fill(labels.summary, {
              size: formatBytes(ready.outcome.file.bytes, locale),
              width: ready.outcome.size.width,
              height: ready.outcome.size.height,
            })}
            {lighter !== undefined && (
              <span> · {fill(labels.lighter, { n: lighter })}</span>
            )}
          </p>
          <ul className="mf-checks">
            <li>
              <CheckIcon />
              {fill(labels.checkWeight, { limit: limitText })}
            </li>
            <li>
              <CheckIcon />
              {fill(labels.checkSize, {
                width: ready.outcome.size.width,
                height: ready.outcome.size.height,
              })}
            </li>
            {hidden && (
              <li>
                <CheckIcon />
                {labels.hiddenAfter}
              </li>
            )}
          </ul>
          {ready.outcome.reduced && (
            <p className="mf-note">
              {fill(labels.reduced, {
                width: ready.outcome.size.width,
                height: ready.outcome.size.height,
              })}
            </p>
          )}
          {ready.outcome.lowQuality && (
            <p className="mf-warning">{labels.lowQuality}</p>
          )}
        </div>
      )}
      {outcomeBody}
    </div>
  );

  const compare = ready && photo && crop && (
    <Compare
      originalUrl={photo.url}
      source={photo.working}
      crop={crop}
      resultUrl={ready.url}
      result={ready.outcome.size}
      labels={labels}
      beforeCaption={formatBytes(photo.bytes, locale)}
      afterCaption={formatBytes(ready.outcome.file.bytes, locale)}
    />
  );

  const afterSave = saved && (
    <div className="mf-after-save" ref={afterSaveRef}>
      <p className="mf-after-save-title">{labels.afterSave}</p>
      <div className="mf-after-save-actions">
        <button
          type="button"
          className="mf-button"
          onClick={() => void shareLink(links.app)}
        >
          {labels.shareApp}
        </button>
        <button
          type="button"
          className="mf-button"
          onClick={() => void shareLink(links.site)}
        >
          {labels.shareSite}
        </button>
      </div>
      <p className="mf-copied" role="status">
        {linkNote?.copied ? labels.linkCopied : ''}
      </p>
      {linkNote && !linkNote.copied && (
        <p className="mf-manual-link">
          {labels.linkManual} <span>{linkNote.url}</span>
        </p>
      )}
    </div>
  );

  const live = (
    <p className="mf-visually-hidden" aria-live="polite">
      {announcement}
    </p>
  );
  const privacy = <p className="mf-privacy">{labels.privacy}</p>;

  /* ---- Composition ---- */

  if (wide) {
    return (
      <div ref={appRef} className="mf-app" data-layout="wide" {...dropTarget}>
        <div className="mf-left">{photo ? photoView : picker}</div>
        <div className="mf-right">
          {photo ? (
            <>
              {form}
              {outcome}
              {actions}
              {afterSave}
              {compare}
            </>
          ) : (
            <p className="mf-waiting">{labels.weightQuestion}</p>
          )}
        </div>
        {privacy}
        {live}
      </div>
    );
  }

  const stepTitles = labels.steps;
  // A weight, and a size when one is asked for: the same as a calculation.
  const canReduce = runnable;
  return (
    <div
      ref={appRef}
      className="mf-app"
      data-layout="steps"
      data-step={step}
      {...dropTarget}
    >
      <nav
        className="mf-steps"
        aria-label={fill(labels.stepOf, { n: step + 1 })}
      >
        <ol>
          {stepTitles.map((title, index) => (
            <li key={title}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                data-done={index < step ? '' : undefined}
                disabled={
                  index === step ||
                  (index > 0 && !photo) ||
                  (index === 2 && !canReduce)
                }
                aria-label={title}
                onClick={() => go(index as Step)}
              >
                <span />
              </button>
            </li>
          ))}
        </ol>
        <p className="mf-steps-now">
          <span>{stepTitles[step]}</span>
          <span>{fill(labels.stepOf, { n: step + 1 })}</span>
        </p>
      </nav>
      <div className="mf-stage" ref={stage}>
        {step === 0 && picker}
        {step === 1 && photo && (
          <>
            <h2 className="mf-visually-hidden" data-step-title tabIndex={-1}>
              {stepTitles[1]}
            </h2>
            {photoView}
            {scale}
            {form}
          </>
        )}
        {step === 2 && photo && (
          <>
            <h2 className="mf-visually-hidden" data-step-title tabIndex={-1}>
              {stepTitles[2]}
            </h2>
            {outcome}
            {afterSave}
            {compare}
            {ready && (
              <button
                type="button"
                className="mf-button mf-quiet"
                onClick={another}
              >
                {labels.another}
              </button>
            )}
          </>
        )}
      </div>
      {privacy}
      {step > 0 && (
        <div className="mf-nav">
          <button
            type="button"
            className="mf-button mf-quiet"
            onClick={() => go((step - 1) as Step)}
          >
            {labels.back}
          </button>
          {step === 1 ? (
            <button
              type="button"
              className="mf-button mf-primary"
              aria-disabled={!canReduce}
              onClick={() => {
                if (canReduce) go(2);
                else if (!weight.ok)
                  document.getElementById('mf-weight')?.focus();
                else if (target.error) {
                  // Open «Medida» if it is folded, and go to what is missing.
                  const missing = target.error.input;
                  flushSync(() => {
                    setSizeTried(true);
                    setMeasureOpen(true);
                  });
                  document.getElementById(missing)?.focus();
                }
              }}
            >
              {labels.reduce}
            </button>
          ) : ready ? (
            <>
              {canShareFiles && (
                <button
                  type="button"
                  className="mf-button"
                  onClick={() => {
                    navigator.share({ files: [ready.file] }).catch(() => {
                      // Cancelling the share sheet is not an error.
                    });
                  }}
                >
                  {labels.share}
                </button>
              )}
              <a
                className="mf-button mf-primary"
                href={ready.url}
                download={labels.fileName}
                onClick={save}
              >
                {labels.save}
              </a>
            </>
          ) : null}
        </div>
      )}
      {live}
    </div>
  );
}
