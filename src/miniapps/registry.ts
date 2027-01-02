import {
  validateRegistry,
  type MiniappRegistration,
} from '../lib/miniapp-registry';
import { metadata as copiaSegura } from './copia-segura/metadata';
import { metadata as cuentasClaras } from './cuentas-claras/metadata';
import { metadata as minifoto } from './minifoto/metadata';
import { metadata as planB } from './plan-b/metadata';
import { metadata as recipeResizer } from './receta-a-medida/metadata';
import { metadata as sopesa } from './sopesa/metadata';
import { metadata as tallerPdf } from './taller-pdf/metadata';

// A real tool is added only after its own approval. Test fixtures live in tests/.
// Published entry: { descriptor: metadata, loadEntry: () => import('./tool/entry.astro') }
// Step-by-step guide: docs/guides/miniapps.md
export const miniappRegistry = validateRegistry([
  { descriptor: planB, loadEntry: () => import('./plan-b/entry.astro') },
  {
    descriptor: recipeResizer,
    loadEntry: () => import('./receta-a-medida/entry.astro'),
  },
  { descriptor: sopesa, loadEntry: () => import('./sopesa/entry.astro') },
  { descriptor: minifoto, loadEntry: () => import('./minifoto/entry.astro') },
  {
    descriptor: cuentasClaras,
    loadEntry: () => import('./cuentas-claras/entry.astro'),
  },
  {
    descriptor: tallerPdf,
    loadEntry: () => import('./taller-pdf/entry.astro'),
  },
  {
    descriptor: copiaSegura,
    loadEntry: () => import('./copia-segura/entry.astro'),
  },
] satisfies readonly MiniappRegistration[]);
