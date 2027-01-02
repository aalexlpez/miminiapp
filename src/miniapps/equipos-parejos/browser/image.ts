/**
 * The teams as a PNG for the chat, drawn here with what `toShare` lets out:
 * names only. Always on the light palette, so it reads the same for everyone.
 */
import { shapes } from '../shapes';
import type { SharedTeam } from '../summary';

const width = 1080;
const margin = 56;
const gap = 28;
const column = (width - 2 * margin - gap) / 2;
const inset = 32;
const header = 96;
const line = 46;
const between = 14;
const top = 172;
const bottom = 112;

const ink = '#242136';
/** Header and text of each team, as on the page. */
const tones = [
  ['#7950f2', '#ffffff'],
  ['#b9f65a', ink],
  ['#ff9368', ink],
  [ink, '#f7f5f0'],
  ['#ede6fe', '#653acb'],
  ['#e3deec', ink],
] as const;
const fonts = {
  title: '700 64px "Space Grotesk", sans-serif',
  team: '700 38px "Space Grotesk", sans-serif',
  person: '600 36px "DM Sans", sans-serif',
  credit: '500 28px "DM Sans", sans-serif',
};

const graphemes = new Intl.Segmenter('es', { granularity: 'grapheme' });

/** Breaks by words, and inside a word only when it does not fit alone. */
function wrap(ctx: CanvasRenderingContext2D, text: string, limit: number) {
  const fits = (value: string) => ctx.measureText(value).width <= limit;
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const joined = current ? `${current} ${word}` : word;
    if (fits(joined)) {
      current = joined;
      continue;
    }
    if (current) lines.push(current);
    current = '';
    for (const { segment } of graphemes.segment(word)) {
      if (current && !fits(current + segment)) {
        lines.push(current);
        current = '';
      }
      current += segment;
    }
  }
  return [...lines, current];
}

export interface ImageWords {
  readonly title: string;
  readonly credit: string;
}

export function drawTeams(
  canvas: HTMLCanvasElement,
  teams: readonly SharedTeam[],
  words: ImageWords,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const cards = teams.map(({ name, people }) => {
    ctx.font = fonts.team;
    const title = wrap(ctx, name, column - 2 * inset - 62);
    ctx.font = fonts.person;
    const names = people.map((one) => wrap(ctx, one, column - 2 * inset));
    const head = header + (title.length - 1) * line;
    const body = names.reduce((sum, one) => sum + one.length * line, 0);
    return {
      title,
      names,
      head,
      height: head + 2 * inset + body + (names.length - 1) * between,
    };
  });
  // Two cards per row, as tall as the taller one.
  const rows = Array.from({ length: Math.ceil(cards.length / 2) }, (_, i) =>
    Math.max(...cards.slice(2 * i, 2 * i + 2).map(({ height }) => height)),
  );
  canvas.width = width;
  canvas.height =
    top + rows.reduce((sum, row) => sum + row + gap, 0) - gap + bottom;

  ctx.fillStyle = '#f7f5f0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = fonts.title;
  ctx.fillText(words.title, margin, 96);
  let y = top;
  cards.forEach(({ title, names, head }, i) => {
    const x = margin + (i % 2) * (column + gap);
    const height = rows[Math.floor(i / 2)] ?? 0;
    const [tone, text] = tones[i % tones.length] ?? tones[0];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, column, height, 36);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, column, height);
    ctx.fillStyle = tone;
    ctx.fillRect(x, y, column, head);
    ctx.restore();
    ctx.fillStyle = text;
    ctx.save();
    ctx.translate(x + inset, y + header / 2 - 22);
    ctx.scale(44 / 24, 44 / 24);
    ctx.fill(new Path2D(shapes[i % shapes.length]));
    ctx.restore();
    ctx.font = fonts.team;
    title.forEach((part, n) =>
      ctx.fillText(part, x + inset + 62, y + header / 2 + n * line + 2),
    );
    ctx.fillStyle = ink;
    ctx.font = fonts.person;
    let at = y + head + inset + line / 2;
    for (const name of names) {
      for (const part of name) {
        ctx.fillText(part, x + inset, at);
        at += line;
      }
      at += between;
    }
    if (i % 2 === 1) y += height + gap;
  });
  ctx.fillStyle = '#605b70';
  ctx.font = fonts.credit;
  ctx.fillText(words.credit, margin, canvas.height - bottom / 2);
}

/** The file, ready to share or save. */
export async function teamsImage(
  teams: readonly SharedTeam[],
  words: ImageWords & { readonly file: string },
): Promise<File> {
  await Promise.all(
    Object.values(fonts).map((font) => document.fonts.load(font)),
  );
  const canvas = document.createElement('canvas');
  drawTeams(canvas, teams, words);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) throw new Error('No image');
  return new File([blob], words.file, { type: 'image/png' });
}

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
