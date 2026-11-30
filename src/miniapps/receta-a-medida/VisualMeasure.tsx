import { useEffect, useRef } from 'react';
import type { RecipeLabels } from './copy';
import type { Amount } from './domain/amount';
import { packageKind } from './domain/recipe';

const onion =
  /^(?:cebollas?(?: (?:blancas?|rojas?|moradas?|dulces?|pequeñas?|medianas?|grandes?))?|(?:(?:white|red|yellow|sweet|small|medium|large) )?onions?)$/i;
const egg =
  /^(?:huevos?(?:\s+(?:grandes?|medianos?|pequeños?))?|(?:(?:large|medium|small)\s+)?eggs?)$/i;
const piece =
  /^(?:manzanas?|peras?|tomates?|naranjas?|lim[oó]n(?:es)?|papas?|patatas?|zanahorias?|pepinos?|pimientos?|pl[aá]tanos?|apples?|pears?|tomato(?:es)?|oranges?|lemons?|potato(?:es)?|carrots?|cucumbers?|peppers?|bananas?)$/i;

const vesselDetails = {
  jar: 'M19 7H49Q53 7 53 11V17H15V11Q15 7 19 7ZM24 10V14M34 10V14M44 10V14',
  can: 'M11 18Q11 12 34 12Q57 12 57 18Q57 24 34 24Q11 24 11 18ZM29 17H36',
  packet:
    'M11 20H57M13 63H55M17 17V20M24 17V20M31 17V20M38 17V20M45 17V20M52 17V20',
  yogurt: 'M9 14H59V19H9Z',
  cup: 'M46 26H55Q62 26 62 33V41Q62 48 52 48H46V43H52Q57 43 57 40V34Q57 31 53 31H46Z',
  egg: 'M11 17H57',
};
type VesselKind = keyof typeof vesselDetails;
type MeasureKind = VesselKind | 'onion' | 'piece' | 'spoon';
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
  const measure = unit ?? name;
  if (/^(?:vasos? de yogur|yog(?:h)?urt (?:cups?|pots?))\b/i.test(measure))
    return 'yogurt';
  if (/^(?:tazas?|cups?)\b/i.test(measure)) return 'cup';
  if (
    /^(?:cucharad(?:as?|itas?)|cdas?|cdtas?|tsp|tbsp|tablespoons?|teaspoons?)\b/i.test(
      measure,
    )
  )
    return 'spoon';
  if (unit) return null;
  if (egg.test(name)) return 'egg';
  if (onion.test(name)) return 'onion';
  return piece.test(name) ? 'piece' : packageKind(name);
}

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
  const cup = kind === 'cup';
  const fill = 40 * portion;
  const level = 61 - fill;
  return (
    <>
      <rect
        className="rm-portion-outline"
        x="11"
        y="17"
        width={cup ? 39 : 46}
        height="48"
        rx="7"
      />
      <rect
        className="rm-portion-level"
        x="15"
        y={level}
        width={cup ? 31 : 38}
        height={fill}
        rx="1.5"
      />
      {portion < 1 && (
        <path className="rm-portion-cut" d={`M15 ${level}H${cup ? 49 : 59}`} />
      )}
      <path className="rm-portion-cap" d={vesselDetails[kind]} />
    </>
  );
}

function Spoon({ portion }: { portion: number }) {
  const y = 49 - 40 * portion;
  const half = 17 * Math.sqrt(1 - ((y - 29) / 20) ** 2);
  const left = 34 - half;
  const right = 34 + half;
  return (
    <>
      <path className="rm-portion-cap" d="M31 46H37V65Q34 69 31 65Z" />
      <ellipse className="rm-portion-outline" cx="34" cy="29" rx="17" ry="20" />
      {portion === 1 ? (
        <ellipse className="rm-portion-solid" cx="34" cy="29" rx="16" ry="19" />
      ) : (
        <>
          <path
            className="rm-portion-level"
            d={`M${left} ${y}H${right}A17 20 0 ${portion > 0.5 ? 1 : 0} 1 ${left} ${y}Z`}
          />
          <path className="rm-portion-cut" d={`M${left} ${y}H${right}`} />
        </>
      )}
    </>
  );
}

function Piece({ portion, onion }: { portion: number; onion: boolean }) {
  const angle = portion * 2 * Math.PI;
  const end = `${34 + 26 * Math.sin(angle)} ${39 - 26 * Math.cos(angle)}`;
  return (
    <>
      <path
        className="rm-portion-cap"
        d={
          onion
            ? 'M27 16c3-3 4-6 4-10 5 2 8 6 9 10Z'
            : 'M33 15Q31 9 27 7M33 15Q34 6 45 7Q44 16 33 15Z'
        }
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
      {onion && (
        <path
          className="rm-portion-detail"
          d="M16 39a18 18 0 1 0 36 0a18 18 0 1 0-36 0M23 39a11 11 0 1 0 22 0a11 11 0 1 0-22 0"
        />
      )}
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
      ) : kind === 'spoon' ? (
        <Spoon portion={portion} />
      ) : kind === 'egg' && portion === 1 ? (
        <path
          className="rm-portion-outline rm-portion-solid"
          d="M12 44C12 29 24 8 34 8S56 29 56 44C56 59 47 66 34 66S12 59 12 44Z"
        />
      ) : (
        <Vessel kind={kind} portion={portion} />
      )}
    </svg>
  );
}

export function VisualMeasureDrawing({ measure }: { measure: VisualMeasure }) {
  const wholeDrawings = measure.whole <= 2n ? Number(measure.whole) : 0;
  return (
    <div
      className="rm-portion-drawing"
      data-kind={measure.kind}
      aria-hidden="true"
    >
      {Array.from({ length: wholeDrawings }, (_, index) => (
        <Drawing key={index} kind={measure.kind} portion={1} />
      ))}
      <Drawing kind={measure.kind} portion={measure.portion} />
    </div>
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
  return (measure.whole === 1n ? wording.one : wording.many).replace(
    '{count}',
    String(measure.whole),
  );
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
