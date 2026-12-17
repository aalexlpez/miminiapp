/**
 * Output names (ficha, «Nombres de archivo»). Templates come from the
 * dictionary of each language; `{name}` is the first file's name.
 */
import { baseName } from './kinds';

/** Characters no file system accepts, and control characters, removed. */
export function safeName(name: string, fallback = 'pdf'): string {
  // eslint-disable-next-line no-control-regex
  const clean = baseName(name).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '');
  return clean.trim().replace(/^\.+/, '') || fallback;
}

export function fillName(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) =>
    key in values ? String(values[key]) : all,
  );
}

/** `{kk}`: at least two digits, more when there are 100 parts or more. */
export function counter(k: number, total: number): string {
  return String(k).padStart(Math.max(2, String(total).length), '0');
}
