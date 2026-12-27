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
