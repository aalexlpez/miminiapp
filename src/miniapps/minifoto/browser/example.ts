/**
 * «Probar con un ejemplo» (D-M5): an illustrated portrait drawn here from a
 * fixed seed, heavy on purpose, with fictitious hidden data. No real person
 * and no heavy file in the repository.
 */
import { fictitiousExifSegment, insertSegment } from '../domain/exif';
import { canvas, encodeJpeg } from './image';

export const exampleSize = { width: 4000, height: 3000 } as const;
const seed = 0x6d696e69; // "mini"
const grain = 16;
const exampleQuality = 0.92;

/** Small, fast, deterministic generator (mulberry32). */
function random(state: number) {
  let s = state >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const u = height / 100;
  const cx = width / 2;
  const ellipse = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: string,
    rotation = 0,
  ) => {
    ctx.beginPath();
    ctx.ellipse(cx + x * u, y * u, rx * u, ry * u, rotation, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // Backdrop: a plain wall with window light from the left.
  const wall = ctx.createLinearGradient(0, 0, width, height);
  wall.addColorStop(0, '#f3eefc');
  wall.addColorStop(1, '#d9d0ec');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  const light = ctx.createRadialGradient(
    width * 0.2,
    height * 0.15,
    0,
    width * 0.2,
    height * 0.15,
    width * 0.6,
  );
  light.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
  light.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);

  // Shoulders and sweater.
  ctx.beginPath();
  ctx.moveTo(cx - 44 * u, 100 * u);
  ctx.bezierCurveTo(
    cx - 42 * u,
    80 * u,
    cx - 30 * u,
    72 * u,
    cx - 12 * u,
    70 * u,
  );
  ctx.lineTo(cx + 12 * u, 70 * u);
  ctx.bezierCurveTo(
    cx + 30 * u,
    72 * u,
    cx + 42 * u,
    80 * u,
    cx + 44 * u,
    100 * u,
  );
  ctx.closePath();
  const sweater = ctx.createLinearGradient(0, 70 * u, 0, height);
  sweater.addColorStop(0, '#7950f2');
  sweater.addColorStop(1, '#4f2fb0');
  ctx.fillStyle = sweater;
  ctx.fill();

  // Neck and collar.
  ctx.fillStyle = '#c98a66';
  ctx.fillRect(cx - 6.5 * u, 56 * u, 13 * u, 16 * u);
  ctx.beginPath();
  ctx.moveTo(cx - 12 * u, 70 * u);
  ctx.lineTo(cx, 80 * u);
  ctx.lineTo(cx + 12 * u, 70 * u);
  ctx.closePath();
  ctx.fillStyle = '#b9f65a';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 7 * u, 70 * u);
  ctx.lineTo(cx, 76 * u);
  ctx.lineTo(cx + 7 * u, 70 * u);
  ctx.closePath();
  ctx.fillStyle = '#c98a66';
  ctx.fill();

  // Hair behind, ears, face.
  ellipse(0, 36, 17, 20, '#2b2233');
  ellipse(-14.5, 45, 2.6, 4, '#d59b78');
  ellipse(14.5, 45, 2.6, 4, '#d59b78');
  ellipse(0, 44, 14, 18, '#dda37f');
  // Fringe.
  ctx.beginPath();
  ctx.moveTo(cx - 15 * u, 40 * u);
  ctx.bezierCurveTo(
    cx - 14 * u,
    22 * u,
    cx + 10 * u,
    18 * u,
    cx + 16 * u,
    36 * u,
  );
  ctx.bezierCurveTo(
    cx + 6 * u,
    28 * u,
    cx - 6 * u,
    30 * u,
    cx - 15 * u,
    40 * u,
  );
  ctx.fillStyle = '#2b2233';
  ctx.fill();

  // Features.
  ellipse(-5.5, 44, 1.5, 1.1, '#2b2233');
  ellipse(5.5, 44, 1.5, 1.1, '#2b2233');
  ctx.strokeStyle = '#2b2233';
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.9 * u;
  ctx.beginPath();
  ctx.moveTo(cx - 8 * u, 40 * u);
  ctx.quadraticCurveTo(cx - 5.5 * u, 38.6 * u, cx - 3 * u, 39.6 * u);
  ctx.moveTo(cx + 3 * u, 39.6 * u);
  ctx.quadraticCurveTo(cx + 5.5 * u, 38.6 * u, cx + 8 * u, 40 * u);
  ctx.stroke();
  ellipse(-7.5, 50, 2.6, 1.6, 'rgba(255, 147, 104, 0.35)');
  ellipse(7.5, 50, 2.6, 1.6, 'rgba(255, 147, 104, 0.35)');
  ctx.strokeStyle = '#b5785a';
  ctx.lineWidth = 0.7 * u;
  ctx.beginPath();
  ctx.moveTo(cx, 45 * u);
  ctx.quadraticCurveTo(cx - 1.4 * u, 49 * u, cx + 0.6 * u, 49.6 * u);
  ctx.stroke();
  ctx.strokeStyle = '#8a3d3d';
  ctx.lineWidth = 0.9 * u;
  ctx.beginPath();
  ctx.moveTo(cx - 4 * u, 53.5 * u);
  ctx.quadraticCurveTo(cx, 56.5 * u, cx + 4 * u, 53.5 * u);
  ctx.stroke();
}

/** Film-like grain: what makes a phone photo heavy. */
function addGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const next = random(seed);
  const band = 500;
  for (let top = 0; top < height; top += band) {
    const rows = Math.min(band, height - top);
    const image = ctx.getImageData(0, top, width, rows);
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (next() - 0.5) * 2 * grain;
      data[i] = (data[i] ?? 0) + n;
      data[i + 1] = (data[i + 1] ?? 0) + n;
      data[i + 2] = (data[i + 2] ?? 0) + n;
    }
    ctx.putImageData(image, 0, top);
  }
}

export async function createExample(name: string): Promise<File> {
  const element = canvas(exampleSize);
  const ctx = element.getContext('2d', {
    alpha: false,
    willReadFrequently: true,
  });
  if (!ctx) throw new Error('canvas');
  draw(ctx, exampleSize.width, exampleSize.height);
  addGrain(ctx, exampleSize.width, exampleSize.height);
  const { blob } = await encodeJpeg(element, exampleQuality);
  element.width = 0;
  element.height = 0;
  const bytes = insertSegment(
    new Uint8Array(await blob.arrayBuffer()),
    fictitiousExifSegment({
      model: 'Cámara de ejemplo',
      dateTime: '2026:01:01 12:00:00',
    }),
  );
  return new File([bytes], name, { type: 'image/jpeg' });
}
