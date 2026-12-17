/**
 * Test files and readers for the outputs, independent of the code under test:
 * PDFs with a marker text on each page (made with pdf-lib), and readers for
 * PDF text and rotation (pdf.js in Node), JPG size and STORE ZIP entries.
 */
import { createHash } from 'node:crypto';
import { PDFDocument, PDFName, PDFNumber, StandardFonts } from 'pdf-lib';

export const LETTER = [612, 792] as const;

/** A PDF whose page k reads `${marker}${k}`, with document data to drop. */
export async function markerPdf(marker: string, pages: number) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Secret title ${marker}`);
  doc.setAuthor('Secret Author');
  doc.setCreator('Secret Creator');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let k = 1; k <= pages; k++) {
    const page = doc.addPage([...LETTER]);
    page.drawText(`${marker}${k}`, { x: 72, y: 700, size: 40, font });
  }
  return Buffer.from(await doc.save());
}

/**
 * A PDF of `pages` pages drawn with shapes only: it needs no font, so the
 * viewer shows it without the extra resources of A3 (for the offline test).
 */
export async function shapesPdf(pages: number) {
  const doc = await PDFDocument.create();
  doc.setAuthor('Secret Author');
  for (let k = 1; k <= pages; k++) {
    const page = doc.addPage([...LETTER]);
    for (let bar = 0; bar < k; bar++)
      page.drawRectangle({ x: 72 + bar * 40, y: 600, width: 24, height: 120 });
  }
  return Buffer.from(await doc.save());
}

export interface ReadPage {
  readonly text: string;
  readonly rotation: number;
  readonly width: number;
  readonly height: number;
}

export async function readPdf(bytes: Uint8Array) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: false,
    disableFontFace: true,
    verbosity: 0,
  }).promise;
  const pages: ReadPage[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const [x0, y0, x1, y1] = page.view;
    pages.push({
      text: content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .trim(),
      rotation: page.rotate,
      width: x1! - x0!,
      height: y1! - y0!,
    });
  }
  const { info } = (await doc.getMetadata()) as {
    info: Record<string, unknown>;
  };
  await doc.loadingTask.destroy();
  return { pages, info };
}

/** Width and height from a JPG's start-of-frame marker. */
export function jpgSize(bytes: Uint8Array) {
  let at = 2;
  while (at < bytes.length) {
    if (bytes[at] !== 0xff) throw new Error('Not a JPG marker');
    const marker = bytes[at + 1]!;
    const length = (bytes[at + 2]! << 8) | bytes[at + 3]!;
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: (bytes[at + 5]! << 8) | bytes[at + 6]!,
        width: (bytes[at + 7]! << 8) | bytes[at + 8]!,
      };
    }
    at += 2 + length;
  }
  throw new Error('No frame in JPG');
}

/** Entries of a STORE-only ZIP, read from its central directory. */
export function unzip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  if (view.getUint32(end, true) !== 0x06054b50) throw new Error('Not a ZIP');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const entries: { name: string; data: Uint8Array }[] = [];
  for (let i = 0; i < count; i++) {
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const offset = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(
      bytes.subarray(at + 46, at + 46 + nameLength),
    );
    const start = offset + 30 + view.getUint16(offset + 26, true);
    entries.push({ name, data: bytes.subarray(start, start + size) });
    at += 46 + nameLength;
  }
  return entries;
}

const PAD = Buffer.from(
  '28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a',
  'hex',
);

function padded(password: string) {
  return Buffer.concat([Buffer.from(password, 'latin1'), PAD]).subarray(0, 32);
}

function rc4(key: Buffer, data: Buffer) {
  const s = [...Array(256).keys()];
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + s[i]! + key[i % key.length]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
  }
  const out = Buffer.alloc(data.length);
  for (let k = 0, i = 0, j = 0; k < data.length; k++) {
    i = (i + 1) & 255;
    j = (j + s[i]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
    out[k] = data[k]! ^ s[(s[i]! + s[j]!) & 255]!;
  }
  return out;
}

/**
 * A one-page PDF under the standard security handler (40-bit RC4, revision 2),
 * written by hand so no new tool is needed (Q9). With `open`, it asks for a
 * password to open; without it, it opens but forbids printing and copying.
 * It holds no strings or streams, so nothing else has to be encrypted.
 */
export function protectedPdf({ open }: { open: boolean }) {
  const md5 = (...parts: Buffer[]) =>
    createHash('md5').update(Buffer.concat(parts)).digest();
  const user = open ? 'abrir' : '';
  const id = Buffer.from('0123456789abcdef0123456789abcdef', 'hex');
  const permissions = -3904; // no print, modify, copy or notes
  const owner = rc4(md5(padded('dueño')).subarray(0, 5), padded(user));
  const p = Buffer.alloc(4);
  p.writeInt32LE(permissions);
  const key = md5(padded(user), owner, p, id).subarray(0, 5);
  const check = rc4(key, PAD);
  const hex = (bytes: Buffer) => `<${bytes.toString('hex')}>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>',
    `<< /Filter /Standard /V 1 /R 2 /O ${hex(owner)} /U ${hex(check)} /P ${permissions} >>`,
  ];
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets)
    body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Encrypt 4 0 R /ID [${hex(id)} ${hex(id)}] >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, 'latin1');
}

/**
 * A hand-written PDF from its numbered objects (`1 0 obj` first), with a
 * correct cross-reference table: for the malformed files of TP-09.
 */
export function rawPdf(objects: readonly string[]) {
  let body = '%PDF-1.7\n';
  const offsets: number[] = [];
  objects.forEach((object, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  body += `startxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, 'latin1');
}

/** A PDF stream object holding `data`. */
export const rawStream = (dictionary: string, data: string) =>
  `<< ${dictionary} /Length ${data.length} >>\nstream\n${data}\nendstream`;

/** One page per angle, each with its own /Rotate, even invalid ones. */
export async function rotatedPdf(angles: readonly number[]) {
  const doc = await PDFDocument.create();
  for (const angle of angles) {
    const page = doc.addPage([...LETTER]);
    page.drawRectangle({ x: 72, y: 600, width: 40, height: 120 });
    page.node.set(PDFName.of('Rotate'), PDFNumber.of(angle));
  }
  return Buffer.from(await doc.save());
}
