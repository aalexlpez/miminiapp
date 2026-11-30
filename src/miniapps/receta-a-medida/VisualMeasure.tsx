import { useEffect, useRef } from 'react';
import type { RecipeLabels } from './copy';
import type { Amount } from './domain/amount';

const jar = /^(?:botes?|jars?)(?:\s|$)/i;
const onion =
  /^(?:cebollas?(?: (?:blancas?|rojas?|moradas?|dulces?|pequeñas?|medianas?|grandes?))?|(?:(?:white|red|yellow|sweet|small|medium|large) )?onions?)$/i;

type MeasureKind = 'jar' | 'onion';
export type VisualMeasure = {
  kind: MeasureKind;
  whole: bigint;
  portion: number;
};

export function visualMeasureKind({
  unit,
  name,
}: {
  unit: string | null;
  name: string;
}): MeasureKind | null {
  if (unit) return null;
  if (jar.test(name)) return 'jar';
  return onion.test(name) ? 'onion' : null;
}

export function visualMeasure(
  kind: MeasureKind | null,
  { top, bottom }: Amount,
): VisualMeasure | null {
  if (!kind || bottom <= 2n) return null;
  // Calculate the ratio before converting to Number, since inputs can be large.
  const percent = Number(((top % bottom) * 10_000n) / bottom) / 100;
  if (percent < 2 || percent > 98) return null;
  return { kind, whole: top / bottom, portion: percent / 100 };
}

function Jar({ portion }: { portion: number }) {
  const fill = 40 * portion;
  return (
    <svg viewBox="5 2 58 68" focusable="false">
      <rect
        className="rm-portion-outline"
        x="11"
        y="17"
        width="46"
        height="48"
        rx="7"
      />
      <rect
        className="rm-portion-level"
        x="15"
        y={61 - fill}
        width="38"
        height={fill}
        rx="1.5"
      />
      <path className="rm-portion-cut" d={`M15 ${61 - fill}H59`} />
      <rect
        className="rm-portion-cap"
        x="15"
        y="7"
        width="38"
        height="10"
        rx="3"
      />
      <path className="rm-portion-detail" d="M23 10v4m11-4v4m11-4v4" />
    </svg>
  );
}

function Onion({ portion }: { portion: number }) {
  const angle = portion * 2 * Math.PI;
  const end = `${34 + 26 * Math.sin(angle)} ${39 - 26 * Math.cos(angle)}`;
  return (
    <svg viewBox="5 2 58 68" focusable="false">
      <path className="rm-portion-cap" d="M27 16c3-3 4-6 4-10 5 2 8 6 9 10Z" />
      <circle className="rm-portion-outline" cx="34" cy="39" r="26" />
      {portion === 1 ? (
        <circle className="rm-portion-solid" cx="34" cy="39" r="25" />
      ) : (
        <path
          className="rm-portion-sector"
          d={`M34 39V13A26 26 0 ${portion > 0.5 ? 1 : 0} 1 ${end}Z`}
        />
      )}
      <circle className="rm-portion-detail" cx="34" cy="39" r="18" />
      <circle className="rm-portion-detail" cx="34" cy="39" r="11" />
      {portion !== 1 && (
        <path className="rm-portion-cut" d={`M34 13V39L${end}`} />
      )}
    </svg>
  );
}

export function VisualMeasureDrawing({ measure }: { measure: VisualMeasure }) {
  const wholeDrawings = measure.whole <= 2n ? Number(measure.whole) : 0;
  return (
    <div className="rm-portion-drawing" aria-hidden="true">
      {measure.kind === 'jar' ? (
        <Jar portion={measure.portion} />
      ) : (
        <>
          {Array.from({ length: wholeDrawings }, (_, index) => (
            <Onion key={index} portion={1} />
          ))}
          <Onion portion={measure.portion} />
        </>
      )}
    </div>
  );
}

export function visualMeasureInstruction(
  measure: VisualMeasure,
  words: RecipeLabels['visualMeasure'],
) {
  if (!measure.whole) return words.marked;
  const wording = words[measure.kind];
  return (measure.whole === 1n ? wording.one : wording.many).replace(
    '{count}',
    String(measure.whole),
  );
}

export function VisualMeasureDialog({
  name,
  measure,
  exact,
  words,
  opener,
  onClose,
}: {
  name: string;
  measure: VisualMeasure;
  exact: string;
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
