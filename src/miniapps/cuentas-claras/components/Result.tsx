/**
 * The last step: the fewest payments still to make, the ones already made and
 * the detail that explains every amount (ficha, «Reparto y pagos» 2 to 6).
 */
import type { ReactNode } from 'react';
import type { Evaluation, Person } from '../domain/accounts';
import { decimalsOf, formatMoney, type AmountLocale } from '../domain/money';
import type { Transfer } from '../domain/split';
import type { CuentasLabels } from '../i18n/es';
import { fill, listNames } from '../summary';
import { PaymentsMap } from './PaymentsMap';

export type Ready = Extract<Evaluation, { kind: 'ready' }>;

export function paymentCount(labels: CuentasLabels, value: number): string {
  return value === 1
    ? labels.paymentCount.one
    : fill(labels.paymentCount.other, { count: value });
}

function describe(
  template: string,
  transfer: Transfer,
  name: ReadonlyMap<string, string>,
  money: (minor: number) => string,
): string {
  return fill(template, {
    from: name.get(transfer.from) ?? '',
    to: name.get(transfer.to) ?? '',
    amount: money(transfer.amount),
  });
}

interface PaymentsProps {
  readonly result: Ready;
  readonly people: readonly Person[];
  readonly labels: CuentasLabels;
  readonly locale: AmountLocale;
  readonly replay: string;
  /** Shown to select by hand when copying failed. */
  readonly summary: string | undefined;
  readonly onMark: (transfer: Transfer) => void;
  readonly onUnmark: (index: number) => void;
  /** «Ver detalle», next to the total so the actions keep their room. */
  readonly detail: ReactNode;
}

export function Payments({
  result,
  people,
  labels,
  locale,
  replay,
  summary,
  onMark,
  onUnmark,
  detail,
}: PaymentsProps) {
  const money = (minor: number) => formatMoney(minor, result.currency, locale);
  const name = new Map(people.map((person) => [person.id, person.name]));
  const pending = result.pending.transfers;
  const before = result.settlement.transfers;
  const square = people.filter(
    (person) => (result.balances.get(person.id) ?? 0) === 0,
  );
  return (
    <div className="cc-payments">
      <div className="cc-total">
        <p className="cc-total__value">{money(result.total)}</p>
        {detail}
        {result.perPerson !== undefined ? (
          <p className="cc-note">
            {fill(labels.perPerson, { amount: money(result.perPerson) })}
          </p>
        ) : null}
        {result.tip !== undefined ? (
          <p className="cc-note">
            {fill(labels.summary.tip, { amount: money(result.tip.tip) })}
          </p>
        ) : null}
      </div>
      {/* Without payments left there are no arrows to draw. */}
      {pending.length > 0 ? (
        <PaymentsMap
          people={people}
          raw={result.raw}
          minimal={pending}
          replay={replay}
        />
      ) : null}
      <div className="cc-payments__list">
        {result.done ? (
          <p className="cc-done">{labels.paid.done}</p>
        ) : pending.length === 0 ? (
          <p>{labels.allSquare}</p>
        ) : (
          <ol className="cc-transfers">
            {pending.map((transfer) => {
              const text = describe(labels.payment, transfer, name, money);
              return (
                <li key={`${transfer.from}>${transfer.to}`}>
                  <span>{text}</span>
                  <button
                    type="button"
                    className="cc-mark"
                    data-mark
                    aria-label={fill(labels.paid.markLabel, { payment: text })}
                    title={labels.paid.mark}
                    onClick={() => onMark(transfer)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        {result.raw.length > before.length && result.recorded.length === 0 ? (
          <p className="cc-note">
            {fill(labels.fewer[before.length === 1 ? 'one' : 'other'], {
              raw: paymentCount(labels, result.raw.length),
              min: before.length,
            })}
          </p>
        ) : null}
        {square.length > 0 && before.length > 0 ? (
          <p className="cc-note">
            {fill(labels.alreadySquare[square.length === 1 ? 'one' : 'other'], {
              names: listNames(
                square.map((person) => person.name),
                locale,
              ),
            })}
          </p>
        ) : null}
        {result.recorded.length > 0 ? (
          <div className="cc-paid">
            <h3>{labels.paid.title}</h3>
            <ul>
              {result.recorded.map((transfer, index) => {
                const text = describe(labels.paid.line, transfer, name, money);
                return (
                  <li key={`${index}-${transfer.from}>${transfer.to}`}>
                    <span>{text}</span>
                    <button
                      type="button"
                      className="cc-mark is-paid"
                      data-unmark
                      aria-label={fill(labels.paid.unmarkLabel, {
                        payment: text,
                      })}
                      title={labels.paid.unmark}
                      onClick={() => onUnmark(index)}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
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
  readonly locale: AmountLocale;
  /** Concept of each counted expense, by id, for the rounding notes. */
  readonly concepts: ReadonlyMap<string, string>;
}

export function Detail({
  result,
  people,
  labels,
  locale,
  concepts,
}: DetailProps) {
  const money = (minor: number) => formatMoney(minor, result.currency, locale);
  const name = new Map(people.map((person) => [person.id, person.name]));
  const names = (ids: readonly string[]) =>
    listNames(
      ids.map((id) => name.get(id) ?? ''),
      locale,
    );
  const largest = Math.max(1, ...[...result.remaining.values()].map(Math.abs));
  const shareTotal = [...result.shares.values()].reduce(
    (sum, value) => sum + value,
    0,
  );
  const unit =
    decimalsOf(result.currency) === 2 ? labels.units.cents : labels.units.whole;
  const plural = (
    templates: { readonly one: string; readonly other: string },
    ids: readonly string[],
    extra: Readonly<Record<string, string>> = {},
  ) =>
    fill(ids.length === 1 ? templates.one : templates.other, {
      names: names(ids),
      unit,
      ...extra,
    });
  return (
    <div className="cc-detail">
      <p className="cc-note">
        {labels.total}: {money(result.total)} ·{' '}
        {fill(labels.splitCheck, { amount: money(shareTotal) })}
      </p>
      <ul className="cc-balances">
        {people.map((person) => {
          const value = result.remaining.get(person.id) ?? 0;
          const size = Math.abs(value) / largest;
          const sent = result.sent.get(person.id) ?? 0;
          const received = result.received.get(person.id) ?? 0;
          const tipPart = result.tip?.parts.get(person.id);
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
                {tipPart !== undefined && tipPart > 0
                  ? ` · ${fill(labels.tip.part, { amount: money(tipPart) })}`
                  : null}
                {sent > 0 || received > 0
                  ? ` · ${fill(labels.paid.detail, {
                      sent: money(sent),
                      received: money(received),
                    })}`
                  : null}
              </span>
              <span className="cc-bar" aria-hidden="true">
                <span style={{ transform: `scaleX(${size.toFixed(4)})` }} />
              </span>
            </li>
          );
        })}
      </ul>
      {result.rounding.length > 0 ? (
        <p className="cc-note">{plural(labels.rounding, result.rounding)}</p>
      ) : null}
      {result.tip !== undefined && result.tip.extra.length > 0 ? (
        <p className="cc-note">
          {plural(labels.tip.rounding, result.tip.extra)}
        </p>
      ) : null}
      {[...result.expenseRounding].map(([id, extra]) => (
        <p className="cc-note" key={id}>
          {plural(labels.expenseRounding, extra, {
            concept: concepts.get(id) ?? '',
          })}
        </p>
      ))}
    </div>
  );
}
