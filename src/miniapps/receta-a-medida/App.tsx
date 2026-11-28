import { useCallback, useRef, useState } from 'react';
import type { Locale } from '../../lib/locales';
import {
  clearRecipeSession,
  restoreRecipeSession,
  saveRecipeSession,
  validServings,
  type Recipe,
  type SessionWarning,
} from './browser/session';
import {
  formatAmount,
  ingredientFactor,
  multiply,
  readAmount,
  servingsFactor,
  type Amount,
} from './domain/amount';
import {
  findReference,
  readRecipe,
  scaleIngredient,
  type Ingredient,
} from './domain/recipe';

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
    serving: 'ración',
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
    copy: 'Copiar ingredientes',
    copied: 'Ingredientes copiados.',
    copyReview: 'Las líneas marcadas para revisar se conservaron sin ajustar.',
    copyFallback: 'Copia manualmente el texto seleccionado.',
    copyText: 'Ingredientes listos para copiar',
    session: {
      invalid:
        'La receta guardada no se pudo recuperar. Puedes empezar otra vez.',
      unavailable:
        'El navegador no puede guardar esta receta. Podrías perder los cambios al recargar o cambiar de idioma.',
      clearFailed:
        'El navegador no pudo borrar la receta guardada. Podría volver a mostrarla al recargar o cambiar de idioma.',
    },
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
    serving: 'serving',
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
    copy: 'Copy ingredients',
    copied: 'Ingredients copied.',
    copyReview: 'Lines marked for review were kept as written.',
    copyFallback: 'Copy the selected text manually.',
    copyText: 'Ingredients ready to copy',
    session: {
      invalid: 'The saved recipe could not be restored. You can start over.',
      unavailable:
        'The browser cannot save this recipe. You may lose your changes if you reload or switch languages.',
      clearFailed:
        'The browser could not clear the saved recipe. It may show it again if you reload or switch languages.',
    },
  },
};
const empty: Recipe = {
  text: '',
  original: '',
  target: '',
  reference: null,
  isExample: false,
};
const graduated = /^(?:kg|mg|g|ml|cl|dl|l|oz|lbs?|fl oz)$/i;

function selectCopyText(node: HTMLTextAreaElement | null) {
  node?.focus();
  node?.select();
}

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
    serving,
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
    copy,
    copied,
    copyReview,
    copyFallback,
    copyText,
    session,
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
  const [toolbarInFlow, setToolbarInFlow] = useState(false);
  const [copyResult, setCopyResult] = useState<
    { status: 'pending' | 'copied' } | { status: 'manual'; text: string } | null
  >(null);
  const [sessionWarning, setSessionWarning] = useState<SessionWarning | null>(
    null,
  );
  const sessionInitialized = useRef(false);
  const initializeSession = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    if (!sessionInitialized.current) {
      const restored = restoreRecipeSession();
      if (restored.recipe) {
        setRecipe(restored.recipe);
        setLastValid(restored.recipe);
      }
      if (restored.warning) setSessionWarning(restored.warning);
      sessionInitialized.current = true;
    }
    node.dataset.ready = 'true';
  }, []);
  const copyRequest = useRef(0);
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
  const confirmed = shown.reference && readAmount(shown.reference.available);
  const picked =
    draft?.preview && draftRow?.kind === 'amount'
      ? { raw: draftRow.raw, available: draft.preview }
      : shown.reference &&
        confirmed && { raw: shown.reference.raw, available: confirmed };
  const referenceRow = picked && findReference(lines, picked.raw);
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
  const hasAmounts = lines.some((row) => row.kind === 'amount');
  const canCopy = hasAmounts && !invalid && !draft;

  function adjustedIngredient(row: Ingredient) {
    const scaled = scaleIngredient(row, factor);
    const measure =
      graduated.test(row.unit ?? '') &&
      row !== referenceRow &&
      factor.bottom !== factor.top
        ? 'graduated'
        : 'exact';
    return {
      scaled,
      current: scaled.quantities
        .map((value) => quantity(value, measure))
        .join('–'),
    };
  }

  function clearCopy() {
    copyRequest.current += 1;
    setCopyResult(null);
  }

  function changeRecipe(next: Recipe, clearSession = false) {
    clearCopy();
    setRecipe(next);
    setUndo(null);
    if (
      !readRecipe(next.text).error &&
      (!next.original || validServings(next.original)) &&
      (!next.target || validServings(next.target))
    ) {
      setLastValid(next);
      setSessionWarning(
        clearSession ? clearRecipeSession() : saveRecipeSession(next),
      );
    }
  }

  function changeText(text: string) {
    const next = readRecipe(text);
    const keep =
      !recipe.reference ||
      next.error ||
      findReference(next.lines, recipe.reference.raw) !== null;
    setLostReference(!keep);
    setDraft(null);
    changeRecipe({
      ...recipe,
      text,
      reference: keep ? recipe.reference : null,
      isExample: false,
    });
  }

  function finish(apply: boolean) {
    if (!draft) return;
    if (apply && draftRow?.kind === 'amount' && available?.top) {
      changeRecipe({
        ...recipe,
        reference: { raw: draftRow.raw, available: draft.value.trim() },
      });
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
  const yieldCount =
    picked && originalCount
      ? multiply(factor, { top: BigInt(originalCount), bottom: 1n })
      : null;
  const yieldText = yieldCount
    ? [
        makes,
        quantity(yieldCount, 'yield'),
        yieldCount.top === yieldCount.bottom ? serving : servings,
      ].join(' ')
    : '';
  async function copyIngredients() {
    if (!canCopy || copyResult?.status === 'pending') return;
    const count = shown.target || shown.original;
    const servingInfo =
      yieldText ||
      (originalCount ? count + ' ' + (count === '1' ? serving : servings) : '');
    const header = [result, '×' + quantity(factor), servingInfo]
      .filter(Boolean)
      .join(' · ');
    const ingredients = lines
      .filter((row) => row.kind !== 'preparation')
      .map((row) =>
        row.kind === 'amount'
          ? row.before + adjustedIngredient(row).current + row.after
          : row.raw,
      );
    const intro = lines.some((row) => row.kind === 'review')
      ? header + '\n' + copyReview
      : header;
    const text = [intro, '', ...ingredients].join('\n');
    const request = ++copyRequest.current;
    setCopyResult({ status: 'pending' });
    let copiedToClipboard = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        copiedToClipboard = true;
      }
    } catch {
      // The browser can deny clipboard access even when the API exists.
    }
    if (request === copyRequest.current)
      setCopyResult(
        copiedToClipboard ? { status: 'copied' } : { status: 'manual', text },
      );
  }

  const targetValue = recipe.target || recipe.original;
  return (
    <div
      className="rm-workspace"
      ref={initializeSession}
      onFocus={(event) => {
        if (
          event.target.closest('#rm-source-body') ||
          event.target instanceof HTMLInputElement
        )
          setToolbarInFlow(true);
        else if (
          event.target.matches(':focus-visible') &&
          !event.target.closest('.rm-toolbar')
        )
          setToolbarInFlow(false);
      }}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setToolbarInFlow(false);
      }}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          !event.target.closest('.rm-toolbar, #rm-source-body, input')
        )
          setToolbarInFlow(false);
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
                text: examples[locale].text,
                original: examples[locale].servings,
                isExample: true,
              });
              heading.current?.focus();
              setToolbarInFlow(false);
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
              const original = event.target.value;
              const target =
                !original && invalidTarget ? lastValid.target : recipe.target;
              changeRecipe({ ...recipe, original, target });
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
                changeRecipe(empty, true);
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
                  setToolbarInFlow(false);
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
          {hasAmounts && (
            <strong className="rm-factor">×{quantity(factor)}</strong>
          )}
        </div>
        <div role="status">
          {[pickedText, yieldText, lostReference && lost]
            .filter(Boolean)
            .join(' · ')}
        </div>
        {sessionWarning && <p role="status">{session[sessionWarning]}</p>}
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
        <div
          className="rm-toolbar"
          data-dock={
            canCopy && !toolbarInFlow && copyResult?.status !== 'manual'
              ? ''
              : undefined
          }
        >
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
                  aria-describedby={
                    invalidTarget ? 'rm-target-error' : undefined
                  }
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
          {yieldText && (
            <p className="rm-toolbar-yield" aria-hidden="true">
              {yieldText}
            </p>
          )}
          <div>
            <button
              type="button"
              disabled={!canCopy}
              aria-disabled={copyResult?.status === 'pending' || undefined}
              onClick={() => void copyIngredients()}
            >
              {copy}
            </button>
            <div id="rm-copy-status" role="status">
              {copyResult?.status === 'copied' && <p>{copied}</p>}
              {copyResult?.status === 'manual' && <p>{copyFallback}</p>}
            </div>
          </div>
        </div>
        {copyResult?.status === 'manual' && (
          <>
            <label htmlFor="rm-copy-text">{copyText}</label>
            <textarea
              id="rm-copy-text"
              ref={selectCopyText}
              rows={5}
              readOnly
              aria-describedby="rm-copy-status"
              value={copyResult.text}
            />
          </>
        )}
        {!recipe.original && !picked && lines.length > 0 && <p>{noOrigin}</p>}
        {hasAmounts && <p>{hint}</p>}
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
            const { scaled, current } = adjustedIngredient(row);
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
                      onClick={() => {
                        if (editing) finish(false);
                        else {
                          clearCopy();
                          setDraft({ index, value: '', preview: null });
                        }
                      }}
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
