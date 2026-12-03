import type { Decision, Result, Score } from './domain/decision';
import type { SopesaLabels } from './i18n/es';

export const fill = (
  template: string,
  values: Record<string, string | number>,
) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );

export function scoreFormatter(locale: string) {
  const formats = [0, 1].map(
    (digits) =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: false,
      }),
  );
  return (score: Pick<Score, 'display' | 'decimals'>) =>
    (formats[score.decimals] ?? formats[0])!.format(score.display);
}

/** Plain text for WhatsApp and the clipboard (spec: «Salidas»). */
export function summaryText(
  decision: Decision,
  result: Result,
  labels: SopesaLabels['summary'],
  formatScore: (score: Score) => string,
): string {
  const name = (id: string | null) =>
    [...decision.options, ...decision.criteria].find((item) => item.id === id)
      ?.name ?? '';
  const blocks: string[] = [];
  if (decision.question.trim()) blocks.push(decision.question.trim());
  blocks.push(
    result.scores
      .map(
        (score) =>
          `${score.rank}. ${name(score.optionId)} — ${formatScore(score)}`,
      )
      .join('\n'),
  );
  const closing: string[] = [];
  if (result.tie) closing.push(labels.tie);
  else {
    closing.push(
      fill(labels.favorAgainst, {
        favor: name(result.favor),
        against: result.against ? name(result.against) : labels.nothing,
      }),
    );
    const level = result.firmness?.level ?? 'firm';
    closing.push(labels[level === 'tight' ? 'tight' : level]);
  }
  blocks.push(closing.join('\n'));
  blocks.push(labels.madeWith);
  return blocks.join('\n\n');
}
