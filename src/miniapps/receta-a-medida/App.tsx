import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { Locale } from '../../lib/locales';
import {
  clearRecipeSession,
  restoreRecipeSession,
  saveRecipeSession,
  validServings,
  type Recipe,
  type SessionWarning,
} from './browser/session';
import type { RecipeLabels, examples } from './copy';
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
  kitchenMeasureKind,
  readRecipe,
  scaleIngredient,
  type Ingredient,
} from './domain/recipe';
import {
  visualMeasure,
  visualMeasureInstruction,
  VisualMeasureDrawing,
  VisualMeasureIcon,
  type VisualMeasure,
} from './VisualMeasure';

const empty: Recipe = {
  text: '',
  original: '',
  target: '',
  reference: null,
  isExample: false,
};
const graduated = /^(?:kg|mg|g|ml|cl|dl|l|oz|lbs?|fl oz)$/i;
const loadImageExport = () => import('./RecipeImageExport');
const RecipeImageExport = lazy(loadImageExport);
const VisualMeasureDialog = lazy(async () => ({
  default: (await loadImageExport()).VisualMeasureDialog,
}));

function selectCopyText(node: HTMLTextAreaElement | null) {
  node?.focus();
  node?.select();
}

function updateTouchFeedback(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType === 'mouse' ||
    !event.isPrimary ||
    !(event.target instanceof Element)
  )
    return;
  const button = event.target.closest('button.rm-press');
  button?.toggleAttribute(
    'data-pressed',
    event.type === 'pointerdown' &&
      !button.matches(':disabled, [aria-disabled="true"]'),
  );
}

function explainAmount(
  { top, bottom }: Amount,
  labels: RecipeLabels['kitchenAmount'],
) {
  if (bottom === 1n) return null;
  const ratio = `${top % bottom}/${bottom}`;
  const exact: Readonly<Partial<Record<string, string>>> = labels.exact;
  const part = exact[ratio];
  if (!part) return null;

  const whole = top / bottom;
  if (!whole) return part.charAt(0).toUpperCase() + part.slice(1);
  return (ratio === '1/2' ? labels.halfWithWhole : labels.withWhole)
    .replace('{whole}', String(whole))
    .replace('{part}', part);
}

export default function App({
  locale,
  labels,
  sample,
}: {
  locale: Locale;
  labels: RecipeLabels;
  sample: (typeof examples)[Locale];
}) {
  const {
    source,
    paste,
    help,
    originalLabel,
    example,
    exampleTip,
    reset,
    undoLabel,
    result,
    byServings,
    noAmounts,
    hint,
    targetLabel,
    back,
    have,
    use,
    cancel,
    originalAmount,
    kitchenAmount,
    reference,
    separator,
    review,
    reviewHelp,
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
    noOrigin,
    adjust,
    adjustUsing,
    visualMeasure: visualWords,
    less,
    more,
    exactLabel,
    viewResult,
    edit,
    editSource,
    ingredient,
    ingredients: ingredientPlural,
    reviewOne,
    reviewMany,
    servingsChange,
    preview,
    copy,
    copying,
    copyConfirmation,
    copied,
    copyReview,
    copyFallback,
    copyText,
    closeCopy,
    session,
  } = labels;
  const [recipe, setRecipe] = useState<Recipe>(empty);
  const [lastValid, setLastValid] = useState<Recipe>(empty);
  const [undo, setUndo] = useState<Recipe | null>(null);
  const [measureHelp, setMeasureHelp] = useState<{
    name: string;
    measure: VisualMeasure;
    exact: string;
    practical: string | null;
    opener: HTMLButtonElement;
  } | null>(null);
  const [draft, setDraft] = useState<{
    index: number;
    value: string;
    preview: Amount | null;
  } | null>(null);
  const [referencePulse, setReferencePulse] = useState({
    sequence: 0,
    index: -1,
  });
  const [lostReference, setLostReference] = useState(false);
  // «Porciones que quiero» left empty while typing a new number (v05).
  const [targetCleared, setTargetCleared] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [editorMotion, setEditorMotion] = useState<
    'edit' | 'result' | 'reset' | 'undo' | null
  >(null);
  const [toolbarInFlow, setToolbarInFlow] = useState(false);
  // Counts requests to bring the collapsed source to the top on a phone.
  const [sourceScroll, setSourceScroll] = useState(0);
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
  const copyButton = useRef<HTMLButtonElement>(null);
  const resultList = useRef<HTMLUListElement>(null);
  const copyStatus = copyResult?.status;
  useEffect(() => {
    // Warm the separate export resources after hydration for use offline.
    const timer = window.setTimeout(() => {
      void loadImageExport()
        .then(({ prepareImageAssets }) => prepareImageAssets())
        .catch(() => {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (copyResult?.status !== 'copied') return;
    const timer = window.setTimeout(() => {
      setCopyResult((current) => (current === copyResult ? null : current));
    }, 2100);
    return () => window.clearTimeout(timer);
  }, [copyResult]);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const keepFocusedFieldVisible = () => {
      const field = document.activeElement;
      if (
        viewport.scale !== 1 ||
        !(
          field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement
        ) ||
        !field.closest('.rm-workspace')
      )
        return;

      const form = field.form?.getBoundingClientRect();
      const { top, bottom } =
        form && form.height + 16 <= viewport.height
          ? form
          : field.getBoundingClientRect();
      const visibleTop = viewport.offsetTop;
      const visibleBottom = visibleTop + viewport.height;
      if (bottom > visibleBottom) {
        window.scrollBy({
          top: bottom - visibleBottom + 8,
          behavior: 'instant',
        });
      } else if (top < visibleTop) {
        window.scrollBy({ top: top - visibleTop - 8, behavior: 'instant' });
      }
    };

    viewport.addEventListener('resize', keepFocusedFieldVisible);
    return () =>
      viewport.removeEventListener('resize', keepFocusedFieldVisible);
  }, []);
  const input = useRef<HTMLTextAreaElement>(null);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const heading = useRef<HTMLHeadingElement>(null);
  const sourcePanel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // Before the collapsed editor is painted, so the summary never shows
    // for a frame above the top of the screen (PEND-012).
    if (sourceScroll) sourcePanel.current?.scrollIntoView({ block: 'start' });
  }, [sourceScroll]);
  const firstReview = useRef<HTMLLIElement>(null);
  const parsed = useMemo(() => readRecipe(recipe.text), [recipe.text]);
  const invalidOriginal = !!recipe.original && !validServings(recipe.original);
  const invalidTarget =
    !!recipe.original && !!recipe.target && !validServings(recipe.target);
  const invalid = invalidOriginal || invalidTarget || !!parsed.error;
  const shown = invalid ? lastValid : recipe;
  const lines = useMemo(
    () => (invalid ? readRecipe(shown.text).lines : parsed.lines),
    [invalid, parsed.lines, shown.text],
  );
  const lineCount = lines.length;
  const adjustButtonRefs = useMemo(
    () =>
      Array.from(
        { length: lineCount },
        (_, index) => (node: HTMLButtonElement | null) => {
          if (node) buttons.current.set(index, node);
          else buttons.current.delete(index);
        },
      ),
    [lineCount],
  );
  const ingredientInfo = useMemo(
    () =>
      lines.map((row) => {
        if (row.kind !== 'amount') return null;
        const name = row.after.trim();
        const measureKind = kitchenMeasureKind(row.unit, name);
        return {
          name,
          measureKind,
          packetNote:
            measureKind === 'packet' ? /\s+(\([^()]+\))$/.exec(name) : null,
          original: row.quantities
            .map((value) => formatAmount(value, locale).text)
            .join('–'),
        };
      }),
    [lines, locale],
  );
  const duplicateAmounts = useMemo(() => {
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const row of lines) {
      if (row.kind !== 'amount') continue;
      if (seen.has(row.raw)) duplicates.add(row.raw);
      seen.add(row.raw);
    }
    return duplicates;
  }, [lines]);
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
  const factorText = '×' + quantity(factor);
  const available = draft ? readAmount(draft.value) : null;
  const invalidDraft = !!draft?.value.trim() && !available?.top;
  const hasAmounts = lines.some((row) => row.kind === 'amount');
  const ingredientCount = lines.filter(
    (row) => row.kind !== 'preparation',
  ).length;
  const reviewCount = lines.filter((row) => row.kind === 'review').length;
  const firstReviewIndex = lines.findIndex((row) => row.kind === 'review');
  const canCopy = hasAmounts && !invalid && !draft;

  function adjustedIngredient(row: Ingredient) {
    const scaled = scaleIngredient(row, factor);
    const measure =
      graduated.test(row.unit ?? '') &&
      row !== referenceRow &&
      factor.bottom !== factor.top
        ? 'graduated'
        : 'exact';
    const formatted = scaled.quantities.map((value) =>
      formatAmount(value, locale, measure),
    );
    const current = formatted
      .map(({ approximate, text }) => (approximate ? '≈ ' : '') + text)
      .join('–');
    const detail = current.includes('≈')
      ? formatted.map(({ exact }) => exact).join('–')
      : null;
    return { scaled, current, detail };
  }

  function clearCopy() {
    copyRequest.current += 1;
    setCopyResult(null);
  }

  function changeRecipe(
    next: Recipe,
    nextParsed = next.text === recipe.text ? parsed : readRecipe(next.text),
  ) {
    clearCopy();
    setReferencePulse((current) =>
      current.index === -1 ? current : { ...current, index: -1 },
    );
    setRecipe(next);
    setUndo(null);
    if (
      !nextParsed.error &&
      (!next.original || validServings(next.original)) &&
      (!next.target || validServings(next.target))
    ) {
      setLastValid(next);
      setSessionWarning(
        next === empty ? clearRecipeSession() : saveRecipeSession(next),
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
    changeRecipe(
      {
        ...recipe,
        text,
        reference: keep ? recipe.reference : null,
        isExample: false,
      },
      next,
    );
  }

  function finish(apply: boolean) {
    if (!draft) return;
    if (apply && draftRow?.kind === 'amount' && available?.top) {
      changeRecipe({
        ...recipe,
        reference: { raw: draftRow.raw, available: draft.value.trim() },
      });
      setReferencePulse(({ sequence }) => ({
        sequence: sequence + 1,
        index: draft.index,
      }));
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
  const targetValue = recipe.target || recipe.original;
  const shownTarget = shown.target || shown.original;
  const measureValue = yieldCount
    ? quantity(yieldCount, 'yield')
    : originalCount
      ? shownTarget
      : factorText;
  const measureUnit = originalCount
    ? (yieldCount ? yieldCount.top === yieldCount.bottom : shownTarget === '1')
      ? serving
      : servings
    : '';
  const measureBasis = pickedText || (originalCount ? byServings : result);
  const servingRange =
    !picked && originalCount && shownTarget !== shown.original
      ? servingsChange
          .replace('{original}', shown.original)
          .replace('{target}', shownTarget)
      : '';

  function showResult() {
    setCollapsed(true);
    setEditorMotion('result');
    setToolbarInFlow(false);
    heading.current?.focus({ preventScroll: true });
    if (window.matchMedia?.('(max-width: 47.999rem)').matches) {
      setSourceScroll((count) => count + 1);
    }
  }

  async function copyIngredients() {
    if (!canCopy || copyResult?.status === 'pending') return;
    const count = shown.target || shown.original;
    const servingInfo =
      yieldText ||
      (originalCount ? count + ' ' + (count === '1' ? serving : servings) : '');
    const header = [result, factorText, servingInfo]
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

  return (
    <div
      className="rm-workspace"
      data-editor-motion={editorMotion ?? undefined}
      ref={initializeSession}
      onPointerDown={updateTouchFeedback}
      onPointerUp={updateTouchFeedback}
      onPointerCancel={updateTouchFeedback}
      onLostPointerCapture={updateTouchFeedback}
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
      <section
        className="rm-panel rm-source-panel"
        ref={sourcePanel}
        aria-labelledby="rm-source"
      >
        <div
          className="rm-source-heading"
          data-collapsed={collapsed ? '' : undefined}
        >
          <h2 id="rm-source">
            <span className="rm-source-title">{source}</span>
            {collapsed && ingredientCount > 0 && (
              <span className="rm-mobile">
                {ingredientCount}{' '}
                {ingredientCount === 1 ? ingredient : ingredientPlural}
              </span>
            )}
          </h2>
          {collapsed && (
            <button
              className="rm-mobile rm-edit-source rm-press"
              type="button"
              aria-label={editSource}
              aria-controls="rm-source-body"
              aria-expanded={false}
              onClick={() => {
                setCollapsed(false);
                setEditorMotion('edit');
                requestAnimationFrame(() => input.current?.focus());
              }}
            >
              <span>{edit}</span>
            </button>
          )}
        </div>
        <div
          id="rm-source-body"
          className={`rm-source-body${collapsed ? ' rm-source-collapsed' : ''}`}
        >
          <button
            className="rm-quiet-button rm-press"
            type="button"
            onClick={() => {
              // Replacing a recipe can be undone, so the editor stays open
              // where «Deshacer» is (v05).
              const replaced = recipe.text || recipe.original ? shown : null;
              setDraft(null);
              setLostReference(false);
              setTargetCleared(false);
              changeRecipe({
                ...empty,
                text: sample.text,
                original: sample.servings,
                isExample: true,
              });
              if (replaced) setUndo(replaced);
              else showResult();
            }}
          >
            <span>{example}</span>
          </button>
          <label htmlFor="rm-text">{paste}</label>
          <p id="rm-help">{help}</p>
          <textarea
            ref={input}
            id="rm-text"
            rows={3}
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
              setTargetCleared(false);
              const original = event.target.value.trim();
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
              className="rm-quiet-button rm-press"
              type="button"
              disabled={!recipe.text && !recipe.original}
              onClick={() => {
                changeRecipe(empty);
                setDraft(null);
                setLostReference(false);
                setUndo(shown);
                setEditorMotion('reset');
                input.current?.focus();
              }}
            >
              <span>{reset}</span>
            </button>
            {undo && (
              <button
                className="rm-undo rm-press"
                type="button"
                onClick={() => {
                  changeRecipe(undo);
                  setEditorMotion('undo');
                  input.current?.focus();
                }}
              >
                <span>{undoLabel}</span>
              </button>
            )}
            {!!lines.length && (
              <button
                className="rm-mobile rm-view-result rm-press"
                type="button"
                aria-controls="rm-source-body"
                aria-expanded={!collapsed}
                onClick={showResult}
              >
                <span>{viewResult}</span>
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="rm-panel rm-result-panel" aria-labelledby="rm-result">
        <div className="rm-summary">
          <h2
            ref={heading}
            tabIndex={-1}
            id="rm-result"
            className={hasAmounts ? 'sr-only' : undefined}
          >
            {result}
          </h2>
          {hasAmounts && (
            <div
              className="rm-adjustment"
              role="status"
              aria-atomic="true"
              data-reference={referenceRow && !draft?.preview ? '' : undefined}
            >
              <span className="rm-rule" aria-hidden="true">
                <i />
                <i />
                <i />
                <b
                  key={referencePulse.sequence}
                  data-pulse={referencePulse.index >= 0 ? '' : undefined}
                />
              </span>
              <div className="rm-measure">
                <p className="rm-measure-basis">
                  <span>{measureBasis}</span>
                  {servingRange && <span> · {servingRange}</span>}
                </p>
                <p className="rm-measure-value">
                  <strong key={measureValue}>{measureValue}</strong>
                  {measureUnit && <span>{measureUnit}</span>}
                </p>
                {(originalCount || draft) && (
                  <div className="rm-measure-meta">
                    {originalCount && (
                      <strong className="rm-factor">{factorText}</strong>
                    )}
                    {draft?.preview && <span>{preview}</span>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        {lostReference && <p role="status">{lost}</p>}
        {sessionWarning && <p role="status">{session[sessionWarning]}</p>}
        {invalid && <p role="status">{stale}</p>}
        <div className="rm-result-controls">
          <div className="rm-result-actions">
            {confirmed && (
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
            {recipe.original && (!picked || draft) && (
              <div className="rm-servings">
                <label htmlFor="rm-target">{targetLabel}</label>
                <div className="rm-actions">
                  <button
                    className="rm-press"
                    type="button"
                    aria-label={less}
                    disabled={
                      !validServings(targetValue) || Number(targetValue) <= 1
                    }
                    onClick={() => {
                      setDraft(null);
                      setTargetCleared(false);
                      changeRecipe({
                        ...recipe,
                        target: String(Number(targetValue) - 1),
                        reference: null,
                      });
                    }}
                  >
                    <span>−</span>
                  </button>
                  <input
                    id="rm-target"
                    inputMode="numeric"
                    value={targetCleared ? '' : targetValue}
                    aria-invalid={invalidTarget}
                    aria-describedby={
                      invalidTarget ? 'rm-target-error' : undefined
                    }
                    onChange={(event) => {
                      setDraft(null);
                      const target = event.target.value.trim();
                      // Emptied to type another number: the result keeps the
                      // last target until there is one (v05).
                      setTargetCleared(!target);
                      if (!target) return;
                      changeRecipe({
                        ...recipe,
                        target,
                        reference: null,
                      });
                    }}
                    onBlur={() => setTargetCleared(false)}
                  />
                  <button
                    className="rm-press"
                    type="button"
                    aria-label={more}
                    disabled={
                      !validServings(targetValue) || Number(targetValue) >= 99
                    }
                    onClick={() => {
                      setDraft(null);
                      setTargetCleared(false);
                      changeRecipe({
                        ...recipe,
                        target: String(Number(targetValue) + 1),
                        reference: null,
                      });
                    }}
                  >
                    <span>+</span>
                  </button>
                </div>
                {invalidTarget && (
                  <p id="rm-target-error" role="alert">
                    {badServings}
                  </p>
                )}
              </div>
            )}
            {reviewCount > 0 && (
              <button
                className="rm-review-button"
                type="button"
                onClick={() => firstReview.current?.focus()}
              >
                {reviewCount === 1
                  ? reviewOne
                  : reviewMany.replace('{count}', String(reviewCount))}
              </button>
            )}
          </div>
          <div
            className="rm-toolbar"
            data-dock={
              canCopy && !toolbarInFlow && copyResult?.status !== 'manual'
                ? ''
                : undefined
            }
          >
            {yieldText && (
              <p className="rm-toolbar-yield" aria-hidden="true">
                {yieldText}
              </p>
            )}
            <Suspense
              fallback={
                <button className="rm-image-button" type="button" disabled>
                  {labels.image.download}
                </button>
              }
            >
              <RecipeImageExport
                words={labels.image}
                enabled={canCopy}
                snapshot={() => ({
                  lines,
                  adjusted: adjustedIngredient,
                  result: resultList.current!,
                  original: servingRange ? shown.original : '',
                  value: measureValue,
                  unit: measureUnit,
                  basis: pickedText,
                })}
              />
            </Suspense>
          </div>
        </div>
        {!recipe.original && !confirmed && hasAmounts && <p>{noOrigin}</p>}
        {!hasAmounts && lines.length > 0 && <p>{noAmounts}</p>}
        {hasAmounts && <p className="rm-list-hint">{hint}</p>}
        {!lines.length && <p className="rm-empty-result">{blank}</p>}
        <ul className="rm-lines" ref={resultList}>
          {lines.map((row, index) => {
            if (row.kind === 'preparation') return null;
            if (row.kind !== 'amount') {
              const needsReview = row.kind === 'review';
              return (
                <li
                  key={index}
                  className={needsReview ? 'rm-line-review' : undefined}
                  ref={index === firstReviewIndex ? firstReview : undefined}
                  tabIndex={index === firstReviewIndex ? -1 : undefined}
                >
                  {row.raw}
                  {needsReview ? (
                    <>
                      <strong className="rm-review-label">
                        {row.reason === 'separator' ? separator : review}
                      </strong>
                      <small>{reviewHelp[row.reason ?? 'quantity']}</small>
                    </>
                  ) : (
                    <small>{unchanged}</small>
                  )}
                </li>
              );
            }
            const { scaled, current, detail } = adjustedIngredient(row);
            const { original, name, measureKind, packetNote } =
              ingredientInfo[index]!;
            const title = packetNote ? name.slice(0, packetNote.index) : name;
            const unique = !duplicateAmounts.has(row.raw);
            const editing = draft?.index === index;
            const isReference = row === referenceRow;
            const pulsing = referencePulse.index === index;
            const [amount, end] = scaled.quantities;
            // Keep help rows compact while the reference field is being edited.
            const showHelp = !end && !draft;
            const measure = showHelp
              ? visualMeasure(measureKind, amount)
              : null;
            const isEgg = measureKind === 'egg';
            const eggHelp = showHelp && isEgg && !measure && amount.bottom > 1n;
            const simpler =
              showHelp &&
              !isReference &&
              !measure &&
              !detail &&
              amount.bottom > 2n &&
              !graduated.test(row.unit ?? '')
                ? formatAmount(amount, locale, 'graduated')
                : null;
            const displayed = simpler
              ? (simpler.approximate ? '≈ ' : '') + simpler.text
              : current;
            const exact = displayed !== current ? current : detail;
            const content = row.packageContent;
            const converted =
              content && showHelp
                ? formatAmount(
                    multiply(amount, content.amount),
                    locale,
                    'graduated',
                  )
                : null;
            const practical =
              content && converted
                ? visualWords[content.unit].replace(
                    '{amount}',
                    (converted.approximate ? '≈ ' : '') + converted.text,
                  )
                : null;
            const kitchenText =
              !draft && !eggHelp && !exact && !end && !measure && !practical
                ? explainAmount(amount, kitchenAmount)
                : null;
            return (
              <li
                key={index}
                className={isReference ? 'rm-reference' : undefined}
                data-confirmed={isReference && !draft?.preview ? '' : undefined}
              >
                <div
                  className="rm-row"
                  data-approximate={exact ? '' : undefined}
                  data-adjustable={!end && unique ? '' : undefined}
                >
                  {measure && (
                    <div className="rm-row-guide">
                      <button
                        className="rm-portion-help rm-press"
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={visualWords.open + ' · ' + name}
                        onClick={(event) =>
                          setMeasureHelp({
                            name: title,
                            measure,
                            exact: current,
                            practical,
                            opener: event.currentTarget,
                          })
                        }
                      >
                        <span className="rm-guide-label">
                          {visualWords.guide}
                        </span>
                      </button>
                      <VisualMeasureDrawing measure={measure} />
                    </div>
                  )}
                  {!measure && (
                    <strong
                      className="rm-amount-value"
                      key={isReference ? `value-${current}` : undefined}
                    >
                      {displayed}
                    </strong>
                  )}
                  <div>
                    <span className="rm-ingredient-name">
                      {showHelp &&
                        measureKind &&
                        (!measure || (isEgg && !measure.whole)) && (
                          <VisualMeasureIcon kind={measureKind} />
                        )}
                      {title}
                    </span>
                    {packetNote && <small>{packetNote[1]}</small>}
                    {kitchenText && (
                      <small className="rm-kitchen-amount">{kitchenText}</small>
                    )}
                    {(measure || practical) && (
                      <small className="rm-kitchen-amount">
                        {practical ??
                          (measure &&
                            visualMeasureInstruction(measure, visualWords))}
                      </small>
                    )}
                    {(isReference || current !== original) && (
                      <div className="rm-row-context">
                        {isReference && (
                          <small className="rm-reference-label">
                            {draft?.preview ? preview : reference}
                          </small>
                        )}
                        {current !== original && (
                          <small>
                            {originalAmount.replace('{amount}', original)}
                          </small>
                        )}
                      </div>
                    )}
                    {eggHelp && (
                      <small className="rm-cooking-tip">
                        {visualWords.beatExact}
                      </small>
                    )}
                    {shown.isExample &&
                      isEgg &&
                      !picked &&
                      !draft &&
                      !eggHelp &&
                      !measure && <small>{exampleTip}</small>}
                    {exact && (
                      <details className="rm-exact">
                        <summary>{exactLabel}</summary>
                        <span>{exact}</span>
                      </details>
                    )}
                  </div>
                  {!end && unique && (
                    <button
                      className="rm-adjust-button rm-press"
                      type="button"
                      disabled={invalid}
                      aria-expanded={editing}
                      aria-controls={editing ? 'rm-available-form' : undefined}
                      aria-label={adjustUsing + ' ' + name}
                      ref={adjustButtonRefs[index]}
                      onClick={() => {
                        if (editing) finish(false);
                        else {
                          clearCopy();
                          setDraft({ index, value: '', preview: null });
                        }
                      }}
                    >
                      <span>{adjust}</span>
                      <span
                        className="rm-reference-point"
                        key={`point-${pulsing ? referencePulse.sequence : 0}`}
                        data-pulse={pulsing ? '' : undefined}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>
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
                      {have} · {name}
                    </label>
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
                    {invalidDraft && (
                      <>
                        <p id="rm-available-error" role="alert">
                          {badAmount}
                        </p>
                        <p role="status">{stale}</p>
                      </>
                    )}
                    <div className="rm-actions">
                      <button
                        className="rm-quiet-button rm-press"
                        type="button"
                        onClick={() => finish(false)}
                      >
                        <span>{cancel}</span>
                      </button>
                      <button
                        className="rm-press"
                        type="submit"
                        disabled={!available?.top}
                      >
                        <span>{use}</span>
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
        <button
          className="rm-copy-button rm-press"
          ref={copyButton}
          type="button"
          disabled={!canCopy}
          aria-disabled={copyStatus === 'pending' || undefined}
          data-copied={copyStatus === 'copied' ? '' : undefined}
          onClick={() => void copyIngredients()}
        >
          <span
            aria-hidden={copyStatus === 'pending' || copyStatus === 'copied'}
          >
            {copy}
          </span>
          <span aria-hidden={copyStatus !== 'pending'}>{copying}</span>
          <span
            className="rm-copy-confirmation"
            aria-hidden={copyStatus !== 'copied'}
          >
            {copyConfirmation}
          </span>
        </button>
        <div
          id="rm-copy-status"
          className="sr-only"
          role="status"
          aria-atomic="true"
        >
          {copyStatus === 'copied' && copied}
        </div>
        {copyResult?.status === 'manual' && (
          <>
            <label htmlFor="rm-copy-text">{copyText}</label>
            <p id="rm-copy-help">{copyFallback}</p>
            <textarea
              id="rm-copy-text"
              ref={selectCopyText}
              rows={5}
              readOnly
              aria-describedby="rm-copy-help"
              value={copyResult.text}
            />
            <div className="rm-actions">
              <button
                type="button"
                onClick={() => {
                  clearCopy();
                  requestAnimationFrame(() => copyButton.current?.focus());
                }}
              >
                {closeCopy}
              </button>
            </div>
          </>
        )}
        {measureHelp && (
          <Suspense>
            <VisualMeasureDialog
              {...measureHelp}
              words={visualWords}
              onClose={() => setMeasureHelp(null)}
            />
          </Suspense>
        )}
      </section>
    </div>
  );
}
