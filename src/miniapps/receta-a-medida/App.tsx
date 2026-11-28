import { useRef, useState } from 'react';
import type { Locale } from '../../lib/locales';
import {
  formatAmount,
  ingredientFactor,
  multiply,
  readAmount,
  servingsFactor,
  type Amount,
} from './domain/amount';
import { readRecipe, scaleIngredient } from './domain/recipe';

const examples = {
  es: {
    servings: '8',
    text: '1 yogur natural\n3 huevos\n1 vaso de yogur de aceite\n2 vasos de yogur de azúcar\n3 vasos de yogur de harina\n1 sobre de levadura química (16 g por sobre)\nuna pizca de sal',
  },
  en: {
    servings: '4',
    text: '1½ cups flour\n2 tbsp sugar\n2 tsp baking powder\n1¼ cups milk\n1 egg\n3 tbsp melted butter\na pinch of salt',
  },
};
const labels = {
  es: {
    source: 'Ingredientes de la receta',
    paste: 'Pega los ingredientes',
    help: 'Una línea por ingrediente, con la cantidad delante.',
    originalLabel: 'Raciones de la receta (opcional)',
    example: 'Ver un ejemplo',
    reset: 'Empezar otra vez',
    undoLabel: 'Deshacer',
    result: 'Ingredientes ajustados',
    hint: 'Toca una cantidad para ajustar toda la receta.',
    targetLabel: 'Raciones que quiero',
    back: 'Volver a raciones',
    have: 'Tengo',
    use: 'Usar cantidad',
    cancel: 'Cancelar',
    before: 'Original',
    separator: 'Revisar separador',
    review: 'Revisar cantidad',
    unchanged: 'Tal cual',
    badAmount: 'Escribe una cantidad positiva.',
    badServings: 'Escribe un número entero del 1 al 99.',
    stale: 'Mostrando el último ajuste válido.',
    blank: 'Aquí verás los ingredientes ajustados.',
    limit: 'El límite es de 60 líneas y 4000 caracteres.',
    basedOn: 'Según',
    makes: 'Rinde',
    servings: 'raciones',
    lost: 'Se ha quitado la referencia porque la línea cambió o está repetida.',
    eggTip: 'Bate un huevo y mide la parte necesaria.',
    packetTip: 'Mide la fracción del sobre.',
    noOrigin: 'Indica las raciones originales para ajustar por raciones.',
    change: 'Cambiar cantidad',
    less: 'Reducir una ración',
    more: 'Añadir una ración',
    exactLabel: 'Ver cantidad exacta',
    viewResult: 'Ver resultado',
    editSource: 'Editar ingredientes',
  },
  en: {
    source: 'Recipe ingredients',
    paste: 'Paste your ingredients',
    help: 'One ingredient per line, with the amount first.',
    originalLabel: 'Original servings (optional)',
    example: 'Try an example',
    reset: 'Start over',
    undoLabel: 'Undo',
    result: 'Adjusted ingredients',
    hint: 'Tap an amount to adjust the whole recipe.',
    targetLabel: 'Servings I want',
    back: 'Back to servings',
    have: 'I have',
    use: 'Use this amount',
    cancel: 'Cancel',
    before: 'Original',
    separator: 'Check number separator',
    review: 'Check amount',
    unchanged: 'As written',
    badAmount: 'Enter a positive amount.',
    badServings: 'Enter a whole number from 1 to 99.',
    stale: 'Showing the last valid adjustment.',
    blank: 'Your adjusted ingredients will appear here.',
    limit: 'The limit is 60 lines and 4000 characters.',
    basedOn: 'Based on',
    makes: 'Makes',
    servings: 'servings',
    lost: 'The reference was removed because the line changed or is duplicated.',
    eggTip: 'Beat an egg and measure the fraction you need.',
    packetTip: 'Measure the fraction of the packet.',
    noOrigin: 'Enter the original servings to scale by servings.',
    change: 'Change amount',
    less: 'Subtract one serving',
    more: 'Add one serving',
    exactLabel: 'See exact amount',
    viewResult: 'See result',
    editSource: 'Edit ingredients',
  },
};
type Reference = { raw: string; available: Amount };
type Recipe = {
  text: string;
  original: string;
  target: string;
  reference: Reference | null;
};
const empty: Recipe = { text: '', original: '', target: '', reference: null };
const validServings = (value: string) => /^[1-9][0-9]?$/.test(value);
const graduated = /^(?:kg|mg|g|ml|cl|dl|l|oz|lbs?|fl oz)$/i;

export default function App({ locale }: { locale: Locale }) {
  const {
    source,
    paste,
    help,
    originalLabel,
    example,
    reset,
    undoLabel,
    result,
    hint,
    targetLabel,
    back,
    have,
    use,
    cancel,
    before,
    separator,
    review,
    unchanged,
    badAmount,
    badServings,
    stale,
    blank,
    limit,
    basedOn,
    makes,
    servings,
    lost,
    eggTip,
    packetTip,
    noOrigin,
    change,
    less,
    more,
    exactLabel,
    viewResult,
    editSource,
  } = labels[locale];
  const [recipe, setRecipe] = useState<Recipe>(empty);
  const [lastValid, setLastValid] = useState<Recipe>(empty);
  const [undo, setUndo] = useState<Recipe | null>(null);
  const [draft, setDraft] = useState<{
    index: number;
    value: string;
    preview: Amount | null;
  } | null>(null);
  const [lostReference, setLostReference] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const heading = useRef<HTMLHeadingElement>(null);
  const parsed = readRecipe(recipe.text);
  const invalidOriginal = !!recipe.original && !validServings(recipe.original);
  const invalidTarget =
    !!recipe.original && !!recipe.target && !validServings(recipe.target);
  const invalid = invalidOriginal || invalidTarget || !!parsed.error;
  const shown = invalid ? lastValid : recipe;
  const lines = invalid ? readRecipe(shown.text).lines : parsed.lines;
  const draftRow = draft ? lines[draft.index] : null;
  const picked =
    draft?.preview && draftRow?.kind === 'amount'
      ? { raw: draftRow.raw, available: draft.preview }
      : shown.reference;
  const referenceRow = lines.find(
    (row) => row.kind === 'amount' && row.raw === picked?.raw,
  );
  const originalCount = shown.original ? Number(shown.original) : null;
  const normalFactor = servingsFactor(
    originalCount,
    originalCount && shown.target ? Number(shown.target) : null,
  )!;
  const factor =
    picked && referenceRow?.kind === 'amount'
      ? (ingredientFactor(referenceRow.quantities[0], picked.available) ??
        normalFactor)
      : normalFactor;
  const quantity = (
    value: Amount,
    mode: Parameters<typeof formatAmount>[2] = 'exact',
  ) => {
    const formatted = formatAmount(value, locale, mode);
    return (formatted.approximate ? '≈ ' : '') + formatted.text;
  };
  const available = draft ? readAmount(draft.value) : null;
  const invalidDraft = !!draft?.value.trim() && !available?.top;

  function changeRecipe(next: Recipe) {
    setRecipe(next);
    setUndo(null);
    if (
      !readRecipe(next.text).error &&
      (!next.original || validServings(next.original)) &&
      (!next.original || !next.target || validServings(next.target))
    )
      setLastValid(next);
  }

  function changeText(text: string) {
    const next = readRecipe(text);
    const keep =
      !recipe.reference ||
      next.error ||
      next.lines.filter(
        (row) =>
          row.kind === 'amount' &&
          row.quantities.length === 1 &&
          row.raw === recipe.reference?.raw,
      ).length === 1;
    setLostReference(!keep);
    setDraft(null);
    changeRecipe({
      ...recipe,
      text,
      reference: keep ? recipe.reference : null,
    });
  }

  function finish(apply: boolean) {
    if (!draft) return;
    if (apply && draftRow?.kind === 'amount' && available?.top) {
      changeRecipe({ ...recipe, reference: { raw: draftRow.raw, available } });
      setLostReference(false);
    }
    buttons.current.get(draft.index)?.focus();
    setDraft(null);
  }

  const pickedText =
    picked && referenceRow?.kind === 'amount'
      ? basedOn +
        ' ' +
        quantity(picked.available) +
        ' ' +
        referenceRow.after.trim()
      : '';
  const yieldText =
    picked && originalCount
      ? makes +
        ' ' +
        quantity(
          multiply(factor, { top: BigInt(originalCount), bottom: 1n }),
          'yield',
        ) +
        ' ' +
        servings
      : '';
  const targetValue = recipe.target || recipe.original;
  return (
    <div
      className="rm-workspace"
      ref={(node) => {
        if (node) node.dataset.ready = 'true';
      }}
    >
      <section className="rm-panel" aria-labelledby="rm-source">
        <h2 id="rm-source">{source}</h2>
        {collapsed && (
          <button
            className="rm-mobile"
            type="button"
            aria-controls="rm-source-body"
            aria-expanded={false}
            onClick={() => {
              setCollapsed(false);
              requestAnimationFrame(() => input.current?.focus());
            }}
          >
            {editSource}
          </button>
        )}
        <div
          id="rm-source-body"
          className={collapsed ? 'rm-source-collapsed' : undefined}
        >
          <button
            type="button"
            onClick={() => {
              setDraft(null);
              setLostReference(false);
              changeRecipe({
                ...empty,
                ...examples[locale],
                original: examples[locale].servings,
              });
              heading.current?.focus();
            }}
          >
            {example}
          </button>
          <label htmlFor="rm-text">{paste}</label>
          <p id="rm-help">{help}</p>
          <textarea
            ref={input}
            id="rm-text"
            rows={8}
            value={recipe.text}
            aria-describedby={parsed.error ? 'rm-help rm-limit' : 'rm-help'}
            aria-invalid={!!parsed.error}
            onChange={(event) => changeText(event.target.value)}
          />
          {parsed.error && (
            <p id="rm-limit" role="alert">
              {limit}
            </p>
          )}
          <label htmlFor="rm-original">{originalLabel}</label>
          <input
            id="rm-original"
            inputMode="numeric"
            value={recipe.original}
            aria-invalid={invalidOriginal}
            aria-describedby={invalidOriginal ? 'rm-original-error' : undefined}
            onChange={(event) => {
              setDraft(null);
              changeRecipe({ ...recipe, original: event.target.value });
            }}
          />
          {invalidOriginal && (
            <p id="rm-original-error" role="alert">
              {badServings}
            </p>
          )}
          <div className="rm-actions">
            <button
              type="button"
              disabled={!recipe.text && !recipe.original}
              onClick={() => {
                changeRecipe(empty);
                setDraft(null);
                setLostReference(false);
                setUndo(shown);
                input.current?.focus();
              }}
            >
              {reset}
            </button>
            {undo && (
              <button
                type="button"
                onClick={() => {
                  changeRecipe(undo);
                  input.current?.focus();
                }}
              >
                {undoLabel}
              </button>
            )}
            {!!lines.length && (
              <button
                className="rm-mobile"
                type="button"
                aria-controls="rm-source-body"
                aria-expanded={!collapsed}
                onClick={() => {
                  setCollapsed(true);
                  heading.current?.focus();
                }}
              >
                {viewResult}
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="rm-panel" aria-labelledby="rm-result">
        <div className="rm-summary">
          <h2 ref={heading} tabIndex={-1} id="rm-result">
            {result}
          </h2>
          {lines.some((row) => row.kind === 'amount') && (
            <strong className="rm-factor">×{quantity(factor)}</strong>
          )}
        </div>
        <div role="status">
          {[pickedText, yieldText, lostReference && lost]
            .filter(Boolean)
            .join(' · ')}
        </div>
        {picked && (
          <button
            type="button"
            onClick={() => {
              setDraft(null);
              changeRecipe({ ...recipe, reference: null });
              heading.current?.focus();
            }}
          >
            {back}
          </button>
        )}
        {(invalid || invalidDraft) && <p role="status">{stale}</p>}
        {recipe.original && (!picked || draft) && (
          <div className="rm-servings">
            <label htmlFor="rm-target">{targetLabel}</label>
            <div className="rm-actions">
              <button
                type="button"
                aria-label={less}
                disabled={
                  !validServings(targetValue) || Number(targetValue) <= 1
                }
                onClick={() => {
                  setDraft(null);
                  changeRecipe({
                    ...recipe,
                    target: String(Number(targetValue) - 1),
                    reference: null,
                  });
                }}
              >
                −
              </button>
              <input
                id="rm-target"
                inputMode="numeric"
                value={targetValue}
                aria-invalid={invalidTarget}
                aria-describedby={invalidTarget ? 'rm-target-error' : undefined}
                onChange={(event) => {
                  setDraft(null);
                  changeRecipe({
                    ...recipe,
                    target: event.target.value,
                    reference: null,
                  });
                }}
              />
              <button
                type="button"
                aria-label={more}
                disabled={
                  !validServings(targetValue) || Number(targetValue) >= 99
                }
                onClick={() => {
                  setDraft(null);
                  changeRecipe({
                    ...recipe,
                    target: String(Number(targetValue) + 1),
                    reference: null,
                  });
                }}
              >
                +
              </button>
            </div>
            {invalidTarget && (
              <p id="rm-target-error" role="alert">
                {badServings}
              </p>
            )}
          </div>
        )}
        {!recipe.original && !picked && lines.length > 0 && <p>{noOrigin}</p>}
        {lines.some((row) => row.kind === 'amount') && <p>{hint}</p>}
        {!lines.length && <p>{blank}</p>}
        <ul className="rm-lines">
          {lines.map((row, index) => {
            if (row.kind === 'preparation') return null;
            if (row.kind !== 'amount')
              return (
                <li key={index}>
                  {row.raw}
                  <small>
                    {row.kind === 'review'
                      ? row.reason === 'separator'
                        ? separator
                        : review
                      : unchanged}
                  </small>
                </li>
              );
            const scaled = scaleIngredient(row, factor);
            const measure =
              graduated.test(row.unit ?? '') &&
              row !== referenceRow &&
              factor.bottom !== factor.top
                ? 'graduated'
                : 'exact';
            const current = scaled.quantities
              .map((value) => quantity(value, measure))
              .join('–');
            const original = row.quantities
              .map((value) => quantity(value))
              .join('–');
            const unique =
              lines.filter(
                (line) => line.kind === 'amount' && line.raw === row.raw,
              ).length === 1;
            const editing = draft?.index === index;
            const tip = scaled.quantities.some((value) => value.bottom !== 1n)
              ? /^\s*(?:huevos?|eggs?)\b/i.test(row.after)
                ? eggTip
                : /^\s*(?:sobres?|packets?)\b/i.test(row.after)
                  ? packetTip
                  : null
              : null;
            return (
              <li
                key={index}
                className={row === referenceRow ? 'rm-reference' : undefined}
              >
                <div className="rm-row">
                  {row.quantities.length === 1 && unique ? (
                    <button
                      type="button"
                      disabled={invalid}
                      aria-expanded={editing}
                      aria-controls={editing ? 'rm-available-form' : undefined}
                      aria-label={
                        current + ' · ' + change + ' ' + row.after.trim()
                      }
                      ref={(node) => {
                        if (node) buttons.current.set(index, node);
                        else buttons.current.delete(index);
                      }}
                      onClick={() =>
                        editing
                          ? finish(false)
                          : setDraft({ index, value: '', preview: null })
                      }
                    >
                      {current}
                    </button>
                  ) : (
                    <strong>{current}</strong>
                  )}
                  <div>
                    {row.after.trim()}{' '}
                    {current !== original && (
                      <small>
                        {before} {original}
                      </small>
                    )}
                    {tip && <small>{tip}</small>}
                  </div>
                </div>
                {current.includes('≈') && (
                  <details>
                    <summary>{exactLabel}</summary>
                    {scaled.quantities
                      .map((value) => quantity(value))
                      .join('–')}
                  </details>
                )}
                {editing && (
                  <form
                    id="rm-available-form"
                    className="rm-edit"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (available?.top) finish(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        finish(false);
                      }
                    }}
                  >
                    <label htmlFor="rm-available">
                      {have} · {row.after.trim()}
                    </label>
                    <div className="rm-actions">
                      <input
                        autoFocus
                        id="rm-available"
                        inputMode="decimal"
                        value={draft.value}
                        aria-invalid={invalidDraft}
                        aria-describedby={
                          invalidDraft ? 'rm-available-error' : undefined
                        }
                        onChange={(event) => {
                          const value = event.target.value;
                          const next = readAmount(value);
                          setDraft({
                            ...draft,
                            value,
                            preview: next?.top ? next : draft.preview,
                          });
                        }}
                      />
                      <button type="submit" disabled={!available?.top}>
                        {use}
                      </button>
                      <button type="button" onClick={() => finish(false)}>
                        {cancel}
                      </button>
                    </div>
                    {invalidDraft && (
                      <p id="rm-available-error" role="alert">
                        {badAmount}
                      </p>
                    )}
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
