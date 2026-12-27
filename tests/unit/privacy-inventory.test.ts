import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getLegal, publishedStorageKeys } from '../../src/i18n/legal';
import { appearanceKey } from '../../src/lib/appearance';
import { storageKey as cuentasClarasKey } from '../../src/miniapps/cuentas-claras/domain/stored';
import { storageKey as equiposParejosKey } from '../../src/miniapps/equipos-parejos/domain/roster';
import { sessionKey as planBKey } from '../../src/miniapps/plan-b/browser/session';
import { sessionKey as recipeKey } from '../../src/miniapps/receta-a-medida/browser/session';
import { sessionKey as sopesaKey } from '../../src/miniapps/sopesa/browser/session';

// PRIV-01 (LG-01): the storage table on the privacy page must match the code.
// A miniapp that adds, renames or drops a browser storage key updates
// src/i18n/legal/es.ts and en.ts in the same change.
const knownKeys = {
  [appearanceKey]: 'local',
  [cuentasClarasKey]: 'local',
  [equiposParejosKey]: 'local',
  [planBKey]: 'session',
  [recipeKey]: 'session',
  [sopesaKey]: 'session',
} as const;

const root = join(import.meta.dirname, '../..');

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory())
      return name === 'tests' ? [] : sourceFiles(path);
    return /\.(?:ts|tsx|astro)$/.test(name) ? [path] : [];
  });
}

function keysInSource(): Set<string> {
  const keys = new Set<string>();
  const literal = /['"`](miminiapp\.[A-Za-z0-9._-]+)['"`]/g;
  for (const file of sourceFiles(join(root, 'src'))) {
    if (relative(root, file).startsWith(join('src', 'i18n', 'legal'))) continue;
    for (const match of readFileSync(file, 'utf8').matchAll(literal))
      keys.add(match[1] ?? '');
  }
  return keys;
}

describe('privacy page storage inventory', () => {
  it('publishes exactly the browser storage keys found in the source', () => {
    expect([...keysInSource()].sort()).toEqual(
      [...publishedStorageKeys].sort(),
    );
  });

  it('publishes the real key constants with their storage area', () => {
    for (const locale of ['es', 'en'] as const) {
      const entries = getLegal(locale).privacy.storage.entries;
      expect(Object.keys(entries).sort()).toEqual(
        Object.keys(knownKeys).sort(),
      );
      for (const [key, area] of Object.entries(knownKeys))
        expect(entries[key]?.area).toBe(area);
    }
  });
});
