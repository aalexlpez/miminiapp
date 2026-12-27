/** What the mark says and where its letters go (CS-A01 and CS-A04, geometry). */
import { describe, expect, it } from 'vitest';
import {
  letterHeight,
  looks,
  markText,
  placeLetters,
  strengths,
} from '../domain/mark';

const phrase = 'Solo para {use}';

describe('the text of the mark', () => {
  it('joins use, recipient and date, and leaves out what is empty', () => {
    expect(markText(phrase, 'Renta', 'Casa Luz', '27 dic 2026')).toBe(
      'Solo para Renta · Casa Luz · 27 dic 2026',
    );
    expect(markText(phrase, '  Renta  ', '  ', null)).toBe('Solo para Renta');
  });

  it('needs three characters of use and takes them literally', () => {
    expect(markText(phrase, ' ab ', 'Casa Luz', '27 dic 2026')).toBeNull();
    expect(markText(phrase, 'Pago $& de $1', '', null)).toBe(
      'Solo para Pago $& de $1',
    );
    expect(markText(phrase, 'Renta\ndel\tdepartamento', '', null)).toBe(
      'Solo para Renta del departamento',
    );
  });
});

describe('the letters over the image', () => {
  // Average widths of «Solo para abc» in the mark's typeface, plus the space.
  const advances = [...Array.from({ length: 13 }, () => 0.55), 1];
  const sizes = [
    { width: 2000, height: 1261 },
    { width: 1261, height: 2000 },
    { width: 706, height: 445 },
    { width: 1500, height: 1500 },
  ];

  it('leaves no square of a fifth of the width without the mark', () => {
    for (const size of sizes)
      for (const strength of strengths)
        for (let seed = 1; seed <= 25; seed += 1) {
          const letters = placeLetters(
            size,
            advances,
            looks[strength].lineGap,
            seed,
          );
          const side = size.width / 5;
          for (let left = 0; left + side <= size.width + 1; left += side / 4)
            for (let top = 0; top + side <= size.height + 1; top += side / 4)
              expect(
                letters.some(
                  ({ index, x, y }) =>
                    index < advances.length - 1 &&
                    x >= left &&
                    x <= left + side &&
                    y >= top &&
                    y <= top + side,
                ),
              ).toBe(true);
        }
  });

  it('is the same with one seed and different with another', () => {
    const [size] = sizes;
    if (!size) throw new Error('size');
    const place = (seed: number) => placeLetters(size, advances, 2.35, seed);
    expect(place(5)).toEqual(place(5));
    expect(place(5)).not.toEqual(place(6));
  });

  it('keeps its proportion in the preview and in the copy', () => {
    const copy = { width: 2000, height: 1260 };
    const preview = { width: 500, height: 315 };
    expect(letterHeight(copy) / letterHeight(preview)).toBeCloseTo(4, 6);
    const large = placeLetters(copy, advances, 2.35, 9);
    const small = placeLetters(preview, advances, 2.35, 9);
    expect(small).toHaveLength(large.length);
    small.forEach((letter, i) => {
      expect(letter.x * 4).toBeCloseTo(large[i]?.x ?? NaN, 3);
      expect(letter.y * 4).toBeCloseTo(large[i]?.y ?? NaN, 3);
    });
  });
});
