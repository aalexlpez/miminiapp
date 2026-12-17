/**
 * «Más formas de guardar» (ficha, «Salidas»): «Separar» in its three modes
 * and «Guardar como imágenes». The choices last while the page stays open.
 */
import { useEffect, useId, useRef, useState } from 'react';
import {
  eachPage,
  everyN,
  parseRanges,
  readEvery,
  type RangeResult,
} from '../domain/split';
import type { Resolution } from '../browser/images';
import type { TallerPdfLabels } from '../i18n/es';
import { Icon } from './Icons';
import { fill } from './text';

export type SplitMode = 'each' | 'every' | 'ranges';

export interface SaveChoices {
  readonly mode: SplitMode;
  readonly every: string;
  readonly ranges: string;
  readonly resolution: Resolution;
}

export const defaultChoices: SaveChoices = {
  mode: 'each',
  every: '2',
  ranges: '',
  resolution: 150,
};

interface SaveDialogProps {
  readonly total: number;
  readonly selected: number;
  readonly choices: SaveChoices;
  readonly busy: boolean;
  readonly progress: string | null;
  readonly labels: TallerPdfLabels;
  readonly onChange: (choices: SaveChoices) => void;
  readonly onSplit: (groups: number[][]) => void;
  readonly onImages: (resolution: Resolution) => void;
  readonly onClose: () => void;
}

/** The groups of positions the current choice makes, or why it cannot. */
export function splitGroups(
  choices: SaveChoices,
  total: number,
): RangeResult | { ok: false; problem: 'every'; part: string } {
  if (choices.mode === 'each') return { ok: true, groups: eachPage(total) };
  if (choices.mode === 'every') {
    const n = readEvery(choices.every);
    return n === null
      ? { ok: false, problem: 'every', part: choices.every }
      : { ok: true, groups: everyN(total, n) };
  }
  return parseRanges(choices.ranges, total);
}

export function SaveDialog({
  total,
  selected,
  choices,
  busy,
  progress,
  labels,
  onChange,
  onSplit,
  onImages,
  onClose,
}: SaveDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Errors show after the first attempt or once the field is left.
  const [checked, setChecked] = useState(false);
  const text = labels.save;

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  const result = splitGroups(choices, total);
  const error = result.ok
    ? null
    : result.problem === 'every'
      ? labels.errors.everyInvalid
      : fill(
          {
            empty: labels.errors.rangesEmpty,
            syntax: labels.errors.rangesSyntax,
            outside: labels.errors.rangesOutside,
            backwards: labels.errors.rangesBackwards,
          }[result.problem],
          { part: result.part, total },
        );
  const shown = checked && error;
  const set = (change: Partial<SaveChoices>) =>
    onChange({ ...choices, ...change });
  const parts = result.ok ? result.groups.length : 0;

  return (
    <dialog
      ref={dialog}
      className="tp-viewer tp-save"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
    >
      <div className="tp-viewer-bar">
        <h2 id={`${id}-title`}>{text.title}</h2>
        <button
          type="button"
          className="tp-button tp-quiet tp-icon-button"
          aria-label={text.close}
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="tp-save-body">
        <form
          className="tp-save-group"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setChecked(true);
            if (result.ok) onSplit(result.groups);
            else
              dialog.current
                ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
                ?.focus();
          }}
        >
          <fieldset>
            <legend>{text.split}</legend>
            <p className="tp-note">{text.splitNote}</p>
            <label className="tp-choice">
              <input
                type="radio"
                name={`${id}-mode`}
                checked={choices.mode === 'each'}
                onChange={() => set({ mode: 'each' })}
              />
              {text.each}
            </label>
            <div className="tp-choice">
              <label>
                <input
                  type="radio"
                  name={`${id}-mode`}
                  aria-label={`${text.everyBefore} ${choices.every.trim() || 'N'} ${text.everyAfter}`}
                  checked={choices.mode === 'every'}
                  onChange={() => set({ mode: 'every' })}
                />
                {text.everyBefore}
              </label>
              <input
                className="tp-field tp-number-field"
                inputMode="numeric"
                aria-label={text.everyLabel}
                aria-invalid={
                  choices.mode === 'every' && shown ? true : undefined
                }
                aria-describedby={
                  choices.mode === 'every' && shown ? `${id}-error` : undefined
                }
                value={choices.every}
                onFocus={() => set({ mode: 'every' })}
                onBlur={() => setChecked(true)}
                onChange={(event) => set({ every: event.currentTarget.value })}
              />
              <label onClick={() => set({ mode: 'every' })} aria-hidden="true">
                {text.everyAfter}
              </label>
            </div>
            <label className="tp-choice">
              <input
                type="radio"
                name={`${id}-mode`}
                checked={choices.mode === 'ranges'}
                onChange={() => set({ mode: 'ranges' })}
              />
              {text.ranges}
            </label>
            {choices.mode === 'ranges' && (
              <div className="tp-ranges">
                <label htmlFor={`${id}-ranges`}>{text.rangesLabel}</label>
                <input
                  id={`${id}-ranges`}
                  className="tp-field"
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={text.rangesHint}
                  aria-invalid={shown ? true : undefined}
                  aria-describedby={`${id}-hint${shown ? ` ${id}-error` : ''}`}
                  value={choices.ranges}
                  onBlur={() => setChecked(true)}
                  onChange={(event) =>
                    set({ ranges: event.currentTarget.value })
                  }
                />
                <p id={`${id}-hint`} className="tp-note">
                  {text.rangesHint}
                </p>
              </div>
            )}
            {shown ? (
              <p id={`${id}-error`} className="tp-error" role="alert">
                {error}
              </p>
            ) : (
              result.ok && (
                <p className="tp-note" aria-live="polite">
                  {parts === 1 ? text.partsOne : fill(text.parts, { n: parts })}
                </p>
              )
            )}
          </fieldset>
          <button
            type="submit"
            className="tp-button tp-primary"
            disabled={busy}
          >
            {text.splitButton}
          </button>
        </form>
        <div className="tp-save-group">
          <fieldset>
            <legend>{text.images}</legend>
            <p className="tp-note">
              {selected === 0
                ? fill(text.imagesAll, { n: total })
                : selected === 1
                  ? text.imagesSelectedOne
                  : fill(text.imagesSelected, { n: selected })}
              {'. '}
              {text.imagesNote}
            </p>
            <div className="tp-row" role="radiogroup" aria-label={text.quality}>
              {(
                [
                  [150, text.normal, text.normalHint],
                  [300, text.high, text.highHint],
                ] as const
              ).map(([value, name, hint]) => (
                <label key={value} className="tp-choice tp-chip">
                  <input
                    type="radio"
                    name={`${id}-resolution`}
                    checked={choices.resolution === value}
                    onChange={() => set({ resolution: value })}
                  />
                  <span>
                    {name} <span className="tp-hint">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            className="tp-button tp-primary"
            disabled={busy}
            onClick={() => onImages(choices.resolution)}
          >
            {text.imagesButton}
          </button>
        </div>
        <p className="tp-note" role="status">
          {progress ?? ''}
        </p>
      </div>
    </dialog>
  );
}
