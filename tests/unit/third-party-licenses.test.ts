/**
 * Third-party license texts published with the site (ADR-MMA-031 A9, Q11 of
 * TP-01): each file in `public/licenses/` is the exact copy of the one the
 * installed package ships, and the credits page links every one of them.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getLegal } from '../../src/i18n/legal';
import { locales } from '../../src/lib/locales';

const root = join(import.meta.dirname, '../..');

/** Published name → the license file inside `node_modules`. */
const sources: Readonly<Record<string, string>> = {
  'pdfjs.txt': 'pdfjs-dist/LICENSE',
  'adobe-cmaps.txt': 'pdfjs-dist/cmaps/LICENSE',
  'openjpeg.txt': 'pdfjs-dist/wasm/LICENSE_OPENJPEG',
  'pdfjs-openjpeg.txt': 'pdfjs-dist/wasm/LICENSE_PDFJS_OPENJPEG',
  'pdfium-jbig2.txt': 'pdfjs-dist/wasm/LICENSE_JBIG2',
  'pdfjs-jbig2.txt': 'pdfjs-dist/wasm/LICENSE_PDFJS_JBIG2',
  'foxit-fonts.txt': 'pdfjs-dist/standard_fonts/LICENSE_FOXIT',
  'liberation-fonts.txt': 'pdfjs-dist/standard_fonts/LICENSE_LIBERATION',
  'pdf-lib.txt': 'pdf-lib/LICENSE.md',
  'pdf-lib-standard-fonts.txt': '@pdf-lib/standard-fonts/LICENSE.md',
  'pdf-lib-upng.txt': '@pdf-lib/upng/LICENSE',
  'pako.txt': 'pako/LICENSE',
  'tslib.txt': 'tslib/LICENSE.txt',
  // PL-01 · P6: the platform runtimes the site ships.
  'react.txt': 'react/LICENSE',
  'astro.txt': 'astro/LICENSE',
  'tailwindcss.txt': 'tailwindcss/LICENSE',
};

/** Shipped packages whose license is word for word one already published. */
const sameText: Readonly<Record<string, string>> = {
  'react-dom/LICENSE': 'react.txt',
  'scheduler/LICENSE': 'react.txt',
  '@astrojs/react/LICENSE': 'astro.txt',
};

const published = readdirSync(join(root, 'public/licenses')).sort();

describe('third-party license texts', () => {
  it('publishes exactly the mapped files', () => {
    expect(published).toEqual(Object.keys(sources).sort());
  });

  it.each(Object.entries(sources))(
    '%s is the copy of node_modules/%s',
    (name, source) => {
      expect(readFileSync(join(root, 'public/licenses', name))).toEqual(
        readFileSync(join(root, 'node_modules', source)),
      );
    },
  );

  it.each(Object.entries(sameText))(
    'node_modules/%s is word for word the published %s',
    (source, name) => {
      expect(readFileSync(join(root, 'node_modules', source))).toEqual(
        readFileSync(join(root, 'public/licenses', name)),
      );
    },
  );

  it.each(locales)('the %s credits page links every license text', (locale) => {
    const text = JSON.stringify(getLegal(locale).credits);
    for (const name of published) expect(text).toContain(`(/licenses/${name})`);
  });
});
