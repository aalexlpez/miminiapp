/** Covered zones, as fractions of the photo: the same on screen and in the copy. */

export interface Zone {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const maxZones = 20;
export const smallest = 0.03;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Moves it without leaving the photo. */
export const moveZone = (zone: Zone, dx: number, dy: number): Zone => ({
  ...zone,
  x: clamp(zone.x + dx, 0, 1 - zone.width),
  y: clamp(zone.y + dy, 0, 1 - zone.height),
});

/** Pulls the lower right corner; the upper left one stays in its place. */
export const resizeZone = (zone: Zone, dx: number, dy: number): Zone => ({
  ...zone,
  width: clamp(zone.width + dx, smallest, 1 - zone.x),
  height: clamp(zone.height + dy, smallest, 1 - zone.y),
});

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * The zone under a stroke over a detail, like a highlighter: a flat stroke
 * still gets `thickness`, centred on it.
 */
export function strokeZone(
  id: string,
  from: Point,
  to: Point,
  thickness: number,
): Zone {
  const span = (a: number, b: number, least: number) => {
    const size = clamp(Math.abs(a - b), Math.max(least, smallest), 1);
    return [clamp((a + b - size) / 2, 0, 1 - size), size] as const;
  };
  const inside = (value: number) => clamp(value, 0, 1);
  const [x, width] = span(inside(from.x), inside(to.x), 0);
  const [y, height] = span(inside(from.y), inside(to.y), thickness);
  return { id, x, y, width, height };
}

/** The same place after a quarter turn of the photo to the right. */
export const turnZone = ({ id, x, y, width, height }: Zone): Zone => ({
  id,
  x: 1 - y - height,
  y: x,
  width: height,
  height: width,
});
