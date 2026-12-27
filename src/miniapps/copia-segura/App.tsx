/**
 * Copia segura · Safe Copy (ficha v01), prototype of CS-01/I1: the photo of an
 * ID, marked live with what the copy is for, and with the details that are not
 * needed covered. Everything happens in this page; nothing is stored or sent.
 */
import { useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { Locale } from '../../lib/locales';
import { download, makeCopy, type Mark } from './browser/draw';
import { drawExample, exampleZone } from './browser/example';
import { openPhoto, release } from './browser/photo';
import { Preview } from './components/Preview';
import {
  markText,
  maxRecipient,
  strengths,
  useLimits,
  type Strength,
} from './domain/mark';
import { maxZones, type Zone } from './domain/zones';
import type { labels as Labels } from './i18n/es';

interface AppProps {
  readonly locale: Locale;
  readonly labels: typeof Labels;
}

type Notice = 'saved' | 'saveFailed';

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

const shortDate = (locale: Locale) =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

function fileName() {
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, '0');
  return `copia-segura-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.jpg`;
}

export default function App({ locale, labels }: AppProps) {
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [example, setExample] = useState(false);
  const [failed, setFailed] = useState(false);
  const [use, setUse] = useState('');
  const [recipient, setRecipient] = useState('');
  const [withDate, setWithDate] = useState(true);
  const [zones, setZones] = useState<readonly Zone[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [strength, setStrength] = useState<Strength>('medium');
  const [seed, setSeed] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const useField = useRef<HTMLInputElement>(null);
  const id = useId();

  const text = markText(
    labels.use.phrase,
    use,
    recipient,
    withDate && photo ? shortDate(locale) : null,
  );
  const mark = useMemo<Mark | null>(
    () => (text ? { text, strength, seed } : null),
    [text, strength, seed],
  );

  function open(next: HTMLCanvasElement) {
    release(photo);
    setPhoto(next);
    setSeed(newSeed());
    setFailed(false);
    setNotice(null);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    try {
      open(await openPhoto(chosen));
    } catch {
      setFailed(true);
    }
  }

  async function openExample() {
    const { sample } = labels;
    await Promise.allSettled([
      document.fonts.load("700 58px 'Space Grotesk'"),
      document.fonts.load("600 46px 'DM Sans'"),
    ]);
    open(
      drawExample({
        title: sample.title,
        invalid: sample.invalid,
        name: [sample.name, sample.nameValue],
        born: [sample.born, sample.bornValue],
        address: [sample.address, sample.addressValue],
        number: [sample.number, sample.numberValue],
      }),
    );
    setExample(true);
    setUse(sample.use);
    setZones([exampleZone]);
  }

  function leave() {
    release(photo);
    setPhoto(null);
    setExample(false);
    setUse('');
    setRecipient('');
    setWithDate(true);
    setZones([]);
    setSelected(null);
    setStrength('medium');
    setNotice(null);
  }

  function cover() {
    const zone: Zone = {
      id: crypto.randomUUID(),
      x: 0.3,
      y: 0.42,
      width: 0.4,
      height: 0.12,
    };
    setZones([...zones, zone]);
    setSelected(zone.id);
  }

  async function save() {
    if (!photo || saving) return;
    if (!mark) {
      useField.current?.focus();
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      download(await makeCopy(photo, zones, mark), fileName());
      setNotice('saved');
      // The next copy gets another mark.
      setSeed(newSeed());
    } catch {
      setNotice('saveFailed');
    } finally {
      setSaving(false);
    }
  }

  if (!photo)
    return (
      <div className="cs-app">
        <section className="cs-card cs-start">
          <h2>{labels.start.title}</h2>
          <p>{labels.start.privacy}</p>
          <input
            ref={file}
            className="cs-visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => void choose(event)}
          />
          <button
            type="button"
            className="cs-button"
            onClick={() => file.current?.click()}
          >
            {labels.start.choose}
          </button>
          {failed && (
            <p className="cs-error" role="alert">
              {labels.start.unreadable}
            </p>
          )}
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

  return (
    <div className="cs-app cs-editor">
      <div className="cs-stage">
        <Preview
          labels={labels}
          photo={photo}
          zones={zones}
          mark={mark}
          selected={selected}
          onSelect={setSelected}
          onZone={(zone) =>
            setZones((current) =>
              current.map((other) => (other.id === zone.id ? zone : other)),
            )
          }
        />
        <p className="cs-limit">{labels.limit}</p>
      </div>
      <div className="cs-controls">
        <div className="cs-bar">
          {example && <span>{labels.example.tag}</span>}
          <button type="button" className="cs-link" onClick={leave}>
            {example ? labels.example.exit : labels.another}
          </button>
        </div>

        <section className="cs-group">
          <label className="cs-title" htmlFor={`${id}-use`}>
            {labels.use.label}
          </label>
          <input
            ref={useField}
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
          {zones.length > 0 && <p className="cs-note">{labels.cover.hint}</p>}
          <div className="cs-row">
            {zones.length < maxZones && (
              <button
                type="button"
                className="cs-button cs-button--quiet"
                onClick={cover}
              >
                {labels.cover.add}
              </button>
            )}
            {selected && zones.some((zone) => zone.id === selected) && (
              <button
                type="button"
                className="cs-link"
                onClick={() => {
                  setZones(zones.filter((zone) => zone.id !== selected));
                  setSelected(null);
                }}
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
          <button
            type="button"
            className="cs-button"
            aria-disabled={!mark || saving || undefined}
            onClick={() => void save()}
          >
            {labels.save}
          </button>
          <p className="cs-notice" role="status">
            {notice && labels[notice]}
          </p>
        </div>
      </div>
    </div>
  );
}
