import { describe, expect, it } from 'vitest';
import { es as commonEs } from '../../src/i18n/common/es';
import { es as legalEs } from '../../src/i18n/legal/es';
import { labels as cuentasLabels } from '../../src/miniapps/cuentas-claras/i18n/es';
import { metadata as cuentasClaras } from '../../src/miniapps/cuentas-claras/metadata';
import { labels as equiposLabels } from '../../src/miniapps/equipos-parejos/i18n/es';
import { metadata as equiposParejos } from '../../src/miniapps/equipos-parejos/metadata';
import { labels as minifotoLabels } from '../../src/miniapps/minifoto/i18n/es';
import { metadata as minifoto } from '../../src/miniapps/minifoto/metadata';
import { es as planBEs } from '../../src/miniapps/plan-b/i18n/es';
import { metadata as planB } from '../../src/miniapps/plan-b/metadata';
import {
  examples as recipeExamples,
  labels as recipeLabels,
} from '../../src/miniapps/receta-a-medida/copy';
import { metadata as recipe } from '../../src/miniapps/receta-a-medida/metadata';
import { exampleCopy } from '../../src/miniapps/sopesa/examples';
import {
  examples as sopesaExamples,
  labels as sopesaLabels,
} from '../../src/miniapps/sopesa/i18n/es';
import { labels as tallerLabels } from '../../src/miniapps/taller-pdf/i18n/es';
import { metadata as taller } from '../../src/miniapps/taller-pdf/metadata';

// Visible Spanish must be neutral Latin American Spanish: docs/standards/LANGUAGE.md.
// Each miniapp adds its Spanish dictionaries here.
const sources: Readonly<Record<string, unknown>> = {
  'src/i18n/common/es.ts': commonEs,
  'src/i18n/legal/es.ts': legalEs,
  'src/miniapps/cuentas-claras/i18n/es.ts': cuentasLabels,
  'src/miniapps/cuentas-claras/metadata.ts': cuentasClaras.copy.es,
  'src/miniapps/equipos-parejos/i18n/es.ts': equiposLabels,
  'src/miniapps/equipos-parejos/metadata.ts': equiposParejos.copy.es,
  'src/miniapps/minifoto/i18n/es.ts': minifotoLabels,
  'src/miniapps/minifoto/metadata.ts': minifoto.copy.es,
  'src/miniapps/plan-b/i18n/es.ts': planBEs,
  'src/miniapps/plan-b/metadata.ts': planB.copy.es,
  'src/miniapps/receta-a-medida/copy.ts': {
    examples: recipeExamples.es,
    labels: recipeLabels.es,
  },
  'src/miniapps/receta-a-medida/metadata.ts': recipe.copy.es,
  'src/miniapps/sopesa/i18n/es.ts': {
    examples: exampleCopy(sopesaExamples),
    labels: sopesaLabels,
  },
  'src/miniapps/taller-pdf/i18n/es.ts': tallerLabels,
  'src/miniapps/taller-pdf/metadata.ts': taller.copy.es,
};

const terms = [
  'móvil(?:es)?',
  'ordenador(?:es)?',
  'vídeos?',
  'costes?',
  'puls(?:a|ar|e|en|ando)',
  'cog(?:er|e|es|en)',
  'cojo',
  'vale(?! la pena)',
  'venga',
  'guay',
  'mola',
  'curr(?:o|ar)',
  'flip(?:o|as|ar)',
  'vosotr[oa]s',
  'vuestr[oa]s?',
  'os',
  'enhorabuena',
  'aparc(?:ar|a)',
  'zumos?',
  'patatas?',
  'bizcochos?',
  'gafas',
  'añad(?:ir|e|es|en|ido|ida|a)',
  'raci(?:ón|ones)',
  'ajustes (?:del?|de tu)',
  'comprueb(?:a|e)',
  'apetec(?:e|er)',
  'nada más \\p{L}+r(?:me|te|se|lo|la|nos)?',
  'botes?',
  'levadura química',
  'vasos? de yogur',
  'me hace ilusión',
  'me da igual',
];

const forbidden = new RegExp(
  `«|»|(?<![\\p{L}\\p{N}])(?:${terms.join('|')})(?![\\p{L}\\p{N}])`,
  'iu',
);

function* strings(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value))
    for (const [index, item] of value.entries())
      yield* strings(item, `${path}[${index}]`);
  else if (value && typeof value === 'object')
    for (const [key, item] of Object.entries(value))
      yield* strings(item, path ? `${path}.${key}` : key);
}

describe('neutral Latin American Spanish copy', () => {
  it.each(Object.entries(sources))(
    '%s has no Spain-specific terms or « » quotes',
    (_file, dictionary) => {
      const findings = [...strings(dictionary, '')].flatMap(([key, text]) => {
        const match = forbidden.exec(text.normalize('NFC'));
        return match ? [`${key}: "${match[0]}"`] : [];
      });
      expect(findings).toEqual([]);
    },
  );

  it.each([
    ['Pulsa el botón', 'Pulsa'],
    ['Usa el móvil', 'móvil'],
    ['Añadir recordatorio', 'Añadir'],
    ['Por raciones', 'raciones'],
    ['Escribe «hola»', '«'],
    ['Vale, empecemos', 'Vale'],
    ['lo hago nada más levantarme', 'nada más levantarme'],
  ])('detects %s', (text, term) => {
    expect(forbidden.exec(text)?.[0]).toBe(term);
  });

  it.each([
    'Vale la pena intentarlo',
    'Agregar una porción',
    'Usa el celular',
    'Ver ajuste',
    'Mostrando el último ajuste válido.',
    'Toca “Ajustar”',
    'Usa un frasco entero',
    'Costos claros',
  ])('accepts %s', (text) => {
    expect(forbidden.test(text)).toBe(false);
  });
});
