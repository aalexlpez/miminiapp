/** Paints the copy: the preview and the final file use the same steps. */
import {
  letterHeight,
  looks,
  placeLetters,
  sideSeed,
  type Size,
  type Strength,
} from '../domain/mark';
import type { Zone } from '../domain/zones';
import { canvas, context, release } from './photo';

export interface Mark {
  readonly text: string;
  readonly strength: Strength;
  readonly seed: number;
}

const cover = '#242136';
/** Of the longest side: 3 px in a copy of 2000 px. */
const coverEdge = 0.0015;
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
  // Making a photo smaller mixes neighbours: the edge covers those too.
  const edge = Math.max(size.width, size.height) * coverEdge;
  for (const zone of zones) {
    // Whole pixels, so no edge mixes with what is under it.
    const left = Math.floor(zone.x * size.width - edge);
    const top = Math.floor(zone.y * size.height - edge);
    const right = Math.ceil((zone.x + zone.width) * size.width + edge);
    const bottom = Math.ceil((zone.y + zone.height) * size.height + edge);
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

/** A side of the document, at the size it has in the copy. */
export interface Side {
  readonly photo: HTMLCanvasElement;
  readonly zones: readonly Zone[];
}

/**
 * The copy: the front above and the back below, in one new JPG. In each one,
 * the photo, then the covered zones, then its mark.
 */
export async function makeCopy(
  sides: readonly Side[],
  mark: Mark,
): Promise<Blob> {
  await markFontReady();
  const width = Math.max(...sides.map(({ photo }) => photo.width));
  const gap = Math.round(width * 0.015);
  const sheet = canvas({
    width,
    height: sides.reduce(
      (sum, { photo }) => sum + photo.height,
      gap * (sides.length - 1),
    ),
  });
  try {
    const ctx = context(sheet);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    let top = 0;
    for (const [index, { photo, zones }] of sides.entries()) {
      ctx.save();
      ctx.translate(Math.round((width - photo.width) / 2), top);
      ctx.drawImage(photo, 0, 0);
      paintZones(ctx, photo, zones);
      const layer = canvas(photo);
      paintMark(layer, { ...mark, seed: sideSeed(mark.seed, index) });
      ctx.globalAlpha = looks[mark.strength].opacity;
      ctx.drawImage(layer, 0, 0);
      release(layer);
      ctx.restore();
      top += photo.height + gap;
    }
    return await new Promise((resolve, reject) => {
      sheet.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('encode'))),
        'image/jpeg',
        0.9,
      );
    });
  } finally {
    release(sheet);
  }
}

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
