import { describe, expect, it } from 'vitest';
import { placePhoto, POINTS_PER_CM } from '../domain/sheet';
import {
  addTurn,
  movePage,
  removePages,
  rotatePages,
  type TablePage,
} from '../domain/table';

const table: TablePage[] = ['a', 'b', 'c', 'd'].map((id, index) => ({
  id,
  sourceId: 's1',
  sourceIndex: index,
  turn: 0,
}));
const ids = (pages: readonly TablePage[]) =>
  pages.map((page) => page.id).join('');

describe('table', () => {
  it('turns right in quarter turns and wraps at 360', () => {
    expect([0, 90, 180, 270].map((turn) => addTurn(turn))).toEqual([
      90, 180, 270, 0,
    ]);
    expect(addTurn(90, -1)).toBe(0);
  });

  it('rotates only the chosen pages', () => {
    const turned = rotatePages(table, new Set(['b', 'd']));
    expect(turned.map((page) => page.turn)).toEqual([0, 90, 0, 90]);
    expect(table.every((page) => page.turn === 0)).toBe(true);
  });

  it('moves a page to any position, clamped to the table', () => {
    expect(ids(movePage(table, 'd', 0))).toBe('dabc');
    expect(ids(movePage(table, 'a', 3))).toBe('bcda');
    expect(ids(movePage(table, 'b', -5))).toBe('bacd');
    expect(ids(movePage(table, 'b', 99))).toBe('acdb');
    expect(ids(movePage(table, 'zz', 0))).toBe('abcd');
  });

  it('removes the chosen pages and keeps the order', () => {
    expect(ids(removePages(table, new Set(['a', 'c'])))).toBe('bd');
  });
});

describe('photo sheet', () => {
  // Expected sizes computed by hand: Letter 8.5 × 11 in = 612 × 792 pt;
  // A4 210 × 297 mm = 595.28 × 841.89 pt; 1 cm = 28.3465 pt.
  it('fits a portrait photo whole and centred on Letter with a 1 cm margin', () => {
    const place = placePhoto(3000, 4000, { size: 'letter', margin: true });
    expect(place.pageWidth).toBe(612);
    expect(place.pageHeight).toBe(792);
    // Usable box 555.307 × 735.307 pt. A 3:4 photo is limited by height:
    // 735.307 tall and 735.307 × 0.75 = 551.480 wide.
    expect(place.height).toBeCloseTo(735.307, 2);
    expect(place.width).toBeCloseTo(551.48, 2);
    expect(place.x).toBeCloseTo((612 - 551.48) / 2, 2);
    expect(place.y).toBeCloseTo(POINTS_PER_CM, 4);
  });

  it('turns the sheet for a landscape photo on A4', () => {
    const place = placePhoto(4000, 3000, { size: 'a4', margin: true });
    expect(place.pageWidth).toBeCloseTo(841.89, 2);
    expect(place.pageHeight).toBeCloseTo(595.276, 2);
    // Height limits: 595.276 − 56.693 = 538.583 pt tall, 718.110 pt wide.
    expect(place.height).toBeCloseTo(538.583, 2);
    expect(place.width).toBeCloseTo(718.11, 2);
  });

  it('fills the sheet without a margin', () => {
    const place = placePhoto(612, 792, { size: 'letter', margin: false });
    expect(place).toEqual({
      pageWidth: 612,
      pageHeight: 792,
      x: 0,
      y: 0,
      width: 612,
      height: 792,
    });
  });

  it('gives «Como la foto» the photo proportion and the long side of Letter', () => {
    // 4000 × 3000 → 792 × 594 pt (27.94 × 20.96 cm), landscape, no margin.
    const place = placePhoto(4000, 3000, { size: 'photo', margin: false });
    expect(place.pageWidth).toBeCloseTo(792, 6);
    expect(place.pageHeight).toBeCloseTo(594, 6);
    expect(place.width).toBeCloseTo(792, 6);
    expect(place.x).toBeCloseTo(0, 6);
  });

  it('refuses an empty image', () => {
    expect(() => placePhoto(0, 10)).toThrow(RangeError);
  });
});
