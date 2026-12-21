/**
 * Cuentas claras · All Square (ficha v04). Four steps that each fit one
 * screen: who was there, how they paid, amounts (in $), and the fewest
 * payments. The accounts are saved in this browser only when the person
 * writes something (ADR-MMA-029); the examples live in memory.
 */
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SubmitEvent,
} from 'react';
import type { Locale } from '../../lib/locales';
import {
  forgetAccounts,
  recoverAccounts,
  saveAccounts,
} from './browser/storage';
import { Detail, Payments, paymentCount } from './components/Result';
import {
  billProblems,
  cleanName,
  emptyWorkspace,
  evaluate,
  hasAmounts,
  inLanguage,
  maxExpenses,
  nameKey,
  nameProblem,
  recordPayment,
  removePerson,
  unassignedExpenses,
  unrecordPayment,
  unusualBill,
  unusualExpense,
  type Evaluation,
  type Mode,
  type NameProblem,
  type Person,
  type SavedExpense,
  type TipSetting,
  type Workspace,
} from './domain/accounts';
import {
  centsPerUnit,
  editableAmount,
  formatAmount,
  formatMoney,
  marksOf,
  maxUnits,
  moneySign,
  parseAmount,
  sampleAmount,
  typedAmount,
  type AmountProblem,
} from './domain/money';
import { countedExpenses, type Transfer } from './domain/split';
import { isBlank } from './domain/stored';
import { tipRates } from './domain/tip';
import { exampleIds, exampleWorkspace, type ExampleId } from './examples';
import type { CuentasLabels } from './i18n/es';
import { fill, listNames, summaryText } from './summary';

export interface AppProps {
  readonly locale: Locale;
  readonly labels: CuentasLabels;
}

type Ready = Extract<Evaluation, { kind: 'ready' }>;

const steps = ['people', 'setup', 'amounts', 'result'] as const;
type Step = (typeof steps)[number];
type Sub = 'expense' | 'tip' | 'detail' | undefined;

interface View {
  readonly step: Step;
  readonly sub: Sub;
  /** Grows on every move, so focus and scroll follow it. */
  readonly seq: number;
}

interface ExpenseDraft {
  /** The expense being edited; undefined for a new one. */
  readonly editing: string | undefined;
  readonly concept: string;
  readonly amount: string;
  readonly payer: string;
  /** Unchecked people; everyone else takes part. */
  readonly left: readonly string[];
}

const emptyDraft: ExpenseDraft = {
  editing: undefined,
  concept: '',
  amount: '',
  payer: '',
  left: [],
};

/**
 * «Deshacer» brings back the accounts as they were for six seconds, until the
 * next change (ficha v06). What it brings back lives only in memory.
 */
interface Undo {
  readonly message: string;
  readonly previous: Workspace;
  /** Selector of what gets the focus back after undoing. */
  readonly focus: string;
  /** The step that undoing goes back to, when the action left it. */
  readonly step?: Step;
}

const undoMilliseconds = 6_000;

function amountError(
  problem: AmountProblem,
  locale: Locale,
  labels: CuentasLabels,
): string {
  const example = sampleAmount(locale);
  const errors = labels.amountErrors;
  switch (problem) {
    case 'empty':
      return errors.empty;
    case 'number':
      return fill(errors.number, { example });
    case 'separator':
      return fill(errors.separator, {
        mark: labels.marks[marksOf(locale).decimal],
        example,
      });
    case 'decimals':
      return fill(errors.decimals, { example });
    case 'range':
      return fill(errors.range, {
        max: formatMoney(maxUnits * centsPerUnit, locale),
      });
  }
}

const reducedMotion = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

let counter = 0;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(counter += 1)}`;

/** Where saved accounts reopen: the first step that still needs something. */
function resumeStep(space: Workspace, locale: Locale): Step {
  if (evaluate(space, locale).kind === 'ready') return 'result';
  if (space.people.length < 2) return 'people';
  return hasAmounts(space) ? 'amounts' : 'setup';
}

/**
 * A reload, going back, or the other language of this same app: the person
 * is still in the middle of their accounts, so they reopen without asking.
 */
function stillWriting(): boolean {
  const entry = performance.getEntriesByType?.('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  if (entry?.type === 'reload' || entry?.type === 'back_forward') return true;
  try {
    const from = new URL(document.referrer);
    return (
      from.origin === window.location.origin &&
      /^\/(es|en)\/apps\/cuentas-claras\/?$/.test(from.pathname)
    );
  } catch {
    return false;
  }
}

const isExampleId = (value: string | null): value is ExampleId =>
  exampleIds.some((id) => id === value);

/**
 * A double click or two quick taps act once (ficha v06): after the first,
 * what was under the pointer may have moved there, as the next chip after a
 * removed one or the next payment after a marked one. The keyboard is not
 * counted, so Enter always acts.
 */
function actOnce(event: MouseEvent<HTMLDivElement>) {
  if (event.detail < 2) return;
  if (!(event.target instanceof Element) || !event.target.closest('button'))
    return;
  event.preventDefault();
  event.stopPropagation();
}

const cssId = (value: string) =>
  typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(value)
    : value.replace(/[^\w-]/g, '\\$&');

export default function App({ locale, labels }: AppProps) {
  const ids = useId();
  const [own, setOwn] = useState<Workspace>(emptyWorkspace);
  const [example, setExample] = useState<{
    id: ExampleId;
    space: Workspace;
  } | null>(null);
  const space = example?.space ?? own;
  /** Saved accounts waiting for «Seguir» or «Empezar unas nuevas». */
  const [recovery, setRecovery] = useState<
    { accounts: Workspace; changedAt: number } | undefined
  >();
  const [storageIssue, setStorageIssue] = useState<
    'invalid' | 'failed' | undefined
  >();
  /** A save that just failed, said where it happened until the next step. */
  const [storageAlert, setStorageAlert] = useState(false);

  const [view, setView] = useState<View>({
    step: 'people',
    sub: undefined,
    seq: 0,
  });
  const [name, setName] = useState('');
  const [nameIssue, setNameIssue] = useState<NameProblem | undefined>();
  const [billIndex, setBillIndex] = useState(0);
  const [billShown, setBillShown] = useState<string | undefined>();
  /**
   * The amount being typed in this visit to its field (`seq:id`). A problem
   * waits for the field to be left only while it is typed; one that was
   * there before, as a text saved in another format, shows on arrival
   * (ficha v06).
   */
  const [billTyping, setBillTyping] = useState<string | undefined>();
  /** The bill amount whose «looks off» warning was already shown. */
  const [billWarned, setBillWarned] = useState<string | undefined>();
  const [draft, setDraft] = useState<ExpenseDraft>(emptyDraft);
  const [draftIssue, setDraftIssue] = useState<
    'amount' | 'participants' | undefined
  >();
  const [draftUnusual, setDraftUnusual] = useState(false);
  const [copyState, setCopyState] = useState<
    'idle' | 'copied' | 'failed' | 'share-failed'
  >('idle');
  /** The native share menu, offered only where it takes text (D-C2). */
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState('');
  const [undo, setUndo] = useState<Undo | undefined>();
  const root = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const focusNext = useRef<string | undefined>(undefined);
  /** The last valid result, so the total stays while an amount is fixed. */
  const [stale, setStale] = useState<Ready | undefined>();
  const [pinned, setPinned] = useState(true);

  const result = useMemo(() => evaluate(space, locale), [space, locale]);
  const problems = useMemo(() => billProblems(space, locale), [space, locale]);
  const unusual = useMemo(() => unusualBill(space, locale), [space, locale]);
  const unassigned = useMemo(
    () => new Set(unassignedExpenses(space).map((expense) => expense.id)),
    [space],
  );
  const names = useMemo(
    () => new Map(space.people.map((person) => [person.id, person.name])),
    [space.people],
  );
  const money = (minor: number) => formatMoney(minor, locale);
  const ready = result.kind === 'ready' ? result : undefined;
  // While an amount is being fixed, the total keeps the last valid figure
  // (state adjusted during render, as React recommends for derived values).
  if (ready !== undefined && stale !== ready) setStale(ready);
  if (result.kind === 'need-people' && stale !== undefined) {
    setStale(undefined);
  }

  // On arrival: saved accounts (ADR-MMA-029) and `?ejemplo=` (D-C4), whose
  // parameter leaves the address at once. Then the island is interactive.
  const arrived = useRef(false);
  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (!node || arrived.current) return;
      arrived.current = true;
      const found = recoverAccounts();
      if (found.kind === 'ok') {
        // Written in the other language, the cents keep counting (ficha v06).
        const accounts = inLanguage(found.accounts, locale);
        if (stillWriting()) {
          setOwn(accounts);
          setView({
            step: resumeStep(accounts, locale),
            sub: undefined,
            seq: 0,
          });
        } else {
          setRecovery({ accounts, changedAt: found.changedAt });
        }
      } else if (found.kind === 'invalid') setStorageIssue('invalid');
      else if (found.kind === 'unavailable') setStorageIssue('failed');
      const url = new URL(window.location.href);
      if (url.searchParams.has('ejemplo')) {
        const id = url.searchParams.get('ejemplo');
        url.searchParams.delete('ejemplo');
        window.history.replaceState(window.history.state, '', url);
        if (isExampleId(id)) {
          setExample({ id, space: exampleWorkspace(id) });
          setView({ step: 'result', sub: undefined, seq: 0 });
        }
      }
      setCanShare(
        typeof navigator.share === 'function' &&
          (typeof navigator.canShare !== 'function' ||
            navigator.canShare({ text: '-' })),
      );
      node.dataset.ready = 'true';
    },
    [locale],
  );

  function storageFailed() {
    setStorageIssue('failed');
    setStorageAlert(true);
  }

  /**
   * Every change the person makes goes through here. Only their own accounts
   * are saved, and only now: visiting or looking at an example writes nothing.
   */
  const update = (change: (current: Workspace) => Workspace) => {
    // Any change closes a pending «Deshacer»: undoing after it would take the
    // change back too (ficha v06).
    if (undo) setUndo(undefined);
    if (example) {
      setExample({ ...example, space: change(example.space) });
      return;
    }
    const next = change(own);
    setOwn(next);
    if (saveAccounts(next)) setStorageIssue(undefined);
    else storageFailed();
  };

  // Every step opens with its title (or its field) focused and, when the card
  // does not fit where it is, with the card at the top of the screen. All of
  // it before the browser paints: nothing jumps (lesson of PEND-012).
  useLayoutEffect(() => {
    if (view.seq === 0) return;
    const element = root.current;
    if (!element) return;
    const box = element.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      element.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    const target =
      element.querySelector<HTMLElement>('[data-autofocus]') ??
      element.querySelector<HTMLElement>('[data-step-title]');
    target?.focus({ preventScroll: true });
  }, [view.seq]);

  // Focus asked for by an action inside a step: after removing, undoing or
  // marking a payment, it lands on what comes next instead of the page.
  useLayoutEffect(() => {
    const selector = focusNext.current;
    if (selector === undefined) return;
    focusNext.current = undefined;
    const element = root.current;
    const target =
      element?.querySelector<HTMLElement>(selector) ??
      element?.querySelector<HTMLElement>('[data-step-title]');
    target?.focus({ preventScroll: false });
  });

  // The actions stay within reach of the thumb, unless with large text or a
  // short screen they would cover a quarter of it: then they follow the page.
  useLayoutEffect(() => {
    const element = footer.current;
    if (!element) return;
    const check = () => {
      const height = element.offsetHeight;
      const fits = height <= window.innerHeight * 0.25;
      setPinned(fits);
      // What the focus scrolls clear of, so the actions never cover it.
      root.current?.style.setProperty(
        '--cc-foot',
        fits ? `${height}px` : '0px',
      );
    };
    check();
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(check) : null;
    observer?.observe(element);
    window.addEventListener('resize', check);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', check);
    };
  }, []);

  // «Deshacer» lasts six seconds, and waits while the keyboard is on it or
  // the pointer over it (ficha v06, WCAG 2.2.1). If it goes with the focus in
  // it, the focus moves to the step instead of falling to the page.
  const undoBox = useRef<HTMLDivElement>(null);
  const undoLeft = useRef(undoMilliseconds);
  const [undoHeld, setUndoHeld] = useState<{
    readonly undo: Undo;
    readonly focus: boolean;
    readonly pointer: boolean;
  }>();
  const held =
    undoHeld !== undefined &&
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
    undoLeft.current = undoMilliseconds;
  }, [undo]);
  useEffect(() => {
    if (!undo || held) return;
    const started = Date.now();
    const timer = window.setTimeout(() => {
      if (undoBox.current?.contains(document.activeElement)) {
        focusNext.current = '[data-autofocus], [data-name-field]';
      }
      setUndo(undefined);
    }, undoLeft.current);
    return () => {
      window.clearTimeout(timer);
      undoLeft.current = Math.max(0, undoLeft.current - (Date.now() - started));
    };
  }, [undo, held]);

  function dropUndo() {
    setUndo(undefined);
  }

  const go = (step: Step, sub?: Sub) => {
    setNotice('');
    setStorageAlert(false);
    setView((before) => ({ step, sub, seq: before.seq + 1 }));
  };
  /** Same step, new field: focus moves to it as on a step change. */
  const refocus = () =>
    setView((before) => ({ ...before, seq: before.seq + 1 }));

  function remove(change: Workspace, message: string, focus: string) {
    setNotice('');
    update(() => change);
    // After `update`, which closes the «Deshacer» before this one.
    setUndo({ message, previous: space, focus });
    focusNext.current = '[data-undo]';
  }

  function restore() {
    if (!undo) return;
    update(() => undo.previous);
    if (undo.step) go(undo.step);
    focusNext.current = undo.focus;
  }

  function addPerson(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = cleanName(name);
    const issue = nameProblem(space.people, clean);
    setNameIssue(issue);
    if (issue) return;
    const person: Person = { id: nextId('p'), name: clean };
    update((current) => ({ ...current, people: [...current.people, person] }));
    setName('');
  }

  /**
   * Empties the accounts and takes them out of the browser at once: a reload
   * or a closed tab brings nothing back. «Deshacer» writes them again from
   * memory (ficha v06).
   */
  function erase(
    previous: Workspace,
    message: string,
    focus: string,
    step?: Step,
  ) {
    setOwn(emptyWorkspace);
    if (!forgetAccounts()) storageFailed();
    setUndo({ message, previous, focus, step });
    setBillIndex(0);
    focusNext.current = '[data-undo]';
  }

  function resume() {
    if (!recovery) return;
    setOwn(recovery.accounts);
    setRecovery(undefined);
    go(resumeStep(recovery.accounts, locale));
  }

  function startFresh() {
    if (!recovery) return;
    setRecovery(undefined);
    erase(recovery.accounts, labels.storage.freshDone, '[data-name-field]');
    go('people');
  }

  /**
   * «Empezar unas nuevas» from the payments (ficha v07): the same erase as on
   * a later visit, and «Deshacer» goes back to the payments.
   */
  function startOver() {
    setCopyState('idle');
    erase(own, labels.storage.freshDone, '[data-fresh]', 'result');
    go('people');
  }

  function openExample(id: ExampleId) {
    setExample({ id, space: exampleWorkspace(id) });
    setCopyState('idle');
    dropUndo();
    setBillIndex(0);
    go('result');
  }

  function closeExample() {
    setExample(null);
    setCopyState('idle');
    dropUndo();
    setBillIndex(0);
    go('people');
  }

  function toAmounts() {
    setBillIndex(0);
    setBillShown(undefined);
    if (space.mode === 'expenses' && space.expenses.length === 0) {
      openExpense(undefined);
    } else go('amounts');
  }

  function billEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const person = space.people[billIndex];
    if (!person) return;
    if (problems.has(person.id)) {
      setBillShown(person.id);
      return;
    }
    // An amount that looks off is said once; Enter again goes on.
    const typed = `${person.id}:${space.bill[person.id] ?? ''}`;
    if (unusual.has(person.id) && billWarned !== typed) {
      setBillWarned(typed);
      return;
    }
    if (billIndex + 1 < space.people.length) {
      setBillIndex(billIndex + 1);
      setBillShown(undefined);
      refocus();
    } else if (result.kind === 'ready') go('result');
  }

  function openExpense(expense: SavedExpense | undefined) {
    setDraftIssue(undefined);
    setDraftUnusual(false);
    if (expense) {
      setDraft({
        editing: expense.id,
        concept: expense.concept,
        amount: editableAmount(expense.amount, locale),
        payer: expense.payer,
        left: space.people
          .map((person) => person.id)
          .filter((id) => !expense.participants.includes(id)),
      });
    } else {
      // A new expense: everyone takes part and the last payer is suggested.
      setDraft({ ...emptyDraft, payer: draft.payer });
    }
    go('amounts', 'expense');
  }

  function saveExpense(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const participants = space.people
      .map((person) => person.id)
      .filter((id) => !draft.left.includes(id));
    const parsed = parseAmount(draft.amount, locale);
    if (!parsed.ok || parsed.minor === 0) {
      setDraftIssue('amount');
      return;
    }
    if (participants.length === 0) {
      setDraftIssue('participants');
      return;
    }
    const payer =
      space.people.find((person) => person.id === draft.payer)?.id ??
      space.people[0]?.id ??
      '';
    const editing = space.expenses.find((item) => item.id === draft.editing);
    const expense: SavedExpense = {
      id: editing?.id ?? nextId('g'),
      payer,
      amount: parsed.minor,
      participants,
      concept: cleanName(draft.concept),
      // An example concept keeps its translation until it is rewritten.
      ...(editing?.conceptKey && draft.concept === editing.concept
        ? { conceptKey: editing.conceptKey }
        : {}),
    };
    update((current) => ({
      ...current,
      expenses: editing
        ? current.expenses.map((item) =>
            item.id === expense.id ? expense : item,
          )
        : [...current.expenses, expense].slice(0, maxExpenses),
    }));
    setDraft({ ...emptyDraft, payer });
    setDraftIssue(undefined);
    go('amounts');
    if (!editing) {
      // The next expense is one tap away (ficha v05).
      setNotice(labels.expenseSaved);
      focusNext.current = '[data-add-expense]';
    }
  }

  function setTip(change: TipSetting | null) {
    update((current) => ({ ...current, tip: change }));
  }

  function mark(transfer: Transfer) {
    update((current) => recordPayment(current, transfer));
    setNotice(labels.paid.marked);
    focusNext.current = '[data-mark], [data-unmark]';
  }

  function unmark(index: number) {
    update((current) => unrecordPayment(current, index));
    setNotice(labels.paid.unmarked);
    focusNext.current = '[data-mark], [data-unmark]';
  }

  const conceptOf = (expense: SavedExpense, index: number) =>
    expense.conceptKey && expense.conceptKey in labels.exampleConcepts
      ? labels.exampleConcepts[
          expense.conceptKey as keyof CuentasLabels['exampleConcepts']
        ]
      : expense.concept || fill(labels.expenseFallback, { number: index + 1 });
  const concepts = new Map(
    space.expenses.map((expense, index) => [
      expense.id,
      conceptOf(expense, index),
    ]),
  );

  const stepNumber = steps.indexOf(view.step) + 1;
  const canLeavePeople = space.people.length >= 2;
  const live = ready
    ? fill(labels.wizard.live, {
        total: money(ready.total),
        payments: paymentCount(labels, ready.pending.transfers.length),
      })
    : result.kind === 'invalid' && stale
      ? fill(labels.liveStale, { total: money(stale.total) })
      : undefined;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  /** Cancelling the menu changes nothing; another failure shows the text. */
  async function share(text: string) {
    try {
      await navigator.share({ text });
      setCopyState('idle');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setCopyState('share-failed');
    }
  }

  // ---- Step bodies -------------------------------------------------------

  let title: string;
  let body: ReactNode;
  let actions: ReactNode;
  const back = (step: Step, sub?: Sub) => (
    <button type="button" className="cc-back" onClick={() => go(step, sub)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M10 3 5 8l5 5" />
      </svg>
      {labels.wizard.back}
    </button>
  );
  let backButton: ReactNode = null;
  const recovering = recovery !== undefined && !example;

  if (recovery && recovering) {
    title = labels.storage.recoverTitle;
    const saved = evaluate(recovery.accounts, locale);
    body = (
      <>
        <ul
          className="cc-chips cc-chips--still"
          aria-label={labels.peopleListLabel}
        >
          {recovery.accounts.people.map((person) => (
            <li key={person.id}>
              <span>{person.name}</span>
            </li>
          ))}
        </ul>
        {saved.kind === 'ready' ? (
          <p className="cc-note">
            {fill(labels.wizard.live, {
              total: formatMoney(saved.total, locale),
              payments: paymentCount(labels, saved.pending.transfers.length),
            })}
          </p>
        ) : null}
        <p className="cc-note">
          {fill(labels.storage.changed, {
            date: new Intl.DateTimeFormat(locale, {
              dateStyle: 'long',
            }).format(recovery.changedAt),
          })}
        </p>
        <p className="cc-note">{labels.storage.notice}</p>
      </>
    );
    actions = (
      <div className="cc-actions-row">
        <button
          type="button"
          className="cc-button cc-button--quiet"
          onClick={startFresh}
        >
          {labels.storage.fresh}
        </button>
        <button
          type="button"
          className="cc-button cc-button--primary"
          data-autofocus
          onClick={resume}
        >
          {labels.storage.resume}
        </button>
      </div>
    );
  } else if (view.step === 'people') {
    title = labels.peopleTitle;
    body = (
      <>
        <form className="cc-add" onSubmit={addPerson} noValidate>
          <label className="cc-visually-hidden" htmlFor={`${ids}-name`}>
            {labels.nameLabel}
          </label>
          <input
            id={`${ids}-name`}
            data-name-field
            value={name}
            placeholder={labels.namePlaceholder}
            autoComplete="off"
            enterKeyHint="enter"
            maxLength={40}
            aria-invalid={nameIssue ? true : undefined}
            aria-describedby={nameIssue ? `${ids}-name-error` : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setNameIssue(undefined);
            }}
          />
          <button type="submit" className="cc-button cc-button--quiet">
            {labels.add}
          </button>
        </form>
        {nameIssue ? (
          <p className="cc-error" id={`${ids}-name-error`}>
            {fill(labels.nameErrors[nameIssue], {
              name:
                space.people.find(
                  (person) => nameKey(person.name) === nameKey(cleanName(name)),
                )?.name ?? cleanName(name),
            })}
          </p>
        ) : null}
        {space.people.length > 0 ? (
          <ul className="cc-chips" aria-label={labels.peopleListLabel}>
            {space.people.map((person) => (
              <li key={person.id}>
                <span>{person.name}</span>
                <button
                  type="button"
                  data-person={person.id}
                  aria-label={fill(labels.removePerson, { name: person.name })}
                  onClick={() =>
                    remove(
                      removePerson(space, person.id),
                      fill(labels.undo.person, { name: person.name }),
                      `[data-person="${cssId(person.id)}"]`,
                    )
                  }
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m4 4 8 8m0-8-8 8" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="cc-note">{labels.peopleHint}</p>
        )}
        {example ? null : (
          <button
            type="button"
            className="cc-link"
            onClick={() => openExample('cena')}
          >
            {labels.example}
          </button>
        )}
        {example ? null : storageIssue ? (
          <p className="cc-warning">
            {storageIssue === 'failed'
              ? labels.storage.failed
              : labels.storage.invalid}
          </p>
        ) : isBlank(own) ? null : (
          <p className="cc-note cc-storage">
            {labels.storage.notice}{' '}
            <button
              type="button"
              className="cc-link"
              data-erase
              onClick={() => erase(own, labels.storage.erased, '[data-erase]')}
            >
              {labels.storage.erase}
            </button>
          </p>
        )}
      </>
    );
    actions = (
      <>
        {!canLeavePeople && space.people.length > 0 ? (
          <p className="cc-note">{labels.peopleHint}</p>
        ) : null}
        <button
          type="button"
          className="cc-button cc-button--primary"
          aria-disabled={!canLeavePeople}
          onClick={() => {
            if (canLeavePeople) go('setup');
          }}
        >
          {labels.wizard.next}
        </button>
      </>
    );
  } else if (view.step === 'setup') {
    title = labels.wizard.setupTitle;
    backButton = back('people');
    body = (
      <>
        <fieldset className="cc-field">
          <legend className="cc-visually-hidden">{labels.modeLabel}</legend>
          <div className="cc-modes">
            {(['bill', 'expenses'] as const satisfies readonly Mode[]).map(
              (mode) => (
                <label key={mode}>
                  <input
                    type="radio"
                    name={`${ids}-mode`}
                    value={mode}
                    checked={space.mode === mode}
                    onChange={() => update((current) => ({ ...current, mode }))}
                  />
                  <span className="cc-modes__name">{labels.modes[mode]}</span>
                  <span className="cc-modes__hint">
                    {labels.modeHints[mode]}
                  </span>
                </label>
              ),
            )}
          </div>
        </fieldset>
      </>
    );
    actions = (
      <>
        <button
          type="button"
          className="cc-button cc-button--primary"
          onClick={toAmounts}
        >
          {labels.wizard.next}
        </button>
      </>
    );
  } else if (
    view.step === 'amounts' &&
    view.sub === 'tip' &&
    space.mode === 'bill'
  ) {
    const tip = space.tip;
    const payer = tip?.payer ?? space.people[0]?.id ?? '';
    const fixedText = tip?.kind === 'fixed' ? tip.amount : '';
    const fixedParsed =
      tip?.kind === 'fixed' && fixedText.trim() !== ''
        ? parseAmount(fixedText, locale)
        : undefined;
    const base = ready
      ? ready.total - (ready.tip?.tip ?? 0)
      : (stale?.total ?? 0) - (stale?.tip?.tip ?? 0);
    title = labels.tip.title;
    backButton = back('amounts');
    const kind =
      tip === null ? 'none' : tip.kind === 'fixed' ? 'fixed' : `${tip.rate}`;
    body = (
      <>
        <fieldset className="cc-field">
          <legend>{labels.tip.kindLabel}</legend>
          <div className="cc-modes cc-modes--grid">
            {(['none', ...tipRates.map(String), 'fixed'] as const).map(
              (option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={`${ids}-tip`}
                    checked={kind === option}
                    data-autofocus={kind === option ? true : undefined}
                    onChange={() => {
                      if (option === 'none') setTip(null);
                      else if (option === 'fixed')
                        setTip({ kind: 'fixed', amount: fixedText, payer });
                      else
                        setTip({
                          kind: 'percent',
                          rate: Number(option) as (typeof tipRates)[number],
                          payer,
                        });
                    }}
                  />
                  <span className="cc-modes__name">
                    {option === 'none'
                      ? labels.tip.none
                      : option === 'fixed'
                        ? labels.tip.fixed
                        : fill(labels.tip.rate, { rate: option })}
                  </span>
                </label>
              ),
            )}
          </div>
          {base > 0 ? (
            <p className="cc-note">
              {fill(labels.tip.base, { amount: money(base) })}
            </p>
          ) : null}
        </fieldset>
        {tip?.kind === 'fixed' ? (
          <div className="cc-field">
            <label htmlFor={`${ids}-tip-amount`}>{labels.tip.fixedLabel}</label>
            <div className="cc-money">
              <input
                id={`${ids}-tip-amount`}
                inputMode="decimal"
                autoComplete="off"
                value={fixedText}
                aria-invalid={fixedParsed?.ok === false ? true : undefined}
                aria-describedby={
                  fixedParsed?.ok === false ? `${ids}-tip-error` : undefined
                }
                onChange={(event) =>
                  setTip({
                    ...tip,
                    amount: typedAmount(event.target.value, locale),
                  })
                }
              />
              <span className="cc-money__code" aria-hidden="true">
                {moneySign}
              </span>
            </div>
            {fixedParsed?.ok === false ? (
              <p className="cc-error" id={`${ids}-tip-error`}>
                {amountError(fixedParsed.problem, locale, labels)}
              </p>
            ) : null}
          </div>
        ) : null}
        {tip !== null ? (
          <fieldset className="cc-field">
            <legend>{labels.tip.payerLabel}</legend>
            <div className="cc-pick">
              {space.people.map((person) => (
                <label key={person.id}>
                  <input
                    type="radio"
                    name={`${ids}-tip-payer`}
                    checked={tip.payer === person.id}
                    onChange={() => setTip({ ...tip, payer: person.id })}
                  />
                  <span>{person.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </>
    );
    actions = (
      <>
        <p className="cc-live" aria-live="polite">
          {live ?? ''}
        </p>
        <button
          type="button"
          className="cc-button cc-button--primary"
          onClick={() => go('amounts')}
        >
          {labels.tip.done}
        </button>
      </>
    );
  } else if (view.step === 'amounts' && space.mode === 'bill') {
    const person = space.people[Math.min(billIndex, space.people.length - 1)];
    const problem = person ? problems.get(person.id) : undefined;
    const shown =
      person &&
      problem &&
      (billShown === person.id || billTyping !== `${view.seq}:${person.id}`);
    const looksOff =
      person &&
      !problem &&
      unusual.has(person.id) &&
      billWarned === `${person.id}:${space.bill[person.id] ?? ''}`;
    const tipSplit = ready?.tip;
    // A fixed tip that cannot be read is marked where it is reached (v06).
    const tipProblem =
      result.kind === 'invalid' && result.tipProblem !== undefined;
    title = labels.billTitle;
    backButton = back('setup');
    const describedBy = shown
      ? `${ids}-put-error`
      : looksOff
        ? `${ids}-put-unusual`
        : `${ids}-put-hint`;
    body = person ? (
      <>
        <div className="cc-person-amount">
          <label htmlFor={`${ids}-put`}>
            <span className="cc-person-amount__count">
              {fill(labels.wizard.personOf, {
                current: billIndex + 1,
                total: space.people.length,
              })}
            </span>
            <span className="cc-person-amount__name">
              {fill(labels.wizard.amountOf, { name: person.name })}
            </span>
          </label>
          <div className="cc-money cc-money--big">
            <input
              key={person.id}
              id={`${ids}-put`}
              data-autofocus
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint={
                billIndex + 1 < space.people.length ? 'next' : 'done'
              }
              placeholder="0"
              value={space.bill[person.id] ?? ''}
              aria-invalid={shown ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => {
                const value = typedAmount(event.target.value, locale);
                update((current) => ({
                  ...current,
                  bill: { ...current.bill, [person.id]: value },
                }));
                setBillShown(undefined);
                setBillTyping(`${view.seq}:${person.id}`);
              }}
              onBlur={() => {
                if (problem) setBillShown(person.id);
                else if (unusual.has(person.id))
                  setBillWarned(`${person.id}:${space.bill[person.id] ?? ''}`);
              }}
              onKeyDown={billEnter}
            />
            <span className="cc-money__code" aria-hidden="true">
              {moneySign}
            </span>
          </div>
          {shown ? (
            <p className="cc-error" id={`${ids}-put-error`}>
              {amountError(problem, locale, labels)}
            </p>
          ) : looksOff ? (
            <p className="cc-warning" id={`${ids}-put-unusual`}>
              {labels.unusual}
            </p>
          ) : (
            <p className="cc-note" id={`${ids}-put-hint`}>
              {labels.wizard.nextPerson}
            </p>
          )}
        </div>
        <ol className="cc-people-strip" aria-label={labels.peopleListLabel}>
          {space.people.map((member, index) => {
            const text = space.bill[member.id] ?? '';
            const parsed =
              text.trim() === '' ? undefined : parseAmount(text, locale);
            return (
              <li key={member.id}>
                <button
                  type="button"
                  aria-current={index === billIndex ? 'step' : undefined}
                  data-problem={problems.has(member.id) ? true : undefined}
                  onClick={() => {
                    setBillIndex(index);
                    setBillShown(undefined);
                    refocus();
                  }}
                >
                  <span>{member.name}</span>
                  <span className="cc-people-strip__amount">
                    {parsed?.ok
                      ? formatAmount(parsed.minor, locale)
                      : parsed
                        ? '!'
                        : '—'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="cc-link"
          data-problem={tipProblem ? true : undefined}
          onClick={() => go('amounts', 'tip')}
        >
          {tipSplit
            ? `${fill(labels.tip.current, {
                amount: money(tipSplit.tip),
                name: names.get(tipSplit.payer) ?? '',
              })} · ${labels.tip.change}`
            : tipProblem
              ? labels.tip.check
              : labels.tip.open}
        </button>
      </>
    ) : null;
    actions = (
      <>
        <p className="cc-live" aria-live="polite">
          {live ??
            (result.kind === 'invalid' ? labels.waiting : labels.needBill)}
        </p>
        <button
          type="button"
          className="cc-button cc-button--primary"
          aria-disabled={!ready}
          onClick={() => {
            if (ready) go('result');
          }}
        >
          {labels.wizard.seePayments}
        </button>
      </>
    );
  } else if (view.step === 'amounts' && view.sub === 'expense') {
    const editing = draft.editing !== undefined;
    title = editing ? labels.editTitle : labels.newExpense;
    backButton = space.expenses.length > 0 ? back('amounts') : back('setup');
    const draftAmount =
      draft.amount.trim() !== ''
        ? parseAmount(draft.amount, locale)
        : undefined;
    const payer =
      space.people.find((person) => person.id === draft.payer)?.id ??
      space.people[0]?.id;
    body = (
      <form
        id={`${ids}-expense`}
        className="cc-expense-form"
        onSubmit={saveExpense}
        noValidate
      >
        <div className="cc-field">
          <label htmlFor={`${ids}-amount`}>{labels.expenseAmountLabel}</label>
          <div className="cc-money">
            <input
              id={`${ids}-amount`}
              data-autofocus
              inputMode="decimal"
              autoComplete="off"
              value={draft.amount}
              aria-invalid={draftIssue === 'amount' ? true : undefined}
              aria-describedby={
                draftIssue === 'amount'
                  ? `${ids}-amount-error`
                  : draftUnusual
                    ? `${ids}-amount-unusual`
                    : undefined
              }
              onChange={(event) => {
                setDraft({
                  ...draft,
                  amount: typedAmount(event.target.value, locale),
                });
                setDraftIssue(undefined);
                setDraftUnusual(false);
              }}
              onBlur={() => {
                if (draftAmount?.ok)
                  setDraftUnusual(
                    unusualExpense(space, draftAmount.minor, draft.editing),
                  );
              }}
            />
            <span className="cc-money__code" aria-hidden="true">
              {moneySign}
            </span>
          </div>
          {draftIssue === 'amount' ? (
            <p className="cc-error" id={`${ids}-amount-error`}>
              {draftAmount && !draftAmount.ok
                ? amountError(draftAmount.problem, locale, labels)
                : draftAmount?.ok
                  ? labels.amountErrors.zero
                  : labels.amountErrors.empty}
            </p>
          ) : draftUnusual ? (
            <p className="cc-warning" id={`${ids}-amount-unusual`}>
              {labels.unusual}
            </p>
          ) : null}
        </div>
        <fieldset className="cc-field">
          <legend>{labels.payerLabel}</legend>
          <div className="cc-pick">
            {space.people.map((person) => (
              <label key={person.id}>
                <input
                  type="radio"
                  name={`${ids}-payer`}
                  checked={payer === person.id}
                  onChange={() => setDraft({ ...draft, payer: person.id })}
                />
                <span>{person.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset
          className="cc-field"
          aria-describedby={
            draftIssue === 'participants' ? `${ids}-who-error` : undefined
          }
        >
          <legend>{labels.participantsLabel}</legend>
          <div className="cc-pick">
            {space.people.map((person) => (
              <label key={person.id}>
                <input
                  type="checkbox"
                  checked={!draft.left.includes(person.id)}
                  onChange={(event) => {
                    setDraft({
                      ...draft,
                      left: event.target.checked
                        ? draft.left.filter((id) => id !== person.id)
                        : [...draft.left, person.id],
                    });
                    setDraftIssue(undefined);
                  }}
                />
                <span>{person.name}</span>
              </label>
            ))}
          </div>
          {draftIssue === 'participants' ? (
            <p className="cc-error" id={`${ids}-who-error`}>
              {labels.noParticipants}
            </p>
          ) : null}
        </fieldset>
        <div className="cc-field">
          <label htmlFor={`${ids}-concept`}>
            {labels.conceptLabel}{' '}
            <span className="cc-optional">({labels.optional})</span>
          </label>
          <input
            id={`${ids}-concept`}
            value={draft.concept}
            maxLength={40}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(event) =>
              setDraft({ ...draft, concept: event.target.value })
            }
          />
        </div>
      </form>
    );
    actions = (
      <div className="cc-actions-row">
        {space.expenses.length > 0 ? (
          <button
            type="button"
            className="cc-button cc-button--quiet"
            onClick={() => {
              setDraft({ ...emptyDraft, payer: draft.payer });
              setDraftIssue(undefined);
              go('amounts');
            }}
          >
            {labels.wizard.cancel}
          </button>
        ) : null}
        <button
          type="submit"
          form={`${ids}-expense`}
          className="cc-button cc-button--primary"
        >
          {editing ? labels.saveChanges : labels.saveExpense}
        </button>
      </div>
    );
  } else if (view.step === 'amounts') {
    title = labels.expensesTitle;
    backButton = back('setup');
    const full = space.expenses.length >= maxExpenses;
    body = (
      <ol className="cc-expenses">
        {space.expenses.map((expense, index) => {
          const concept = conceptOf(expense, index);
          const forAll = expense.participants.length === space.people.length;
          const loose = unassigned.has(expense.id);
          return (
            <li key={expense.id} data-unassigned={loose ? true : undefined}>
              <button
                type="button"
                className="cc-expenses__edit"
                data-expense={expense.id}
                onClick={() => openExpense(expense)}
              >
                <span className="cc-visually-hidden">
                  {labels.editExpense}{' '}
                </span>
                <span className="cc-expenses__concept">
                  {concept}
                  <span className="cc-expenses__amount">
                    {money(expense.amount)}
                  </span>
                </span>
                <span className="cc-note">
                  {loose
                    ? null
                    : `${fill(labels.expensePaid, {
                        payer: names.get(expense.payer) ?? '',
                        amount: '',
                      }).trimEnd()} ${
                        forAll
                          ? labels.expenseForAll
                          : fill(labels.expenseFor, {
                              names: listNames(
                                space.people
                                  .filter((person) =>
                                    expense.participants.includes(person.id),
                                  )
                                  .map((person) => person.name),
                                locale,
                              ),
                            })
                      }`}
                </span>
                {loose ? (
                  <span className="cc-error">{labels.unassigned}</span>
                ) : null}
              </button>
              <button
                type="button"
                className="cc-icon-button"
                aria-label={fill(labels.removeExpense, { concept })}
                onClick={() =>
                  remove(
                    {
                      ...space,
                      expenses: space.expenses.filter(
                        (item) => item.id !== expense.id,
                      ),
                    },
                    fill(labels.undo.expense, { concept }),
                    `[data-expense="${cssId(expense.id)}"]`,
                  )
                }
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m4 4 8 8m0-8-8 8" />
                </svg>
              </button>
            </li>
          );
        })}
      </ol>
    );
    actions = (
      <>
        <p className="cc-live" aria-live="polite">
          {full
            ? labels.expensesFull
            : notice
              ? `${notice} ${live ?? ''}`.trim()
              : (live ?? labels.needExpenses)}
        </p>
        <div className="cc-actions-row">
          <button
            type="button"
            className="cc-button cc-button--quiet cc-add-another"
            data-add-expense
            aria-disabled={full}
            onClick={() => {
              if (!full) openExpense(undefined);
            }}
          >
            <span>
              <span aria-hidden="true">+ </span>
              {space.expenses.length > 0
                ? labels.wizard.addAnother
                : labels.wizard.addExpense}
            </span>
          </button>
          <button
            type="button"
            className="cc-button cc-button--primary"
            aria-disabled={!ready}
            onClick={() => {
              if (ready) go('result');
            }}
          >
            {labels.wizard.seePayments}
          </button>
        </div>
      </>
    );
  } else if (ready && view.sub === 'detail') {
    title = labels.wizard.detailTitle;
    backButton = back('result');
    body = (
      <Detail
        result={ready}
        people={space.people}
        labels={labels}
        locale={locale}
        concepts={concepts}
      />
    );
    actions = (
      <button
        type="button"
        className="cc-button cc-button--quiet"
        onClick={() => go('result')}
      >
        {labels.wizard.backToPayments}
      </button>
    );
  } else if (ready) {
    title = labels.resultTitle;
    backButton = back('amounts');
    const summary = summaryText(
      ready,
      space.people,
      labels,
      locale,
      space.mode === 'expenses'
        ? countedExpenses(
            space.people.map((person) => person.id),
            space.expenses,
          ).map((expense) => ({
            payer: expense.payer,
            amount: expense.amount,
            concept:
              expense.conceptKey && expense.conceptKey in labels.exampleConcepts
                ? labels.exampleConcepts[
                    expense.conceptKey as keyof CuentasLabels['exampleConcepts']
                  ]
                : expense.concept,
          }))
        : [],
    );
    const failed = copyState === 'failed' || copyState === 'share-failed';
    const detail = (
      <button
        type="button"
        className="cc-link cc-total__detail"
        onClick={() => go('result', 'detail')}
      >
        {labels.wizard.details}
      </button>
    );
    body = (
      <>
        <Payments
          result={ready}
          people={space.people}
          labels={labels}
          locale={locale}
          replay={`${example?.id ?? 'own'}:${view.seq}`}
          summary={failed ? summary : undefined}
          onMark={mark}
          onUnmark={unmark}
          detail={detail}
        />
        {example ? null : (
          <p className="cc-fresh">
            <button
              type="button"
              className="cc-link"
              data-fresh
              onClick={startOver}
            >
              {labels.storage.fresh}
            </button>
          </p>
        )}
      </>
    );
    actions = (
      <>
        <p className="cc-live" role="status">
          {notice ||
            (copyState === 'copied'
              ? labels.copied
              : copyState === 'failed'
                ? labels.copyFailed
                : copyState === 'share-failed'
                  ? labels.shareFailed
                  : '')}
        </p>
        <div className="cc-actions-row">
          {canShare ? (
            <button
              type="button"
              className="cc-button cc-button--quiet"
              aria-describedby={`${ids}-share-note`}
              onClick={() => {
                setNotice('');
                void share(summary);
              }}
            >
              {labels.share}
            </button>
          ) : null}
          <button
            type="button"
            className="cc-button cc-button--primary"
            onClick={() => {
              setNotice('');
              void copy(summary);
            }}
          >
            {labels.copy}
          </button>
        </div>
        {canShare ? (
          <p className="cc-note cc-share-note" id={`${ids}-share-note`}>
            {labels.shareNotice}
          </p>
        ) : null}
      </>
    );
  } else {
    // A step that lost its data (for example, a person was removed).
    const target: Step = result.kind === 'need-people' ? 'people' : 'amounts';
    title = labels.resultTitle;
    backButton = back(target);
    body = (
      <p className="cc-note">
        {result.kind === 'need-people'
          ? labels.needPeople
          : result.kind === 'invalid'
            ? labels.waiting
            : space.mode === 'bill'
              ? labels.needBill
              : labels.needExpenses}
      </p>
    );
    actions = (
      <button
        type="button"
        className="cc-button cc-button--primary"
        onClick={() => go(target)}
      >
        {labels.wizard.back}
      </button>
    );
  }

  return (
    <div ref={attach} className="cc-app" lang={locale} onClickCapture={actOnce}>
      {example ? (
        <div className="cc-example">
          <p className="cc-example__tag">{labels.exampleSwitchLabel}</p>
          <div
            className="cc-segmented"
            role="group"
            aria-label={labels.exampleBanner}
          >
            {exampleIds.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={example.id === id}
                onClick={() => openExample(id)}
              >
                {labels.examples[id]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="cc-icon-button"
            aria-label={labels.wizard.exitExample}
            title={labels.wizard.exitExample}
            onClick={closeExample}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        </div>
      ) : null}
      <section
        className="cc-wizard"
        aria-labelledby={`${ids}-title`}
        data-step={recovering ? 'recover' : view.step}
      >
        <header className="cc-wizard__head">
          {recovering ? null : (
            <>
              <div className="cc-wizard__nav">
                {backButton ?? <span />}
                <p className="cc-wizard__count">
                  {fill(labels.wizard.label, {
                    current: stepNumber,
                    total: steps.length,
                  })}
                </p>
              </div>
              <div className="cc-progress" aria-hidden="true">
                {steps.map((step, index) => (
                  <span
                    key={step}
                    data-done={index < stepNumber ? true : undefined}
                  />
                ))}
              </div>
            </>
          )}
          <h2 id={`${ids}-title`} tabIndex={-1} data-step-title>
            {title}
          </h2>
        </header>
        <div
          key={`${recovering ? 'recover' : view.step}-${view.sub ?? ''}-${view.step === 'amounts' ? billIndex : ''}`}
          className={`cc-wizard__body${reducedMotion() ? '' : ' cc-enter'}`}
        >
          {body}
        </div>
        <footer
          ref={footer}
          className={`cc-wizard__actions${pinned ? ' is-pinned' : ''}`}
        >
          {undo ? (
            <div
              ref={undoBox}
              className="cc-undo"
              role="status"
              onFocus={(event) => {
                if (event.target.matches(':focus-visible'))
                  holdUndo({ focus: true });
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
              <p>{undo.message}</p>
              <button
                type="button"
                className="cc-link"
                data-undo
                onClick={restore}
              >
                {labels.undo.action}
              </button>
            </div>
          ) : null}
          {storageAlert && !example && view.step !== 'people' ? (
            <p className="cc-warning" role="status">
              {labels.storage.failed}
            </p>
          ) : null}
          {actions}
        </footer>
      </section>
    </div>
  );
}
