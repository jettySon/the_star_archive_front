import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,transform} from 'esbuild';

const root=new URL('../src/press/',import.meta.url);
const read=file=>readFile(new URL(file,root),'utf8');
async function bundle(file,globalName){
  const result=await build({entryPoints:[fileURLToPath(new URL(file,root))],write:false,
    bundle:true,format:'iife',globalName,jsx:'automatic',target:'es2022',charset:'utf8',minify:true,
    define:{'process.env.NODE_ENV':'"production"'}});
  return result.outputFiles[0].text;
}
export async function buildPress({offline=true,gpt=false,versioned=false}={}){
  const mime={'.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
  const files=await readdir(new URL('assets/',root),{recursive:true});
  const assets={};
  for(const file of files.sort()){
    // Keep the superseded illustrations and brush proofs out of the downloadable edition.
    if(['PressKR.woff2','press/arcana.webp','press/almanac.webp','press/wax.webp','press/fortuna-leaves.webp'].includes(file) || (file.startsWith('titles/') && file.endsWith('.webp')))continue;
    const type=mime[extname(file)];
    if(type)assets[file]=!offline?'./press-assets/'+file:'data:'+type+';base64,'+(await readFile(new URL('assets/'+file,root))).toString('base64');
  }
  // The local preview fetches only the chosen face. Embed the same plates for file:// builds.
  if(offline){
    const deck=JSON.parse(await read('../../assets/cards.json'));
    for(const {id} of deck){
      const file='art/'+id+'.webp';
      assets[file]='data:image/webp;base64,'+(await readFile(new URL('../../assets/'+file,root))).toString('base64');
    }
  }
  const [template,sky,app,styles,scripts]=await Promise.all([
    read('../../index.html'),bundle('sky.ts','pressSky'),bundle('main.tsx'),
    Promise.all(['interior.css','press.css','cover.css','editions.css','oracle.css','controls.css'].map(read)),
    Promise.all(['interior.js','readings.js','bridge.js'].map(read))
  ]);
  const licenses=await Promise.all(['licenses.txt','assets/ArchiveSerif-LICENSE.txt','../../node_modules/three/LICENSE'].map(read));
  const rules=styles.join('\n');
  const css='/*\n'+licenses.join('\n')+'\n*/\n'+
    (versioned?(await transform(rules,{loader:'css',minifyWhitespace:true,charset:'utf8'})).code:rules);
  // The classic scripts share globals with inline handlers. Preserve their names.
  const classic=scripts.join('\n');
  const runtime=[sky,'const {lunarState}=pressSky;', 'const assets='+JSON.stringify(assets)+';const asset=name=>assets[name];',
    offline ? 'document.getElementById("press-styles").textContent='+JSON.stringify(css)+String.raw`.replace(/url\(assets\/([^)]+)\)/g,(_,key)=>'url('+asset(key)+')');` : '',
    versioned?(await transform(classic,{minify:true,charset:'utf8',target:'es2022'})).code:classic].join('\n');
  if(/<\/script/i.test(runtime+app))throw Error('Unexpected script terminator');
  return template
    .replace('data-gpt="off"', !offline && gpt ? 'data-gpt="enabled"' : 'data-gpt="off"')
    .replace('/*STYLES*/',()=>offline?'':css.replaceAll('url(assets/','url(./press-assets/'))
    .replace('/*RUNTIME*/',()=>runtime)
    .replace(/\/\*REACT\*\/[^\n]*/,()=>app);
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=new URL('../dist/',import.meta.url);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('press.html',dir),await buildPress());
  console.log('dist/press.html');
}
