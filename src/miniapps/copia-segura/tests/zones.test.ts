import { describe, expect, it } from 'vitest';
import {
  moveZone,
  resizeZone,
  smallest,
  type Zone,
  strokeZone,
  turnZone,
} from '../domain/zones';

const zone: Zone = { id: 'z', x: 0.4, y: 0.4, width: 0.3, height: 0.1 };

it('a covered zone moves without leaving the photo', () => {
  expect(moveZone(zone, 0.1, -0.1)).toMatchObject({
    x: 0.5,
    y: 0.30000000000000004,
  });
  expect(moveZone(zone, 5, 5)).toMatchObject({ x: 0.7, y: 0.9 });
  expect(moveZone(zone, -5, -5)).toMatchObject({ x: 0, y: 0 });
});

it('its corner keeps it inside and never makes it vanish', () => {
  expect(resizeZone(zone, 5, 5)).toMatchObject({ width: 0.6, height: 0.6 });
  expect(resizeZone(zone, -5, -5)).toMatchObject({
    x: 0.4,
    y: 0.4,
    width: smallest,
    height: smallest,
  });
});

describe('a stroke over a detail', () => {
  it('covers from end to end, in any direction, with some thickness', () => {
    const flat = strokeZone('a', { x: 0.7, y: 0.5 }, { x: 0.2, y: 0.51 }, 0.1);
    expect(flat.x).toBeCloseTo(0.2);
    expect(flat.width).toBeCloseTo(0.5);
    expect(flat.y).toBeCloseTo(0.455);
    expect(flat.height).toBeCloseTo(0.1);
    const tall = strokeZone('a', { x: 0.1, y: 0.8 }, { x: 0.3, y: 0.4 }, 0.1);
    expect(tall.y).toBeCloseTo(0.4);
    expect(tall.height).toBeCloseTo(0.4);
  });

  it('stays inside the photo when the finger leaves it', () => {
    for (const to of [
      { x: 3, y: 1.4 },
      { x: -2, y: -0.4 },
    ]) {
      const zone = strokeZone('a', { x: 0.5, y: 0.98 }, to, 0.1);
      expect(zone.x).toBeGreaterThanOrEqual(0);
      expect(zone.y).toBeGreaterThanOrEqual(0);
      expect(zone.x + zone.width).toBeLessThanOrEqual(1);
      expect(zone.y + zone.height).toBeLessThanOrEqual(1);
    }
  });
});

it('four quarter turns bring a zone back to its place', () => {
  const zone = { id: 'a', x: 0.1, y: 0.2, width: 0.3, height: 0.15 };
  const once = turnZone(zone);
  expect(once.x).toBeCloseTo(0.65);
  expect(once.y).toBeCloseTo(0.1);
  expect([once.width, once.height]).toEqual([0.15, 0.3]);
  const again = turnZone(turnZone(turnZone(once)));
  for (const key of ['x', 'y', 'width', 'height'] as const)
    expect(again[key]).toBeCloseTo(zone[key]);
});
