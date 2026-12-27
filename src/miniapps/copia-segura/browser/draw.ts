/** Paints the copy: the preview and the final file use the same steps. */
import {
  letterHeight,
  looks,
  placeLetters,
  type Size,
  type Strength,
} from '../domain/mark';
import type { Zone } from '../domain/zones';
import { canvas, context, fit, release, scaled } from './photo';

export interface Mark {
  readonly text: string;
  readonly strength: Strength;
  readonly seed: number;
}

const cover = '#242136';
const darkTone = '#2f1c86';
const lightTone = '#ffffff';
/** Letters are measured once at this height and then scaled. */
const measure = 100;
/**
 * Letters turn in small steps and sit on whole pixels: the browser reuses the
 * shapes it already drew, and typing stays fluid on slow phones.
 */
const turnStep = Math.PI / 90;
const typeface = (pixels: number) =>
  `700 ${pixels}px 'DM Sans', system-ui, sans-serif`;

export const markFontReady = () =>
  document.fonts.load(typeface(measure)).catch(() => []);

/** Opaque rectangles over the photo's own pixels, never blurred. */
export function paintZones(
  ctx: CanvasRenderingContext2D,
  size: Size,
  zones: readonly Zone[],
) {
  ctx.fillStyle = cover;
  for (const zone of zones) {
    // Whole pixels, so no edge mixes with what is under it.
    const left = Math.floor(zone.x * size.width);
    const top = Math.floor(zone.y * size.height);
    const right = Math.ceil((zone.x + zone.width) * size.width);
    const bottom = Math.ceil((zone.y + zone.height) * size.height);
    ctx.fillRect(left, top, right - left, bottom - top);
  }
}

/**
 * The mark on its own transparent layer. Every letter is dark with a light
 * edge, so it shows on any background; the layer is then laid over the photo
 * with the chosen opacity.
 */
export function paintMark(layer: HTMLCanvasElement, mark: Mark) {
  const ctx = context(layer);
  const size = { width: layer.width, height: layer.height };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size.width, size.height);
  const em = letterHeight(size);
  const letters = [
    ...[
      ...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(
        mark.text,
      ),
    ].map((part) => part.segment),
    '\u2003',
  ];
  ctx.font = typeface(measure);
  const advances = letters.map(
    (letter) => ctx.measureText(letter).width / measure,
  );
  ctx.font = typeface(em);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = em * 0.16;
  ctx.strokeStyle = lightTone;
  ctx.fillStyle = darkTone;
  const placed = placeLetters(
    size,
    advances,
    looks[mark.strength].lineGap,
    mark.seed,
  ).filter(({ index }) => letters[index]?.trim());
  // All the edges first: none covers the letter next to it.
  for (const paint of ['strokeText', 'fillText'] as const)
    for (const { index, x, y, angle } of placed) {
      const turn = Math.round(angle / turnStep) * turnStep;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      ctx.setTransform(cos, sin, -sin, cos, Math.round(x), Math.round(y));
      ctx[paint](letters[index] ?? '', 0, 0);
    }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export const longestSide = 2000;

/** The copy: photo, then covered zones, then the mark; a new JPG. */
export async function makeCopy(
  photo: HTMLCanvasElement,
  zones: readonly Zone[],
  mark: Mark,
): Promise<Blob> {
  await markFontReady();
  const copy = scaled(photo, fit(photo, longestSide));
  const layer = canvas(copy);
  try {
    const ctx = context(copy);
    paintZones(ctx, copy, zones);
    paintMark(layer, mark);
    ctx.globalAlpha = looks[mark.strength].opacity;
    ctx.drawImage(layer, 0, 0);
    return await new Promise((resolve, reject) => {
      copy.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('encode'))),
        'image/jpeg',
        0.9,
      );
    });
  } finally {
    release(copy);
    release(layer);
  }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
