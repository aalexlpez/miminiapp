import { useEffect, useId, useRef } from 'react';
import type { RecipeLabels } from './copy';
import type { Amount } from './domain/amount';
import { packageKind } from './domain/recipe';

const onion =
  /^(?:cebollas?(?: (?:blancas?|rojas?|moradas?|dulces?|pequeñas?|medianas?|grandes?))?|(?:(?:white|red|yellow|sweet|small|medium|large) )?onions?)$/i;
const egg =
  /^(?:huevos?(?:\s+(?:grandes?|medianos?|pequeños?))?|(?:(?:large|medium|small)\s+)?eggs?)$/i;
const piece =
  /^(?:manzanas?|peras?|tomates?|naranjas?|lim[oó]n(?:es)?|papas?|patatas?|zanahorias?|pepinos?|pimientos?|pl[aá]tanos?|apples?|pears?|tomato(?:es)?|oranges?|lemons?|potato(?:es)?|carrots?|cucumbers?|peppers?|bananas?)$/i;

const vessels = {
  jar: [
    'M17 8H51V17Q57 22 57 28V58Q57 63 51 63H17Q11 63 11 58V28Q11 22 17 17Z',
    'M17 17H51M23 11V14M30 11V14M38 11V14M45 11V14',
  ],
  can: [
    'M12 17Q12 10 34 10Q56 10 56 17V57Q56 64 34 64Q12 64 12 57Z',
    'M12 17Q12 24 34 24Q56 24 56 17M12 54Q34 60 56 54M29 16Q29 13 36 14Q40 17 34 18Z',
  ],
  packet: [
    'M13 8H55L51 13L56 16L53 21L58 62L54 65H14L10 62L13 44L9 27Z',
    'M13 19H49M14 59H54M18 11V16M24 11V16M30 11V16M36 11V16M42 11V16',
  ],
  yogurt: [
    'M9 13H59V19H55L49 59Q48 63 44 63H24Q20 63 19 59L13 19H9Z',
    'M13 19H55M19 55Q34 58 49 55',
  ],
  cup: [
    'M9 13H53L48 59Q48 63 43 63H24Q20 63 19 59L14 20Z',
    'M52 22H55Q62 22 62 30V37Q62 44 50 47M23 25H29M23 33H27M24 41H30M24 49H28',
  ],
  egg: [
    'M13 14H55L50 59Q49 63 44 63H24Q19 63 18 59Z',
    'M24 24H30M25 33H29M26 42H32M26 51H30',
  ],
  spoon: [
    'M34 4a12 16 0 1 1 0 32a12 16 0 1 1 0-32Z',
    'M31 36L30 61Q30 67 34 67Q38 67 38 61L37 36',
  ],
};
type VesselKind = keyof typeof vessels;
type MeasureKind = VesselKind | 'onion' | 'piece';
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
  const clip = useId();
  const [body, detail] = vessels[kind];
  const spoon = kind === 'spoon';
  const fill = (spoon ? 32 : 40) * portion;
  const level = (spoon ? 36 : 61) - fill;
  return (
    <g transform={spoon ? 'rotate(-30 34 36)' : undefined}>
      <clipPath id={clip}>
        <path d={body} />
      </clipPath>
      <path className="rm-portion-outline" d={body} />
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
      <path className="rm-portion-detail" d={detail} />
    </g>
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
      ) : kind === 'egg' && portion === 1 ? (
        <>
          <path
            className="rm-portion-outline rm-portion-solid"
            d="M13 44C13 30 22 8 33 8C45 8 55 28 55 44C55 57 48 65 34 65C21 65 13 57 13 44Z"
          />
          <path className="rm-portion-detail" d="M21 37Q23 25 29 20" />
        </>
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
