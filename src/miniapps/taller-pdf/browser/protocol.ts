import type { SheetOptions } from '../domain/sheet';
import type { TablePage } from '../domain/table';

export type SourceKind = 'pdf' | 'jpg' | 'png';

export interface WriterSource {
  readonly id: string;
  readonly kind: SourceKind;
  readonly bytes: Uint8Array;
  /** Pixel size for photos, already upright. */
  readonly width?: number;
  readonly height?: number;
}

export type WriterRequest =
  | {
      readonly type: 'build';
      readonly job: number;
      readonly sources: readonly WriterSource[];
      readonly pages: readonly TablePage[];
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
