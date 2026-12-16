/**
 * Test files and readers for the outputs, independent of the code under test:
 * PDFs with a marker text on each page (made with pdf-lib), and readers for
 * PDF text and rotation (pdf.js in Node), JPG size and STORE ZIP entries.
 */
import { PDFDocument, StandardFonts } from 'pdf-lib';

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
