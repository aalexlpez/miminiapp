import { describe, expect, it } from 'vitest';
import { counter, fillName, NAME_BYTES, safeName } from '../domain/names';
import { eachPage, everyN, parseRanges, readEvery } from '../domain/split';
import { crc32, zip } from '../domain/zip';
import { ownTurn } from '../browser/write';

describe('split', () => {
  it('puts each page in its own PDF', () => {
    expect(eachPage(3)).toEqual([[0], [1], [2]]);
  });

  it('groups every N pages, the last group shorter', () => {
    expect(everyN(7, 3)).toEqual([[0, 1, 2], [3, 4, 5], [6]]);
    expect(everyN(4, 100)).toEqual([[0, 1, 2, 3]]);
  });

  it('accepts N only from 1 to 100', () => {
    expect(readEvery(' 1 ')).toBe(1);
    expect(readEvery('100')).toBe(100);
    for (const text of ['0', '101', '', '2.5', '-3', 'dos']) {
      expect(readEvery(text)).toBeNull();
    }
  });

  it('reads ranges numbered from 1, open ends included', () => {
    expect(parseRanges('1-3, 5, 8-', 9)).toEqual({
      ok: true,
      groups: [[0, 1, 2], [4], [7, 8]],
    });
    expect(parseRanges('-2; 4 – 4', 5)).toEqual({
      ok: true,
      groups: [[0, 1], [3]],
    });
    expect(parseRanges('3,1', 3)).toEqual({ ok: true, groups: [[2], [0]] });
  });

  it('takes the minus sign and the typographic hyphens as dashes', () => {
    // «1−3» comes from pasted text, «1‑3» and «1‐3» from some keyboards.
    for (const dash of ['\u2212', '\u2011', '\u2010']) {
      expect(parseRanges(`1${dash}3, 5${dash}`, 6)).toEqual({
        ok: true,
        groups: [
          [0, 1, 2],
          [4, 5],
        ],
      });
    }
  });

  it('says what is wrong and quotes it', () => {
    expect(parseRanges(' , ', 5)).toEqual({
      ok: false,
      problem: 'empty',
      part: '',
    });
    expect(parseRanges('1-3, a', 5)).toMatchObject({
      problem: 'syntax',
      part: 'a',
    });
    expect(parseRanges('-', 5)).toMatchObject({ problem: 'syntax' });
    expect(parseRanges('1-2-3', 5)).toMatchObject({ problem: 'syntax' });
    expect(parseRanges('2, 6', 5)).toMatchObject({
      problem: 'outside',
      part: '6',
    });
    expect(parseRanges('0', 5)).toMatchObject({ problem: 'outside' });
    expect(parseRanges('4-2', 5)).toMatchObject({
      problem: 'backwards',
      part: '4-2',
    });
  });
});

describe('names', () => {
  it('fills the templates of each language', () => {
    expect(fillName('{name}-parte-{k}.pdf', { name: 'Contrato', k: 2 })).toBe(
      'Contrato-parte-2.pdf',
    );
    expect(fillName('{name}-page-{kk}.jpg', { name: 'a', kk: '07' })).toBe(
      'a-page-07.jpg',
    );
  });

  it('takes the extension and invalid characters off', () => {
    expect(safeName('Contrato de renta.pdf')).toBe('Contrato de renta');
    expect(safeName('a/b:c*?.pdf')).toBe('abc');
    expect(safeName('..pdf')).toBe('pdf');
    expect(safeName('???.pdf')).toBe('pdf');
    expect(safeName('Año ñandú.jpg')).toBe('Año ñandú');
  });

  it('drops the marks that reorder text and cuts long names', () => {
    expect(safeName('factura\u202Efdp.exe.pdf')).toBe('facturafdp.exe');
    expect(safeName('a\u2066b\u200fc.pdf')).toBe('abc');
    expect(safeName(`${'a'.repeat(300)}.pdf`)).toBe('a'.repeat(NAME_BYTES));
    // Four-byte characters are never split, and the bytes stay in budget.
    const emoji = safeName(`${'😀'.repeat(100)}.pdf`);
    expect(emoji).toBe('😀'.repeat(Math.floor(NAME_BYTES / 4)));
    expect(new TextEncoder().encode(emoji).length).toBeLessThanOrEqual(
      NAME_BYTES,
    );
  });

  it('pads the page number to two digits, or more when needed', () => {
    expect(counter(3, 9)).toBe('03');
    expect(counter(12, 40)).toBe('12');
    expect(counter(7, 150)).toBe('007');
  });
});

/** An independent reader of a STORE-only ZIP, to check what `zip` writes. */
function unzip(data: Uint8Array) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const end = data.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const entries: { name: string; data: Uint8Array; crc: number }[] = [];
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    expect(view.getUint16(at + 8, true) & 0x0800).toBe(0x0800);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const offset = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(
      data.subarray(at + 46, at + 46 + nameLength),
    );
    expect(view.getUint32(offset, true)).toBe(0x04034b50);
    expect(view.getUint16(offset + 8, true)).toBe(0); // STORE
    const start = offset + 30 + view.getUint16(offset + 26, true);
    entries.push({ name, crc, data: data.subarray(start, start + size) });
    at += 46 + nameLength;
  }
  return entries;
}

describe('zip', () => {
  it('computes the standard CRC-32', () => {
    const ascii = (text: string) => new TextEncoder().encode(text);
    // Check values from the CRC-32/ISO-HDLC catalogue.
    expect(crc32(ascii('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
    expect(crc32(ascii('The quick brown fox jumps over the lazy dog'))).toBe(
      0x414fa339,
    );
  });

  it('stores files with UTF-8 names that read back intact', () => {
    const files = [
      { name: 'Contrato-parte-1.pdf', data: new Uint8Array([37, 80, 68, 70]) },
      { name: 'Comprobante-página-02.jpg', data: new Uint8Array(1000).fill(7) },
      { name: 'vacío.txt', data: new Uint8Array() },
    ];
    const entries = unzip(zip(files, new Date(2026, 11, 16, 10, 30)));
    expect(entries.map((entry) => entry.name)).toEqual(
      files.map((file) => file.name),
    );
    entries.forEach((entry, i) => {
      expect([...entry.data]).toEqual([...files[i]!.data]);
      expect(entry.crc).toBe(crc32(files[i]!.data));
    });
  });

  it('writes an empty archive as just its end record', () => {
    expect(zip([]).length).toBe(22);
  });
});

describe('own turn of a source page', () => {
  const page = (angle: number | (() => never)) => ({
    getRotation: () => {
      if (typeof angle === 'function') angle();
      return { type: 'degrees', angle } as ReturnType<
        Parameters<typeof ownTurn>[0]['getRotation']
      >;
    },
  });

  it('reads /Rotate as the viewer shows it', () => {
    expect(ownTurn(page(0))).toBe(0);
    expect(ownTurn(page(90))).toBe(90);
    expect(ownTurn(page(-90))).toBe(270);
    expect(ownTurn(page(450))).toBe(90);
    expect(ownTurn(page(-720))).toBe(0);
    // Not a multiple of 90, or not a number: pdf.js shows it upright.
    expect(ownTurn(page(45))).toBe(0);
    expect(ownTurn(page(Number.NaN))).toBe(0);
    expect(
      ownTurn(
        page(() => {
          throw new Error('not a number');
        }),
      ),
    ).toBe(0);
  });
});
