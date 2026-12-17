/**
 * pdf.js extra resources bundled by Vite inside the miniapp (ADR-MMA-031, A3
 * and A8). Only URL strings live here: each file is fetched only when a PDF
 * asks for it. The scripting engine (quickjs-eval) is never included.
 */
const pick = (files: Record<string, string>): ReadonlyMap<string, string> =>
  new Map(
    Object.entries(files).map(([path, url]) => [
      path.slice(path.lastIndexOf('/') + 1),
      url,
    ]),
  );

const cMaps = pick(
  import.meta.glob('/node_modules/pdfjs-dist/cmaps/*.bcmap', {
    query: '?url&no-inline',
    import: 'default',
    eager: true,
  }),
);
const standardFonts = pick(
  import.meta.glob(
    [
      '/node_modules/pdfjs-dist/standard_fonts/*.pfb',
      '/node_modules/pdfjs-dist/standard_fonts/*.ttf',
    ],
    { query: '?url&no-inline', import: 'default', eager: true },
  ),
);
const wasm = pick(
  import.meta.glob(
    [
      '/node_modules/pdfjs-dist/wasm/openjpeg.wasm',
      '/node_modules/pdfjs-dist/wasm/jbig2.wasm',
    ],
    { query: '?url&no-inline', import: 'default', eager: true },
  ),
);

const tables = {
  cMapUrl: cMaps,
  standardFontDataUrl: standardFonts,
  wasmUrl: wasm,
} as const;

type Kind = keyof typeof tables;

/** Counts of each kind, for the prototype report. */
export const resourceCounts = {
  cMaps: cMaps.size,
  standardFonts: standardFonts.size,
  wasm: wasm.size,
};

/**
 * Replaces pdf.js' fetch by base URL: Vite gives every file its own hashed
 * name, so each name is translated to its generated URL. Same origin only.
 */
export class BundledDataFactory {
  async fetch({
    kind,
    filename,
  }: {
    kind: string;
    filename: string;
  }): Promise<Uint8Array> {
    const url = tables[kind as Kind]?.get(filename);
    if (!url) throw new Error(`Missing ${kind} resource: ${filename}`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Unable to load ${filename}`);
    return new Uint8Array(await response.arrayBuffer());
  }
}
