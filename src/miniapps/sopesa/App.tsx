import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
  type SubmitEvent,
} from 'react';
import type { Locale } from '../../lib/locales';
import {
  addCriterion,
  addOption,
  emptyDecision,
  evaluate,
  fromData,
  isEmpty,
  levels,
  limits,
  nameKey,
  nextEmptyCell,
  progress,
  ratingKey,
  removeCriterion,
  removeOption,
  renameItem,
  setQuestion,
  setRating,
  setWeight,
  type Decision,
  type Item,
  type Level,
  type NameError,
  type Result,
  type WeightChange,
} from './domain/decision';
import {
  exampleFromParam,
  starterDecision,
  starterIds,
  type ExampleSet,
  type StarterId,
} from './examples';
import type { SopesaLabels } from './i18n/es';
import {
  restoreSession,
  saveSession,
  type SessionWarning,
} from './browser/session';
import { fill, scoreFormatter, summaryText } from './summary';

export interface AppProps {
  locale: Locale;
  labels: SopesaLabels;
  examples: ExampleSet;
}

type Undo = { readonly snapshot: Decision; readonly message: string };
type Gut = { readonly winner: string; readonly value: 0 | 1 | 2 };

const undoMs = 6000;

/** Animate rows that change place (FLIP), 200 ms, transform only. */
function useReorder(keys: readonly string[]) {
  const signature = keys.join('|');
  const nodes = useRef(new Map<string, HTMLElement>());
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const reduce = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    for (const [key, node] of nodes.current) {
      const top = node.getBoundingClientRect().top;
      const before = tops.current.get(key);
      tops.current.set(key, top);
      if (reduce || before === undefined || before === top || !node.animate)
        continue;
      node.animate(
        [{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
        { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
    }
  }, [signature]);
  return useCallback(
    (key: string) => (node: HTMLElement | null) => {
      if (node) nodes.current.set(key, node);
      else {
        nodes.current.delete(key);
        tops.current.delete(key);
      }
    },
    [],
  );
}

function NameField({
  item,
  label,
  errorLabels,
  onRename,
  className,
}: {
  item: Item;
  label: string;
  errorLabels: SopesaLabels['nameErrors'];
  onRename: (name: string) => NameError | null;
  className?: string;
}) {
  // null while not editing, so the field always follows the stored name.
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<NameError | null>(null);
  const commit = () => {
    if (draft === null) return;
    const result = draft === item.name ? null : onRename(draft);
    setError(result);
    if (!result) setDraft(null);
  };
  const errorId = `sp-name-error-${item.id}`;
  return (
    <span className={`sp-name ${className ?? ''}`}>
      {/* A textarea so long names wrap instead of being cut off. */}
      <textarea
        rows={1}
        value={draft ?? item.name}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        maxLength={limits.name + 10}
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          } else if (event.key === 'Escape') {
            setDraft(null);
            setError(null);
          }
        }}
      />
      {error && (
        <span className="sp-error" id={errorId} role="alert">
          {errorLabels[error]}
        </span>
      )}
    </span>
  );
}

function AddForm({
  id,
  placeholder,
  button,
  onAdd,
  errorLabels,
  inputRef,
}: {
  id: string;
  placeholder: string;
  button: string;
  onAdd: (name: string) => NameError | 'limit' | null;
  errorLabels: SopesaLabels['nameErrors'];
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<NameError | null>(null);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAdd(draft);
    if (result === 'limit') return;
    setError(result);
    if (!result) setDraft('');
    inputRef.current?.focus();
  };
  return (
    <form className="sp-add" onSubmit={submit}>
      <input
        id={id}
        ref={inputRef}
        value={draft}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        maxLength={limits.name + 10}
        onChange={(event) => {
          setDraft(event.target.value);
          if (error) setError(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setDraft('');
            setError(null);
          }
        }}
      />
      <button type="submit" className="sp-button">
        {button}
      </button>
      {error && (
        <span className="sp-error" id={`${id}-error`} role="alert">
          {errorLabels[error]}
        </span>
      )}
    </form>
  );
}

function Scale({
  name,
  label,
  value,
  preview,
  names,
  kind,
  cell,
  onPick,
}: {
  name: string;
  label: string;
  value: Level | null;
  preview?: Level | null;
  names: readonly string[];
  kind: 'weight' | 'rating';
  cell?: string;
  onPick: (value: Level, advance: boolean) => void;
}) {
  const advance = useRef(false);
  const shown = preview ?? value;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`sp-scale sp-${kind}`}
      data-cell={cell}
      data-value={shown ?? undefined}
      data-preview={preview ? true : undefined}
      onPointerDown={() => {
        advance.current = true;
      }}
    >
      <span className="sp-scale-track">
        {levels.map((level) => (
          <label
            key={level}
            className="sp-step"
            data-on={shown !== null && level <= shown ? true : undefined}
          >
            <input
              type="radio"
              name={name}
              value={level}
              checked={value === level}
              aria-label={names[level - 1]}
              onChange={() => {
                onPick(level, advance.current);
                advance.current = false;
              }}
              onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  onPick(level, true);
                } else if (event.key === ' ') advance.current = true;
                else advance.current = false;
              }}
            />
            <span className="sp-step-mark" aria-hidden="true" />
          </label>
        ))}
      </span>
      <span className="sp-scale-value" aria-hidden="true">
        {shown ? names[shown - 1] : '—'}
      </span>
    </div>
  );
}

export default function App({ locale, labels, examples }: AppProps) {
  const [decision, setDecision] = useState<Decision>(emptyDecision);
  const [preview, setPreview] = useState<WeightChange | null>(null);
  const [gutAnswer, setGut] = useState<Gut | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const optionInput = useRef<HTMLInputElement>(null);
  const criterionInput = useRef<HTMLInputElement>(null);
  const balance = useRef<HTMLElement>(null);
  const formatScore = useMemo(() => scoreFormatter(locale), [locale]);

  const [warning, setWarning] = useState<SessionWarning | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [copyState, setCopyState] = useState<
    { status: 'copied' } | { status: 'manual'; text: string } | null
  >(null);
  const initialized = useRef(false);
  const initialize = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      if (!initialized.current) {
        initialized.current = true;
        const restored = restoreSession();
        let current = restored.decision ?? emptyDecision;
        if (restored.warning) setWarning(restored.warning);
        // ?ejemplo= opens a fixed product example, never personal data.
        const url = new URL(window.location.href);
        const example = exampleFromParam(
          url.searchParams.get('ejemplo'),
          examples,
        );
        if (url.searchParams.has('ejemplo')) {
          url.searchParams.delete('ejemplo');
          window.history.replaceState(window.history.state, '', url);
        }
        if (example) {
          if (!isEmpty(current))
            setUndo({ snapshot: current, message: labels.replaced });
          current = example;
          if (!saveSession(current)) setWarning('unavailable');
        }
        setDecision(current);
        setCanShare(typeof navigator.share === 'function');
      }
      node.dataset.ready = 'true';
      // On phones the compact ranking steps aside once the full one shows.
      const aside = node.querySelector('.sp-balance');
      if (!aside || typeof IntersectionObserver !== 'function') return;
      const observer = new IntersectionObserver(([entry]) => {
        if (entry)
          node.toggleAttribute('data-balance-seen', entry.isIntersecting);
      });
      observer.observe(aside);
      return () => observer.disconnect();
    },
    [examples, labels.replaced],
  );

  const state = progress(decision);
  const actual = useMemo(() => evaluate(decision), [decision]);
  const shown = useMemo(
    () => (preview ? evaluate(decision, preview) : actual),
    [decision, preview, actual],
  );
  const name = useCallback(
    (id: string | null | undefined) =>
      [...decision.options, ...decision.criteria].find((item) => item.id === id)
        ?.name ?? '',
    [decision],
  );

  // Reveal once each time the result appears after being incomplete.
  const [reveal, setReveal] = useState(0);
  const hadResult = useRef(false);
  useEffect(() => {
    if (actual && !hadResult.current) setReveal((n) => n + 1);
    hadResult.current = actual !== null;
  }, [actual]);

  const update = useCallback((next: Decision, keepPreview = false) => {
    setDecision(next);
    setCopyState(null);
    if (!keepPreview) setPreview(null);
    if (!saveSession(next)) setWarning('unavailable');
  }, []);

  const offerUndo = useCallback(
    (snapshot: Decision, message: string) => setUndo({ snapshot, message }),
    [],
  );
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), undoMs);
    return () => window.clearTimeout(timer);
  }, [undo]);

  const replaceWith = useCallback(
    (next: Decision) => {
      if (!isEmpty(decision)) offerUndo(decision, labels.replaced);
      update(next);
      setGut(null);
    },
    [decision, labels.replaced, offerUndo, update],
  );

  // One polite announcement when the winner or the firmness changes.
  const winnerText = actual
    ? actual.tie
      ? labels.tieTitle
      : fill(labels.wins, { option: name(actual.winners[0]) })
    : '';
  const levelText = !actual
    ? ''
    : actual.tie
      ? ''
      : actual.firmness?.level === 'tight'
        ? labels.tight
        : actual.firmness?.level === 'clear'
          ? labels.summary.clear
          : labels.summary.firm;
  const announcement = `${winnerText} ${levelText}`.trim();

  // Forget the gut answer when the winner changes.
  const winnerId = actual && !actual.tie ? actual.winners[0] : null;
  const gut = gutAnswer?.winner === winnerId ? gutAnswer : null;

  // Escape or a press outside the balance closes the preview.
  useEffect(() => {
    if (!preview) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setPreview(null);
    };
    const onDown = (event: PointerEvent) => {
      if (!balance.current?.contains(event.target as Node)) setPreview(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [preview]);

  const remove = (kind: 'options' | 'criteria', item: Item) => {
    offerUndo(decision, fill(labels.removed, { name: item.name }));
    update(
      kind === 'options'
        ? removeOption(decision, item.id)
        : removeCriterion(decision, item.id),
    );
    (kind === 'options' ? optionInput : criterionInput).current?.focus();
  };

  const add = (kind: 'options' | 'criteria', text: string) => {
    const change =
      kind === 'options'
        ? addOption(decision, text)
        : addCriterion(decision, text);
    if (change.error) return change.error;
    update(change.decision);
    return null;
  };

  const pickRating = (
    option: string,
    criterion: string,
    value: Level,
    advance: boolean,
  ) => {
    const next = setRating(decision, option, criterion, value);
    update(next);
    if (advance) {
      const cell = nextEmptyCell(next, option, criterion);
      const group = cell
        ? document.querySelector<HTMLElement>(`[data-cell="${cell.key}"]`)
        : null;
      (
        group?.querySelector<HTMLInputElement>('input:checked') ??
        group?.querySelector<HTMLInputElement>('input')
      )?.focus();
    }
  };

  const reset = () => {
    if (isEmpty(decision)) return;
    offerUndo(decision, labels.cleared);
    update(emptyDecision);
    setGut(null);
  };

  const apply = () => {
    if (!preview) return;
    offerUndo(
      decision,
      fill(labels.applied, { criterion: name(preview.criterionId) }),
    );
    update(setWeight(decision, preview.criterionId, preview.weight));
  };

  const rowRef = useReorder(shown ? shown.scores.map((s) => s.optionId) : []);
  const optionLimit = decision.options.length >= limits.options;
  const criterionLimit = decision.criteria.length >= limits.criteria;
  const usedCriteria = new Set(decision.criteria.map((c) => nameKey(c.name)));
  const suggestions = labels.suggestions.filter(
    (s) => !usedCriteria.has(nameKey(s)),
  );
  const empty = isEmpty(decision);

  const summary = () =>
    actual ? summaryText(decision, actual, labels.summary, formatScore) : '';

  const copy = async () => {
    const text = summary();
    try {
      await navigator.clipboard.writeText(text);
      setCopyState({ status: 'copied' });
    } catch {
      setCopyState({ status: 'manual', text });
    }
  };

  const share = async () => {
    try {
      await navigator.share({ text: summary() });
    } catch {
      // Closing the share sheet is not an error worth reporting.
    }
  };

  const ranking = (result: Result, compact: boolean) => (
    <ol
      className={`sp-ranking${compact ? ' sp-ranking-compact' : ''}`}
      data-reveal={reveal}
      aria-hidden={compact ? true : undefined}
    >
      {(compact ? result.scores.slice(0, 2) : result.scores).map((score) => (
        <li
          key={`${score.optionId}-${reveal}`}
          ref={compact ? undefined : rowRef(score.optionId)}
          className="sp-rank"
          data-winner={score.rank === 1 ? true : undefined}
          aria-label={fill(labels.scoreLabel, {
            option: name(score.optionId),
            score: formatScore(score),
          })}
          style={{ '--sp-score': score.display / 100 } as CSSProperties}
        >
          <span className="sp-rank-bar" aria-hidden="true">
            <span />
          </span>
          <span className="sp-rank-name">{name(score.optionId)}</span>
          <span className="sp-rank-score">{formatScore(score)}</span>
        </li>
      ))}
    </ol>
  );

  const where = (result: Result) => {
    const [first, second] = result.scores;
    if (result.tie || !first || !second) return null;
    const largest = Math.max(
      ...result.contributions.map((c) => Math.abs(c.value)),
      1,
    );
    return (
      <section className="sp-where" aria-labelledby="sp-where-title">
        <h3 id="sp-where-title">{labels.whereTitle}</h3>
        <p className="sp-caption">
          {fill(labels.whereCaption, {
            winner: name(first.optionId),
            second: name(second.optionId),
          })}
        </p>
        <ul className="sp-diverging">
          {result.contributions.map((c) => (
            <li
              key={c.criterionId}
              data-side={c.value > 0 ? 'favor' : 'against'}
              style={
                { '--sp-share': Math.abs(c.value) / largest } as CSSProperties
              }
            >
              <span className="sp-div-name">{name(c.criterionId)}</span>
              <span className="sp-div-track" aria-hidden="true">
                <span />
              </span>
            </li>
          ))}
        </ul>
        <p>
          {fill(labels.favor, { criterion: name(result.favor) })}{' '}
          {result.against
            ? fill(labels.against, { criterion: name(result.against) })
            : labels.nothingAgainst}
        </p>
      </section>
    );
  };

  const verdict = (result: Result) => {
    if (result.tie) {
      return (
        <div className="sp-verdict">
          <p className="sp-headline">{labels.tieTitle}</p>
          {preview ? null : result.tieBreak ? (
            <>
              <p>{labels.tieAsk}</p>
              <button
                type="button"
                className="sp-ask"
                onClick={() =>
                  result.tieBreak &&
                  setPreview({
                    criterionId: result.tieBreak.criterionId,
                    weight: result.tieBreak.weight,
                  })
                }
              >
                {fill(labels.tieSuggest, {
                  criterion: name(result.tieBreak.criterionId),
                })}
              </button>
            </>
          ) : (
            <>
              <p>{labels.tieNone}</p>
              <button
                type="button"
                className="sp-button"
                onClick={() => criterionInput.current?.focus()}
              >
                {labels.addCriterion}
              </button>
            </>
          )}
        </div>
      );
    }
    const firmness = result.firmness;
    const change = firmness?.change;
    const ask = change
      ? fill(
          firmness.level === 'tight'
            ? change.direction === 'up'
              ? labels.tightUp
              : labels.tightDown
            : change.direction === 'up'
              ? labels.clearUp
              : labels.clearDown,
          { criterion: name(change.criterionId) },
        )
      : '';
    return (
      <div className="sp-verdict">
        <p className="sp-headline">
          {fill(labels.wins, { option: name(result.winners[0]) })}
        </p>
        {!preview && firmness?.level === 'firm' && <p>{labels.firm}</p>}
        {!preview && change && firmness.level === 'tight' && (
          <>
            <p>{labels.tight}</p>
            <button
              type="button"
              className="sp-ask"
              onClick={() =>
                setPreview({
                  criterionId: change.criterionId,
                  weight: change.weight,
                })
              }
            >
              {ask}
            </button>
          </>
        )}
        {!preview && change && firmness.level === 'clear' && (
          <p>
            {ask}{' '}
            <button
              type="button"
              className="sp-link"
              onClick={() =>
                setPreview({
                  criterionId: change.criterionId,
                  weight: change.weight,
                })
              }
            >
              {labels.clearTry}
            </button>
          </p>
        )}
      </div>
    );
  };

  return (
    <div
      className="sp-app"
      ref={initialize}
      data-result={actual ? true : undefined}
      style={
        { '--sp-cols': Math.max(decision.options.length, 1) } as CSSProperties
      }
    >
      {shown && (
        <div className="sp-mini" data-preview={preview ? true : undefined}>
          {ranking(shown, true)}
        </div>
      )}
      <div className="sp-work">
        {warning && (
          <p className="sp-note sp-warning" role="status">
            {warning === 'invalid'
              ? labels.storageInvalid
              : labels.storageUnavailable}
          </p>
        )}
        <label className="sp-question">
          <span className="sp-visually-hidden">{labels.questionLabel}</span>
          <input
            value={decision.question}
            placeholder={labels.questionPlaceholder}
            maxLength={limits.question}
            onChange={(event) =>
              update(setQuestion(decision, event.target.value), true)
            }
          />
        </label>

        {empty && (
          <div className="sp-starters">
            <p className="sp-caption">{labels.startersLabel}</p>
            <div className="sp-chips">
              {starterIds.map((id: StarterId) => (
                <button
                  key={id}
                  type="button"
                  className="sp-chip"
                  onClick={() =>
                    replaceWith(starterDecision(examples.starters[id]))
                  }
                >
                  {examples.starters[id].question}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="sp-link"
              onClick={() => replaceWith(fromData(examples.full))}
            >
              {labels.fullExample}
            </button>
          </div>
        )}

        <section className="sp-options" aria-labelledby="sp-options-title">
          <h2 id="sp-options-title">{labels.optionsTitle}</h2>
          <ul className="sp-option-list">
            {decision.options.map((option) => (
              <li key={option.id} className="sp-option">
                <NameField
                  item={option}
                  label={fill(labels.nameLabel, { name: option.name })}
                  errorLabels={labels.nameErrors}
                  onRename={(text) => {
                    const change = renameItem(
                      decision,
                      'options',
                      option.id,
                      text,
                    );
                    if (change.decision) update(change.decision);
                    return change.error === 'limit'
                      ? null
                      : (change.error ?? null);
                  }}
                />
                <button
                  type="button"
                  className="sp-remove"
                  aria-label={fill(labels.remove, { name: option.name })}
                  onClick={() => remove('options', option)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          {optionLimit ? (
            <p className="sp-note">{labels.optionsLimit}</p>
          ) : (
            <AddForm
              id="sp-add-option"
              placeholder={labels.optionPlaceholder}
              button={labels.addOption}
              errorLabels={labels.nameErrors}
              inputRef={optionInput}
              onAdd={(text) => add('options', text)}
            />
          )}
        </section>

        <section className="sp-criteria" aria-labelledby="sp-criteria-title">
          <h2 id="sp-criteria-title">
            {decision.criteria.length
              ? labels.matrixTitle
              : labels.criteriaTitle}
          </h2>
          {decision.criteria.map((criterion) => (
            <div
              key={criterion.id}
              className="sp-criterion"
              data-weight={
                (preview?.criterionId === criterion.id
                  ? preview.weight
                  : criterion.weight) ?? undefined
              }
            >
              <div className="sp-criterion-head">
                <NameField
                  className="sp-criterion-name"
                  item={criterion}
                  label={fill(labels.nameLabel, { name: criterion.name })}
                  errorLabels={labels.nameErrors}
                  onRename={(text) => {
                    const change = renameItem(
                      decision,
                      'criteria',
                      criterion.id,
                      text,
                    );
                    if (change.decision) update(change.decision);
                    return change.error === 'limit'
                      ? null
                      : (change.error ?? null);
                  }}
                />
                <button
                  type="button"
                  className="sp-remove"
                  aria-label={fill(labels.remove, { name: criterion.name })}
                  onClick={() => remove('criteria', criterion)}
                >
                  ×
                </button>
                <Scale
                  kind="weight"
                  name={`sp-weight-${criterion.id}`}
                  label={fill(labels.weightQuestion, { name: criterion.name })}
                  value={criterion.weight}
                  preview={
                    preview?.criterionId === criterion.id
                      ? preview.weight
                      : null
                  }
                  names={labels.weights}
                  onPick={(value) =>
                    update(setWeight(decision, criterion.id, value))
                  }
                />
              </div>
              <div className="sp-cells">
                {decision.options.map((option) => (
                  <div key={option.id} className="sp-cell">
                    <span className="sp-cell-option" aria-hidden="true">
                      {option.name}
                    </span>
                    <Scale
                      kind="rating"
                      cell={ratingKey(option.id, criterion.id)}
                      name={`sp-rating-${option.id}-${criterion.id}`}
                      label={fill(labels.ratingGroup, {
                        option: option.name,
                        criterion: criterion.name,
                      })}
                      value={
                        decision.ratings[ratingKey(option.id, criterion.id)] ??
                        null
                      }
                      names={labels.ratings}
                      onPick={(value, advance) =>
                        pickRating(option.id, criterion.id, value, advance)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
          {criterionLimit ? (
            <p className="sp-note">{labels.criteriaLimit}</p>
          ) : (
            <>
              <AddForm
                id="sp-add-criterion"
                placeholder={labels.criterionPlaceholder}
                button={labels.addCriterion}
                errorLabels={labels.nameErrors}
                inputRef={criterionInput}
                onAdd={(text) => add('criteria', text)}
              />
              {suggestions.length > 0 && (
                <div className="sp-suggestions">
                  <span className="sp-caption">{labels.suggestionsLabel}</span>
                  <div className="sp-chips">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="sp-chip sp-chip-small"
                        onClick={() => add('criteria', suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <aside
        ref={balance}
        className="sp-balance"
        aria-labelledby="sp-result-title"
        data-preview={preview ? true : undefined}
      >
        <h2 id="sp-result-title">{labels.resultTitle}</h2>
        {!shown ? (
          <div className="sp-progress">
            {!state.enoughOptions ? (
              <p>{labels.needOptions}</p>
            ) : !state.enoughCriteria ? (
              <p>{labels.needCriteria}</p>
            ) : (
              <>
                <svg className="sp-ring" viewBox="0 0 36 36" aria-hidden="true">
                  <circle cx="18" cy="18" r="15.5" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    pathLength={100}
                    strokeDasharray={`${
                      100 *
                      (1 -
                        state.missing /
                          (decision.criteria.length *
                            (decision.options.length + 1)))
                    } 100`}
                  />
                </svg>
                <p className="sp-headline">
                  {state.missing === 1
                    ? labels.missingOne
                    : fill(labels.missingOther, { n: state.missing })}
                </p>
                <p>{labels.missingHelp}</p>
              </>
            )}
          </div>
        ) : (
          <>
            {ranking(shown, false)}
            {preview && (
              <div className="sp-preview-bar">
                <p>
                  {fill(labels.previewNote, {
                    criterion: name(preview.criterionId),
                    weight: labels.weights[preview.weight - 1] ?? '',
                  })}
                </p>
                <div className="sp-row">
                  <button
                    type="button"
                    className="sp-button sp-primary"
                    onClick={apply}
                  >
                    {labels.apply}
                  </button>
                  <button
                    type="button"
                    className="sp-button"
                    onClick={() => setPreview(null)}
                  >
                    {labels.cancel}
                  </button>
                </div>
              </div>
            )}
            {verdict(shown)}
            {where(shown)}
            {actual && !actual.tie && !preview && winnerId && (
              <fieldset className="sp-gut">
                <legend>{labels.gutQuestion}</legend>
                <div className="sp-chips">
                  {labels.gut.map((text, index) => (
                    <button
                      key={text}
                      type="button"
                      className="sp-chip sp-chip-small"
                      aria-pressed={gut?.value === index}
                      onClick={() =>
                        setGut({
                          winner: winnerId,
                          value: index as Gut['value'],
                        })
                      }
                    >
                      {text}
                    </button>
                  ))}
                </div>
                {gut?.value === 2 && (
                  <div className="sp-gut-hint">
                    <p>{labels.gutHint}</p>
                    <div className="sp-row">
                      <button
                        type="button"
                        className="sp-button"
                        onClick={() => criterionInput.current?.focus()}
                      >
                        {labels.addCriterion}
                      </button>
                      <button
                        type="button"
                        className="sp-button"
                        onClick={() =>
                          document
                            .querySelector<HTMLInputElement>('.sp-weight input')
                            ?.focus()
                        }
                      >
                        {labels.reviewWeights}
                      </button>
                    </div>
                  </div>
                )}
              </fieldset>
            )}
            <p className="sp-closing">{labels.closing}</p>
          </>
        )}
        <div className="sp-actions">
          {actual && !preview && (
            <>
              <button
                type="button"
                className="sp-button sp-primary"
                onClick={copy}
              >
                {labels.copy}
              </button>
              {canShare && (
                <button type="button" className="sp-button" onClick={share}>
                  {labels.share}
                </button>
              )}
            </>
          )}
          {!empty && (
            <button
              type="button"
              className="sp-button sp-quiet"
              onClick={reset}
            >
              {labels.reset}
            </button>
          )}
        </div>
        {actual && !preview && canShare && (
          <p className="sp-note">{labels.shareNote}</p>
        )}
        <p className="sp-note" role="status">
          {copyState?.status === 'copied' ? labels.copied : ''}
        </p>
        {copyState?.status === 'manual' && (
          <div className="sp-manual">
            <p className="sp-error">{labels.copyFailed}</p>
            <textarea
              readOnly
              aria-label={labels.manualLabel}
              value={copyState.text}
              rows={copyState.text.split('\n').length}
              ref={(node) => {
                node?.focus();
                node?.select();
              }}
            />
          </div>
        )}
      </aside>

      <p className="sp-privacy">{labels.privacy}</p>

      <div className="sp-toast" role="status">
        {undo && (
          <>
            <span>{undo.message}</span>
            <button
              type="button"
              className="sp-button"
              onClick={() => {
                update(undo.snapshot);
                setUndo(null);
              }}
            >
              {labels.undo}
            </button>
          </>
        )}
      </div>
      <p className="sp-visually-hidden" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
