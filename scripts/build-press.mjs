import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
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
    if(file.startsWith('press/intro-'))continue;
    if(offline&&/^(press\/(fast|web)-|deck\/thumb-)/.test(file))continue;
    // Keep the superseded illustrations and brush proofs out of the downloadable edition.
    if(['PressKR.woff2','press/arcana.webp','press/almanac.webp','press/wax.webp','press/fortuna-leaves.webp'].includes(file) || (file.startsWith('titles/') && file.endsWith('.webp')))continue;
    const type=mime[extname(file)];
    if(type)assets[file]=!offline?'./press-assets/'+file:'data:'+type+';base64,'+(await readFile(new URL('assets/'+file,root))).toString('base64');
  }
  if(offline||versioned){
    const deck=JSON.parse(await read('../../assets/cards.json'));
    for(const {id} of deck){
      const file='art/'+id+'.webp';
      assets[file]=offline?'data:image/webp;base64,'+(await readFile(new URL('../../assets/'+file,root))).toString('base64'):'./assets/'+file;
    }
  }
  if(versioned&&!offline){
    for(const [file,url] of Object.entries(assets)){
      const path=file.startsWith('art/')?'../../assets/'+file:'assets/'+file;
      const hash=createHash('sha256').update(await readFile(new URL(path,root))).digest('hex');
      assets[file]=url+'?v='+hash.slice(0,16);
    }
  }
  const [template,sky,app,styles,scripts,scene,controls]=await Promise.all([
    read('../../index.html'),bundle('sky.ts','pressSky'),bundle('main.tsx'),
    Promise.all(['interior.css','press.css','cover.css','editions.css','oracle.css','controls.css'].map(read)),
    Promise.all(['interior.js','readings.js','bridge.js'].map(read)),
    read('arcana.html'),bundle('first-cover.ts','firstCover')
  ]);
  const licenses=await Promise.all(['licenses.txt','assets/ArchiveSerif-LICENSE.txt','../../node_modules/three/LICENSE'].map(read));
  const screen={};
  if(!offline){
    // The generated faces also bound the original fonts to their actual glyphs.
    styles[0]=styles[0].replace(/^@font-face\{font-family:PressKR;.*$/gm,'');
    styles.push(await read('web-cover.css'),await read('web-fonts.css'));
    for(const name of ['atlas-pass','cloud','desk','draw-atlas','envelope','fortuna-atlas','fortuna-book',
      'luna-natal','night-shore','night-vault','sol-pass','stationery','sun-dial']){
      screen['press/'+name+'.webp']='press/web-'+name+'.webp';
    }
    for(const name of ['annual','archive','letter'])screen[name+'.webp']='press/web-'+name+'.webp';
    screen['back.jpg']='press/web-back.webp';
    screen['press/nocturne.webp']='press/fast-night.webp';
    screen['press/natal-zodiac.webp']='press/fast-portraits.webp';
    screen['press/crescent.webp']='press/fast-crescent.webp';
    for(const [source,target] of Object.entries(screen)){
      if(!assets[source]||!assets[target])throw Error('Missing web artwork: '+source+' → '+target);
    }
  }
  const embedded={};
  if(!offline){
    // Small vector marks must be visible when their entrance animations begin.
    for(const name of ['titles/sky.svg','titles/again.svg','titles/card.svg','arrow.svg',
      'press/observatory-wide.svg','press/observatory-stack.svg']){
      embedded[name]='data:image/svg+xml;base64,'+(await readFile(new URL('assets/'+name,root))).toString('base64');
    }
  }
  const rules=styles.join('\n');
  const css='/*\n'+licenses.join('\n')+'\n*/\n'+
    (versioned?(await transform(rules,{loader:'css',minifyWhitespace:true,charset:'utf8'})).code:rules);
  // The classic scripts share globals with inline handlers. Preserve their names.
  const classic=scripts.join('\n');
  const runtime=[offline?controls:'',sky,'const {lunarState}=pressSky;', 'const assets='+JSON.stringify(assets)+';const screenArt='+JSON.stringify(screen)+';const embedded='+JSON.stringify(embedded)+';const asset=name=>embedded[name]??assets[screenArt[name]??name];',
    offline ? 'document.getElementById("press-styles").textContent='+JSON.stringify(css)+String.raw`.replace(/url\(assets\/([^)]+)\)/g,(_,key)=>'url('+asset(key)+')');` : '',
    versioned?(await transform(classic,{minify:true,charset:'utf8',target:'es2022'})).code:classic].join('\n');
  if(/<\/script/i.test(runtime+app))throw Error('Unexpected script terminator');
  const start=offline?scene:await firstFrame(scene,assets);
  return template
    .replace('<div id="press-root">',()=>start+(offline?'':'<script>'+controls+'</script>')+'<div id="press-root">')
    .replace('data-gpt="off"', !offline && gpt ? 'data-gpt="enabled"' : 'data-gpt="off"')
    .replace('/*STYLES*/',()=>offline?'':css.replace(/url\(assets\/([^)]+)\)/g,(_,key)=>'url('+assets[screen[key]??key]+')'))
    .replace('/*RUNTIME*/',()=>runtime)
    .replace(/\/\*REACT\*\/[^\n]*/,()=>app);
}
// Keep the first interactive print in the leading bytes of the response.
async function firstFrame(scene,assets){
  const preview=async name=>'data:image/webp;base64,'+
    (await readFile(new URL('assets/press/intro-'+name+'.webp',root))).toString('base64');
  return scene.replace('id="first-cover"',`id="first-cover" data-print="${assets['press/fast-pass.webp']}"`)
    .replace('class="offering"', 'class="offering" src="'+await preview('palm')+'"')
    .replace('class="arc-face"', 'class="arc-face" src="'+await preview('crescent')+'"');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=new URL('../dist/',import.meta.url);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('press.html',dir),await buildPress());
  console.log('dist/press.html');
}
