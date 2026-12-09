/**
 * Cuentas claras · All Square (ficha v02, propuesta de asistente en I1). Four
 * steps that each fit one screen: who was there, currency and way of paying,
 * amounts, and the fewest payments. Prototype of CC-01/I1: all in memory.
 */
import {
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
import { PaymentsMap } from './components/PaymentsMap';
import {
  billProblems,
  cleanName,
  emptyWorkspace,
  evaluate,
  hasAmounts,
  maxExpenses,
  nameProblem,
  removePerson,
  type Evaluation,
  type Mode,
  type NameProblem,
  type Person,
  type SavedExpense,
  type Workspace,
} from './domain/accounts';
import {
  currencies,
  decimalsOf,
  formatAmount,
  formatMoney,
  isCurrency,
  marksOf,
  maxUnits,
  parseAmount,
  sampleAmount,
  type AmountProblem,
  type Currency,
} from './domain/money';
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
type Sub = 'expense' | 'detail' | undefined;

interface View {
  readonly step: Step;
  readonly sub: Sub;
  /** Grows on every move, so focus and scroll follow it. */
  readonly seq: number;
}

interface ExpenseDraft {
  readonly concept: string;
  readonly amount: string;
  readonly payer: string;
  /** Unchecked people; everyone else takes part. */
  readonly left: readonly string[];
}

const emptyDraft: ExpenseDraft = {
  concept: '',
  amount: '',
  payer: '',
  left: [],
};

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
        max: formatAmount(maxUnits * 100, 'USD', locale),
      });
  }
}

function count(labels: CuentasLabels, value: number) {
  return value === 1
    ? labels.paymentCount.one
    : fill(labels.paymentCount.other, { count: value });
}

const reducedMotion = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

let counter = 0;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(counter += 1)}`;

export default function App({ locale, labels }: AppProps) {
  const ids = useId();
  const [own, setOwn] = useState<Workspace>(emptyWorkspace);
  const [example, setExample] = useState<{
    id: ExampleId;
    space: Workspace;
  } | null>(null);
  const space = example?.space ?? own;
  const update = (change: (current: Workspace) => Workspace) => {
    if (example) setExample({ ...example, space: change(example.space) });
    else setOwn(change);
  };

  const [view, setView] = useState<View>({
    step: 'people',
    sub: undefined,
    seq: 0,
  });
  const [name, setName] = useState('');
  const [nameIssue, setNameIssue] = useState<NameProblem | undefined>();
  const [billIndex, setBillIndex] = useState(0);
  const [billShown, setBillShown] = useState<string | undefined>();
  const [draft, setDraft] = useState<ExpenseDraft>(emptyDraft);
  const [draftIssue, setDraftIssue] = useState<
    'amount' | 'participants' | undefined
  >();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  );
  const root = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [pinned, setPinned] = useState(true);

  const result = useMemo(() => evaluate(space, locale), [space, locale]);
  const problems = useMemo(() => billProblems(space, locale), [space, locale]);
  const names = useMemo(
    () => new Map(space.people.map((person) => [person.id, person.name])),
    [space.people],
  );
  const currency = space.currency;
  const money = (minor: number) =>
    currency ? formatMoney(minor, currency, locale) : '';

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

  // The actions stay within reach of the thumb, unless with large text or a
  // short screen they would cover a quarter of it: then they follow the page.
  useLayoutEffect(() => {
    const element = footer.current;
    if (!element) return;
    const check = () =>
      setPinned(element.offsetHeight <= window.innerHeight * 0.25);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    window.addEventListener('resize', check);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', check);
    };
  }, []);

  const go = (step: Step, sub?: Sub) =>
    setView((before) => ({ step, sub, seq: before.seq + 1 }));
  /** Same step, new field: focus moves to it as on a step change. */
  const refocus = () =>
    setView((before) => ({ ...before, seq: before.seq + 1 }));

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

  function openExample(id: ExampleId) {
    setExample({ id, space: exampleWorkspace(id) });
    setCopyState('idle');
    setBillIndex(0);
    go('result');
  }

  function closeExample() {
    setExample(null);
    setCopyState('idle');
    setBillIndex(0);
    go('people');
  }

  function toAmounts() {
    setBillIndex(0);
    setBillShown(undefined);
    go(
      'amounts',
      space.mode === 'expenses' && space.expenses.length === 0
        ? 'expense'
        : undefined,
    );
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
    if (billIndex + 1 < space.people.length) {
      setBillIndex(billIndex + 1);
      setBillShown(undefined);
      refocus();
    } else if (result.kind === 'ready') go('result');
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
    const payer = draft.payer || space.people[0]?.id || '';
    const expense: SavedExpense = {
      id: nextId('g'),
      payer,
      amount: parsed.minor,
      participants,
      concept: cleanName(draft.concept),
    };
    update((current) => ({
      ...current,
      expenses: [...current.expenses, expense].slice(0, maxExpenses),
    }));
    setDraft({ ...emptyDraft, payer });
    setDraftIssue(undefined);
    go('amounts');
  }

  const conceptOf = (expense: SavedExpense, index: number) =>
    expense.conceptKey && expense.conceptKey in labels.exampleConcepts
      ? labels.exampleConcepts[
          expense.conceptKey as keyof CuentasLabels['exampleConcepts']
        ]
      : expense.concept || fill(labels.expenseFallback, { number: index + 1 });

  const stepNumber = steps.indexOf(view.step) + 1;
  const canLeavePeople = space.people.length >= 2;
  const ready = result.kind === 'ready' ? result : undefined;
  const live = ready
    ? fill(labels.wizard.live, {
        total: money(ready.total),
        payments: count(labels, ready.settlement.transfers.length),
      })
    : undefined;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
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

  if (view.step === 'people') {
    title = labels.peopleTitle;
    body = (
      <>
        <form className="cc-add" onSubmit={addPerson} noValidate>
          <label className="cc-visually-hidden" htmlFor={`${ids}-name`}>
            {labels.nameLabel}
          </label>
          <input
            id={`${ids}-name`}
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
                  aria-label={fill(labels.removePerson, { name: person.name })}
                  onClick={() =>
                    update((current) => removePerson(current, person.id))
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
      </>
    );
    actions = (
      <button
        type="button"
        className="cc-button cc-button--primary"
        aria-disabled={!canLeavePeople}
        onClick={() => {
          if (canLeavePeople) go('setup');
          else setNameIssue(undefined);
        }}
      >
        {labels.wizard.next}
      </button>
    );
    if (!canLeavePeople && space.people.length > 0) {
      actions = (
        <>
          <p className="cc-note">{labels.peopleHint}</p>
          {actions}
        </>
      );
    }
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
  } else if (view.step === 'amounts' && space.mode === 'bill' && currency) {
    const person = space.people[Math.min(billIndex, space.people.length - 1)];
    const problem = person ? problems.get(person.id) : undefined;
    const shown = person && problem && billShown === person.id;
    title = labels.billTitle;
    backButton = back('setup');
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
              aria-describedby={shown ? `${ids}-put-error` : `${ids}-put-hint`}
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
              }}
              onKeyDown={billEnter}
            />
            <span className="cc-money__code" aria-hidden="true">
              {currency}
            </span>
          </div>
          {shown ? (
            <p className="cc-error" id={`${ids}-put-error`}>
              {amountError(problem, currency, locale, labels)}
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
    title = labels.newExpense;
    backButton = space.expenses.length > 0 ? back('amounts') : back('setup');
    const draftAmount =
      draft.amount.trim() !== ''
        ? parseAmount(draft.amount, currency, locale)
        : undefined;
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
                draftIssue === 'amount' ? `${ids}-amount-error` : undefined
              }
              onChange={(event) => {
                setDraft({ ...draft, amount: event.target.value });
                setDraftIssue(undefined);
              }}
            />
            <span className="cc-money__code" aria-hidden="true">
              {currency}
            </span>
          </div>
          {draftIssue === 'amount' ? (
            <p className="cc-error" id={`${ids}-amount-error`}>
              {draftAmount && !draftAmount.ok
                ? amountError(draftAmount.problem, currency, locale, labels)
                : draftAmount?.ok
                  ? labels.amountErrors.zero
                  : labels.amountErrors.empty}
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
                  checked={(draft.payer || space.people[0]?.id) === person.id}
                  onChange={() => setDraft({ ...draft, payer: person.id })}
                />
                <span>{person.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="cc-field">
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
            <p className="cc-error">{labels.noParticipants}</p>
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
          {labels.saveExpense}
        </button>
      </div>
    );
  } else if (view.step === 'amounts' && currency) {
    title = labels.expensesTitle;
    backButton = back('setup');
    body = (
      <ol className="cc-expenses">
        {space.expenses.map((expense, index) => {
          const concept = conceptOf(expense, index);
          const forAll = expense.participants.length === space.people.length;
          return (
            <li key={expense.id}>
              <div>
                <p className="cc-expenses__concept">
                  {concept}
                  <span className="cc-expenses__amount">
                    {money(expense.amount)}
                  </span>
                </p>
                <p className="cc-note">
                  {fill(labels.expensePaid, {
                    payer: names.get(expense.payer) ?? '',
                    amount: '',
                  }).replace(/\s+$/, '')}{' '}
                  {forAll
                    ? labels.expenseForAll
                    : expense.participants.length === 0
                      ? ''
                      : fill(labels.expenseFor, {
                          names: listNames(
                            expense.participants.map(
                              (id) => names.get(id) ?? '',
                            ),
                            locale,
                          ),
                        })}
                </p>
              </div>
              <button
                type="button"
                className="cc-icon-button"
                aria-label={fill(labels.removeExpense, { concept })}
                onClick={() =>
                  update((current) => ({
                    ...current,
                    expenses: current.expenses.filter(
                      (item) => item.id !== expense.id,
                    ),
                  }))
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
          {live ?? labels.needExpenses}
        </p>
        <div className="cc-actions-row">
          <button
            type="button"
            className="cc-button cc-button--quiet"
            onClick={() => go('amounts', 'expense')}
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
    body = (
      <Payments
        result={ready}
        people={space.people}
        labels={labels}
        locale={locale}
        replay={`${example?.id ?? 'own'}:${view.seq}`}
        summary={copyState === 'failed' ? summary : undefined}
      />
    );
    actions = (
      <>
        <p className="cc-live" role="status">
          {copyState === 'copied'
            ? labels.copied
            : copyState === 'failed'
              ? labels.copyFailed
              : ''}
        </p>
        <div className="cc-actions-row">
          <button
            type="button"
            className="cc-button cc-button--quiet"
            onClick={() => go('result', 'detail')}
          >
            {labels.wizard.details}
          </button>
          <button
            type="button"
            className="cc-button cc-button--primary"
            onClick={() => void copy(summary)}
          >
            {labels.copy}
          </button>
        </div>
      </>
    );
  } else {
    // A step that lost its data (for example, a person was removed).
    title = labels.peopleTitle;
    body = (
      <p className="cc-note">
        {result.kind === 'need-currency'
          ? labels.needCurrency
          : labels.needPeople}
      </p>
    );
    actions = (
      <button
        type="button"
        className="cc-button cc-button--primary"
        onClick={() => go(result.kind === 'need-currency' ? 'setup' : 'people')}
      >
        {labels.wizard.back}
      </button>
    );
  }

  return (
    <div ref={root} className="cc-app" lang={locale}>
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
        data-step={view.step}
      >
        <header className="cc-wizard__head">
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
          <h2 id={`${ids}-title`} tabIndex={-1} data-step-title>
            {title}
          </h2>
        </header>
        <div
          key={`${view.step}-${view.sub ?? ''}-${view.step === 'amounts' ? billIndex : ''}`}
          className={`cc-wizard__body${reducedMotion() ? '' : ' cc-enter'}`}
        >
          {body}
        </div>
        <footer
          ref={footer}
          className={`cc-wizard__actions${pinned ? ' is-pinned' : ''}`}
        >
          {actions}
        </footer>
      </section>
    </div>
  );
}

interface PaymentsProps {
  readonly result: Ready;
  readonly people: readonly Person[];
  readonly labels: CuentasLabels;
  readonly locale: Locale;
  readonly replay: string;
  readonly summary: string | undefined;
}

function Payments({
  result,
  people,
  labels,
  locale,
  replay,
  summary,
}: PaymentsProps) {
  const money = (minor: number) => formatMoney(minor, result.currency, locale);
  const name = new Map(people.map((person) => [person.id, person.name]));
  const transfers = result.settlement.transfers;
  const square = people.filter(
    (person) => (result.balances.get(person.id) ?? 0) === 0,
  );
  return (
    <div className="cc-payments">
      <p className="cc-total">
        <span className="cc-total__value">{money(result.total)}</span>
        {result.perPerson !== undefined ? (
          <span className="cc-note">
            {fill(labels.perPerson, { amount: money(result.perPerson) })}
          </span>
        ) : null}
      </p>
      <PaymentsMap
        people={people}
        raw={result.raw}
        minimal={transfers}
        replay={replay}
      />
      <div className="cc-payments__list">
        {transfers.length === 0 ? (
          <p>{labels.allSquare}</p>
        ) : (
          <ol className="cc-transfers">
            {transfers.map((transfer) => (
              <li key={`${transfer.from}>${transfer.to}`}>
                {fill(labels.payment, {
                  from: name.get(transfer.from) ?? '',
                  to: name.get(transfer.to) ?? '',
                  amount: money(transfer.amount),
                })}
              </li>
            ))}
          </ol>
        )}
        {result.raw.length > transfers.length ? (
          <p className="cc-note">
            {fill(labels.fewer, {
              raw: count(labels, result.raw.length),
              min: transfers.length,
            })}
          </p>
        ) : null}
        {square.length > 0 && transfers.length > 0 ? (
          <p className="cc-note">
            {fill(labels.alreadySquare, {
              names: listNames(
                square.map((person) => person.name),
                locale,
              ),
            })}
          </p>
        ) : null}
      </div>
      {summary !== undefined ? (
        <textarea
          className="cc-summary"
          readOnly
          value={summary}
          aria-label={labels.summaryLabel}
          rows={6}
        />
      ) : null}
    </div>
  );
}

interface DetailProps {
  readonly result: Ready;
  readonly people: readonly Person[];
  readonly labels: CuentasLabels;
  readonly locale: Locale;
}

function Detail({ result, people, labels, locale }: DetailProps) {
  const money = (minor: number) => formatMoney(minor, result.currency, locale);
  const name = new Map(people.map((person) => [person.id, person.name]));
  const largest = Math.max(1, ...[...result.balances.values()].map(Math.abs));
  const shareTotal = [...result.shares.values()].reduce(
    (sum, value) => sum + value,
    0,
  );
  const unit =
    decimalsOf(result.currency) === 2 ? labels.units.cents : labels.units.whole;
  return (
    <div className="cc-detail">
      <p className="cc-note">
        {labels.total}: {money(result.total)} ·{' '}
        {fill(labels.splitCheck, { amount: money(shareTotal) })}
      </p>
      <ul className="cc-balances">
        {people.map((person) => {
          const value = result.balances.get(person.id) ?? 0;
          const size = Math.abs(value) / largest;
          return (
            <li
              key={person.id}
              data-side={value > 0 ? 'gets' : value < 0 ? 'owes' : 'even'}
            >
              <span className="cc-balances__name">{person.name}</span>
              <span className="cc-balances__text">
                {value > 0
                  ? fill(labels.getsBack, { amount: money(value) })
                  : value < 0
                    ? fill(labels.owes, { amount: money(-value) })
                    : labels.square}
              </span>
              <span className="cc-balances__why">
                {fill(labels.breakdownLine, {
                  put: money(result.put.get(person.id) ?? 0),
                  share: money(result.shares.get(person.id) ?? 0),
                })}
              </span>
              <span className="cc-bar" aria-hidden="true">
                <span style={{ transform: `scaleX(${size.toFixed(4)})` }} />
              </span>
            </li>
          );
        })}
      </ul>
      {result.rounding.length > 0 ? (
        <p className="cc-note">
          {fill(
            result.rounding.length === 1
              ? labels.rounding.one
              : labels.rounding.other,
            {
              names: listNames(
                result.rounding.map((id) => name.get(id) ?? ''),
                locale,
              ),
              unit,
            },
          )}
        </p>
      ) : null}
    </div>
  );
}
