import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { build } from 'vite';

const target = argv[2];
if (!target) throw new Error('Provide an output path for the standalone HTML.');

const here = new URL('.', import.meta.url);
const read = (name) => readFile(new URL(name, here), 'utf8');
const dataUrl = async (file, mime) =>
  'data:' +
  mime +
  ';base64,' +
  (await readFile(new URL(file, here))).toString('base64');

const [
  layout,
  stylesheet,
  icon,
  dmSans,
  spaceGrotesk,
  dmLicense,
  spaceLicense,
  built,
] = await Promise.all([
  read('prototype.html'),
  read('prototype.css'),
  dataUrl('icono-propuesto.webp', 'image/webp'),
  dataUrl('../../../public/fonts/DMSans.woff2', 'font/woff2'),
  dataUrl('../../../public/fonts/SpaceGrotesk.woff2', 'font/woff2'),
  read('../../../public/fonts/DMSans-OFL.txt'),
  read('../../../public/fonts/SpaceGrotesk-OFL.txt'),
  build({
    configFile: false,
    root: fileURLToPath(here),
    publicDir: false,
    logLevel: 'error',
    build: {
      target: 'es2022',
      write: false,
      lib: {
        entry: fileURLToPath(new URL('prototype.ts', here)),
        name: 'RecipeResizerPrototype',
        formats: ['iife'],
      },
    },
  }),
]);

const bundle = (Array.isArray(built) ? built : [built])
  .flatMap((part) => part.output)
  .find((part) => part.type === 'chunk' && part.isEntry);
if (!bundle || bundle.type !== 'chunk')
  throw new Error('Prototype entry bundle missing');

const css = stylesheet
  .replace('DM_SANS_ASSET', dmSans)
  .replace('SPACE_GROTESK_ASSET', spaceGrotesk);
const script = bundle.code.replace(/<\/script/gi, '<\\/script');
const html = layout
  .replace('ICON_ASSET', () => icon)
  .replace('/* PROTOTYPE_STYLES */', () => css)
  .replace('/* PROTOTYPE_SCRIPT */', () => script)
  .replace('FONT_LICENSES', () => dmLicense + '\n\n' + spaceLicense);
await mkdir(dirname(resolve(target)), { recursive: true });
await writeFile(target, html);
