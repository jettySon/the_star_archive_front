import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);

export async function buildAppScript() {
  const license = await readFile(new URL('node_modules/three/LICENSE', root), 'utf8');
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('src/app.tsx', root))],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    minifyWhitespace: true,
    legalComments: 'eof',
    banner: { js: `/* Three.js\n${license.trim()}\n*/` },
  });
  return outputFiles[0].text;
}

export async function buildPreview() {
  const assets = [
    'astral-field.webp', 'sun.webp', 'moon.webp', 'archive-paper.webp', 'archive-leather.webp',
    'study-plate.webp', 'study-plate-mobile.webp', 'sapphire-setting.webp', 'reading-night-sky.webp',
    'moonlit-desk.webp', 'deck-wax.webp', 'deck-diphylleia.woff2', 'deck-hahmlet.woff2',
    'reading-card-frame.webp', 'reading-title-ko.woff2', 'reading-title-year.woff2',
  ];
  const [html, css, deck, assetFiles, script, fontLicenses, ephemeris] = await Promise.all([
    readFile(new URL('index.html', root), 'utf8'),
    readFile(new URL('styles.css', root), 'utf8'),
    readFile(new URL('assets/cards.json', root), 'utf8'),
    Promise.all(assets.map(name => readFile(new URL(`assets/${name}`, root)))),
    buildAppScript(),
    readFile(new URL('assets/reading-font-licenses.txt', root), 'utf8'),
    readFile(new URL('assets/ephemeris.bin', root)).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    }),
  ]);
  if (/<\/script/i.test(script)) throw new Error('Unexpected script terminator in bundled preview');
  const json = deck.replaceAll('<', '\\u003c');
  const kernel = ephemeris
    ? `<script id="de440-data" type="application/octet-stream">${ephemeris.toString('base64')}</script>\n  `
    : '';
  const preview = html
    .replace('<link rel="stylesheet" href="./styles.css">', () => `<style>\n/*${fontLicenses}*/\n${css}</style>`)
    .replace('<script type="module" src="./src/app.mjs"></script>', () =>
      `${kernel}<script type="application/json" id="deck-data">${json}</script>\n  <script type="module">\n${script}</script>`);
  return assets.reduce((result, name, index) => {
    const mimeType = name.endsWith('.woff2') ? 'font/woff2' : 'image/webp';
    return result.replaceAll(`./assets/${name}`, `data:${mimeType};base64,${assetFiles[index].toString('base64')}`);
  }, preview);

}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const destination = resolve(process.argv[2] ?? fileURLToPath(new URL('dist/the-star-archive.html', root)));
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, await buildPreview());
  console.log(destination);
}
