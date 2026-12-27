/**
 * Copia segura · Safe Copy (ficha v01): the photo of an ID, front and back,
 * marked live with what the copy is for, and with the details that are not
 * needed covered. Everything happens in this page; nothing is stored or sent.
 */
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import type { Locale } from '../../lib/locales';
import { download, makeCopy, type Mark } from './browser/draw';
import { drawExample, exampleZone } from './browser/example';
import {
  openPhoto,
  PhotoError,
  release,
  turned,
  type PhotoProblem,
} from './browser/photo';
import { Preview } from './components/Preview';
import {
  markText,
  maxRecipient,
  sideSeed,
  strengths,
  useLimits,
  type Strength,
} from './domain/mark';
import { maxZones, turnZone, type Zone } from './domain/zones';
import type { labels as Labels } from './i18n/es';

interface AppProps {
  readonly locale: Locale;
  readonly labels: typeof Labels;
}

interface Side {
  readonly photo: HTMLCanvasElement;
  readonly zones: readonly Zone[];
}

type Notice = 'saved' | 'shared' | 'savedInstead' | 'saveFailed';

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

const shortDate = (locale: Locale) =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

/** The day of the copy, and nothing about its use or its recipient. */
function fileName() {
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, '0');
  return `copia-segura-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.jpg`;
}

/** Whether the native menu takes a photo; if not, only saving is offered. */
const sharesPhotos = () =>
  typeof navigator.share === 'function' &&
  typeof navigator.canShare === 'function' &&
  navigator.canShare({
    files: [new File(['-'], 'copia.jpg', { type: 'image/jpeg' })],
  });

export default function App({ locale, labels }: AppProps) {
  const [sides, setSides] = useState<readonly Side[]>([]);
  const [shown, setShown] = useState(0);
  const [example, setExample] = useState(false);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<PhotoProblem | null>(null);
  const [use, setUse] = useState('');
  const [recipient, setRecipient] = useState('');
  const [withDate, setWithDate] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [strength, setStrength] = useState<Strength>('medium');
  const [seed, setSeed] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [canShare, setCanShare] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  /** The last photo chosen wins over one that is still opening. */
  const turn = useRef(0);
  /** Several quick clicks make one copy. */
  const busy = useRef(false);
  /** What takes the keyboard after the button it was on is gone. */
  const focusNext = useRef<string | null>(null);
  const id = useId();

  const side = sides[shown];
  const covered = sides.reduce((sum, { zones }) => sum + zones.length, 0);
  const text = markText(
    labels.use.phrase,
    use,
    recipient,
    withDate && side ? shortDate(locale) : null,
  );
  const mark = useMemo<Mark | null>(
    () => (text ? { text, strength, seed } : null),
    [text, strength, seed],
  );
  const shownMark = useMemo(
    () => mark && { ...mark, seed: sideSeed(mark.seed, shown) },
    [mark, shown],
  );

  const attach = useCallback((node: HTMLDivElement | null) => {
    root.current = node;
    if (!node) return;
    node.dataset.ready = 'true';
    setCanShare(sharesPhotos());
  }, []);

  useLayoutEffect(() => {
    if (!focusNext.current) return;
    const target = root.current?.querySelector<HTMLElement>(focusNext.current);
    if (!target) return;
    focusNext.current = null;
    target.focus({ preventScroll: true });
  });

  const change = (update: (side: Side) => Side) =>
    setSides((current) =>
      current.map((other, i) => (i === shown ? update(other) : other)),
    );

  // `sides` can be an old one here, after waiting for the file: only its
  // length is used, which does not change without cancelling the wait.
  function open(photo: HTMLCanvasElement, zones: readonly Zone[] = []) {
    if (sides.length === 0) {
      setSeed(newSeed());
      focusNext.current = '[data-copy]';
    } else focusNext.current = '[data-turn]';
    setSides((current) => [...current, { photo, zones }]);
    setShown(sides.length);
    setSelected(null);
    setNotice(null);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    turn.current += 1;
    const mine = turn.current;
    setOpening(true);
    setProblem(null);
    try {
      const photo = await openPhoto(chosen);
      if (mine === turn.current) open(photo);
      else release(photo);
    } catch (error) {
      if (mine === turn.current)
        setProblem(error instanceof PhotoError ? error.problem : 'unreadable');
    } finally {
      if (mine === turn.current) setOpening(false);
    }
  }

  async function openExample() {
    turn.current += 1;
    const mine = turn.current;
    const { sample } = labels;
    await Promise.allSettled([
      document.fonts.load("700 58px 'Space Grotesk'"),
      document.fonts.load("600 46px 'DM Sans'"),
    ]);
    if (mine !== turn.current) return;
    setProblem(null);
    setOpening(false);
    setExample(true);
    setUse(sample.use);
    open(
      drawExample({
        title: sample.title,
        invalid: sample.invalid,
        name: [sample.name, sample.nameValue],
        born: [sample.born, sample.bornValue],
        address: [sample.address, sample.addressValue],
        number: [sample.number, sample.numberValue],
      }),
      [exampleZone],
    );
  }

  /** Back to the start with nothing left, neither the photos nor the texts. */
  function leave() {
    turn.current += 1;
    for (const { photo } of sides) release(photo);
    setSides([]);
    setShown(0);
    setExample(false);
    setOpening(false);
    setProblem(null);
    setUse('');
    setRecipient('');
    setWithDate(true);
    setSelected(null);
    setStrength('medium');
    setNotice(null);
    focusNext.current = '[data-start]';
  }

  function removeBack() {
    release(sides[1]?.photo);
    setSides(sides.slice(0, 1));
    setShown(0);
    setSelected(null);
    focusNext.current = '[data-add]';
  }

  function rotate() {
    if (!side) return;
    const photo = turned(side.photo);
    release(side.photo);
    change(({ zones }) => ({ photo, zones: zones.map(turnZone) }));
  }

  function show(index: number) {
    setShown(index);
    setSelected(null);
  }

  const upsert = (zone: Zone) =>
    change(({ photo, zones }) => ({
      photo,
      zones: zones.some((other) => other.id === zone.id)
        ? zones.map((other) => (other.id === zone.id ? zone : other))
        : [...zones, zone],
    }));

  function cover() {
    const zone: Zone = {
      id: crypto.randomUUID(),
      x: 0.3,
      y: 0.42,
      width: 0.4,
      height: 0.12,
    };
    upsert(zone);
    setSelected(zone.id);
    // Arrows move it at once, without looking for it.
    focusNext.current = `[data-move="${zone.id}"]`;
  }

  function uncover(zoneId: string) {
    change(({ photo, zones }) => ({
      photo,
      zones: zones.filter((zone) => zone.id !== zoneId),
    }));
    setSelected(null);
    focusNext.current = '[data-cover]';
  }

  async function deliver(how: 'save' | 'share') {
    if (busy.current) return;
    if (!mark) {
      root.current?.querySelector<HTMLElement>('[data-use]')?.focus();
      return;
    }
    busy.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const copy = new File([await makeCopy(sides, mark)], fileName(), {
        type: 'image/jpeg',
      });
      let result: Notice = 'saved';
      if (how === 'share')
        try {
          await navigator.share({ files: [copy] });
          result = 'shared';
        } catch (error) {
          // Closing the menu changes nothing; without it, the copy is saved.
          if (error instanceof DOMException && error.name === 'AbortError')
            return;
          result = 'savedInstead';
        }
      if (result !== 'shared') download(copy);
      setNotice(result);
      // The next copy gets another mark.
      setSeed(newSeed());
    } catch {
      setNotice('saveFailed');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const status = (
    <div className="cs-status" aria-live="polite">
      {opening && <p className="cs-note">{labels.start.opening}</p>}
      {problem && <p className="cs-error">{labels.problems[problem]}</p>}
    </div>
  );
  const picker = (
    <input
      ref={file}
      className="cs-visually-hidden"
      type="file"
      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(event) => void choose(event)}
    />
  );

  if (!side)
    return (
      <div className="cs-app" ref={attach}>
        <section className="cs-card cs-start">
          <h2 data-start tabIndex={-1}>
            {labels.start.title}
          </h2>
          <p>{labels.start.privacy}</p>
          {picker}
          <button
            type="button"
            className="cs-button"
            onClick={() => file.current?.click()}
          >
            {labels.start.choose}
          </button>
          {status}
          <button
            type="button"
            className="cs-button cs-button--quiet"
            onClick={() => void openExample()}
          >
            {labels.start.example}
          </button>
          <p className="cs-note">{labels.start.nothingKept}</p>
        </section>
      </div>
    );

  const faces = [labels.sides.front, labels.sides.back];
  const chosen = side.zones.find((zone) => zone.id === selected);
  return (
    <div className="cs-app" ref={attach}>
      <div className="cs-editor">
        <section
          className="cs-stage"
          data-copy
          tabIndex={-1}
          aria-label={labels.preview}
        >
          <Preview
            labels={labels}
            photo={side.photo}
            zones={side.zones}
            mark={shownMark}
            selected={selected}
            roomLeft={covered < maxZones}
            onSelect={setSelected}
            onZone={upsert}
            onRemove={uncover}
          />
          <p className="cs-limit">{labels.limit}</p>
        </section>
        <div className="cs-controls">
          {example ? (
            <div className="cs-bar">
              <span>{labels.example.tag}</span>
              <button type="button" className="cs-link" onClick={leave}>
                {labels.example.exit}
              </button>
            </div>
          ) : (
            <section className="cs-group" aria-label={labels.sides.label}>
              {sides.length > 1 && (
                <fieldset className="cs-segmented">
                  <legend className="cs-visually-hidden">
                    {labels.sides.label}
                  </legend>
                  {sides.map((_, index) => (
                    <label key={faces[index]}>
                      <input
                        type="radio"
                        name={`${id}-side`}
                        checked={shown === index}
                        onChange={() => show(index)}
                      />
                      {faces[index]}
                    </label>
                  ))}
                </fieldset>
              )}
              <div className="cs-row">
                <button
                  type="button"
                  className="cs-button cs-button--quiet"
                  data-turn
                  onClick={rotate}
                >
                  {labels.sides.turn}
                </button>
                {sides.length > 1 ? (
                  <button
                    type="button"
                    className="cs-link"
                    onClick={removeBack}
                  >
                    {labels.sides.remove}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cs-button cs-button--quiet"
                    data-add
                    onClick={() => file.current?.click()}
                  >
                    {labels.sides.add}
                  </button>
                )}
                <button type="button" className="cs-link" onClick={leave}>
                  {labels.another}
                </button>
              </div>
              {picker}
              {status}
              {sides.length > 1 && (
                <p className="cs-note">{labels.sides.together}</p>
              )}
            </section>
          )}

          <section className="cs-group">
            <label className="cs-title" htmlFor={`${id}-use`}>
              {labels.use.label}
            </label>
            <input
              data-use
              id={`${id}-use`}
              type="text"
              value={use}
              maxLength={useLimits.max}
              autoComplete="off"
              aria-describedby={mark ? undefined : `${id}-needed`}
              onChange={(event) => setUse(event.target.value)}
            />
            <div className="cs-chips">
              {labels.use.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  aria-pressed={use === suggestion}
                  onClick={() => setUse(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
            {!mark && (
              <p id={`${id}-needed`} className="cs-note">
                {labels.use.needed}
              </p>
            )}
            <label htmlFor={`${id}-recipient`}>
              {labels.recipient.label}{' '}
              <span className="cs-note">({labels.recipient.optional})</span>
            </label>
            <input
              id={`${id}-recipient`}
              type="text"
              value={recipient}
              maxLength={maxRecipient}
              autoComplete="off"
              onChange={(event) => setRecipient(event.target.value)}
            />
            <label className="cs-check">
              <input
                type="checkbox"
                checked={withDate}
                onChange={(event) => setWithDate(event.target.checked)}
              />
              {labels.date}
            </label>
          </section>

          <section className="cs-group" aria-labelledby={`${id}-cover`}>
            <h2 id={`${id}-cover`} className="cs-title">
              {labels.cover.title}
            </h2>
            <p className="cs-note">
              {covered >= maxZones
                ? labels.cover.full.replace('{max}', String(maxZones))
                : side.zones.length > 0
                  ? labels.cover.hint
                  : labels.cover.draw}
            </p>
            <div className="cs-row">
              <button
                type="button"
                className="cs-button cs-button--quiet"
                data-cover
                aria-disabled={covered >= maxZones || undefined}
                onClick={() => {
                  if (covered < maxZones) cover();
                }}
              >
                {labels.cover.add}
              </button>
              {chosen && (
                <button
                  type="button"
                  className="cs-link"
                  onClick={() => uncover(chosen.id)}
                >
                  {labels.cover.remove}
                </button>
              )}
            </div>
          </section>

          <fieldset className="cs-group">
            <legend className="cs-title">{labels.strength.label}</legend>
            <div className="cs-segmented">
              {strengths.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={`${id}-strength`}
                    checked={strength === option}
                    onChange={() => setStrength(option)}
                  />
                  {labels.strength[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="cs-save">
            <p>{labels.reminder}</p>
            <div className="cs-deliver">
              <button
                type="button"
                className="cs-button"
                aria-disabled={!mark || saving || undefined}
                onClick={() => void deliver('save')}
              >
                {labels.save}
              </button>
              {canShare && (
                <button
                  type="button"
                  className="cs-button cs-button--quiet"
                  aria-disabled={!mark || saving || undefined}
                  onClick={() => void deliver('share')}
                >
                  {labels.share}
                </button>
              )}
            </div>
            <p className="cs-notice" role="status">
              {notice && labels[notice]}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
