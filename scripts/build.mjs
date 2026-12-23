import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPress} from './build-press.mjs';

export const buildPreview = () => buildPress({offline:true});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = fileURLToPath(new URL('../dist/', import.meta.url));
  const targets = process.argv[2] ? [resolve(process.argv[2])]
    : ['index.html','the-star-archive.html','press.html'].map(file => resolve(dir,file));
  const html = await buildPreview();
  for (const target of targets) {
    await mkdir(dirname(target), {recursive:true});
    await writeFile(target, html);
    console.log(target);
  }
}
