import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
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
  progress,
  ratingKey,
  removeCriterion,
  removeOption,
  renameItem,
  setQuestion,
  setRating,
  setWeight,
  type Criterion,
  type Decision,
  type Item,
  type Level,
  type NameError,
  type Result,
  type WeightChange,
} from './domain/decision';
import {
  canOpen,
  criterionComplete,
  firstOpenStep,
  nextOpenCriterion,
  provisional,
  steps,
  type Step,
} from './domain/flow';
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

type Undo = {
  readonly snapshot: Decision;
  readonly message: string;
  /** Replaced or cleared work: undoing returns to where it stood. */
  readonly jump?: boolean;
  /** Where focus goes back after undoing, inside the current step. */
  readonly focus?: string;
};
type Gut = { readonly winner: string; readonly value: 0 | 1 | 2 };
type Place = { readonly step: Step; readonly criterion: number };
type View = Place & {
  readonly dir: 1 | -1;
  /** Kept for the whole move, so its animation never restarts mid-way. */
  readonly move: 'step' | 'slide';
  readonly leaving: Place | null;
  readonly seq: number;
  readonly focus: 'title' | 'rating' | 'add' | null;
};

const undoMs = 6000;
const leaveMs = 180;
const advanceMs = 400;
const revealMs = 900;
const easeOut = 'cubic-bezier(0.16, 1, 0.3, 1)';

const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Animate rows that change place (FLIP), 200 ms, transform only. */
function useReorder(keys: readonly string[]) {
  const signature = keys.join('|');
  const last = useRef(signature);
  const nodes = useRef(new Map<string, HTMLElement>());
  const tops = useRef(new Map<string, number>());
  // Every render notes where rows are; only a change of rows animates them.
  useLayoutEffect(() => {
    const moved = last.current !== signature;
    last.current = signature;
    const reduce = reducedMotion();
    for (const [key, node] of nodes.current) {
      // Layout position, so scrolling or a running transform never counts.
      const top = node.offsetTop;
      const before = tops.current.get(key);
      tops.current.set(key, top);
      if (
        !moved ||
        reduce ||
        before === undefined ||
        before === top ||
        !node.animate
      )
        continue;
      node.animate(
        [{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
        { duration: 200, easing: easeOut },
      );
    }
  });
  // One stable callback per key: a new one each render would make React
  // detach and reattach the row, forgetting where it was.
  const refs = useRef(new Map<string, (node: HTMLElement | null) => void>());
  return useCallback((key: string) => {
    let ref = refs.current.get(key);
    if (!ref) {
      ref = (node: HTMLElement | null) => {
        if (node) nodes.current.set(key, node);
        else {
          nodes.current.delete(key);
          tops.current.delete(key);
          refs.current.delete(key);
        }
      };
      refs.current.set(key, ref);
    }
    return ref;
  }, []);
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
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<NameError | null>(null);
  const local = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? local;
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAdd(draft);
    if (result === 'limit') return;
    setError(result);
    if (!result) setDraft('');
    ref.current?.focus();
  };
  return (
    <form className="sp-add" onSubmit={submit}>
      <input
        id={id}
        ref={ref}
        value={draft}
        autoComplete="off"
        placeholder={placeholder}
        aria-label={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        maxLength={limits.name + 10}
        enterKeyHint="done"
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
  names,
  kind,
  cell,
  onPick,
}: {
  name: string;
  label: string;
  value: Level | null;
  names: readonly string[];
  kind: 'weight' | 'rating';
  cell?: string;
  onPick: (value: Level, advance: boolean) => void;
}) {
  const advance = useRef(false);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`sp-scale sp-${kind}`}
      data-cell={cell}
      data-value={value ?? undefined}
      onPointerDown={() => {
        advance.current = true;
      }}
    >
      {levels.map((level) => (
        <label
          key={level}
          className="sp-step"
          data-on={value !== null && level <= value ? true : undefined}
          data-picked={value === level ? true : undefined}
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
    </div>
  );
}

function Ranking({
  result,
  name,
  labels,
  formatScore,
  limit,
  reveal,
}: {
  result: Result;
  name: (id: string) => string;
  labels: SopesaLabels;
  formatScore: (score: Result['scores'][number]) => string;
  limit?: number;
  reveal?: boolean;
}) {
  const scores = limit ? result.scores.slice(0, limit) : result.scores;
  const rowRef = useReorder(scores.map((score) => score.optionId));
  return (
    <ol className="sp-ranking" data-reveal={reveal ? true : undefined}>
      {scores.map((score, index) => (
        <li
          key={score.optionId}
          ref={rowRef(score.optionId)}
          className="sp-rank"
          data-winner={score.rank === 1 ? true : undefined}
          aria-label={fill(labels.scoreLabel, {
            option: name(score.optionId),
            score: formatScore(score),
          })}
          style={
            {
              '--sp-score': score.display / 100,
              '--sp-i': index,
            } as CSSProperties
          }
        >
          <span className="sp-rank-name">{name(score.optionId)}</span>
          <span className="sp-rank-score">{formatScore(score)}</span>
          <span className="sp-rank-bar" aria-hidden="true">
            <span />
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function App({ locale, labels, examples }: AppProps) {
  const [decision, setDecision] = useState<Decision>(emptyDecision);
  const [view, setView] = useState<View>({
    step: 0,
    criterion: 0,
    dir: 1,
    move: 'step',
    leaving: null,
    seq: 0,
    focus: null,
  });
  const [moved, setMoved] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [preview, setPreview] = useState<WeightChange | null>(null);
  const [gutAnswer, setGut] = useState<Gut | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [hint, setHint] = useState('');
  const criterionInput = useRef<HTMLInputElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const advanceTimer = useRef<number | undefined>(undefined);
  const revealTimer = useRef<number | undefined>(undefined);
  const revealed = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  // A selector to focus once the next decision renders (remove, undo).
  const refocus = useRef<string | null>(null);
  // The decision as last changed, for work that ends after a render (remove).
  const latest = useRef<Decision>(emptyDecision);
  const formatScore = useMemo(() => scoreFormatter(locale), [locale]);

  const [warning, setWarning] = useState<SessionWarning | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [copyState, setCopyState] = useState<
    { status: 'copied' } | { status: 'manual'; text: string } | null
  >(null);

  const startReveal = useCallback(() => {
    revealed.current = true;
    setRevealing(true);
    window.clearTimeout(revealTimer.current);
    revealTimer.current = window.setTimeout(
      () => setRevealing(false),
      revealMs,
    );
  }, []);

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
            setUndo({
              snapshot: current,
              message: labels.replaced,
              jump: true,
            });
          current = example;
          if (!saveSession(current)) setWarning('unavailable');
        }
        const step = firstOpenStep(current);
        latest.current = current;
        setDecision(current);
        setView((v) => ({
          ...v,
          step,
          criterion: Math.max(0, nextOpenCriterion(current)),
        }));
        if (step === 3) startReveal();
        setCanShare(typeof navigator.share === 'function');
      }
      node.dataset.ready = 'true';
    },
    [examples, labels.replaced, startReveal],
  );

  const state = progress(decision);
  const actual = useMemo(() => evaluate(decision), [decision]);
  // Neighbours close the gap of a removed row in 200 ms (G7).
  const optionRow = useReorder(decision.options.map((option) => option.id));
  const criterionRow = useReorder(
    decision.criteria.map((criterion) => criterion.id),
  );
  const soFar = useMemo(() => provisional(decision), [decision]);
  const previewed = useMemo(
    () => (preview ? evaluate(decision, preview) : null),
    [decision, preview],
  );
  const name = useCallback(
    (id: string | null | undefined) =>
      [...decision.options, ...decision.criteria].find((item) => item.id === id)
        ?.name ?? '',
    [decision],
  );
  const open = firstOpenStep(decision);
  // Never show a step whose earlier steps became incomplete (D-G4).
  const step = Math.min(view.step, open) as Step;
  const criterionIndex = Math.min(
    view.criterion,
    Math.max(decision.criteria.length - 1, 0),
  );

  // Any change closes a pending «Deshacer», unless it offers its own: undoing
  // must never take back what came after it (spec v04).
  const update = useCallback((next: Decision, offer: Undo | null = null) => {
    latest.current = next;
    setDecision(next);
    setUndo(offer);
    setCopyState(null);
    if (!progress(next).complete) revealed.current = false;
    if (!saveSession(next)) setWarning('unavailable');
  }, []);

  // Moving between steps or criteria: direction, a short-lived leaving copy.
  const go = useCallback(
    (target: Place, focus: View['focus'] = 'title', reveal = true) => {
      window.clearTimeout(advanceTimer.current);
      setMoved(true);
      setFresh(null);
      setHint('');
      setView((v) => {
        if (v.step === target.step && v.criterion === target.criterion)
          return { ...v, focus };
        const dir =
          target.step !== v.step
            ? target.step > v.step
              ? 1
              : -1
            : target.criterion >= v.criterion
              ? 1
              : -1;
        return {
          step: target.step,
          criterion: target.criterion,
          dir,
          move: target.step === v.step ? 'slide' : 'step',
          // Reduced motion: no travel, so nothing to keep while it leaves.
          leaving: reducedMotion()
            ? null
            : { step: v.step, criterion: v.criterion },
          seq: v.seq + 1,
          focus,
        };
      });
      if (target.step === 3 && reveal && !revealed.current) startReveal();
    },
    [startReveal],
  );

  // The leaving copy only lives while it fades out.
  useEffect(() => {
    if (!view.leaving) return;
    const timer = window.setTimeout(
      () => setView((v) => (v.seq === view.seq ? { ...v, leaving: null } : v)),
      reducedMotion() ? 0 : leaveMs,
    );
    return () => window.clearTimeout(timer);
  }, [view.leaving, view.seq]);

  // Focus follows navigation: the step title, or the next rating to give.
  useEffect(() => {
    if (!view.focus || view.seq === 0) return;
    const panel = stage.current?.querySelector('.sp-panel:not(.sp-leaving)');
    if (view.focus === 'add')
      panel
        ?.querySelector<HTMLInputElement>('#sp-add-criterion')
        ?.focus({ preventScroll: true });
    else if (view.focus === 'rating') {
      const group = [
        ...(panel?.querySelectorAll<HTMLElement>('.sp-rating') ?? []),
      ].find((node) => !node.dataset.value);
      (
        group?.querySelector<HTMLInputElement>('input') ??
        panel?.querySelector<HTMLInputElement>('.sp-rating input')
      )?.focus({ preventScroll: true });
    } else
      panel
        ?.querySelector<HTMLElement>('[data-step-title]')
        ?.focus({ preventScroll: true });
    const top = stage.current?.closest('.sp-app')?.getBoundingClientRect().top;
    if (top !== undefined && top < 0)
      stage.current
        ?.closest('.sp-app')
        ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [view.seq, view.focus]);

  // Focus never falls to the page when its control goes away (spec SP-07).
  useEffect(() => {
    const selector = refocus.current;
    if (!selector) return;
    refocus.current = null;
    const panel = stage.current?.querySelector('.sp-panel:not(.sp-leaving)');
    (
      panel?.querySelector<HTMLElement>(selector) ??
      panel?.querySelector<HTMLElement>('[data-step-title]')
    )?.focus();
  }, [decision]);

  // «Deshacer» lasts six seconds, and waits while the keyboard is on it or
  // the mouse over it (spec v04, WCAG 2.2.1). If it goes with the focus in
  // it, the focus moves to the step title instead of falling to the page.
  const toast = useRef<HTMLDivElement>(null);
  const undoLeft = useRef(undoMs);
  const [undoHeld, setUndoHeld] = useState<{
    readonly undo: Undo;
    readonly focus: boolean;
    readonly pointer: boolean;
  } | null>(null);
  const held =
    undoHeld !== null &&
    undoHeld.undo === undo &&
    (undoHeld.focus || undoHeld.pointer);
  const holdUndo = (change: { focus?: boolean; pointer?: boolean }) => {
    if (!undo) return;
    setUndoHeld((before) => ({
      undo,
      focus: before?.undo === undo ? before.focus : false,
      pointer: before?.undo === undo ? before.pointer : false,
      ...change,
    }));
  };
  useEffect(() => {
    undoLeft.current = undoMs;
  }, [undo]);
  useEffect(() => {
    if (!undo || held) return;
    const started = Date.now();
    const timer = window.setTimeout(() => {
      if (toast.current?.contains(document.activeElement))
        stage.current
          ?.querySelector<HTMLElement>(
            '.sp-panel:not(.sp-leaving) [data-step-title]',
          )
          ?.focus();
      setUndo(null);
    }, undoLeft.current);
    return () => {
      window.clearTimeout(timer);
      undoLeft.current = Math.max(0, undoLeft.current - (Date.now() - started));
    };
  }, [undo, held]);
  useEffect(
    () => () => {
      window.clearTimeout(advanceTimer.current);
      window.clearTimeout(revealTimer.current);
    },
    [],
  );

  const replaceWith = (next: Decision) => {
    update(
      next,
      isEmpty(decision)
        ? null
        : { snapshot: decision, message: labels.replaced, jump: true },
    );
    setGut(null);
    revealed.current = false;
    go({
      step: firstOpenStep(next),
      criterion: Math.max(0, nextOpenCriterion(next)),
    });
  };

  // What-if sheet: a native modal dialog over a blurred page (D-G2).
  useEffect(() => {
    const dialog = sheet.current;
    if (!dialog) return;
    if (preview && !dialog.open) {
      const panel = side.current;
      if (panel && window.matchMedia?.('(min-width: 68.75rem)').matches) {
        const rect = panel.getBoundingClientRect();
        dialog.style.setProperty(
          '--sp-sheet-top',
          `${Math.max(rect.top, 16)}px`,
        );
        dialog.style.setProperty('--sp-sheet-left', `${rect.left}px`);
        dialog.style.setProperty('--sp-sheet-width', `${rect.width}px`);
      }
      delete dialog.dataset.closing;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!preview && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [preview]);

  const closeSheet = useCallback(() => {
    const dialog = sheet.current;
    if (!dialog?.open || reducedMotion()) {
      setPreview(null);
      return;
    }
    dialog.dataset.closing = 'true';
    window.setTimeout(() => setPreview(null), leaveMs);
  }, []);

  const winnerText = actual
    ? actual.tie
      ? labels.tieTitle
      : fill(labels.wins, { option: name(actual.winners[0]) })
    : '';
  const levelText =
    !actual || actual.tie
      ? ''
      : actual.firmness?.level === 'tight'
        ? labels.tight
        : actual.firmness?.level === 'clear'
          ? labels.summary.clear
          : labels.summary.firm;
  const currentCriterion = decision.criteria[criterionIndex];
  const announcement =
    step === 3
      ? `${winnerText} ${levelText}`.trim()
      : step === 2 && currentCriterion
        ? `${currentCriterion.name}, ${fill(labels.criterionCount, {
            i: criterionIndex + 1,
            n: decision.criteria.length,
          })}`
        : fill(labels.stepAnnounce, {
            n: step + 1,
            step: labels.steps[step] ?? '',
          });

  const winnerId = actual && !actual.tie ? actual.winners[0] : null;
  const gut = gutAnswer?.winner === winnerId ? gutAnswer : null;

  const removeItem = (
    kind: 'options' | 'criteria',
    item: Item,
    node: HTMLElement | null,
  ) => {
    // The removal ends after its exit, so it starts from the decision as it
    // is then: another removal may have ended meanwhile.
    const done = () => {
      const current = latest.current;
      const list = kind === 'options' ? current.options : current.criteria;
      const at = list.findIndex((other) => other.id === item.id);
      if (at === -1) return;
      const neighbour = list[at + 1] ?? list[at - 1];
      refocus.current = neighbour
        ? `[data-item="${neighbour.id}"] .sp-remove`
        : `#sp-add-${kind === 'options' ? 'option' : 'criterion'}`;
      update(
        kind === 'options'
          ? removeOption(current, item.id)
          : removeCriterion(current, item.id),
        {
          snapshot: current,
          message: fill(labels.removed, { name: item.name }),
          focus: `[data-item="${item.id}"] .sp-remove`,
        },
      );
    };
    if (!node?.animate || reducedMotion()) return done();
    node.style.pointerEvents = 'none';
    node
      .animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'scale(0.96)' },
        ],
        { duration: 120, easing: 'ease-in', fill: 'forwards' },
      )
      .finished.then(done, done);
  };

  const add = (kind: 'options' | 'criteria', text: string) => {
    const change =
      kind === 'options'
        ? addOption(decision, text)
        : addCriterion(decision, text);
    if (change.error) return change.error;
    const list =
      kind === 'options' ? change.decision.options : change.decision.criteria;
    setFresh(list[list.length - 1]?.id ?? null);
    update(change.decision);
    return null;
  };

  const pickRating = (
    criterion: Criterion,
    optionId: string,
    value: Level,
    advance: boolean,
  ) => {
    const key = ratingKey(optionId, criterion.id);
    const wasEmpty = decision.ratings[key] === undefined;
    // Confirming the same value (Enter after the arrows) keeps a pending move.
    const same = decision.ratings[key] === value;
    const next = same
      ? decision
      : setRating(decision, optionId, criterion.id, value);
    if (!same) {
      window.clearTimeout(advanceTimer.current);
      update(next);
    }
    if (!same && wasEmpty && criterionComplete(next, criterion)) {
      // A pause to see the choice, then on to the next criterion or the result.
      advanceTimer.current = window.setTimeout(() => {
        const index = nextOpenCriterion(next, criterionIndex + 1);
        if (index === -1) go({ step: 3, criterion: criterionIndex });
        else go({ step: 2, criterion: index }, 'rating');
      }, advanceMs);
      return;
    }
    if (!advance) return;
    const after = decision.options.findIndex((o) => o.id === optionId);
    const target = [
      ...decision.options.slice(after + 1),
      ...decision.options.slice(0, after),
    ].find(
      (option) =>
        next.ratings[ratingKey(option.id, criterion.id)] === undefined,
    );
    if (!target) return;
    stage.current
      ?.querySelector<HTMLInputElement>(
        `.sp-panel:not(.sp-leaving) [data-cell="${ratingKey(target.id, criterion.id)}"] input`,
      )
      ?.focus();
  };

  const reset = () => {
    if (isEmpty(decision)) return;
    update(emptyDecision, {
      snapshot: decision,
      message: labels.cleared,
      jump: true,
    });
    setGut(null);
    go({ step: 0, criterion: 0 });
  };

  const apply = () => {
    if (!preview) return;
    update(setWeight(decision, preview.criterionId, preview.weight), {
      snapshot: decision,
      message: fill(labels.applied, { criterion: name(preview.criterionId) }),
    });
    closeSheet();
  };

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

  const usedCriteria = new Set(decision.criteria.map((c) => nameKey(c.name)));
  const suggestions = labels.suggestions.filter(
    (s) => !usedCriteria.has(nameKey(s)),
  );
  const empty = isEmpty(decision);

  const blocker =
    step === 0
      ? !state.enoughOptions
        ? labels.needOptions
        : ''
      : step === 1
        ? !state.enoughCriteria
          ? labels.needCriteria
          : decision.criteria.some((c) => c.weight === null)
            ? labels.needWeights
            : ''
        : step === 2 && !state.complete
          ? state.missing === 1
            ? labels.missingOne
            : fill(labels.missingOther, { n: state.missing })
          : '';

  const next = () => {
    if (blocker) {
      setHint(blocker);
      return;
    }
    if (step === 0) go({ step: 1, criterion: view.criterion });
    else if (step === 1)
      go({ step: 2, criterion: Math.max(0, nextOpenCriterion(decision)) });
    else if (step === 2) go({ step: 3, criterion: criterionIndex });
  };

  const ask = (change: WeightChange) => setPreview(change);

  const firmnessBlock = (result: Result) => {
    if (result.tie) {
      return (
        <div className="sp-firmness">
          {result.tieBreak ? (
            <>
              <p>{labels.tieAsk}</p>
              <button
                type="button"
                className="sp-ask"
                onClick={() =>
                  result.tieBreak &&
                  ask({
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
                onClick={() =>
                  go({ step: 1, criterion: criterionIndex }, 'add')
                }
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
    if (firmness?.level === 'firm' || !change)
      return (
        <div className="sp-firmness">
          <p>{labels.firm}</p>
        </div>
      );
    const question = fill(
      firmness.level === 'tight'
        ? change.direction === 'up'
          ? labels.tightUp
          : labels.tightDown
        : change.direction === 'up'
          ? labels.clearUp
          : labels.clearDown,
      { criterion: name(change.criterionId) },
    );
    const target = { criterionId: change.criterionId, weight: change.weight };
    return firmness.level === 'tight' ? (
      <div className="sp-firmness">
        <p>{labels.tight}</p>
        <button type="button" className="sp-ask" onClick={() => ask(target)}>
          {question}
        </button>
      </div>
    ) : (
      <div className="sp-firmness">
        <p>
          {question}{' '}
          <button type="button" className="sp-link" onClick={() => ask(target)}>
            {labels.clearTry}
          </button>
        </p>
      </div>
    );
  };

  const where = (result: Result) => {
    const [first, second] = result.scores;
    if (result.tie || !first || !second) return null;
    const largest = Math.max(
      ...result.contributions.map((c) => Math.abs(c.value)),
      1,
    );
    return (
      <section
        className="sp-where"
        aria-labelledby="sp-where-title"
        data-reveal={revealing ? true : undefined}
      >
        <h3 id="sp-where-title">{labels.whereTitle}</h3>
        <p className="sp-caption">
          {fill(labels.whereCaption, {
            winner: name(first.optionId),
            second: name(second.optionId),
          })}
        </p>
        <ul className="sp-diverging">
          {result.contributions.map((c, index) => (
            <li
              key={c.criterionId}
              data-side={c.value > 0 ? 'favor' : 'against'}
              style={
                {
                  '--sp-share': Math.abs(c.value) / largest,
                  '--sp-i': index,
                } as CSSProperties
              }
            >
              <button
                type="button"
                className="sp-div-name"
                aria-label={`${name(c.criterionId)}. ${labels.editRatings}`}
                onClick={() =>
                  go(
                    {
                      step: 2,
                      criterion: decision.criteria.findIndex(
                        (k) => k.id === c.criterionId,
                      ),
                    },
                    'rating',
                  )
                }
              >
                {name(c.criterionId)}
              </button>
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

  // ---- The four steps. `ghost` renders the copy that is fading out. ----

  const optionsStep = (ghost: boolean) => {
    const p = ghost ? 'g-' : '';
    return (
      <>
        <label className="sp-question">
          <span className="sp-visually-hidden">{labels.questionLabel}</span>
          <input
            value={decision.question}
            placeholder={labels.questionPlaceholder}
            autoComplete="off"
            maxLength={limits.question}
            enterKeyHint="next"
            onChange={(event) =>
              update(setQuestion(decision, event.target.value))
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
        <h2 id={`${p}sp-step-title`} tabIndex={-1} data-step-title>
          {labels.optionsTitle}
        </h2>
        {itemList({
          ghost,
          kind: 'options',
          items: decision.options,
          render: (option) => (
            <NameField
              item={option}
              label={fill(labels.nameLabel, { name: option.name })}
              errorLabels={labels.nameErrors}
              onRename={(text) => rename('options', option.id, text)}
            />
          ),
        })}
        {decision.options.length >= limits.options ? (
          <p className="sp-note">{labels.optionsLimit}</p>
        ) : (
          <AddForm
            id={`${p}sp-add-option`}
            placeholder={labels.optionPlaceholder}
            button={labels.addOption}
            errorLabels={labels.nameErrors}
            onAdd={(text) => add('options', text)}
          />
        )}
      </>
    );
  };

  const rename = (kind: 'options' | 'criteria', id: string, text: string) => {
    const change = renameItem(decision, kind, id, text);
    if (change.decision) update(change.decision);
    return change.error === 'limit' ? null : (change.error ?? null);
  };

  // A plain render function, not a component, so rows keep their state.
  const itemList = ({
    kind,
    items,
    render,
    extra,
    ghost,
  }: {
    kind: 'options' | 'criteria';
    items: readonly Item[];
    render: (item: Item) => ReactNode;
    extra?: (item: Item) => ReactNode;
    ghost: boolean;
  }) => (
    <ul className={`sp-list sp-list-${kind}`}>
      {items.map((item) => (
        <li
          key={item.id}
          ref={
            ghost
              ? undefined
              : (kind === 'options' ? optionRow : criterionRow)(item.id)
          }
          className="sp-item"
          data-item={item.id}
          data-fresh={fresh === item.id ? true : undefined}
          data-weight={
            kind === 'criteria'
              ? ((item as Criterion).weight ?? undefined)
              : undefined
          }
        >
          {render(item)}
          {extra?.(item)}
          <button
            type="button"
            className="sp-remove"
            aria-label={fill(labels.remove, { name: item.name })}
            onClick={(event) =>
              removeItem(kind, item, event.currentTarget.closest('li'))
            }
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );

  const importanceStep = (ghost: boolean) => {
    const p = ghost ? 'g-' : '';
    return (
      <>
        <h2 id={`${p}sp-step-title`} tabIndex={-1} data-step-title>
          {labels.criteriaTitle}
        </h2>
        <p className="sp-caption">{labels.weightHelp}</p>
        {itemList({
          ghost,
          kind: 'criteria',
          items: decision.criteria,
          render: (criterion) => (
            <NameField
              className="sp-criterion-name"
              item={criterion}
              label={fill(labels.nameLabel, { name: criterion.name })}
              errorLabels={labels.nameErrors}
              onRename={(text) => rename('criteria', criterion.id, text)}
            />
          ),
          extra: (item) => {
            const criterion = item as Criterion;
            return (
              <Scale
                kind="weight"
                name={`${p}sp-weight-${criterion.id}`}
                label={fill(labels.weightQuestion, { name: criterion.name })}
                value={criterion.weight}
                names={labels.weights}
                onPick={(value) => {
                  // Confirming the same weight is not a change.
                  if (value !== criterion.weight)
                    update(setWeight(decision, criterion.id, value));
                }}
              />
            );
          },
        })}
        {decision.criteria.length >= limits.criteria ? (
          <p className="sp-note">{labels.criteriaLimit}</p>
        ) : (
          <>
            <AddForm
              id={`${p}sp-add-criterion`}
              placeholder={labels.criterionPlaceholder}
              button={labels.addCriterion}
              errorLabels={labels.nameErrors}
              inputRef={ghost ? undefined : criterionInput}
              onAdd={(text) => add('criteria', text)}
            />
            {suggestions.length > 0 && (
              <div className="sp-chips sp-suggestions">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="sp-chip sp-chip-small"
                    onClick={() => add('criteria', suggestion)}
                  >
                    + {suggestion}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </>
    );
  };

  const rateStep = (ghost: boolean, index: number) => {
    const p = ghost ? 'g-' : '';
    const criterion = decision.criteria[index];
    if (!criterion) return null;
    const total = decision.criteria.length;
    const prev = decision.criteria[index - 1];
    const following = decision.criteria[index + 1];
    return (
      <div
        className="sp-rate"
        onPointerDown={(event: ReactPointerEvent) => {
          swipe.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerCancel={() => {
          swipe.current = null;
        }}
        onPointerUp={(event: ReactPointerEvent) => {
          const start = swipe.current;
          swipe.current = null;
          if (!start || event.pointerType === 'mouse') return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          const target = dx < 0 ? index + 1 : index - 1;
          if (target >= 0 && target < total)
            go({ step: 2, criterion: target }, null);
        }}
      >
        <div className="sp-rate-head">
          <h2 id={`${p}sp-step-title`} tabIndex={-1} data-step-title>
            {criterion.name}
          </h2>
          <span className="sp-rate-count">
            {fill(labels.criterionCount, { i: index + 1, n: total })}
          </span>
          <span className="sp-rate-weight" data-weight={criterion.weight}>
            <span className="sp-mini-blocks" aria-hidden="true">
              {levels.map((level) => (
                <span
                  key={level}
                  data-on={
                    criterion.weight !== null && level <= criterion.weight
                      ? true
                      : undefined
                  }
                />
              ))}
            </span>
            {fill(labels.criterionWeight, {
              weight: criterion.weight
                ? (labels.weights[criterion.weight - 1] ?? '')
                : '—',
            })}
          </span>
        </div>
        <ul className="sp-rate-rows">
          {decision.options.map((option) => {
            const value =
              decision.ratings[ratingKey(option.id, criterion.id)] ?? null;
            return (
              <li key={option.id} className="sp-rate-row">
                <span className="sp-rate-option">
                  <span>{option.name}</span>
                  <span className="sp-rate-value" aria-hidden="true">
                    {value ? labels.ratings[value - 1] : ' '}
                  </span>
                </span>
                <Scale
                  kind="rating"
                  cell={ratingKey(option.id, criterion.id)}
                  name={`${p}sp-rating-${option.id}-${criterion.id}`}
                  label={fill(labels.ratingGroup, {
                    option: option.name,
                    criterion: criterion.name,
                  })}
                  value={value}
                  names={labels.ratings}
                  onPick={(level, advance) =>
                    pickRating(criterion, option.id, level, advance)
                  }
                />
              </li>
            );
          })}
        </ul>
        <nav className="sp-crit-nav" aria-label={labels.criteriaDots}>
          <button
            type="button"
            className="sp-crit-arrow"
            disabled={!prev}
            aria-label={
              prev ? fill(labels.previousCriterion, { name: prev.name }) : ''
            }
            onClick={() => go({ step: 2, criterion: index - 1 }, null)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3L5 8l5 5" />
            </svg>
            <span>{prev?.name}</span>
          </button>
          <span className="sp-dots">
            {decision.criteria.map((c, i) => (
              <button
                key={c.id}
                type="button"
                aria-label={fill(labels.goToCriterion, { name: c.name })}
                aria-current={i === index ? 'step' : undefined}
                data-done={criterionComplete(decision, c) ? true : undefined}
                onClick={() => go({ step: 2, criterion: i }, null)}
              />
            ))}
          </span>
          <button
            type="button"
            className="sp-crit-arrow sp-crit-next"
            disabled={!following}
            aria-label={
              following
                ? fill(labels.nextCriterion, { name: following.name })
                : ''
            }
            onClick={() => go({ step: 2, criterion: index + 1 }, null)}
          >
            <span>{following?.name}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M6 3l5 5-5 5" />
            </svg>
          </button>
        </nav>
      </div>
    );
  };

  const resultStep = (ghost: boolean) => {
    const p = ghost ? 'g-' : '';
    if (!actual)
      return (
        <h2 id={`${p}sp-step-title`} tabIndex={-1} data-step-title>
          {labels.resultTitle}
        </h2>
      );
    return (
      <>
        <div className="sp-narrow-only">
          <Ranking
            result={actual}
            name={name}
            labels={labels}
            formatScore={formatScore}
            reveal={revealing && !ghost}
          />
        </div>
        <h2
          id={`${p}sp-step-title`}
          className="sp-headline"
          tabIndex={-1}
          data-step-title
          data-reveal={revealing && !ghost ? true : undefined}
        >
          {winnerText}
        </h2>
        <div className="sp-narrow-only">{firmnessBlock(actual)}</div>
        {where(actual)}
        {winnerId && (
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
                    setGut({ winner: winnerId, value: index as Gut['value'] })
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
                    onClick={() =>
                      go({ step: 1, criterion: criterionIndex }, 'add')
                    }
                  >
                    {labels.addCriterion}
                  </button>
                  <button
                    type="button"
                    className="sp-button"
                    onClick={() => go({ step: 1, criterion: criterionIndex })}
                  >
                    {labels.reviewWeights}
                  </button>
                </div>
              </div>
            )}
          </fieldset>
        )}
        <div className="sp-actions">
          {canShare && (
            <button type="button" className="sp-button" onClick={share}>
              {labels.share}
            </button>
          )}
          <button type="button" className="sp-button sp-quiet" onClick={reset}>
            {labels.reset}
          </button>
        </div>
        {canShare && <p className="sp-note">{labels.shareNote}</p>}
        {copyState?.status === 'manual' && !ghost && (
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
        <p className="sp-closing">{labels.closing}</p>
      </>
    );
  };

  const renderStep = (place: Place, ghost: boolean) =>
    place.step === 0
      ? optionsStep(ghost)
      : place.step === 1
        ? importanceStep(ghost)
        : place.step === 2
          ? rateStep(ghost, place.criterion)
          : resultStep(ghost);

  const placeKey = (place: Place) =>
    place.step === 2 ? `2-${place.criterion}` : `${place.step}`;
  const dirName = view.dir > 0 ? 'fwd' : 'back';
  const live: Place = { step, criterion: criterionIndex };
  const strip = actual ?? soFar;

  return (
    <div
      className="sp-app"
      ref={initialize}
      data-step={step}
      data-preview={preview ? true : undefined}
    >
      <header className="sp-top">
        <nav className="sp-steps" aria-label={labels.stepsLabel}>
          <ol>
            {steps.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  aria-label={`${s + 1}. ${labels.steps[s]}`}
                  aria-current={s === step ? 'step' : undefined}
                  data-done={
                    s < step || (s !== step && s < open) ? true : undefined
                  }
                  disabled={!canOpen(decision, s)}
                  onClick={() =>
                    s !== step &&
                    go({
                      step: s,
                      criterion:
                        s === 2
                          ? Math.max(0, nextOpenCriterion(decision))
                          : criterionIndex,
                    })
                  }
                >
                  <span />
                </button>
              </li>
            ))}
          </ol>
          <p className="sp-steps-now" aria-hidden="true">
            <span>{labels.steps[step]}</span>
            <span>{fill(labels.stepCount, { n: step + 1 })}</span>
          </p>
        </nav>
        {strip && step < 3 && (
          <section
            className="sp-strip"
            aria-label={actual ? labels.resultTitle : labels.soFar}
          >
            <span className="sp-strip-label" aria-hidden="true">
              {actual ? labels.resultTitle : labels.soFar}
            </span>
            <Ranking
              result={strip}
              name={name}
              labels={labels}
              formatScore={formatScore}
              limit={2}
            />
          </section>
        )}
      </header>

      <div className="sp-main">
        {warning && (
          <p className="sp-note sp-warning" role="status">
            {warning === 'invalid'
              ? labels.storageInvalid
              : labels.storageUnavailable}
          </p>
        )}
        <div
          className="sp-stage"
          ref={stage}
          data-dir={dirName}
          data-move={moved ? view.move : undefined}
        >
          {view.leaving && (
            <div
              key={`leave-${placeKey(view.leaving)}-${view.seq}`}
              className="sp-panel sp-leaving"
              aria-hidden="true"
              inert
            >
              {renderStep(view.leaving, true)}
            </div>
          )}
          <section
            key={`live-${placeKey(live)}`}
            className={`sp-panel sp-panel-${step}`}
            aria-labelledby="sp-step-title"
          >
            {renderStep(live, false)}
          </section>
        </div>

        <footer className="sp-nav">
          <p className="sp-nav-hint" role="status">
            {copyState?.status === 'copied' ? labels.copied : hint}
          </p>
          <div className="sp-nav-row">
            {step > 0 && (
              <button
                type="button"
                className="sp-button sp-quiet"
                onClick={() =>
                  go({
                    step: (step - 1) as Step,
                    criterion: criterionIndex,
                  })
                }
              >
                {labels.back}
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                className="sp-button sp-primary"
                aria-disabled={blocker ? true : undefined}
                onClick={next}
              >
                {step === 2 ? labels.seeResult : labels.next}
              </button>
            ) : (
              actual && (
                <button
                  type="button"
                  className="sp-button sp-primary"
                  onClick={copy}
                >
                  {labels.copy}
                </button>
              )
            )}
          </div>
        </footer>
      </div>

      <aside className="sp-side" ref={side} aria-labelledby="sp-side-title">
        <h2 id="sp-side-title" className="sp-side-title">
          {actual ? labels.resultTitle : labels.soFar}
        </h2>
        {strip ? (
          <>
            <Ranking
              result={strip}
              name={name}
              labels={labels}
              formatScore={formatScore}
              reveal={revealing}
            />
            {actual && step === 3 && firmnessBlock(actual)}
          </>
        ) : (
          <p className="sp-caption">
            {!state.enoughOptions
              ? labels.needOptions
              : !state.enoughCriteria
                ? labels.needCriteria
                : labels.missingHelp}
          </p>
        )}
      </aside>

      <p className="sp-privacy">{labels.privacy}</p>

      <dialog
        ref={sheet}
        className="sp-sheet"
        aria-labelledby="sp-sheet-title"
        onCancel={(event) => {
          event.preventDefault();
          closeSheet();
        }}
        onClick={(event) => {
          if (event.target === sheet.current) closeSheet();
        }}
      >
        {preview && previewed && (
          <div className="sp-sheet-body">
            <h2 id="sp-sheet-title">{labels.whatIf}</h2>
            <p>
              {fill(labels.previewNote, {
                criterion: name(preview.criterionId),
                weight: labels.weights[preview.weight - 1] ?? '',
              })}
            </p>
            <Ranking
              result={previewed}
              name={name}
              labels={labels}
              formatScore={formatScore}
            />
            <p className="sp-headline">
              {previewed.tie
                ? labels.tieTitle
                : fill(labels.wins, { option: name(previewed.winners[0]) })}
            </p>
            <div className="sp-row">
              <button
                type="button"
                className="sp-button sp-primary"
                onClick={apply}
              >
                {labels.apply}
              </button>
              <button type="button" className="sp-button" onClick={closeSheet}>
                {labels.cancel}
              </button>
            </div>
          </div>
        )}
      </dialog>

      <div
        ref={toast}
        className="sp-toast"
        role="status"
        onFocus={(event) => {
          if (event.target.matches(':focus-visible')) holdUndo({ focus: true });
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            holdUndo({ focus: false });
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') holdUndo({ pointer: true });
        }}
        onPointerLeave={() => holdUndo({ pointer: false })}
      >
        {undo && (
          <>
            <span>{undo.message}</span>
            <button
              type="button"
              className="sp-button"
              onClick={() => {
                refocus.current = undo.jump
                  ? null
                  : (undo.focus ?? '[data-step-title]');
                update(undo.snapshot);
                if (undo.jump)
                  go({
                    step: firstOpenStep(undo.snapshot),
                    criterion: Math.max(0, nextOpenCriterion(undo.snapshot)),
                  });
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
