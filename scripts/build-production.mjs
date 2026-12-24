import {build} from 'esbuild';
import {copyFile,mkdir,writeFile,rm} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync} from 'node:zlib';
import {buildPress} from './build-press.mjs';
import deck from '../assets/cards.json' with {type:'json'};

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,'dist/production');
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
const html=await buildPress({offline:false,gpt:true,versioned:true});
await writeFile(resolve(out,'index.html'),html);
await writeFile(resolve(out,'index.html.br'),brotliCompressSync(html));
await build({
  entryPoints:[resolve(root,'scripts/production.mjs')],outfile:resolve(out,'app.mjs'),
  platform:'node',target:'node24',format:'esm',bundle:true,
});
// Ship only published assets and the deck, never a working tree or a local ledger.
const assets=new Set([...html.matchAll(/\.\/press-assets\/([\w/-]+\.(?:svg|jpg|webp|woff2))/g)]
  .map(([,file])=>'src/press/assets/'+file));
if(!assets.size || deck.length!==78)throw Error('배포 자료를 확인하세요.');
for(const file of ['index.html','admin.css','admin.js'])assets.add('src/admin/'+file);
for(const {id} of deck)assets.add('assets/art/'+id+'.webp');
for(const name of ['a','b','c'])assets.add('assets/report-cover-'+name+'.webp');
for(const file of assets){
  const dest=resolve(out,file);
  await mkdir(dirname(dest),{recursive:true});
  await copyFile(resolve(root,file),dest);
}
console.log('dist/production · '+assets.size+' assets');
