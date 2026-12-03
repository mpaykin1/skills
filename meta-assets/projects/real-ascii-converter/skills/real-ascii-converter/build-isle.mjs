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
// Preserve the weapon's existing atlas art and the meter's fractional state.
const meterStyle=/<style>[\s\S]*?(\.wmeter \{[^}]+\}[\s\S]*?)(?=@keyframes hot)/.exec(head)?.[1];
if(!meterStyle)throw Error('Combat HUD style anchor missing');
head=replaceExact(head,meterStyle,`.wmeter { display: flex; align-items: center; gap: 4px; min-height: 15px; margin-top: 3px; flex-wrap: wrap; }
.wmeter-art { position: relative; flex: none; }
.wmeter-icons { display: flex; gap: 1px; }
.wmeter-dim { opacity: .35; filter: grayscale(1); }
.wmeter-fill { position: absolute; inset: 0; clip-path: inset(0 var(--meter-remaining, 100%) 0 0); }
.wmeter .wico { --s: .4375; filter: none; }
.wmeter span { color: var(--paper); font-size: 11px; white-space: nowrap; text-shadow: 0 1px 0 var(--ink), 1px 0 0 var(--ink); }
.wmeter[data-state="reload"] .wmeter-fill { filter: drop-shadow(0 0 2px #62b6ff); }
.wmeter[data-state="hot"] .wmeter-fill { animation: hot .18s steps(2) infinite; }
@media (pointer: coarse) { .wmeter { height: auto; } .wmeter .wico { --s: .375; } }
@media (prefers-reduced-motion: reduce) { .wmeter[data-state="hot"] .wmeter-fill { animation: none; } }
`);
head=head.replace('.wmeter { height: 12px; }','');
head=replaceExact(head,'<i id="wFill"></i>','<div class="wmeter-art" aria-hidden="true"><div id="wDim" class="wmeter-icons wmeter-dim"></div><div id="wFill" class="wmeter-icons wmeter-fill"></div></div>');
game=replaceExact(game,"fill: $('wFill'), ammo:","fill: $('wFill'), dim: $('wDim'), ammo:");
game=replaceExact(game,"  whud.lastText = ''; whud.lastFill = -1;",`  whud.lastText = ''; whud.lastFill = -1;
  const count = w.combo && !w.meter && !w.heat && !w.charge && !w.mag && !w.A?.meter ? w.combo : 6;
  const icons = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const icon = document.createElement('i');
    icon.className = 'wico';
    iconStyle(icon, w);
    icons.append(icon);
  }
  whud.dim.replaceChildren(icons.cloneNode(true));
  whud.fill.replaceChildren(icons);`);
game=replaceExact(game,'whud.fill.style.transform = \`scaleX(\${f})\`;', "whud.fill.style.setProperty('--meter-remaining', (100 - Math.round(Math.max(0, Math.min(1, f)) * 100)) + '%');");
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
