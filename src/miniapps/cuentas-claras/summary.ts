/** The plain-text summary for the group chat (ficha v02, «Demostración»). */
import type { Evaluation, Person } from './domain/accounts';
import { formatMoney, type AmountLocale } from './domain/money';
import type { CuentasLabels } from './i18n/es';

export function fill(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export function listNames(
  names: readonly string[],
  locale: AmountLocale,
): string {
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(names);
}

type Ready = Extract<Evaluation, { kind: 'ready' }>;

export function summaryText(
  result: Ready,
  people: readonly Person[],
  labels: CuentasLabels,
  locale: AmountLocale,
): string {
  const money = (minor: number) => formatMoney(minor, result.currency, locale);
  const name = new Map(people.map((person) => [person.id, person.name]));
  const lines = [labels.summary.title];
  let total = fill(labels.summary.total, { amount: money(result.total) });
  if (result.perPerson !== undefined) {
    total += fill(labels.summary.perPerson, {
      amount: money(result.perPerson),
    });
  }
  lines.push(total, '');
  const transfers = result.settlement.transfers;
  if (transfers.length === 0) {
    lines.push(labels.summary.allSquare);
    return lines.join('\n');
  }
  lines.push(labels.summary.payments);
  for (const transfer of transfers) {
    lines.push(
      `- ${fill(labels.payment, {
        from: name.get(transfer.from) ?? '',
        to: name.get(transfer.to) ?? '',
        amount: money(transfer.amount),
      })}`,
    );
  }
  const square = people
    .filter((person) => (result.balances.get(person.id) ?? 0) === 0)
    .map((person) => person.name);
  if (square.length > 0) {
    lines.push(
      '',
      fill(labels.summary.square, { names: listNames(square, locale) }),
    );
  }
  return lines.join('\n');
}
