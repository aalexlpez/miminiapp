/**
 * Output names (ficha, «Nombres de archivo»). Templates come from the
 * dictionary of each language; `{name}` is the first file's name.
 */
import { baseName } from './kinds';

/**
 * Longest `{name}` kept, in UTF-8 bytes: with the longest suffix of the
 * dictionaries the whole output name stays under the 255 bytes that file
 * systems and ZIP readers accept.
 */
export const NAME_BYTES = 150;

/* eslint-disable no-control-regex -- control characters are what it removes */
const unsafe =
  /[\\/:*?"<>|\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g;
/* eslint-enable no-control-regex */

/**
 * Characters no file system accepts, control characters and the invisible
 * marks that reorder text (they can disguise an extension) removed; long
 * names cut without splitting a character.
 */
export function safeName(name: string, fallback = 'pdf'): string {
  const clean = baseName(name).replace(unsafe, '').trim().replace(/^\.+/, '');
  const encoder = new TextEncoder();
  let cut = '';
  let bytes = 0;
  for (const character of clean) {
    bytes += encoder.encode(character).length;
    if (bytes > NAME_BYTES) break;
    cut += character;
  }
  return cut.trim() || fallback;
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
