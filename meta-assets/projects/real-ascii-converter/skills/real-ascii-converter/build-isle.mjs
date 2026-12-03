import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,transform} from 'esbuild';
import {flattenTiles} from './flatten-png.mjs';
import {patchMapIcons} from './map-icons.mjs';
import {patchIsleRenderBridge} from './isle-render-fix.mjs';
const [,,input,output,mode='ascii']=process.argv;
if(!input||!output||!['ascii','baseline','--ascii-only'].includes(mode)||resolve(input)===resolve(output))throw Error('Usage: node build-isle.mjs SOURCE.html OUTPUT.html [ascii|baseline|--ascii-only]');
const html=await readFile(input,'utf8'),expected='955397a5965bc7e451e4b1972eb4fb5bc498c446ed3618c63201b566a1786d96';
if(createHash('sha256').update(html).digest('hex')!==expected)throw Error('Unexpected game revision');
const directory=dirname(fileURLToPath(import.meta.url));
const slices=html.match(/([\s\S]*?)<script type="importmap">[\s\S]*?<\/script>\s*<script type="module">([\s\S]*?)<\/script>([\s\S]*)/);if(!slices)throw Error('Source entry not found');
let [,head,game,tail]=slices;
head=head.replace(/^<link[^\n]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^\n]+\n/gm,'');
const fontDirectory=new URL('./fonts/',import.meta.url);let fontCSS=await readFile(new URL('font.css',fontDirectory),'utf8');
for(const [subset,suffix] of Object.entries({cyrillic:'JnkEi1lR','latin-ext':'JnMEi1lR',latin:'Jn0Eiw'})){const bytes=await readFile(new URL(subset+'.woff2',fontDirectory));fontCSS=fontCSS.replace(new RegExp('https://[^)]+/'+'CHylV-3HFUT7aC4iv1TxGDR9'+suffix+'\\.woff2'),'data:font/woff2;base64,'+bytes.toString('base64'));}
if(fontCSS.includes('https://'))throw Error('External font');
head+=`<!-- Pixelify Sans license\n${await readFile(new URL('Pixelify-OFL.txt',fontDirectory),'utf8')}-->\n<style>${fontCSS}</style>`;
function replaceExact(s,a,b){if(!s.includes(a))throw Error('Missing integration anchor: '+a);return s.replace(a,()=>b);}
game=patchMapIcons(game);
if(mode!=='baseline'){
 for(const style of [...head.matchAll(/<style>([\s\S]*?)<\/style>/g)]){const {code}=await transform(style[1],{loader:'css',minifyWhitespace:true});head=head.replace(style[0],()=>`<style>${code}</style>`);}
 if(mode==='--ascii-only'){
   const assetLine=game.match(/const ASSETS = (\{[^\n]+\});/);if(!assetLine)throw Error('Asset palette anchor missing');
   const assets=JSON.parse(assetLine[1]);const before=assets.atlas.length+assets.water.length;
   assets.atlas=flattenTiles(assets.atlas,...(assets.atlasGrid||[4,3]));assets.water=flattenTiles(assets.water,4,1);
   game=replaceExact(game,assetLine[0],'const ASSETS = '+JSON.stringify(assets)+';');
   console.log(JSON.stringify({originalTextureUriBytes:before,asciiPaletteUriBytes:assets.atlas.length+assets.water.length}));
 }
 game="import {createAsciiConverter} from './three-ascii.mjs';\n"+game;
 let bridge=patchIsleRenderBridge(await readFile(new URL('./isle-ascii.mjs',import.meta.url),'utf8'));bridge=replaceExact(bridge,'__RA_ASCII_ONLY__',String(mode==='--ascii-only'));
 game=replaceExact(game,'  composer.render(raw);','  refreshAscii();\n  raRender(raw);');
 game=replaceExact(game,'function frame(now) {',bridge+'\nfunction frame(now) {');
}
const bundle=await build({stdin:{contents:game,resolveDir:directory,sourcefile:'isle.mjs'},minify:true,bundle:true,write:false,format:'esm',target:'es2022',legalComments:'inline'});
const script=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const result=`${head}<script type="module">\n${script}</script>${tail}`;
await writeFile(output,result,{flag:'wx'});console.log(JSON.stringify({mode,bytes:Buffer.byteLength(result),sha256:createHash('sha256').update(result).digest('hex')}));
