/**
 * A made-up ID, drawn here so no real document is ever needed. It does not
 * look like any country's document and says that it is an example.
 */
import type { Zone } from '../domain/zones';
import { canvas, context } from './photo';

export interface ExampleText {
  readonly title: string;
  readonly invalid: string;
  readonly name: readonly [string, string];
  readonly born: readonly [string, string];
  readonly address: readonly [string, string];
  readonly number: readonly [string, string];
}

/** The number of the example, already covered. */
export const exampleZone: Zone = {
  id: 'example',
  x: 0.385,
  y: 0.7505,
  width: 0.335,
  height: 0.064,
};

export function drawExample(text: ExampleText): HTMLCanvasElement {
  const photo = canvas({ width: 1600, height: 1060 });
  const ctx = context(photo);
  const heading = "700 58px 'Space Grotesk', system-ui, sans-serif";
  const small = "500 29px 'DM Sans', system-ui, sans-serif";
  const value = "600 46px 'DM Sans', system-ui, sans-serif";

  // The table it was photographed on.
  ctx.fillStyle = '#8d7f74';
  ctx.fillRect(0, 0, 1600, 1060);
  ctx.save();
  ctx.shadowColor = 'rgb(20 14 10 / 45%)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#f3f0fb';
  ctx.beginPath();
  ctx.roundRect(60, 50, 1480, 940, 48);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(60, 50, 1480, 940, 48);
  ctx.clip();
  // Fine wavy lines, as many documents have.
  ctx.lineWidth = 2;
  for (let line = 0; line < 30; line += 1) {
    ctx.strokeStyle = line % 2 ? '#dcd3f6' : '#e2efc9';
    ctx.beginPath();
    for (let x = 60; x <= 1540; x += 10)
      ctx.lineTo(
        x,
        200 + line * 28 + Math.sin(x / 90 + line * 0.55) * (12 + line * 0.5),
      );
    ctx.stroke();
  }
  ctx.fillStyle = '#5b4bb0';
  ctx.fillRect(60, 50, 1480, 142);
  ctx.fillStyle = '#ffffff';
  ctx.font = heading;
  ctx.textBaseline = 'middle';
  ctx.fillText(text.title, 120, 124);
  ctx.font = small;
  ctx.textAlign = 'right';
  ctx.fillText(text.invalid, 1480, 126);
  ctx.textAlign = 'left';

  // A plain silhouette instead of a face.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(120, 250, 420, 540, 24);
  ctx.clip();
  ctx.fillStyle = '#c9d6e6';
  ctx.fillRect(120, 250, 420, 540);
  ctx.fillStyle = '#6d7f99';
  ctx.beginPath();
  ctx.arc(330, 460, 98, 0, Math.PI * 2);
  ctx.ellipse(330, 800, 196, 206, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const rows = [text.name, text.born, text.address, text.number];
  rows.forEach(([label, content], row) => {
    const y = 278 + row * 166;
    ctx.fillStyle = '#6a6188';
    ctx.font = small;
    ctx.fillText(label, 620, y);
    ctx.fillStyle = '#241f3a';
    ctx.font = value;
    ctx.fillText(content, 620, y + 50);
  });

  // A scribble where a signature would go.
  ctx.strokeStyle = '#2b2f6b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 895);
  ctx.bezierCurveTo(200, 800, 230, 960, 280, 880);
  ctx.bezierCurveTo(310, 830, 330, 930, 380, 880);
  ctx.bezierCurveTo(420, 850, 440, 905, 520, 870);
  ctx.stroke();
  ctx.restore();
  return photo;
}
