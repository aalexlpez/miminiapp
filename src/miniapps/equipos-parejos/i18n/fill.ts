/** Puts values into a phrase: `fill('{count} teams', { count: 2 })`. */
export const fill = (
  phrase: string,
  values: Readonly<Record<string, string | number>>,
) =>
  phrase.replace(/\{(\w+)\}/g, (whole, key: string) =>
    String(values[key] ?? whole),
  );

export const plural = (
  phrases: { readonly one: string; readonly other: string },
  count: number,
) => fill(count === 1 ? phrases.one : phrases.other, { count });
