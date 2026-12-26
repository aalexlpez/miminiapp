/**
 * MimoPDF, named Taller PDF until 2026-12-17 (ficha v01). A table where every page of every PDF
 * or photo lies side by side, to reorder, rotate, remove and download. Files
 * are processed in this browser only (ADR-MMA-031); nothing is stored.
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
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { formatBytes } from './domain/format';
import { counter, fillName, safeName } from './domain/names';
import { zip } from './domain/zip';
import { drawImages, type Resolution } from './browser/images';
import {
  record,
  redo,
  startHistory,
  undo,
  type History,
} from './domain/history';
import { addLoad, exceeded, type Limit, type Load } from './domain/limits';
import {
  defaultSheet,
  placePhoto,
  type SheetOptions,
  type SheetSize,
} from './domain/sheet';
import {
  movePage,
  removePages,
  rotatePages,
  usedSources,
  type TablePage,
} from './domain/table';
import { loadPdfJs, OpenError } from './browser/pdfjs';
import {
  openSource,
  releaseSource,
  SourceError,
  type Source,
} from './browser/sources';
import {
  cancelThumb,
  drawPdfThumb,
  drawPhotoThumb,
  pauseThumbs,
  requestThumb,
  resumeThumbs,
  ThumbCancelled,
} from './browser/thumbs';
import {
  writeExample,
  writePdf,
  warmWriter,
  writePdfs,
  WriterError,
} from './browser/writer';
import {
  DoneDialog,
  type Saved,
  type ShareLink,
} from './components/DoneDialog';
import {
  defaultChoices,
  SaveDialog,
  type SaveChoices,
} from './components/SaveDialog';
import { Card, type CardAction } from './components/Card';
import { Icon } from './components/Icons';
import { fill, SOURCE_COLOURS } from './components/text';
import { Viewer } from './components/Viewer';
import type { TallerPdfLabels } from './i18n/es';

type Pages = readonly TablePage[];

interface Drag {
  readonly id: string;
  readonly pointerId: number;
  readonly grabX: number;
  readonly grabY: number;
  readonly width: number;
  readonly height: number;
  x: number;
  y: number;
  over: number;
}

interface Pending {
  readonly id: string;
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly touch: boolean;
  readonly element: HTMLElement;
  timer?: ReturnType<typeof setTimeout>;
}

const UNDO_TOAST_MS = 6000;

/** «Quitaste…» with the pages it took away. */
interface Toast {
  readonly text: string;
  readonly ids: readonly string[];
}
const HOLD_MS = 300;
const EDGE = 64;

let sequence = 0;
const nextId = (prefix: string) => `${prefix}${(++sequence).toString(36)}`;
const thumbKey = (page: TablePage) => `${page.sourceId}:${page.sourceIndex}`;

const coarseQuery = () =>
  typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : null;
const coarsePointer = () => coarseQuery()?.matches ?? false;
function subscribeCoarse(change: () => void) {
  const query = coarseQuery();
  query?.addEventListener('change', change);
  return () => query?.removeEventListener('change', change);
}

/** A photo's page: the sheet's proportion and the photo's place on it. */
function pageShape(source: Source, index: number, sheet: SheetOptions) {
  if (source.doc) return undefined;
  const size = source.sizes[index];
  if (!size) return undefined;
  const place = placePhoto(size.width, size.height, sheet);
  const percent = (value: number, of: number) =>
    `${((value / of) * 100).toFixed(3)}%`;
  const top = place.pageHeight - place.y - place.height;
  return {
    ratio: place.pageWidth / place.pageHeight,
    inset: [
      percent(top, place.pageHeight),
      percent(place.pageWidth - place.x - place.width, place.pageWidth),
      percent(place.y, place.pageHeight),
      percent(place.x, place.pageWidth),
    ].join(' '),
  };
}

const reducedMotion = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

const pdfFile = (bytes: Uint8Array, name: string) =>
  new File([bytes as Uint8Array<ArrayBuffer>], name, {
    type: 'application/pdf',
  });

export interface AppProps {
  readonly labels: TallerPdfLabels;
  readonly locale: string;
  readonly links: { readonly app: ShareLink; readonly site: ShareLink };
}

export default function App({ labels, locale, links }: AppProps) {
  const [history, setHistory] = useState<History<Pages>>(() =>
    startHistory([]),
  );
  const pages = history.present;
  // The ref serves the async work; the state copy is what the render reads.
  const sources = useRef(new Map<string, Source>());
  const [sourceMap, setSourceMap] = useState<ReadonlyMap<string, Source>>(
    () => new Map(),
  );
  const [thumbs, setThumbs] = useState(() => new Map<string, string>());
  const thumbsRef = useRef(thumbs);
  useLayoutEffect(() => {
    thumbsRef.current = thumbs;
  }, [thumbs]);
  const asked = useRef(new Set<string>());
  const [selection, setSelection] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState<string | null>(null);
  const [notices, setNotices] = useState<readonly string[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState<'opening' | 'writing' | null>(null);
  const [saving, setSaving] = useState(false);
  const [choices, setChoices] = useState<SaveChoices>(defaultChoices);
  const [progress, setProgress] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  // Remembered only while the page stays open (ficha, «Hoja para fotos»).
  const [sheet, setSheet] = useState<SheetOptions>(defaultSheet);
  const [viewing, setViewing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [dealt, setDealt] = useState<ReadonlyMap<string, number>>(new Map());
  const [drag, setDrag] = useState<Drag | null>(null);
  const camera = useSyncExternalStore(
    subscribeCoarse,
    coarsePointer,
    () => false,
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLOListElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const pending = useRef<Pending | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const startOverButton = useRef<HTMLButtonElement>(null);
  // Where the focus goes after the next render if it was lost: the control
  // that started a save or a confirmation, or else the active page.
  const restoreFocus = useRef<HTMLElement | 'page' | null>(null);
  // The control that started the running save («Listo» returns to it).
  const saveFrom = useRef<HTMLElement | null>(null);
  const pagesRef = useRef(pages);
  useLayoutEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  // Start downloading the viewer and the writer as soon as the page is
  // interactive (A6), so both are ready offline once the page has loaded.
  useEffect(() => {
    void loadPdfJs();
    warmWriter();
  }, []);

  // Leaving with pages on the table asks first (D-T8, the browser's own prompt).
  useEffect(() => {
    if (pages.length === 0) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pages.length]);

  // The dealing animation runs once; moving a card must not replay it.
  useEffect(() => {
    if (dealt.size === 0) return;
    const timer = setTimeout(() => setDealt(new Map()), 1000);
    return () => clearTimeout(timer);
  }, [dealt]);

  // Release every source and thumbnail when the page goes away.
  useEffect(() => {
    const own = sources.current;
    return () => {
      for (const source of own.values()) releaseSource(source);
    };
  }, []);

  const present = useMemo(() => new Set(pages.map((page) => page.id)), [pages]);
  const selected = useMemo(
    () => new Set([...selection].filter((id) => present.has(id))),
    [selection, present],
  );
  // The page with the table's Tab stop. One that an undo or redo took away
  // gives it to the first page, so the table never leaves the Tab order.
  const current =
    active !== null && present.has(active) ? active : pages[0]?.id;

  // A change that took away the focused control (a page, a menu, «Deshacer»,
  // a dialog) gives the focus back instead of leaving it at the top of the
  // page (ficha, 2026-12-21).
  useLayoutEffect(() => {
    const target = restoreFocus.current;
    if (!target) return;
    restoreFocus.current = null;
    const focused = document.activeElement;
    if (focused && focused !== document.body && focused.isConnected) return;
    if (document.querySelector('dialog[open]')) return;
    if (target !== 'page' && target.isConnected && !target.matches(':disabled'))
      target.focus();
    else if (current)
      cards.current
        .get(current)
        ?.querySelector<HTMLElement>('[data-card-focus]')
        ?.focus();
    else choose.current?.focus();
  });

  // The page takes the focus in the next frame, once it is in its place, and
  // only the last page asked for does. A control the person chose meanwhile
  // keeps the focus: on a slow device the page took it back, and `Enter`
  // opened the viewer instead of that page's menu.
  const focusFrame = useRef(0);
  const focusPage = useCallback((id: string | undefined) => {
    if (!id) return;
    setActive(id);
    const before = document.activeElement;
    cancelAnimationFrame(focusFrame.current);
    focusFrame.current = requestAnimationFrame(() => {
      const target = cards.current
        .get(id)
        ?.querySelector<HTMLElement>('[data-card-focus]');
      const focused = document.activeElement;
      const chosen =
        focused !== null &&
        focused !== document.body &&
        focused !== before &&
        focused !== target;
      if (!chosen) target?.focus();
    });
  }, []);

  const announce = useCallback((text: string) => {
    // Clear first so the same words are read again.
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(text));
  }, []);

  // Every change of the table goes through here, so that a file no step can
  // bring back is released at once: its document, thumbnails and addresses
  // (PRIV-01, «Las direcciones blob: se liberan… al quitar archivos»).
  const historyRef = useRef(history);
  const committed = useRef(new Set<string>());
  const changeHistory = useCallback(
    (change: (current: History<Pages>) => History<Pages>) => {
      const next = change(historyRef.current);
      if (next === historyRef.current) return;
      historyRef.current = next;
      pagesRef.current = next.present;
      setHistory(next);
      // Any change closes «Quitaste…», so its «Deshacer» cannot take away
      // what came after (ficha, 2026-12-21); `remove` opens a new one.
      setToast(null);
      const present = new Set(next.present.map((page) => page.id));
      setViewing((id) => (id && present.has(id) ? id : null));
      restoreFocus.current ??= 'page';
      const kept = new Set<string>();
      for (const list of [...next.past, next.present, ...next.future]) {
        for (const page of list) kept.add(page.sourceId);
      }
      for (const id of kept) committed.current.add(id);
      // A file that only an undo or redo step can bring back keeps its
      // `File` but not its open document: pdf.js holds a copy of every byte,
      // and opens it again from the file if the page returns.
      const shown = usedSources(next.present);
      for (const id of kept) {
        if (!shown.has(id)) sources.current.get(id)?.doc?.release();
      }
      // Files still opening are not on the table yet and stay.
      const gone = [...committed.current].filter((id) => !kept.has(id));
      if (gone.length === 0) return;
      const isGone = (key: string) =>
        gone.some((id) => key.startsWith(`${id}:`));
      for (const id of gone) {
        const source = sources.current.get(id);
        if (source) releaseSource(source);
        sources.current.delete(id);
        committed.current.delete(id);
      }
      for (const key of [...asked.current].filter(isGone)) {
        cancelThumb(key);
        asked.current.delete(key);
      }
      for (const [key, url] of thumbsRef.current) {
        if (isGone(key) && url !== 'failed') URL.revokeObjectURL(url);
      }
      setSourceMap(new Map(sources.current));
      setThumbs((map) => new Map([...map].filter(([key]) => !isGone(key))));
    },
    [],
  );

  const commit = useCallback(
    (next: Pages) => changeHistory((current) => record(current, next)),
    [changeHistory],
  );

  const load = useCallback((list: Pages): Load => {
    const used = usedSources(list);
    let bytes = 0;
    for (const id of used) bytes += sources.current.get(id)?.bytes ?? 0;
    return { files: used.size, pages: list.length, bytes };
  }, []);

  const limitText = useCallback(
    (limit: Limit) =>
      fill(labels.errors.limit, {
        limit: {
          files: labels.errors.limitFiles,
          pages: labels.errors.limitPages,
          bytes: labels.errors.limitBytes,
        }[limit],
      }),
    [labels],
  );

  // One file job at a time: files dropped or pasted while others open, or
  // while a PDF is written, wait their turn. So the limits count everything
  // already on the table and «busy» is not cleared under a running job.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const inLine = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const openFiles = useCallback(
    async (files: readonly File[]) => {
      if (files.length === 0) return;
      setBusy('opening');
      setNotices([]);
      const found: string[] = [];
      let current = load(pagesRef.current);
      const added: TablePage[] = [];
      let limitHit: Limit | null = null;
      for (const file of files) {
        const before = exceeded(current, {
          files: 1,
          pages: 0,
          bytes: file.size,
        });
        if (before) {
          limitHit ??= before;
          continue;
        }
        const id = nextId('s');
        let source: Source;
        try {
          source = await openSource(file, id, sources.current.size);
        } catch (error) {
          const problem =
            error instanceof SourceError ? error.problem : 'damaged';
          found.push(
            problem === 'protected'
              ? labels.errors.protected
              : fill(labels.errors[problem], { name: file.name }),
          );
          continue;
        }
        const extra = {
          files: 1,
          pages: source.sizes.length,
          bytes: source.bytes,
        };
        const over = exceeded(current, extra);
        if (over) {
          limitHit ??= over;
          releaseSource(source);
          continue;
        }
        sources.current.set(id, source);
        current = addLoad(current, extra);
        for (let index = 0; index < source.sizes.length; index++) {
          added.push({
            id: nextId('p'),
            sourceId: id,
            sourceIndex: index,
            turn: 0,
          });
        }
      }
      if (limitHit) found.push(limitText(limitHit));
      setNotices([...new Set(found)]);
      if (added.length > 0) {
        setSourceMap(new Map(sources.current));
        setDealt(new Map(added.slice(0, 16).map((page, i) => [page.id, i])));
        commit([...pagesRef.current, ...added]);
        setActive((id) => id ?? added[0]!.id);
        // `commit` has already put the new pages in `pagesRef`.
        const total = pagesRef.current.length;
        announce(
          total === 1
            ? labels.announce.addedOne
            : fill(labels.announce.added, { n: total }),
        );
      }
      setBusy(null);
    },
    [announce, commit, labels, limitText, load],
  );

  const addFiles = useCallback(
    (files: readonly File[]) => inLine(() => openFiles(files)),
    [inLine, openFiles],
  );

  // A save runs once per press, after any files still opening; a second
  // press while it runs (a quick double click) is ignored.
  const saveRunning = useRef(false);
  const saveOnce = useCallback(
    (task: () => Promise<void>) => {
      if (saveRunning.current) return;
      saveRunning.current = true;
      void inLine(task).finally(() => {
        saveRunning.current = false;
      });
    },
    [inLine],
  );

  const onVisible = useCallback((page: TablePage) => {
    const key = thumbKey(page);
    if (asked.current.has(key)) return;
    const source = sources.current.get(page.sourceId);
    if (!source) return;
    asked.current.add(key);
    requestThumb(key, () =>
      source.doc
        ? drawPdfThumb(source.doc, page.sourceIndex)
        : drawPhotoThumb(source.file),
    ).then(
      (url) => setThumbs((map) => new Map(map).set(key, url)),
      (error: unknown) => {
        if (error instanceof ThumbCancelled) asked.current.delete(key);
        else setThumbs((map) => new Map(map).set(key, 'failed'));
      },
    );
  }, []);

  // Paste in the computer (ficha, «Formas de agregar»).
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length === 0) return;
      event.preventDefault();
      void addFiles(files);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [addFiles]);

  const showRemoved = useCallback(
    (ids: readonly string[]) => {
      const text =
        ids.length === 1
          ? labels.removedOne
          : fill(labels.removed, { n: ids.length });
      setToast({ text, ids });
      announce(text);
    },
    [announce, labels],
  );

  // «Quitaste…» lasts 6 s, and waits while the keyboard is on «Deshacer» or
  // the pointer over the note (ficha, 2026-12-21; WCAG 2.2.1).
  const toastLeft = useRef(UNDO_TOAST_MS);
  const [toastHeld, setToastHeld] = useState<{
    readonly toast: Toast;
    readonly focus: boolean;
    readonly pointer: boolean;
  }>();
  const toastWaits =
    toast !== null &&
    toastHeld?.toast === toast &&
    (toastHeld.focus || toastHeld.pointer);
  const holdToast = (change: { focus?: boolean; pointer?: boolean }) => {
    if (!toast) return;
    setToastHeld((before) => ({
      toast,
      focus: before?.toast === toast ? before.focus : false,
      pointer: before?.toast === toast ? before.pointer : false,
      ...change,
    }));
  };
  useEffect(() => {
    toastLeft.current = UNDO_TOAST_MS;
  }, [toast]);
  useEffect(() => {
    if (!toast || toastWaits) return;
    const started = Date.now();
    const timer = setTimeout(() => {
      restoreFocus.current ??= 'page';
      setToast(null);
    }, toastLeft.current);
    return () => {
      clearTimeout(timer);
      toastLeft.current = Math.max(
        0,
        toastLeft.current - (Date.now() - started),
      );
    };
  }, [toast, toastWaits]);

  const remove = useCallback(
    (ids: ReadonlySet<string>) => {
      const list = pagesRef.current;
      if (ids.size === 0) return;
      const next = removePages(list, ids);
      // Keep the focus on the table: the next page, or the previous one.
      const first = list.findIndex((page) => ids.has(page.id));
      setActive(next[Math.min(first, next.length - 1)]?.id ?? null);
      commit(next);
      showRemoved(
        list.filter((page) => ids.has(page.id)).map((page) => page.id),
      );
    },
    [commit, showRemoved],
  );

  const rotate = useCallback(
    (ids: ReadonlySet<string>) => {
      const list = pagesRef.current;
      commit(rotatePages(list, ids));
      if (ids.size === 1) {
        const index = list.findIndex((page) => ids.has(page.id));
        announce(fill(labels.announce.rotated, { n: index + 1 }));
      } else {
        announce(fill(labels.announce.rotatedMany, { n: ids.size }));
      }
    },
    [announce, commit, labels],
  );

  const move = useCallback(
    (id: string, to: number) => {
      const list = pagesRef.current;
      const from = list.findIndex((page) => page.id === id);
      const target = Math.max(0, Math.min(list.length - 1, to));
      if (from < 0 || from === target) return;
      commit(movePage(list, id, target));
      announce(fill(labels.announce.moved, { from: from + 1, to: target + 1 }));
    },
    [announce, commit, labels],
  );

  const toggle = useCallback((id: string) => {
    setSelection((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const step = useCallback(
    (direction: 'undo' | 'redo') => {
      changeHistory((current) =>
        direction === 'undo' ? undo(current) : redo(current),
      );
      announce(
        direction === 'undo' ? labels.announce.undone : labels.announce.redone,
      );
    },
    [announce, changeHistory, labels],
  );

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z anywhere on the page, except while typing.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'textarea, input:not([type=checkbox]), [contenteditable]',
        )
      )
        return;
      const key = event.key.toLowerCase();
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        step(key === 'y' || event.shiftKey ? 'redo' : 'undo');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const onAction = useCallback(
    (id: string, action: CardAction) => {
      const list = pagesRef.current;
      const index = list.findIndex((page) => page.id === id);
      if (action === 'rotate') rotate(new Set([id]));
      else if (action === 'remove') remove(new Set([id]));
      else if (action === 'earlier' || action === 'later') {
        move(id, index + (action === 'earlier' ? -1 : 1));
        focusPage(id);
      } else setViewing(id);
    },
    [focusPage, move, remove, rotate],
  );

  const startOver = useCallback(() => {
    changeHistory(() => startHistory([]));
    setSelection(new Set());
    setActive(null);
    setNotices([]);
    setConfirming(false);
    announce(labels.announce.emptied);
  }, [announce, changeHistory, labels]);

  const problemText = (error: unknown) =>
    (error instanceof WriterError || error instanceof OpenError) &&
    error.problem === 'timeout'
      ? labels.errors.timeout
      : (error instanceof WriterError || error instanceof OpenError) &&
          error.problem === 'protected'
        ? labels.errors.protected
        : labels.errors.write;

  /** `{name}`: the first file of these pages, without its extension. */
  const nameOf = (list: Pages) =>
    safeName(sources.current.get(list[0]!.sourceId)?.name ?? '');

  const sourcesOf = (list: Pages) =>
    [...usedSources(list)].map((id) => sources.current.get(id)!);

  // The file goes out at once; its address is freed right after (PRIV-01).
  function deliver(file: File, count: number, reduced = false) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaving(false);
    setSaved({
      file,
      pages: count,
      size: formatBytes(file.size, locale),
      reduced,
    });
  }

  async function download(only?: ReadonlySet<string>) {
    const list = only ? pages.filter((page) => only.has(page.id)) : pages;
    if (list.length === 0) return;
    setBusy('writing');
    setNotices([]);
    try {
      const used = sourcesOf(list);
      const bytes = await writePdf(used, list, sheet);
      const name =
        used.length === 1
          ? fillName(labels.files.edited, { name: nameOf(list) })
          : labels.files.merged;
      deliver(pdfFile(bytes, name), list.length);
    } catch (error) {
      setNotices([problemText(error)]);
    } finally {
      // The button was disabled meanwhile, which took the focus away.
      restoreFocus.current = saveFrom.current;
      setBusy(null);
    }
  }

  async function split(groups: readonly number[][]) {
    const parts = groups.map((group) => group.map((index) => pages[index]!));
    setBusy('writing');
    setNotices([]);
    try {
      const all = parts.flat();
      // `{name}` is the table's first file, whatever the parts' order.
      const name = nameOf(pages);
      const files = await writePdfs(sourcesOf(all), parts, sheet);
      const partName = (k: number) => fillName(labels.files.part, { name, k });
      const file =
        files.length === 1
          ? pdfFile(files[0]!, partName(1))
          : new File(
              [zip(files.map((data, i) => ({ name: partName(i + 1), data })))],
              fillName(labels.files.split, { name }),
              { type: 'application/zip' },
            );
      deliver(file, all.length);
    } catch (error) {
      setNotices([problemText(error)]);
      setSaving(false);
    } finally {
      // The button was disabled meanwhile, which took the focus away.
      restoreFocus.current = saveFrom.current;
      setBusy(null);
    }
  }

  async function saveImages(resolution: Resolution) {
    const list =
      selected.size > 0 ? pages.filter((page) => selected.has(page.id)) : pages;
    if (list.length === 0) return;
    setBusy('writing');
    setNotices([]);
    try {
      const name = nameOf(pages);
      const pdf = await writePdf(sourcesOf(list), list, sheet);
      const { images, reduced } = await drawImages(pdf, resolution, (k, n) =>
        setProgress(fill(labels.save.drawing, { k, n })),
      );
      const imageName = (i: number) =>
        fillName(labels.files.image, {
          name,
          kk: counter(pages.indexOf(list[i]!) + 1, pages.length),
        });
      const file =
        images.length === 1
          ? new File([images[0]!], imageName(0), { type: 'image/jpeg' })
          : new File(
              [
                zip(
                  await Promise.all(
                    images.map(async (image, i) => ({
                      name: imageName(i),
                      data: new Uint8Array(await image.arrayBuffer()),
                    })),
                  ),
                ),
              ],
              fillName(labels.files.images, { name }),
              { type: 'application/zip' },
            );
      deliver(file, list.length, reduced);
    } catch (error) {
      setNotices([
        error instanceof WriterError || error instanceof OpenError
          ? problemText(error)
          : labels.errors.images,
      ]);
      setSaving(false);
    } finally {
      restoreFocus.current = saveFrom.current;
      setProgress(null);
      setBusy(null);
    }
  }

  async function example() {
    setBusy('opening');
    try {
      const [contract, proof] = await writeExample();
      await addFiles([
        new File(
          [contract as Uint8Array<ArrayBuffer>],
          labels.example.contract,
          {
            type: 'application/pdf',
          },
        ),
        new File([proof as Uint8Array<ArrayBuffer>], labels.example.proof, {
          type: 'application/pdf',
        }),
      ]);
    } catch {
      setNotices([labels.errors.write]);
      setBusy(null);
    }
  }

  // ---- Dragging: mouse at once, touch after holding 300 ms (ficha, «Ordenar»).

  const shown = useMemo(
    () => (drag ? movePage(pages, drag.id, drag.over) : pages),
    [drag, pages],
  );

  // The slot under the pointer: the nearest card in the order shown, the gap
  // included. Layout boxes, not the moving ones, so the FLIP motion of the
  // other cards cannot make the target flicker.
  const targetIndex = useCallback((x: number, y: number) => {
    const items = [...(grid.current?.children ?? [])] as HTMLElement[];
    const origin = items[0]?.offsetParent?.getBoundingClientRect();
    if (!origin) return 0;
    let best = 0;
    let distance = Infinity;
    items.forEach((item, index) => {
      const cx = origin.left + item.offsetLeft + item.offsetWidth / 2;
      const cy = origin.top + item.offsetTop + item.offsetHeight / 2;
      const d = Math.hypot(cx - x, (cy - y) * 1.5);
      if (d < distance) {
        distance = d;
        best = index;
      }
    });
    return best;
  }, []);

  const beginDrag = useCallback((start: Pending) => {
    const rect = start.element.getBoundingClientRect();
    const index = pagesRef.current.findIndex((page) => page.id === start.id);
    const next: Drag = {
      id: start.id,
      pointerId: start.pointerId,
      grabX: start.startX - rect.left,
      grabY: start.startY - rect.top,
      width: rect.width,
      height: rect.height,
      x: start.startX,
      y: start.startY,
      over: index,
    };
    dragRef.current = next;
    setDrag(next);
    pauseThumbs();
    try {
      start.element.setPointerCapture(start.pointerId);
    } catch {
      // The pointer may already be gone; the drag ends on the next event.
    }
  }, []);

  const onGrab = useCallback(
    (id: string, event: ReactPointerEvent<HTMLElement>) => {
      if (
        event.button !== 0 ||
        (event.target as HTMLElement).closest('.tp-check, .tp-round, .tp-menu')
      )
        return;
      const touch = event.pointerType !== 'mouse';
      const start: Pending = {
        id,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        touch,
        element: event.currentTarget,
      };
      pending.current = start;
      if (touch)
        start.timer = setTimeout(() => {
          if (pending.current === start) beginDrag(start);
        }, HOLD_MS);
    },
    [beginDrag],
  );

  const hasPages = pages.length > 0;
  useEffect(() => {
    let frame = 0;
    let lastY = 0;
    const scroll = () => {
      frame = 0;
      const current = dragRef.current;
      if (!current) return;
      const speed =
        lastY < EDGE
          ? -(EDGE - lastY) / 3
          : lastY > innerHeight - EDGE
            ? (lastY - innerHeight + EDGE) / 3
            : 0;
      if (speed) {
        window.scrollBy(0, speed);
        current.over = targetIndex(current.x, current.y);
        setDrag({ ...current });
        frame = requestAnimationFrame(scroll);
      }
    };
    const onMove = (event: PointerEvent) => {
      const start = pending.current;
      const current = dragRef.current;
      if (current && event.pointerId === current.pointerId) {
        current.x = event.clientX;
        current.y = event.clientY;
        current.over = targetIndex(event.clientX, event.clientY);
        lastY = event.clientY;
        setDrag({ ...current });
        if (!frame) frame = requestAnimationFrame(scroll);
        return;
      }
      if (!start || event.pointerId !== start.pointerId) return;
      const moved = Math.hypot(
        event.clientX - start.startX,
        event.clientY - start.startY,
      );
      if (start.touch) {
        // Moving before the hold ends is a scroll, not a drag.
        if (moved > 10) {
          clearTimeout(start.timer);
          pending.current = null;
        }
      } else if (moved > 4) {
        beginDrag(start);
      }
    };
    const onEnd = (event: PointerEvent) => {
      const start = pending.current;
      if (start && event.pointerId === start.pointerId) {
        clearTimeout(start.timer);
        pending.current = null;
      }
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      dragRef.current = null;
      setDrag(null);
      resumeThumbs();
      if (event.type === 'pointerup') move(current.id, current.over);
      // The click that follows a drag must not open the page.
      const swallow = (click: Event) => {
        click.stopPropagation();
        click.preventDefault();
      };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, true), 0);
    };
    // While dragging by touch, the page must not scroll under the finger.
    const onTouchMove = (event: TouchEvent) => {
      if (dragRef.current) event.preventDefault();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    const table = grid.current;
    table?.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      table?.removeEventListener('touchmove', onTouchMove);
    };
  }, [beginDrag, move, targetIndex, hasPages]);

  // Other pages step aside with a 160 ms move (FLIP, `transform` only).
  // Places are layout offsets, which neither a running move nor the page's
  // scroll changes: measuring the moving boxes made every pointer move start
  // a new move from the wrong place, and the cards swung off the table.
  const places = useRef(new Map<string, { x: number; y: number }>());
  const flips = useRef(new Map<string, Animation>());
  useLayoutEffect(() => {
    const before = places.current;
    const after = new Map<string, { x: number; y: number }>();
    const animate = !reducedMotion();
    for (const [id, element] of cards.current) {
      const place = { x: element.offsetLeft, y: element.offsetTop };
      after.set(id, place);
      const old = before.get(id);
      if (!old) continue;
      let dx = old.x - place.x;
      let dy = old.y - place.y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      // A card still on its way starts the new move from where it is seen.
      const running = flips.current.get(id);
      if (running) {
        const shift = getComputedStyle(element).transform;
        if (shift && shift !== 'none') {
          const matrix = new DOMMatrixReadOnly(shift);
          dx += matrix.m41;
          dy += matrix.m42;
        }
        running.cancel();
        flips.current.delete(id);
      }
      if (!animate || id === drag?.id) continue;
      const flip = element.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 160, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
      flips.current.set(id, flip);
      flip.onfinish = () => {
        if (flips.current.get(id) === flip) flips.current.delete(id);
      };
    }
    places.current = after;
  }, [shown, drag?.id]);

  const register = useCallback((id: string, element: HTMLLIElement | null) => {
    if (element) cards.current.set(id, element);
    else cards.current.delete(id);
  }, []);

  // A page that takes the focus scrolls clear of the bar that stays at the
  // bottom: the bar's height goes to the cards' scroll margin (CSS).
  useEffect(() => {
    const node = bar.current;
    const app = node?.closest<HTMLElement>('.tp-app');
    if (!node || !app) return;
    const observer = new ResizeObserver(() =>
      app.style.setProperty('--tp-bar-height', `${node.offsetHeight}px`),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasPages]);

  // ---- Keyboard on the table (ficha, «Pantalla y accesibilidad»).

  const columns = useCallback(() => {
    const first = grid.current?.firstElementChild as HTMLElement | null;
    if (!first) return 1;
    let count = 0;
    for (const child of grid.current!.children) {
      if ((child as HTMLElement).offsetTop !== first.offsetTop) break;
      count++;
    }
    return Math.max(1, count);
  }, []);

  function onTableKey(event: KeyboardEvent<HTMLOListElement>) {
    const target = event.target as HTMLElement;
    const active = current;
    if (!target.matches('[data-card-focus]') || !active) return;
    const index = pages.findIndex((page) => page.id === active);
    if (index < 0) return;
    const cols = columns();
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -cols,
      ArrowDown: cols,
    };
    const offset = offsets[event.key];
    if (offset !== undefined) {
      event.preventDefault();
      const to = Math.max(0, Math.min(pages.length - 1, index + offset));
      if (event.altKey) {
        move(active, to);
        focusPage(active);
      } else focusPage(pages[to]?.id);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      focusPage(event.key === 'Home' ? pages[0]?.id : pages.at(-1)?.id);
    } else if (event.key === ' ') {
      event.preventDefault();
      toggle(active);
    } else if (
      event.key.toLowerCase() === 'r' &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      rotate(new Set([active]));
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      // `remove` makes the next page the active one, and it takes the focus.
      remove(new Set([active]));
    }
  }

  // ---- Dropping files anywhere on the tool.

  function onDragOver(event: DragEvent<HTMLElement>) {
    if (![...event.dataTransfer.types].includes('Files')) return;
    event.preventDefault();
    setDropping(true);
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    if (![...event.dataTransfer.types].includes('Files')) return;
    event.preventDefault();
    setDropping(false);
    void addFiles([...event.dataTransfer.files]);
  }

  const viewIndex = viewing
    ? pages.findIndex((page) => page.id === viewing)
    : -1;
  const viewPage = viewIndex >= 0 ? pages[viewIndex] : undefined;
  const viewSource = viewPage && sourceMap.get(viewPage.sourceId);
  const empty = pages.length === 0;
  const hasPhotos = pages.some((page) => !sourceMap.get(page.sourceId)?.doc);
  const count = pages.length;
  const chosen = selected.size;
  const dragged = drag ? pages.find((page) => page.id === drag.id) : undefined;
  const draggedThumb = dragged && thumbs.get(thumbKey(dragged));

  // «Quitaste…»: over the bar, or alone when the table was left empty.
  const toastNote = toast && (
    <p
      className="tp-toast"
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) holdToast({ focus: true });
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          holdToast({ focus: false });
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') holdToast({ pointer: true });
      }}
      onPointerLeave={() => holdToast({ pointer: false })}
    >
      <span>{toast.text}</span>
      <button
        type="button"
        className="tp-link"
        onClick={() => {
          // The focus goes to the first page that comes back.
          setActive(toast.ids[0] ?? null);
          step('undo');
        }}
      >
        {labels.tools.undo}
      </button>
    </p>
  );

  const pickers = (
    <>
      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        data-testid="tp-files"
        onChange={(event) => {
          void addFiles([...(event.currentTarget.files ?? [])]);
          event.currentTarget.value = '';
        }}
      />
      <input
        ref={cameraInput}
        type="file"
        hidden
        accept="image/*"
        capture="environment"
        onChange={(event) => {
          void addFiles([...(event.currentTarget.files ?? [])]);
          event.currentTarget.value = '';
        }}
      />
    </>
  );

  return (
    <div
      className="tp-app"
      data-dropping={dropping || undefined}
      data-dragging={drag ? '' : undefined}
      onDragOver={onDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setDropping(false);
      }}
      onDrop={onDrop}
    >
      {pickers}
      {empty ? (
        <>
          <section className="tp-drop" aria-labelledby="tp-drop-title">
            <svg className="tp-drop-art" viewBox="0 0 96 72" aria-hidden="true">
              <rect
                x="8"
                y="14"
                width="34"
                height="46"
                rx="3"
                transform="rotate(-8 25 37)"
              />
              <rect x="31" y="8" width="34" height="46" rx="3" />
              <rect
                x="54"
                y="14"
                width="34"
                height="46"
                rx="3"
                transform="rotate(8 71 37)"
              />
            </svg>
            <h2 id="tp-drop-title">
              {dropping ? labels.drop.dropping : labels.drop.title}
            </h2>
            <p className="tp-note">{labels.drop.promise}</p>
            <div className="tp-row tp-center">
              <button
                ref={choose}
                type="button"
                className="tp-button tp-primary tp-big"
                onClick={() => fileInput.current?.click()}
                disabled={busy !== null}
              >
                {labels.drop.choose}
              </button>
              {camera && (
                <button
                  type="button"
                  className="tp-button tp-big"
                  onClick={() => cameraInput.current?.click()}
                  disabled={busy !== null}
                >
                  <Icon name="camera" />
                  {labels.drop.camera}
                </button>
              )}
            </div>
            <button
              type="button"
              className="tp-link"
              onClick={() => void example()}
              disabled={busy !== null}
            >
              {labels.drop.example}
            </button>
            {busy === 'opening' && (
              <p className="tp-note">{labels.table.loading}</p>
            )}
          </section>
          {toastNote && <div className="tp-undo-alone">{toastNote}</div>}
        </>
      ) : (
        <>
          <div
            className="tp-tools"
            role="toolbar"
            aria-label={labels.tools.label}
          >
            <button
              type="button"
              className="tp-button"
              onClick={() => fileInput.current?.click()}
              disabled={busy !== null}
            >
              <Icon name="plus" />
              {labels.tools.add}
            </button>
            {camera && (
              <button
                type="button"
                className="tp-button tp-icon-button"
                aria-label={labels.drop.camera}
                onClick={() => cameraInput.current?.click()}
              >
                <Icon name="camera" />
              </button>
            )}
            <button
              type="button"
              className="tp-button"
              onClick={() => rotate(new Set(pages.map((page) => page.id)))}
            >
              <Icon name="rotate" />
              {labels.tools.rotateAll}
            </button>
            <button
              type="button"
              className="tp-button"
              onClick={() =>
                setSelection(
                  chosen === count
                    ? new Set()
                    : new Set(pages.map((page) => page.id)),
                )
              }
            >
              {chosen === count
                ? labels.tools.clearSelection
                : labels.tools.selectAll}
            </button>
            <span className="tp-tools-gap" />
            <button
              type="button"
              className="tp-button tp-icon-button"
              aria-label={labels.tools.undo}
              aria-keyshortcuts="Control+Z"
              disabled={history.past.length === 0}
              onClick={() => step('undo')}
            >
              <Icon name="undo" />
            </button>
            <button
              type="button"
              className="tp-button tp-icon-button"
              aria-label={labels.tools.redo}
              aria-keyshortcuts="Control+Shift+Z"
              disabled={history.future.length === 0}
              onClick={() => step('redo')}
            >
              <Icon name="redo" />
            </button>
            <button
              ref={startOverButton}
              type="button"
              className="tp-button tp-quiet"
              disabled={busy !== null}
              onClick={() => setConfirming(true)}
            >
              {labels.tools.startOver}
            </button>
          </div>
          {confirming && (
            <div
              className="tp-confirm"
              role="alertdialog"
              aria-labelledby="tp-confirm-text"
            >
              <p id="tp-confirm-text">{labels.tools.startOverConfirm}</p>
              <div className="tp-row">
                <button
                  type="button"
                  className="tp-button tp-danger"
                  disabled={busy !== null}
                  onClick={startOver}
                >
                  {labels.tools.startOverYes}
                </button>
                <button
                  type="button"
                  className="tp-button"
                  autoFocus
                  onClick={() => {
                    restoreFocus.current = startOverButton.current;
                    setConfirming(false);
                  }}
                >
                  {labels.tools.cancel}
                </button>
              </div>
            </div>
          )}
          {hasPhotos && (
            <fieldset className="tp-sheet-options">
              <legend>{labels.sheet.label}</legend>
              <div
                className="tp-row"
                role="radiogroup"
                aria-label={labels.sheet.size}
              >
                {(['letter', 'a4', 'photo'] as const satisfies SheetSize[]).map(
                  (size) => (
                    <label key={size} className="tp-choice tp-chip">
                      <input
                        type="radio"
                        name="tp-sheet-size"
                        checked={sheet.size === size}
                        onChange={() => setSheet({ ...sheet, size })}
                      />
                      {labels.sheet[size]}
                    </label>
                  ),
                )}
                <label className="tp-choice tp-chip">
                  <input
                    type="checkbox"
                    checked={!sheet.margin}
                    onChange={(event) =>
                      setSheet({
                        ...sheet,
                        margin: !event.currentTarget.checked,
                      })
                    }
                  />
                  {labels.sheet.noMargin}
                </label>
              </div>
            </fieldset>
          )}
          <p id="tp-table-help" className="tp-visually-hidden">
            {labels.table.help}
          </p>
          <ol
            ref={grid}
            className="tp-grid"
            aria-label={labels.table.label}
            onKeyDown={onTableKey}
          >
            {shown.map((page, index) => {
              const source = sourceMap.get(page.sourceId);
              if (!source) return null;
              const shape = pageShape(source, page.sourceIndex, sheet);
              const size = source.sizes[page.sourceIndex] ?? {
                width: 1,
                height: 1.3,
              };
              return (
                <Card
                  key={page.id}
                  page={page}
                  position={index}
                  total={shown.length}
                  sourceName={source.name}
                  colour={source.color % SOURCE_COLOURS}
                  ratio={shape?.ratio ?? size.width / size.height}
                  photoInset={shape?.inset}
                  thumb={thumbs.get(thumbKey(page))}
                  selected={selected.has(page.id)}
                  active={page.id === current}
                  placeholder={page.id === drag?.id}
                  deal={dealt.get(page.id) ?? null}
                  labels={labels.table}
                  onVisible={onVisible}
                  onFocusCard={setActive}
                  onToggle={toggle}
                  onAction={onAction}
                  onGrab={onGrab}
                  register={register}
                />
              );
            })}
          </ol>
          {busy === 'opening' && (
            <p className="tp-note">{labels.table.loading}</p>
          )}
        </>
      )}
      {notices.length > 0 && (
        <div className="tp-notices" role="alert">
          {notices.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <button
            type="button"
            className="tp-button tp-quiet tp-icon-button"
            aria-label={labels.errors.dismiss}
            onClick={() => setNotices([])}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      {!empty && (
        <div ref={bar} className="tp-bar">
          {toastNote}
          {chosen > 0 ? (
            <div className="tp-row tp-bar-row">
              <p className="tp-bar-count">
                {chosen === 1
                  ? labels.bar.selectedOne
                  : fill(labels.bar.selected, { n: chosen })}
              </p>
              <button
                type="button"
                className="tp-button"
                onClick={() => rotate(selected)}
              >
                <Icon name="rotate" />
                {labels.table.rotate}
              </button>
              <button
                type="button"
                className="tp-button"
                onClick={() => remove(selected)}
              >
                <Icon name="trash" />
                {labels.table.remove}
              </button>
              <button
                type="button"
                className="tp-button tp-primary"
                disabled={busy !== null}
                onClick={(event) => {
                  saveFrom.current = event.currentTarget;
                  saveOnce(() => download(selected));
                }}
              >
                {labels.bar.saveSelected}
              </button>
              <button
                type="button"
                className="tp-button"
                disabled={busy !== null}
                onClick={(event) => {
                  saveFrom.current = event.currentTarget;
                  setSaving(true);
                }}
              >
                {labels.bar.more}
              </button>
              <button
                type="button"
                className="tp-button tp-quiet"
                onClick={() => setSelection(new Set())}
              >
                {labels.tools.cancel}
              </button>
            </div>
          ) : (
            <div className="tp-row tp-bar-row">
              <button
                type="button"
                className="tp-button tp-primary tp-big tp-wide"
                disabled={busy !== null}
                onClick={(event) => {
                  saveFrom.current = event.currentTarget;
                  saveOnce(() => download());
                }}
              >
                <Icon name="download" />
                {busy === 'writing'
                  ? labels.bar.working
                  : count === 1
                    ? labels.bar.downloadOne
                    : fill(labels.bar.download, { n: count })}
              </button>
              <button
                type="button"
                className="tp-button"
                disabled={busy !== null}
                onClick={(event) => {
                  saveFrom.current = event.currentTarget;
                  setSaving(true);
                }}
              >
                {labels.bar.more}
              </button>
            </div>
          )}
        </div>
      )}
      <p className="tp-privacy">{labels.privacy}</p>
      <p className="tp-visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>
      {drag && dragged && (
        <div
          className="tp-ghost"
          aria-hidden="true"
          style={{
            width: drag.width,
            height: drag.height,
            transform: `translate(${drag.x - drag.grabX}px, ${drag.y - drag.grabY}px) rotate(-2deg) scale(1.04)`,
          }}
        >
          <span
            className="tp-paper"
            style={{ transform: `rotate(${dragged.turn}deg)` }}
          >
            {draggedThumb && draggedThumb !== 'failed' && (
              <img src={draggedThumb} alt="" />
            )}
          </span>
        </div>
      )}
      {saving && (
        <SaveDialog
          total={count}
          selected={chosen}
          choices={choices}
          busy={busy !== null}
          progress={progress}
          labels={labels}
          onChange={setChoices}
          onSplit={(groups) => saveOnce(() => split(groups))}
          onImages={(resolution) => saveOnce(() => saveImages(resolution))}
          onClose={() => setSaving(false)}
        />
      )}
      {saved && (
        <DoneDialog
          saved={saved}
          links={links}
          labels={labels.done}
          onClose={() => {
            restoreFocus.current = saveFrom.current;
            setSaved(null);
          }}
        />
      )}
      {viewPage && viewSource && (
        <Viewer
          key="viewer"
          page={viewPage}
          position={viewIndex}
          total={count}
          source={viewSource}
          selected={selected.has(viewPage.id)}
          labels={labels}
          onMove={(delta) => {
            const next = pages[viewIndex + delta];
            if (next) setViewing(next.id);
          }}
          onRotate={() => rotate(new Set([viewPage.id]))}
          onRemove={() => {
            const next = pages[viewIndex + 1] ?? pages[viewIndex - 1];
            remove(new Set([viewPage.id]));
            setViewing(next?.id ?? null);
          }}
          onToggle={() => toggle(viewPage.id)}
          onClose={() => {
            setViewing(null);
            focusPage(viewPage.id);
          }}
        />
      )}
    </div>
  );
}
