import { describe, expect, it } from 'vitest';
import {
  HISTORY_LIMIT,
  record,
  redo,
  startHistory,
  undo,
} from '../domain/history';
import { baseName, detectKind } from '../domain/kinds';
import { addLoad, emptyLoad, exceeded, LIMITS } from '../domain/limits';

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(
    values.flatMap((value) =>
      typeof value === 'string'
        ? [...value].map((char) => char.charCodeAt(0))
        : [value],
    ),
  );

describe('history', () => {
  it('undoes and redoes steps in order', () => {
    let history = startHistory('a');
    history = record(history, 'b');
    history = record(history, 'c');
    history = undo(history);
    expect(history.present).toBe('b');
    history = undo(history);
    expect(history.present).toBe('a');
    expect(undo(history)).toBe(history);
    history = redo(history);
    expect(history.present).toBe('b');
  });

  it('drops the redo steps after a new change', () => {
    let history = record(record(startHistory(1), 2), 3);
    history = record(undo(history), 4);
    expect(history.future).toEqual([]);
    expect(redo(history)).toBe(history);
    expect(history.past).toEqual([1, 2]);
  });

  it('keeps at most 50 steps back', () => {
    let history = startHistory(0);
    for (let step = 1; step <= 60; step++) history = record(history, step);
    expect(history.past).toHaveLength(HISTORY_LIMIT);
    expect(history.past[0]).toBe(10);
  });

  it('ignores a change to the same value', () => {
    const value = ['x'];
    const history = startHistory(value);
    expect(record(history, value)).toBe(history);
  });
});

describe('limits', () => {
  it('lets in what fits, up to the limit itself', () => {
    expect(
      exceeded(emptyLoad, { files: 20, pages: 200, bytes: 50_000_000 }),
    ).toBeNull();
  });

  it('names the first limit broken: files, then size, then pages', () => {
    const full = { files: 20, pages: 200, bytes: LIMITS.bytes };
    expect(exceeded(full, { files: 1, pages: 1, bytes: 1 })).toBe('files');
    expect(
      exceeded({ ...full, files: 1 }, { files: 1, pages: 1, bytes: 1 }),
    ).toBe('bytes');
    expect(
      exceeded(
        { files: 1, pages: 199, bytes: 10 },
        { files: 1, pages: 2, bytes: 10 },
      ),
    ).toBe('pages');
  });

  it('adds loads', () => {
    expect(
      addLoad(
        { files: 1, pages: 3, bytes: 10 },
        { files: 2, pages: 4, bytes: 5 },
      ),
    ).toEqual({ files: 3, pages: 7, bytes: 15 });
  });
});

describe('kinds', () => {
  it('reads PDFs from their first bytes, even after some junk', () => {
    expect(detectKind(bytes('%PDF-1.7\n'))).toBe('pdf');
    expect(detectKind(bytes('\n\n  %PDF-1.4'))).toBe('pdf');
    expect(detectKind(bytes('hello'), 'application/pdf', 'a.pdf')).toBe(
      'other',
    );
  });

  it('reads photos from their signatures', () => {
    expect(detectKind(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('jpg');
    expect(detectKind(bytes(0x89, 'PNG\r\n'))).toBe('png');
    expect(detectKind(bytes('RIFF', 0, 0, 0, 0, 'WEBPVP8 '))).toBe('webp');
    expect(detectKind(bytes(0, 0, 0, 24, 'ftypheic'))).toBe('heic');
  });

  it('keeps a photo whose first bytes quote «%PDF-» a photo', () => {
    const comment = bytes(0xff, 0xd8, 0xff, 0xfe, 0, 20, 'scanned %PDF-1.4 ok');
    expect(detectKind(comment)).toBe('jpg');
  });

  it('recognises HEIC by type or name when the bytes do not say', () => {
    expect(detectKind(bytes('????'), 'image/heif')).toBe('heic');
    expect(detectKind(bytes('????'), '', 'IMG_0001.HEIC')).toBe('heic');
    expect(detectKind(bytes('????'), 'text/plain', 'notes.txt')).toBe('other');
  });

  it('takes the extension off a name', () => {
    expect(baseName('Contrato de renta.pdf')).toBe('Contrato de renta');
    expect(baseName('archivo')).toBe('archivo');
    expect(baseName('.oculto')).toBe('.oculto');
    expect(baseName('a.b.pdf')).toBe('a.b');
  });
});
