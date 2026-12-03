import type { RecipeLabels } from '../copy';
import type { Ingredient, RecipeLine } from '../domain/recipe';
import { metadata } from '../metadata';

type Words = RecipeLabels['image'];

export type ImageSource = {
  lines: RecipeLine[];
  adjusted: (row: Ingredient) => { current: string; detail: string | null };
  result: HTMLUListElement;
  original: string;
  value: string;
  unit: string;
  basis: string;
};

type Artwork = { drawings: string[]; count: string };
type Row = {
  name: string;
  amount?: string;
  note?: string;
  section: string;
  art?: Artwork;
  review?: boolean;
};
type TextLine = { text: string; font: string; color: string };
type Block = { heading?: string; legend?: boolean; height: number } & Partial<{
  lines: TextLine[];
  amount: string[];
  art: Artwork;
}>;

const width = 540;
const maxHeight = 1060;
const padding = 28;
const right = width - padding;
const headerHeight = 290;
const lineHeight = 22;
const pageFooter = 48;
const amountWidth = 87;
const artWidth = 118;
const gap = 12;
const palette = {
  paper: '#f7f5f0',
  ink: '#242136',
  muted: '#605b70',
  plum: '#2f1c59',
  lavender: '#ded0fa',
  brand: '#7950f2',
  exact: '#5b35bc',
  lime: '#b9f65a',
  coral: '#ff9368',
  line: '#dad2e5',
  white: '#f7f3ff',
  green: '#c6e89b',
  greenLine: '#526c36',
  review: '#9d332b',
};
const heading = '700 24px "Space Grotesk", sans-serif';
const ingredient = '700 19px "DM Sans", sans-serif';
const regular = '400 16px "DM Sans", sans-serif';
const amountFont = '700 19px "Space Grotesk", sans-serif';

async function loadImage(src: string) {
  const image = new Image();
  if (typeof image.decode === 'function') {
    image.src = src;
    await image.decode();
  } else {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Image unavailable'));
      image.src = src;
    });
  }
  return image;
}

let assets:
  Promise<{ logo: HTMLImageElement; icon: HTMLImageElement }> | undefined;

export function prepareImageAssets() {
  assets ??= Promise.all([
    loadImage('/brand/wordmark-compact.svg'),
    // The same icon as the catalogue and the header (PEND-011).
    loadImage(metadata.icon),
    document.fonts?.load('700 52px "Space Grotesk"'),
    document.fonts?.load(ingredient),
    document.fonts?.load(regular),
  ]).then(
    ([logo, icon]) => ({ logo, icon }),
    (error: unknown) => {
      assets = undefined;
      throw error;
    },
  );
  return assets;
}

function snapshot({ lines, adjusted, result }: ImageSource, words: Words) {
  const rows: Row[] = [];
  const rendered = Array.from(result.children);
  const definitions =
    result.ownerDocument.querySelector('#rm-shape-cup')?.parentElement
      ?.innerHTML ?? '';
  let section = words.ingredients;
  let index = 0;
  let preparation = false;
  for (const row of lines) {
    if (row.kind === 'preparation') {
      if (preparation) rows.push({ name: row.raw, section });
      else section = row.raw;
      preparation = true;
      continue;
    }
    const item = rendered[index++];
    if (row.kind !== 'amount') {
      rows.push({ name: row.raw, section, review: row.kind === 'review' });
      continue;
    }
    const { current, detail } = adjusted(row);
    const visual = item?.querySelector('.rm-portion-drawing');
    const symbols = Array.from(visual?.querySelectorAll('svg') ?? []);
    const tips = Array.from(
      item?.querySelectorAll('.rm-kitchen-amount, .rm-cooking-tip') ?? [],
      (n) => n.textContent,
    );
    if (detail) tips.push(current);
    rows.push({
      name: row.after.trim(),
      amount: detail ?? current,
      note: tips.join(' '),
      section,
      art: symbols.length
        ? {
            drawings: symbols.map((symbol, i) =>
              svgImage(symbol.innerHTML, definitions, i === symbols.length - 1),
            ),
            count:
              visual?.querySelector('.rm-portion-group')?.textContent ?? '',
          }
        : undefined,
    });
  }
  return rows;
}

function svgImage(content: string, definitions: string, partial: boolean) {
  const fill = partial ? palette.green : '#d4c5f4';
  const style = `<style>.rm-portion-outline{fill:${palette.paper};stroke:${palette.muted};stroke-width:2}.rm-portion-solid{fill:#d4c5f4}.rm-portion-level,.rm-portion-sector{fill:${fill}}.rm-portion-cut,.rm-portion-detail{fill:none;stroke:${palette.exact};stroke-linecap:round;stroke-width:1.75}.rm-portion-cut{stroke:${palette.greenLine};stroke-width:2.4}.rm-portion-cap{fill:#ede6fe;stroke:${palette.exact}}</style>`;
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="116" height="136" viewBox="5 2 58 68"><defs>${definitions}</defs>${style}${content}</svg>`,
    )
  );
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  limit: number,
  font: string,
) {
  ctx.font = font;
  const lines: string[] = [];
  let line = '';
  const fits = (value: string) => ctx.measureText(value).width <= limit;
  for (const word of text.trim().split(/\s+/u)) {
    const combined = line ? `${line} ${word}` : word;
    if (fits(combined)) {
      line = combined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    if (fits(word)) {
      line = word;
      continue;
    }
    const letters =
      typeof Intl.Segmenter === 'function'
        ? Array.from(
            new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(
              word,
            ),
            ({ segment }) => segment,
          )
        : Array.from(word);
    for (const letter of letters) {
      if (line && !fits(line + letter)) {
        lines.push(line);
        line = '';
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function layout(ctx: CanvasRenderingContext2D, rows: Row[], words: Words) {
  const pages: Block[][] = [];
  let page: Block[] = [];
  let section = '';
  let used = headerHeight;
  const available = maxHeight - pageFooter;
  const startPage = () => {
    pages.push(page);
    page = [];
    used = headerHeight;
    section = '';
  };
  for (const row of rows) {
    const nameWidth =
      right -
      padding -
      (row.amount ? amountWidth + gap : 0) -
      (row.art ? artWidth + gap : 0);
    const lines: TextLine[] = [
      ...wrap(ctx, row.name, nameWidth, ingredient).map((text) => ({
        text,
        font: ingredient,
        color: palette.ink,
      })),
      ...wrap(
        ctx,
        row.review ? words.review : (row.note ?? ''),
        nameWidth,
        regular,
      ).map((text) => ({
        text,
        font: regular,
        color: row.review ? palette.review : palette.muted,
      })),
    ];
    const amount = row.amount
      ? wrap(ctx, row.amount, amountWidth, amountFont)
      : [];
    const sectionLabel = wrap(ctx, row.section, right - padding, heading);
    // Keep arbitrarily long text in the row by splitting at measured line boundaries.
    let offset = 0;
    const lineCount = Math.max(1, lines.length, amount.length);
    while (offset < lineCount) {
      let sectionHeight =
        section === row.section ? 0 : 20 + sectionLabel.length * 28;
      let capacity = Math.floor(
        (available - used - sectionHeight - 16) / lineHeight,
      );
      const art = offset === 0 ? row.art : undefined;
      const height = Math.max(
        art ? 72 : 0,
        (lineCount - offset) * lineHeight + 16,
      );
      if (
        page.length &&
        (capacity < 2 ||
          (art && used + sectionHeight + 72 > available) ||
          (height <= available - headerHeight - 48 &&
            used + sectionHeight + height > available))
      ) {
        startPage();
        sectionHeight = 20 + sectionLabel.length * 28;
        capacity = Math.floor(
          (available - used - sectionHeight - 16) / lineHeight,
        );
      }
      if (section !== row.section) {
        page.push({
          heading: sectionLabel.join('\n'),
          height: sectionHeight,
          legend: rows.some((item) => item.art && item.section === row.section),
        });
        section = row.section;
        used += sectionHeight;
      }
      const take = Math.max(1, Math.min(capacity, lineCount - offset));
      const blockHeight = Math.max(art ? 72 : 0, take * lineHeight + 16);
      page.push({
        lines: lines.slice(offset, offset + take),
        amount: amount.slice(offset, offset + take),
        art,
        height: blockHeight,
      });
      used += blockHeight;
      offset += take;
      if (offset < lineCount) startPage();
    }
  }
  if (page.length) pages.push(page);
  return pages;
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function rectangle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  radius = 0,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function circle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  source: ImageSource,
  words: Words,
  logo: HTMLImageElement,
  icon: HTMLImageElement,
) {
  ctx.drawImage(logo, padding, 24, 133, 29);
  const titleFont = '700 50px "Space Grotesk", sans-serif';
  ctx.font = titleFont;
  const accentIndex = words.titleSecond.lastIndexOf(' ') + 1;
  const prefixWidth = ctx.measureText(
    words.titleSecond.slice(0, accentIndex),
  ).width;
  const accentWidth = ctx.measureText(
    words.titleSecond.slice(accentIndex),
  ).width;
  rectangle(ctx, padding + prefixWidth, 174, accentWidth, 7, palette.lime, 2);
  text(ctx, words.titleFirst, padding, 76, titleFont, palette.ink);
  text(ctx, words.titleSecond, padding, 124, titleFont, palette.ink);
  circle(ctx, 461, 104, 45, palette.lime);
  ctx.save();
  ctx.translate(356, 168);
  ctx.rotate(Math.PI / 5);
  rectangle(ctx, -17, -17, 34, 34, palette.coral, 5);
  ctx.restore();
  ctx.save();
  // The tall measuring jug fills its box, so it is drawn smaller than the
  // old wide cup to keep the lime sun and the coral tile in view.
  ctx.translate(418, 122);
  ctx.rotate(-Math.PI / 16);
  ctx.drawImage(icon, -64, -64, 128, 128);
  ctx.restore();
  ctx.strokeStyle = palette.muted;
  for (const [x, y] of [
    [490, 182],
    [499, 177],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(355, 88);
  ctx.rotate(-Math.PI / 6);
  rectangle(ctx, -12, -2, 24, 5, palette.brand);
  ctx.restore();

  rectangle(ctx, padding, 213, right - padding, 67, palette.plum, 13);
  rectangle(ctx, 76, 226, 1, 42, '#786897');
  for (const y of [228, 246, 264])
    rectangle(
      ctx,
      43,
      y,
      y === 246 ? 10 : 15,
      2,
      y === 246 ? palette.lime : palette.lavender,
      1,
    );
  circle(ctx, 61, 247, 3.5, palette.lime);
  let x = 89;
  const old = source.original ? source.original + ' →' : '';
  const valueFont = '700 45px "Space Grotesk", sans-serif';
  const oldFont = '700 21px "Space Grotesk", sans-serif';
  if (old) {
    text(ctx, old, x, 246, oldFont, palette.lavender);
    x += ctx.measureText(old).width + 8;
  }
  if (source.basis) {
    const smallFont = '400 12px "DM Sans", sans-serif';
    const basis = wrap(ctx, source.basis, right - x - 13, smallFont);
    text(
      ctx,
      basis.length === 1 ? basis[0] : basis[0] + '…',
      x,
      219,
      smallFont,
      palette.lavender,
    );
  }
  const label = source.unit ? ' ' + source.unit : '';
  const value = source.value;
  ctx.font = valueFont;
  if (ctx.measureText(value).width > right - x - 90) {
    const fitting = wrap(ctx, value, right - x - 16, amountFont);
    for (const [index, line] of fitting.slice(0, 2).entries())
      text(ctx, line, x, 234 + index * 19, amountFont, palette.lime);
  } else {
    text(ctx, value, x, 224 + (source.basis ? 8 : 0), valueFont, palette.lime);
    x += ctx.measureText(value).width + 4;
    text(
      ctx,
      label,
      x,
      249 + (source.basis ? 4 : 0),
      ingredient,
      palette.white,
    );
  }
}

async function encode(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG unavailable'))),
      'image/png',
    );
  });
}

export async function renderRecipeImages(source: ImageSource, words: Words) {
  const rows = snapshot(source, words);
  const { logo, icon } = await prepareImageAssets();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const pages = layout(ctx, rows, words);
  const files: Blob[] = [];
  try {
    for (const [index, page] of pages.entries()) {
      const height =
        headerHeight +
        pageFooter +
        page.reduce((total, block) => total + block.height, 0);
      canvas.width = width * 2;
      canvas.height = height * 2;
      ctx.scale(2, 2);
      ctx.textBaseline = 'top';
      rectangle(ctx, 0, 0, width, height, palette.paper);
      drawHeader(ctx, source, words, logo, icon);
      let y = headerHeight;
      for (const block of page) {
        if (block.heading) {
          const titleLines = block.heading.split('\n');
          for (const [lineIndex, line] of titleLines.entries())
            text(
              ctx,
              line,
              padding,
              y + 9 + lineIndex * 28,
              heading,
              palette.ink,
            );
          if (block.legend && titleLines.length === 1) {
            const legendFont = '650 13px "DM Sans", sans-serif';
            ctx.font = legendFont;
            const legendLeft = right - ctx.measureText(words.green).width;
            rectangle(ctx, legendLeft - 16, y + 17, 10, 10, palette.green, 2);
            text(
              ctx,
              words.green,
              legendLeft,
              y + 15,
              legendFont,
              palette.greenLine,
            );
          }
        } else {
          for (const [lineIndex, line] of (block.lines ?? []).entries())
            text(
              ctx,
              line.text,
              padding,
              y + 8 + lineIndex * lineHeight,
              line.font,
              line.color,
            );
          ctx.textAlign = 'right';
          for (const [lineIndex, line] of (block.amount ?? []).entries())
            text(
              ctx,
              line,
              right,
              y + 8 + lineIndex * lineHeight,
              amountFont,
              palette.exact,
            );
          ctx.textAlign = 'left';
          if (block.art) {
            const images = await Promise.all(block.art.drawings.map(loadImage));
            const center = right - amountWidth - gap - artWidth / 2;
            const left = center - (images.length * 38 - 3) / 2;
            for (const [artIndex, image] of images.entries())
              ctx.drawImage(image, left + artIndex * 38, y + 10, 35, 41);
            if (block.art.count) {
              const countFont = '700 11px "Space Grotesk", sans-serif';
              const count = wrap(ctx, block.art.count, 70, countFont)[0];
              text(ctx, count, left + 6, y + 50, countFont, palette.exact);
            }
          }
        }
        y += block.height;
        rectangle(ctx, padding, y, right - padding, 1, palette.line);
      }
      if (page.some((block) => block.art))
        text(
          ctx,
          words.estimate,
          padding,
          y + 16,
          '400 12px "DM Sans", sans-serif',
          palette.muted,
        );
      if (pages.length > 1) {
        ctx.textAlign = 'right';
        text(
          ctx,
          words.page
            .replace('{page}', String(index + 1))
            .replace('{total}', String(pages.length)),
          right,
          y + 16,
          '650 12px "DM Sans", sans-serif',
          palette.muted,
        );
        ctx.textAlign = 'left';
      }
      files.push(await encode(canvas));
    }
    return files;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
