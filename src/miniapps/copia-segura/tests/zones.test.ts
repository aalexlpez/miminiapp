import { expect, it } from 'vitest';
import { moveZone, resizeZone, smallest, type Zone } from '../domain/zones';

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
