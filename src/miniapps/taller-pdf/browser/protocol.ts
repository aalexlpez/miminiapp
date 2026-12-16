import type { SheetOptions } from '../domain/sheet';
import type { TablePage } from '../domain/table';

export type WriterKind = 'pdf' | 'jpg' | 'png';

/** A source as the writer sees it: the file itself, never a copy of its bytes. */
export interface WriterSource {
  readonly id: string;
  readonly kind: WriterKind;
  readonly file: Blob;
}

export type WriterRequest =
  | {
      readonly type: 'build';
      readonly job: number;
      readonly sources: readonly WriterSource[];
      readonly pages: readonly TablePage[];
      readonly sheet: SheetOptions;
    }
  | {
      readonly type: 'split';
      readonly job: number;
      readonly sources: readonly WriterSource[];
      readonly groups: readonly (readonly TablePage[])[];
      readonly sheet: SheetOptions;
    }
  | { readonly type: 'example'; readonly job: number };

export type WriterResponse =
  | { readonly job: number; readonly ok: true; readonly files: Uint8Array[] }
  | {
      readonly job: number;
      readonly ok: false;
      readonly problem: 'protected' | 'damaged' | 'unknown';
    };
