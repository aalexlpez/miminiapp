/** Fills `{key}` slots of a label. */
export function fill(
  text: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return text.replace(/\{(\w+)\}/g, (slot, key: string) =>
    key in values ? String(values[key]) : slot,
  );
}

/** Six source colours, then they repeat (ficha: violet, lime, coral…). */
export const SOURCE_COLOURS = 6;
