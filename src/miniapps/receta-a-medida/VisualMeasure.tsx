import { useEffect, useId, useRef } from 'react';
import type { RecipeLabels } from './copy';
import type { Amount } from './domain/amount';
import type { MeasureKind } from './domain/recipe';

type VesselKind = Exclude<MeasureKind, 'onion' | 'piece'>;
export type VisualMeasure = {
  kind: MeasureKind;
  whole: bigint;
  portion: number;
};

export function visualMeasure(
  kind: MeasureKind | null,
  { top, bottom }: Amount,
): VisualMeasure | null {
  if (!kind || bottom === 1n || (bottom === 2n && kind !== 'egg')) return null;
  // Calculate the ratio before converting to Number, since inputs can be large.
  const percent = Number(((top % bottom) * 10_000n) / bottom) / 100;
  if (percent < 2 || percent > 98) return null;
  return { kind, whole: top / bottom, portion: percent / 100 };
}

function Vessel({ kind, portion }: { kind: VesselKind; portion: number }) {
  const clip = useId();
  const body = `#rm-shape-${kind}`;
  const spoon = kind === 'spoon';
  const fill = (spoon ? 32 : 40) * portion;
  const level = (spoon ? 36 : 61) - fill;
  const rotation = spoon ? -30 : kind === 'bar' ? 90 : 0;
  return (
    <g transform={rotation ? `rotate(${rotation} 34 36)` : undefined}>
      <clipPath id={clip}>
        <use href={body} />
      </clipPath>
      <use className="rm-portion-outline" href={body} />
      <g clipPath={`url(#${clip})`}>
        <rect
          className="rm-portion-level"
          x="8"
          y={level}
          width="52"
          height={fill}
        />
        {portion < 1 && (
          <path className="rm-portion-cut" d={`M8 ${level}H60`} />
        )}
      </g>
      <use className="rm-portion-detail" href={`#rm-detail-${kind}`} />
    </g>
  );
}

function Piece({ portion, onion }: { portion: number; onion: boolean }) {
  const angle = portion * 2 * Math.PI;
  const end = `${34 + 26 * Math.sin(angle)} ${39 - 26 * Math.cos(angle)}`;
  return (
    <>
      <use
        className="rm-portion-cap"
        href={onion ? '#rm-onion-top' : '#rm-fruit-top'}
      />
      <circle className="rm-portion-outline" cx="34" cy="39" r="26" />
      {portion === 1 ? (
        <circle className="rm-portion-solid" cx="34" cy="39" r="25" />
      ) : (
        <path
          className="rm-portion-sector"
          d={`M34 39V13A26 26 0 ${portion > 0.5 ? 1 : 0} 1 ${end}Z`}
        />
      )}
      {onion && <use className="rm-portion-detail" href="#rm-onion-rings" />}
      {portion !== 1 && (
        <path className="rm-portion-cut" d={`M34 13V39L${end}`} />
      )}
    </>
  );
}

function Drawing({ kind, portion }: { kind: MeasureKind; portion: number }) {
  return (
    <svg viewBox="5 2 58 68" focusable="false">
      {kind === 'onion' || kind === 'piece' ? (
        <Piece portion={portion} onion={kind === 'onion'} />
      ) : kind === 'egg' && portion === 1 ? (
        <>
          <use
            className="rm-portion-outline rm-portion-solid"
            href="#rm-egg-shell"
          />
          <use className="rm-portion-detail" href="#rm-egg-light" />
        </>
      ) : (
        <Vessel kind={kind} portion={portion} />
      )}
    </svg>
  );
}

export function VisualMeasureDrawing({ measure }: { measure: VisualMeasure }) {
  const { kind, whole, portion } = measure;
  return (
    <div className="rm-portion-drawing" data-kind={kind} aria-hidden="true">
      {whole > 2n ? (
        <span className="rm-portion-group">
          <Drawing kind={kind} portion={1} />×{String(whole)}
        </span>
      ) : (
        Array.from({ length: Number(whole) }, (_, index) => (
          <Drawing key={index} kind={kind} portion={1} />
        ))
      )}
      <Drawing kind={kind} portion={portion} />
    </div>
  );
}

export function VisualMeasureIcon({ kind }: { kind: MeasureKind }) {
  return (
    <span className="rm-portion-icon" data-kind={kind} aria-hidden="true">
      <Drawing kind={kind} portion={1} />
    </span>
  );
}

export function visualMeasureInstruction(
  measure: VisualMeasure,
  words: RecipeLabels['visualMeasure'],
) {
  const { kind, whole } = measure;
  if (!whole) return kind === 'egg' ? words.beat : words.marked;
  const wording =
    kind === 'jar' || kind === 'onion' || kind === 'egg'
      ? words[kind]
      : words.whole;
  return whole === 1n
    ? wording.one
    : wording.many.replace('{count}', String(whole));
}

export function VisualMeasureDialog({
  name,
  measure,
  exact,
  practical,
  words,
  opener,
  onClose,
}: {
  name: string;
  measure: VisualMeasure;
  exact: string;
  practical: string | null;
  words: RecipeLabels['visualMeasure'];
  opener: HTMLButtonElement;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    opener.focus({ preventScroll: true });
    element.showModal();
    return () => element.close();
  }, [opener]);

  return (
    <dialog
      ref={dialog}
      className="rm-portion-dialog rm-panel"
      aria-labelledby="rm-portion-title"
      aria-describedby="rm-portion-instruction"
      onClose={() => {
        opener.focus({ preventScroll: true });
        onClose();
      }}
    >
      <div className="rm-portion-heading">
        <h3 id="rm-portion-title">{name}</h3>
        <button
          className="rm-press"
          type="button"
          onClick={() => dialog.current?.close()}
        >
          <span>{words.close}</span>
        </button>
      </div>
      <p id="rm-portion-instruction">
        {practical && (
          <>
            <strong>{practical}.</strong>{' '}
          </>
        )}
        {visualMeasureInstruction(measure, words)}
      </p>
      <figure className="rm-portion-figure">
        <VisualMeasureDrawing measure={measure} />
        <figcaption>
          <span className="rm-portion-use">{words.use}</span>
          <span>{words.left}</span>
        </figcaption>
      </figure>
      <p>{words.estimate}</p>
      <details className="rm-exact">
        <summary>{words.exact}</summary>
        <p>
          {exact} · {name}
        </p>
      </details>
    </dialog>
  );
}
