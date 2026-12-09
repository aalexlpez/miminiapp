/**
 * Cuentas claras · All Square (ficha v02). People and currency first, then one
 * bill or several expenses; the fewest payments update as amounts are typed.
 * Prototype of CC-01/I1: everything stays in memory.
 */
import {
  useId,
  useMemo,
  useRef,
  useState,
  type SubmitEvent,
  type KeyboardEvent,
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

  const [name, setName] = useState('');
  const [nameIssue, setNameIssue] = useState<NameProblem | undefined>();
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [draft, setDraft] = useState<ExpenseDraft>(emptyDraft);
  const [draftIssue, setDraftIssue] = useState<
    'amount' | 'participants' | undefined
  >();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  );
  const nameInput = useRef<HTMLInputElement>(null);
  const amountInputs = useRef(new Map<string, HTMLInputElement>());

  const result = useMemo(() => evaluate(space, locale), [space, locale]);
  const problems = useMemo(() => billProblems(space, locale), [space, locale]);
  const names = useMemo(
    () => new Map(space.people.map((person) => [person.id, person.name])),
    [space.people],
  );
  const currency = space.currency;
  const money = (minor: number) =>
    currency ? formatMoney(minor, currency, locale) : '';

  function addPerson(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = cleanName(name);
    const issue = nameProblem(space.people, clean);
    setNameIssue(issue);
    if (issue) return;
    const person: Person = { id: nextId('p'), name: clean };
    update((current) => ({ ...current, people: [...current.people, person] }));
    setName('');
    nameInput.current?.focus();
  }

  function openExample(id: ExampleId) {
    setExample({ id, space: exampleWorkspace(id) });
    setTouched(new Set());
    setDraft(emptyDraft);
    setCopyState('idle');
  }

  function closeExample() {
    setExample(null);
    setTouched(new Set());
    setDraft(emptyDraft);
    setCopyState('idle');
  }

  function nextAmount(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const next = space.people[index + 1];
    if (next) amountInputs.current.get(next.id)?.focus();
    else event.currentTarget.blur();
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
  }

  const draftAmount =
    currency && draft.amount.trim() !== ''
      ? parseAmount(draft.amount, currency, locale)
      : undefined;
  const conceptOf = (expense: SavedExpense, index: number) =>
    expense.conceptKey && expense.conceptKey in labels.exampleConcepts
      ? labels.exampleConcepts[
          expense.conceptKey as keyof CuentasLabels['exampleConcepts']
        ]
      : expense.concept || fill(labels.expenseFallback, { number: index + 1 });

  return (
    <div className="cc-app" lang={locale}>
      <div className="cc-input">
        {example ? (
          <div className="cc-example" role="status">
            <p>{labels.exampleBanner}</p>
            <div className="cc-row">
              <div
                className="cc-segmented"
                role="group"
                aria-label={labels.exampleSwitchLabel}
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
                className="cc-button cc-button--quiet"
                onClick={closeExample}
              >
                {labels.exampleBack}
              </button>
            </div>
          </div>
        ) : null}

        <section className="cc-card" aria-labelledby={`${ids}-people`}>
          <div className="cc-card__head">
            <h2 id={`${ids}-people`}>{labels.peopleTitle}</h2>
            {example ? null : (
              <button
                type="button"
                className="cc-button cc-button--quiet"
                onClick={() => openExample('cena')}
              >
                {labels.example}
              </button>
            )}
          </div>
          <form className="cc-add" onSubmit={addPerson} noValidate>
            <label className="cc-visually-hidden" htmlFor={`${ids}-name`}>
              {labels.nameLabel}
            </label>
            <input
              ref={nameInput}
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
            <button type="submit" className="cc-button">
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
                    aria-label={fill(labels.removePerson, {
                      name: person.name,
                    })}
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
          ) : null}
          {space.people.length < 2 ? (
            <p className="cc-note">{labels.peopleHint}</p>
          ) : null}

          <div className="cc-settings">
            <div className="cc-field">
              <label htmlFor={`${ids}-currency`}>{labels.currencyLabel}</label>
              <select
                id={`${ids}-currency`}
                value={currency ?? ''}
                disabled={currency !== null && hasAmounts(space)}
                onChange={(event) => {
                  const value = event.target.value;
                  if (isCurrency(value))
                    update((current) => ({ ...current, currency: value }));
                }}
              >
                <option value="" disabled>
                  {labels.currencyPlaceholder}
                </option>
                {currencies.map((code) => (
                  <option key={code} value={code}>
                    {code} · {labels.currencyNames[code]}
                  </option>
                ))}
              </select>
              {currency === null ? (
                <p className="cc-note">{labels.currencyHint}</p>
              ) : null}
            </div>
            <fieldset className="cc-field">
              <legend>{labels.modeLabel}</legend>
              <div className="cc-segmented">
                {(['bill', 'expenses'] as const satisfies readonly Mode[]).map(
                  (mode) => (
                    <label key={mode}>
                      <input
                        type="radio"
                        name={`${ids}-mode`}
                        value={mode}
                        checked={space.mode === mode}
                        onChange={() =>
                          update((current) => ({ ...current, mode }))
                        }
                      />
                      <span>{labels.modes[mode]}</span>
                    </label>
                  ),
                )}
              </div>
              <p className="cc-note">{labels.modeHints[space.mode]}</p>
            </fieldset>
          </div>
        </section>

        {space.people.length > 0 && currency ? (
          space.mode === 'bill' ? (
            <section className="cc-card" aria-labelledby={`${ids}-bill`}>
              <h2 id={`${ids}-bill`}>{labels.billTitle}</h2>
              <p className="cc-note">{labels.sumHint}</p>
              <ol className="cc-amounts">
                {space.people.map((person, index) => {
                  const problem = problems.get(person.id);
                  const shown = problem && touched.has(person.id);
                  const field = `${ids}-put-${index}`;
                  return (
                    <li key={person.id}>
                      <label htmlFor={field}>
                        <span className="cc-visually-hidden">
                          {fill(labels.billAmountLabel, { name: person.name })}
                        </span>
                        <span aria-hidden="true">{person.name}</span>
                      </label>
                      <div className="cc-money">
                        <input
                          ref={(element) => {
                            if (element)
                              amountInputs.current.set(person.id, element);
                            else amountInputs.current.delete(person.id);
                          }}
                          id={field}
                          inputMode="decimal"
                          autoComplete="off"
                          enterKeyHint={
                            index + 1 < space.people.length ? 'next' : 'done'
                          }
                          placeholder="0"
                          value={space.bill[person.id] ?? ''}
                          aria-invalid={shown ? true : undefined}
                          aria-describedby={
                            shown ? `${field}-error` : undefined
                          }
                          onChange={(event) => {
                            const value = event.target.value;
                            update((current) => ({
                              ...current,
                              bill: { ...current.bill, [person.id]: value },
                            }));
                          }}
                          onBlur={() =>
                            setTouched((before) =>
                              new Set(before).add(person.id),
                            )
                          }
                          onKeyDown={(event) => nextAmount(event, index)}
                        />
                        <span className="cc-money__code" aria-hidden="true">
                          {currency}
                        </span>
                      </div>
                      {shown ? (
                        <p className="cc-error" id={`${field}-error`}>
                          {amountError(problem, currency, locale, labels)}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : (
            <section className="cc-card" aria-labelledby={`${ids}-expenses`}>
              <h2 id={`${ids}-expenses`}>{labels.expensesTitle}</h2>
              {space.expenses.length === 0 ? (
                <p className="cc-note">{labels.noExpenses}</p>
              ) : (
                <ol className="cc-expenses">
                  {space.expenses.map((expense, index) => {
                    const concept = conceptOf(expense, index);
                    const forAll =
                      expense.participants.length === space.people.length;
                    return (
                      <li key={expense.id}>
                        <div>
                          <p className="cc-expenses__concept">{concept}</p>
                          <p className="cc-note">
                            {fill(labels.expensePaid, {
                              payer: names.get(expense.payer) ?? '',
                              amount: money(expense.amount),
                            })}{' '}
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
              )}
              {space.people.length >= 2 ? (
                <form
                  className="cc-expense-form"
                  onSubmit={saveExpense}
                  noValidate
                >
                  <h3>{labels.newExpense}</h3>
                  <div className="cc-expense-form__row">
                    <div className="cc-field">
                      <label htmlFor={`${ids}-amount`}>
                        {labels.expenseAmountLabel}
                      </label>
                      <div className="cc-money">
                        <input
                          id={`${ids}-amount`}
                          inputMode="decimal"
                          autoComplete="off"
                          value={draft.amount}
                          aria-invalid={
                            draftIssue === 'amount' ? true : undefined
                          }
                          aria-describedby={
                            draftIssue === 'amount'
                              ? `${ids}-amount-error`
                              : undefined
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
                    </div>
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
                  </div>
                  {draftIssue === 'amount' ? (
                    <p className="cc-error" id={`${ids}-amount-error`}>
                      {draftAmount && !draftAmount.ok
                        ? amountError(
                            draftAmount.problem,
                            currency,
                            locale,
                            labels,
                          )
                        : draftAmount?.ok
                          ? labels.amountErrors.zero
                          : labels.amountErrors.empty}
                    </p>
                  ) : null}
                  <fieldset className="cc-field">
                    <legend>{labels.payerLabel}</legend>
                    <div className="cc-pick">
                      {space.people.map((person) => (
                        <label key={person.id}>
                          <input
                            type="radio"
                            name={`${ids}-payer`}
                            checked={
                              (draft.payer || space.people[0]?.id) === person.id
                            }
                            onChange={() =>
                              setDraft({ ...draft, payer: person.id })
                            }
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
                  <button type="submit" className="cc-button">
                    {labels.saveExpense}
                  </button>
                </form>
              ) : null}
            </section>
          )
        ) : null}
      </div>

      <section className="cc-card cc-result" aria-labelledby={`${ids}-result`}>
        <h2 id={`${ids}-result`}>{labels.resultTitle}</h2>
        {result.kind === 'ready' ? (
          <Result
            result={result}
            people={space.people}
            labels={labels}
            locale={locale}
            replay={`${example?.id ?? 'own'}:${space.mode}`}
            copyState={copyState}
            onCopy={async (text) => {
              try {
                await navigator.clipboard.writeText(text);
                setCopyState('copied');
              } catch {
                setCopyState('failed');
              }
            }}
          />
        ) : (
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
        )}
      </section>
    </div>
  );
}

interface ResultProps {
  readonly result: Ready;
  readonly people: readonly Person[];
  readonly labels: CuentasLabels;
  readonly locale: Locale;
  readonly replay: string;
  readonly copyState: 'idle' | 'copied' | 'failed';
  readonly onCopy: (text: string) => void;
}

function count(labels: CuentasLabels, value: number) {
  return value === 1
    ? labels.paymentCount.one
    : fill(labels.paymentCount.other, { count: value });
}

function Result({
  result,
  people,
  labels,
  locale,
  replay,
  copyState,
  onCopy,
}: ResultProps) {
  const money = (minor: number) => formatMoney(minor, result.currency, locale);
  const name = new Map(people.map((person) => [person.id, person.name]));
  const transfers = result.settlement.transfers;
  const largest = Math.max(1, ...[...result.balances.values()].map(Math.abs));
  const square = people.filter(
    (person) => (result.balances.get(person.id) ?? 0) === 0,
  );
  const summary = summaryText(result, people, labels, locale);
  const shareTotal = [...result.shares.values()].reduce(
    (sum, value) => sum + value,
    0,
  );
  const unit =
    decimalsOf(result.currency) === 2 ? labels.units.cents : labels.units.whole;
  return (
    <>
      <div className="cc-total">
        <p>
          <span className="cc-total__label">{labels.total}</span>
          <span className="cc-total__value">{money(result.total)}</span>
        </p>
        <p className="cc-note">
          {result.perPerson !== undefined
            ? `${fill(labels.perPerson, { amount: money(result.perPerson) })} · `
            : ''}
          {fill(labels.splitCheck, { amount: money(shareTotal) })}
        </p>
      </div>

      <div className="cc-payments">
        <PaymentsMap
          people={people}
          raw={result.raw}
          minimal={transfers}
          replay={replay}
        />
        <div>
          <h3>{labels.paymentsTitle}</h3>
          {transfers.length === 0 ? (
            <p>{labels.allSquare}</p>
          ) : (
            <>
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
              {result.raw.length > transfers.length ? (
                <p className="cc-note">
                  {fill(labels.fewer, {
                    raw: count(labels, result.raw.length),
                    min: transfers.length,
                  })}
                </p>
              ) : null}
              {square.length > 0 ? (
                <p className="cc-note">
                  {fill(labels.alreadySquare, {
                    names: listNames(
                      square.map((person) => person.name),
                      locale,
                    ),
                  })}
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div>
        <h3>{labels.balancesTitle}</h3>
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
                <span className="cc-bar" aria-hidden="true">
                  <span style={{ transform: `scaleX(${size.toFixed(4)})` }} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <details className="cc-breakdown">
        <summary>{labels.breakdownTitle}</summary>
        <ul>
          {people.map((person) => (
            <li key={person.id}>
              <span className="cc-balances__name">{person.name}</span>{' '}
              {fill(labels.breakdownLine, {
                put: money(result.put.get(person.id) ?? 0),
                share: money(result.shares.get(person.id) ?? 0),
              })}
            </li>
          ))}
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
      </details>

      <div className="cc-actions">
        <button
          type="button"
          className="cc-button"
          onClick={() => onCopy(summary)}
        >
          {labels.copy}
        </button>
        <p className="cc-note" role="status">
          {copyState === 'copied'
            ? labels.copied
            : copyState === 'failed'
              ? labels.copyFailed
              : ''}
        </p>
        {copyState === 'failed' ? (
          <textarea
            className="cc-summary"
            readOnly
            value={summary}
            aria-label={labels.summaryLabel}
            rows={8}
          />
        ) : null}
      </div>
    </>
  );
}
