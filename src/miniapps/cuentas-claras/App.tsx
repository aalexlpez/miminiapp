/**
 * Cuentas claras · All Square (ficha v03). Four steps that each fit one
 * screen: who was there, currency and way of paying, amounts, and the fewest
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
  maxExpenses,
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
  currencies,
  decimalsOf,
  editableAmount,
  formatAmount,
  formatMoney,
  isCurrency,
  marksOf,
  maxUnits,
  parseAmount,
  sampleAmount,
  unitOf,
  type AmountProblem,
  type Currency,
} from './domain/money';
import type { Transfer } from './domain/split';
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

/** «Deshacer» brings back the accounts as they were for six seconds. */
interface Undo {
  readonly message: string;
  readonly previous: Workspace;
  /** Selector of what gets the focus back after undoing. */
  readonly focus: string;
  /** The saved accounts leave the browser when «Deshacer» does. */
  readonly erase?: boolean;
}

const undoMilliseconds = 6_000;

function amountError(
  problem: AmountProblem,
  currency: Currency,
  locale: Locale,
  labels: CuentasLabels,
): string {
  const example = sampleAmount(currency, locale);
  const cents = decimalsOf(currency) === 2;
  const errors = labels.amountErrors;
  switch (problem) {
    case 'empty':
      return errors.empty;
    case 'number':
      return fill(errors.number, { example });
    case 'separator':
      return cents
        ? fill(errors.separatorCents, {
            mark: labels.marks[marksOf(currency, locale).decimal],
            example,
          })
        : fill(errors.separatorWhole, { example });
    case 'decimals':
      return fill(cents ? errors.decimalsCents : errors.decimalsWhole, {
        example,
      });
    case 'range':
      return fill(errors.range, {
        max: formatAmount(maxUnits * unitOf(currency), currency, locale),
      });
  }
}

/** Adds a `+` to keep summing, for keyboards that do not show one. */
function withPlus(text: string): string {
  const trimmed = text.trimEnd();
  return trimmed === '' || trimmed.endsWith('+') ? trimmed : `${trimmed}+`;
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
  if (space.currency === null) return 'setup';
  return 'amounts';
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
  const currency = space.currency;
  const money = (minor: number) =>
    currency ? formatMoney(minor, currency, locale) : '';
  const ready = result.kind === 'ready' ? result : undefined;
  // While an amount is being fixed, the total keeps the last valid figure
  // (state adjusted during render, as React recommends for derived values).
  if (ready !== undefined && stale !== ready) setStale(ready);
  if (
    (result.kind === 'need-people' || result.kind === 'need-currency') &&
    stale !== undefined
  ) {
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
        if (stillWriting()) {
          setOwn(found.accounts);
          setView({
            step: resumeStep(found.accounts, locale),
            sub: undefined,
            seq: 0,
          });
        } else {
          setRecovery({
            accounts: found.accounts,
            changedAt: found.changedAt,
          });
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
    if (example) {
      setExample({ ...example, space: change(example.space) });
      return;
    }
    const next = change(own);
    setOwn(next);
    // Writing something new ends a pending «Borrar estas cuentas».
    if (undo?.erase) setUndo(undefined);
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

  // «Deshacer» lasts six seconds; erased accounts leave the browser then.
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => {
      setUndo(undefined);
      if (undo.erase && !forgetAccounts()) storageFailed();
    }, undoMilliseconds);
    return () => window.clearTimeout(timer);
  }, [undo]);

  /** Leaving «Deshacer» early: erased accounts go at once. */
  function dropUndo() {
    if (undo?.erase && !forgetAccounts()) storageFailed();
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
    setUndo({ message, previous: space, focus });
    update(() => change);
    focusNext.current = '[data-undo]';
  }

  function restore() {
    if (!undo) return;
    update(() => undo.previous);
    focusNext.current = undo.focus;
    setUndo(undefined);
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

  /** Empties the accounts; the key goes when «Deshacer» does. */
  function erase(previous: Workspace, message: string, focus: string) {
    setOwn(emptyWorkspace);
    setUndo({ message, previous, focus, erase: true });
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
    if (expense && currency) {
      setDraft({
        editing: expense.id,
        concept: expense.concept,
        amount: editableAmount(expense.amount, currency, locale),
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
    if (!currency) return;
    const participants = space.people
      .map((person) => person.id)
      .filter((id) => !draft.left.includes(id));
    const parsed = parseAmount(draft.amount, currency, locale);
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

  const plusButton = (target: string, apply: () => void) => (
    <button
      type="button"
      className="cc-plus"
      aria-label={labels.addTerm}
      title={labels.addTerm}
      onClick={() => {
        apply();
        document.getElementById(target)?.focus();
      }}
    >
      +
    </button>
  );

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
    const savedCurrency = recovery.accounts.currency;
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
        {saved.kind === 'ready' && savedCurrency ? (
          <p className="cc-note">
            {fill(labels.wizard.live, {
              total: formatMoney(saved.total, savedCurrency, locale),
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
                  (person) =>
                    person.name.toLocaleLowerCase() ===
                    cleanName(name).toLocaleLowerCase(),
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
    const locked = currency !== null && hasAmounts(space);
    body = (
      <>
        <fieldset className="cc-field">
          <legend>{labels.currencyLabel}</legend>
          <div className="cc-currencies">
            {currencies.map((code) => (
              <label key={code}>
                <input
                  type="radio"
                  name={`${ids}-currency`}
                  value={code}
                  checked={currency === code}
                  disabled={locked && currency !== code}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (isCurrency(value))
                      update((current) => ({ ...current, currency: value }));
                  }}
                />
                <span className="cc-currencies__code">{code}</span>
                <span className="cc-currencies__name">
                  {labels.currencyNames[code]}
                </span>
              </label>
            ))}
          </div>
          {locked ? (
            <p className="cc-note">{labels.wizard.lockedCurrency}</p>
          ) : null}
        </fieldset>
        <fieldset className="cc-field">
          <legend>{labels.modeLabel}</legend>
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
        {currency === null ? (
          <p className="cc-note">{labels.currencyHint}</p>
        ) : null}
        <button
          type="button"
          className="cc-button cc-button--primary"
          aria-disabled={currency === null}
          onClick={() => {
            if (currency !== null) toAmounts();
          }}
        >
          {labels.wizard.next}
        </button>
      </>
    );
  } else if (
    view.step === 'amounts' &&
    view.sub === 'tip' &&
    space.mode === 'bill' &&
    currency
  ) {
    const tip = space.tip;
    const payer = tip?.payer ?? space.people[0]?.id ?? '';
    const fixedText = tip?.kind === 'fixed' ? tip.amount : '';
    const fixedParsed =
      tip?.kind === 'fixed' && fixedText.trim() !== ''
        ? parseAmount(fixedText, currency, locale)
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
            <div className="cc-money cc-money--sum">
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
                  setTip({ ...tip, amount: event.target.value })
                }
              />
              <span className="cc-money__code" aria-hidden="true">
                {currency}
              </span>
              {plusButton(`${ids}-tip-amount`, () =>
                setTip({ ...tip, amount: withPlus(fixedText) }),
              )}
            </div>
            {fixedParsed?.ok === false ? (
              <p className="cc-error" id={`${ids}-tip-error`}>
                {amountError(fixedParsed.problem, currency, locale, labels)}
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
  } else if (view.step === 'amounts' && space.mode === 'bill' && currency) {
    const person = space.people[Math.min(billIndex, space.people.length - 1)];
    const problem = person ? problems.get(person.id) : undefined;
    const shown = person && problem && billShown === person.id;
    const looksOff =
      person &&
      !problem &&
      unusual.has(person.id) &&
      billWarned === `${person.id}:${space.bill[person.id] ?? ''}`;
    const tipSplit = ready?.tip;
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
          <div className="cc-money cc-money--big cc-money--sum">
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
                const value = event.target.value;
                update((current) => ({
                  ...current,
                  bill: { ...current.bill, [person.id]: value },
                }));
                setBillShown(undefined);
              }}
              onBlur={() => {
                if (problem) setBillShown(person.id);
                else if (unusual.has(person.id))
                  setBillWarned(`${person.id}:${space.bill[person.id] ?? ''}`);
              }}
              onKeyDown={billEnter}
            />
            <span className="cc-money__code" aria-hidden="true">
              {currency}
            </span>
            {plusButton(`${ids}-put`, () =>
              update((current) => ({
                ...current,
                bill: {
                  ...current.bill,
                  [person.id]: withPlus(current.bill[person.id] ?? ''),
                },
              })),
            )}
          </div>
          {shown ? (
            <p className="cc-error" id={`${ids}-put-error`}>
              {amountError(problem, currency, locale, labels)}
            </p>
          ) : looksOff ? (
            <p className="cc-warning" id={`${ids}-put-unusual`}>
              {labels.unusual}
            </p>
          ) : (
            <p className="cc-note" id={`${ids}-put-hint`}>
              {labels.wizard.nextPerson} {labels.sumHint}
            </p>
          )}
        </div>
        <ol className="cc-people-strip" aria-label={labels.peopleListLabel}>
          {space.people.map((member, index) => {
            const text = space.bill[member.id] ?? '';
            const parsed =
              text.trim() === ''
                ? undefined
                : parseAmount(text, currency, locale);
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
                      ? formatAmount(parsed.minor, currency, locale)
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
          onClick={() => go('amounts', 'tip')}
        >
          {tipSplit
            ? `${fill(labels.tip.current, {
                amount: money(tipSplit.tip),
                name: names.get(tipSplit.payer) ?? '',
              })} · ${labels.tip.change}`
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
  } else if (view.step === 'amounts' && view.sub === 'expense' && currency) {
    const editing = draft.editing !== undefined;
    title = editing ? labels.editTitle : labels.newExpense;
    backButton = space.expenses.length > 0 ? back('amounts') : back('setup');
    const draftAmount =
      draft.amount.trim() !== ''
        ? parseAmount(draft.amount, currency, locale)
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
          <div className="cc-money cc-money--sum">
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
                setDraft({ ...draft, amount: event.target.value });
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
              {currency}
            </span>
            {plusButton(`${ids}-amount`, () =>
              setDraft({ ...draft, amount: withPlus(draft.amount) }),
            )}
          </div>
          {draftIssue === 'amount' ? (
            <p className="cc-error" id={`${ids}-amount-error`}>
              {draftAmount && !draftAmount.ok
                ? amountError(draftAmount.problem, currency, locale, labels)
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
  } else if (view.step === 'amounts' && currency) {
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
          {full ? labels.expensesFull : (live ?? labels.needExpenses)}
        </p>
        <div className="cc-actions-row">
          <button
            type="button"
            className="cc-button cc-button--quiet"
            data-add-expense
            aria-disabled={full}
            onClick={() => {
              if (!full) openExpense(undefined);
            }}
          >
            {labels.wizard.addExpense}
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
    const summary = summaryText(ready, space.people, labels, locale);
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
    const target: Step =
      result.kind === 'need-people'
        ? 'people'
        : result.kind === 'need-currency'
          ? 'setup'
          : 'amounts';
    title = labels.resultTitle;
    backButton = back(target);
    body = (
      <p className="cc-note">
        {result.kind === 'need-people'
          ? labels.needPeople
          : result.kind === 'need-currency'
            ? labels.needCurrency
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
    <div ref={attach} className="cc-app" lang={locale}>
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
            <div className="cc-undo" role="status">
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
