/**
 * Output with pdf-lib (ADR-MMA-031, A2). Runs inside the writer worker; kept
 * free of worker globals so it can also be measured on its own.
 */
import {
  degrees,
  EncryptedPDFError,
  PDFDocument,
  StandardFonts,
  type PDFPage,
} from 'pdf-lib';
import { placePhoto, type SheetOptions } from '../domain/sheet';
import type { TablePage } from '../domain/table';
import type { WriterSource } from './protocol';

export class WriteProblem extends Error {
  constructor(readonly problem: 'protected' | 'damaged') {
    super(problem);
  }
}

async function openPdf(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    // Without ignoreEncryption, any encrypted PDF is refused (D-T6).
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    if (error instanceof EncryptedPDFError) throw new WriteProblem('protected');
    throw new WriteProblem('damaged');
  }
}

/** A new document that copies no document data from the sources. */
async function blank(): Promise<PDFDocument> {
  const out = await PDFDocument.create({ updateMetadata: false });
  out.setProducer('pdf-lib');
  return out;
}

export async function buildPdf(
  sources: readonly WriterSource[],
  pages: readonly TablePage[],
  sheet: SheetOptions,
): Promise<Uint8Array> {
  const out = await blank();
  const byId = new Map(sources.map((source) => [source.id, source]));
  // Copy each source's pages once, in one batch, then lay them out in table order.
  const copied = new Map<string, Map<number, PDFPage[]>>();
  for (const source of sources) {
    if (source.kind !== 'pdf') continue;
    const wanted = [
      ...new Set(
        pages
          .filter((page) => page.sourceId === source.id)
          .map((page) => page.sourceIndex),
      ),
    ];
    if (wanted.length === 0) continue;
    const doc = await openPdf(new Uint8Array(await source.file.arrayBuffer()));
    // A page used twice needs two copies.
    const counts = new Map<number, number>();
    for (const page of pages) {
      if (page.sourceId === source.id) {
        counts.set(page.sourceIndex, (counts.get(page.sourceIndex) ?? 0) + 1);
      }
    }
    const indices = wanted.flatMap((index) =>
      Array.from({ length: counts.get(index) ?? 1 }, () => index),
    );
    const copies = await out.copyPages(doc, indices);
    const bucket = new Map<number, PDFPage[]>();
    indices.forEach((index, i) => {
      const list = bucket.get(index) ?? [];
      list.push(copies[i]!);
      bucket.set(index, list);
    });
    copied.set(source.id, bucket);
  }
  const images = new Map<
    string,
    Awaited<ReturnType<PDFDocument['embedJpg']>>
  >();
  for (const page of pages) {
    const source = byId.get(page.sourceId);
    if (!source) throw new WriteProblem('damaged');
    if (source.kind === 'pdf') {
      const copy = copied.get(source.id)?.get(page.sourceIndex)?.shift();
      if (!copy) throw new WriteProblem('damaged');
      copy.setRotation(degrees((copy.getRotation().angle + page.turn) % 360));
      out.addPage(copy);
      continue;
    }
    let image = images.get(source.id);
    if (!image) {
      // A JPG is embedded byte for byte: no recompression (ficha, «Fidelidad»).
      const bytes = new Uint8Array(await source.file.arrayBuffer());
      image =
        source.kind === 'jpg'
          ? await out.embedJpg(bytes)
          : await out.embedPng(bytes);
      images.set(source.id, image);
    }
    const place = placePhoto(image.width, image.height, sheet);
    const target = out.addPage([place.pageWidth, place.pageHeight]);
    target.drawImage(image, {
      x: place.x,
      y: place.y,
      width: place.width,
      height: place.height,
    });
    if (page.turn) target.setRotation(degrees(page.turn));
  }
  return out.save();
}

/** The two fictitious documents of the example (D-T9). Deterministic. */
export async function buildExample(): Promise<Uint8Array[]> {
  const contract = await blank();
  const font = await contract.embedFont(StandardFonts.Helvetica);
  const bold = await contract.embedFont(StandardFonts.HelveticaBold);
  const clauses = [
    'Primera. El arrendador entrega el departamento en buen estado.',
    'Segunda. La renta se paga los primeros cinco días de cada mes.',
    'Tercera. El inquilino cuida la cañería y avisa de cualquier daño.',
  ];
  clauses.forEach((clause, i) => {
    const page = contract.addPage([612, 792]);
    page.drawText('Contrato de renta', { x: 72, y: 700, size: 24, font: bold });
    page.drawText(`Página ${i + 1} de 3 · Documento ficticio`, {
      x: 72,
      y: 670,
      size: 11,
      font,
    });
    page.drawText(clause, { x: 72, y: 600, size: 13, font, maxWidth: 468 });
  });
  const proof = await blank();
  const proofFont = await proof.embedFont(StandardFonts.Helvetica);
  const proofBold = await proof.embedFont(StandardFonts.HelveticaBold);
  // Lying down: the text runs upwards and reads correctly after one turn right.
  const page = proof.addPage([612, 792]);
  page.drawText('Comprobante de domicilio', {
    x: 150,
    y: 72,
    size: 22,
    font: proofBold,
    rotate: degrees(90),
  });
  page.drawText('Calle Ñandú 123, Colonia Ficticia · Documento ficticio', {
    x: 190,
    y: 72,
    size: 12,
    font: proofFont,
    rotate: degrees(90),
  });
  return [await contract.save(), await proof.save()];
}
