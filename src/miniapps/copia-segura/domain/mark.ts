/**
 * The mark of the copy (ficha v01, «Resultado»): what it says, and where every
 * letter goes. Pure: the browser layer only measures and paints letters.
 */

export interface Size {
  readonly width: number;
  readonly height: number;
}

export const strengths = ['soft', 'medium', 'strong'] as const;
export type Strength = (typeof strengths)[number];

export const useLimits = { min: 3, max: 60 } as const;
export const maxRecipient = 40;

/** How visible the mark is, and how close its lines are, in letter heights. */
export const looks: Readonly<
  Record<Strength, { readonly opacity: number; readonly lineGap: number }>
> = {
  soft: { opacity: 0.26, lineGap: 2.7 },
  medium: { opacity: 0.4, lineGap: 2.35 },
  strong: { opacity: 0.62, lineGap: 2 },
};

/** Characters nobody can see, or that turn the line around. */
const invisible =
  /[\u00ad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\ufeff]/gu;

const tidy = (text: string) =>
  text
    .normalize('NFC')
    .replace(/\p{Cc}/gu, ' ')
    .replace(invisible, '')
    .replace(/\s+/g, ' ')
    .trim();

/** «Solo para {uso} · {destinatario} · {fecha}», or nothing while it is short. */
export function markText(
  phrase: string,
  use: string,
  recipient: string,
  date: string | null,
): string | null {
  const purpose = tidy(use);
  if (purpose.length < useLimits.min) return null;
  return [phrase.replace('{use}', () => purpose), tidy(recipient), date]
    .filter(Boolean)
    .join(' · ');
}

/** Every side of the document has its own mark, from the seed of the copy. */
export const sideSeed = (seed: number, side: number) =>
  (seed + Math.imul(side, 0x9e3779b9)) | 0;

/** Numbers in [0, 1) from one seed: the preview and the copy share it. */
export function seeded(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The same proportion of the image at any size. In a tall photo it follows the
 * width, so no wide gap is left between two lines (CS-A01).
 */
export const letterHeight = ({ width, height }: Size) =>
  Math.min(width, Math.sqrt(width * height)) * 0.05;

export interface Letter {
  /** Position in the list of letters. */
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
}

/**
 * Wavy diagonal lines over the whole image. `advances` is the width of every
 * letter, in letter heights; the last ones are the space between repetitions.
 */
export function placeLetters(
  size: Size,
  advances: readonly number[],
  lineGap: number,
  seed: number,
): Letter[] {
  const random = seeded(seed);
  const between = (from: number, to: number) => from + random() * (to - from);
  const em = letterHeight(size);
  const period = advances.reduce((sum, width) => sum + width, 0) * em;
  if (!(period > 0)) return [];
  const slope = -between(24, 32) * (Math.PI / 180);
  const cos = Math.cos(slope);
  const sin = Math.sin(slope);
  const reach = Math.hypot(size.width, size.height) / 2 + em * 2;
  const gap = lineGap * em;
  const letters: Letter[] = [];
  for (let v = -reach - random() * gap; v <= reach; v += gap) {
    const amplitude = between(0.35, 0.6) * em;
    const wave = (2 * Math.PI) / (between(9, 15) * em);
    const phase = between(0, 2 * Math.PI);
    // Every line starts at another letter, so words never pile up.
    let u = -reach - random() * period;
    for (let i = 0; u <= reach; i = (i + 1) % advances.length) {
      const width = (advances[i] ?? 0) * em;
      const middle = u + width / 2;
      u += width;
      if (middle < -reach) continue;
      const lift = v + amplitude * Math.sin(wave * middle + phase);
      const x = size.width / 2 + middle * cos - lift * sin;
      const y = size.height / 2 + middle * sin + lift * cos;
      if (x < -em || y < -em || x > size.width + em || y > size.height + em)
        continue;
      const bend = Math.atan(
        amplitude * wave * Math.cos(wave * middle + phase),
      );
      letters.push({ index: i, x, y, angle: slope + bend });
    }
  }
  return letters;
}
