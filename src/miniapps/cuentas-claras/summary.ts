/** The plain-text summary for the group chat (ficha, «Demostración»). */
import type { Evaluation, Person } from './domain/accounts';
import { formatMoney, type AmountLocale } from './domain/money';
import type { Transfer } from './domain/split';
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
  const line = (template: string, transfer: Transfer) =>
    `- ${fill(template, {
      from: name.get(transfer.from) ?? '',
      to: name.get(transfer.to) ?? '',
      amount: money(transfer.amount),
    })}`;
  const lines = [labels.summary.title];
  let total = fill(labels.summary.total, { amount: money(result.total) });
  if (result.perPerson !== undefined) {
    total += fill(labels.summary.perPerson, {
      amount: money(result.perPerson),
    });
  }
  lines.push(total);
  if (result.tip !== undefined) {
    lines.push(fill(labels.summary.tip, { amount: money(result.tip.tip) }));
  }
  lines.push('');
  const pending = result.pending.transfers;
  if (pending.length === 0 && result.recorded.length === 0) {
    lines.push(labels.summary.allSquare);
    return lines.join('\n');
  }
  if (pending.length > 0) {
    lines.push(labels.summary.payments);
    for (const transfer of pending) lines.push(line(labels.payment, transfer));
  }
  if (result.recorded.length > 0) {
    if (pending.length > 0) lines.push('');
    lines.push(labels.summary.paid);
    for (const transfer of result.recorded) {
      lines.push(line(labels.paid.line, transfer));
    }
  }
  if (result.done) lines.push('', labels.summary.done);
  const square = people
    .filter((person) => (result.balances.get(person.id) ?? 0) === 0)
    .map((person) => person.name);
  if (square.length > 0) {
    lines.push(
      '',
      fill(labels.summary.square[square.length === 1 ? 'one' : 'other'], {
        names: listNames(square, locale),
      }),
    );
  }
  return lines.join('\n');
}
