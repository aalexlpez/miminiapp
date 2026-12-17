/**
 * What fits on the table (D-T5, fixed on 2026-12-16 after the prototype):
 * 20 files, 200 pages and 50 MB in total. 1 MB = 1 000 000 bytes.
 */
export const LIMITS = { files: 20, pages: 200, bytes: 50_000_000 } as const;

export type Limit = keyof typeof LIMITS;

export interface Load {
  readonly files: number;
  readonly pages: number;
  readonly bytes: number;
}

export const emptyLoad: Load = { files: 0, pages: 0, bytes: 0 };

/** The first limit that `extra` would break on top of `current`, if any. */
export function exceeded(current: Load, extra: Load): Limit | null {
  if (current.files + extra.files > LIMITS.files) return 'files';
  if (current.bytes + extra.bytes > LIMITS.bytes) return 'bytes';
  if (current.pages + extra.pages > LIMITS.pages) return 'pages';
  return null;
}

export function addLoad(a: Load, b: Load): Load {
  return {
    files: a.files + b.files,
    pages: a.pages + b.pages,
    bytes: a.bytes + b.bytes,
  };
}
