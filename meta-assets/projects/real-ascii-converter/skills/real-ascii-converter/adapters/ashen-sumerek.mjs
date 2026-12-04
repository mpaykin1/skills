// T5 candidate adapter: Ashen Sumerek, pinned original HTML blob. Local copy of island build glue until T3 lands; shared files unchanged. Never publish before all gates.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,transform} from 'esbuild';
import {flattenTiles} from '../flatten-png.mjs';
// Rewrites only the two map marker renderers, never gameplay or terrain.
function patchAshenMapIcons(game){
 const a=game.indexOf('function drawMinimap() {');
 const b=game.indexOf('\n}\n\n/* -----------------------------------------------------------------------------\n   14 · Input',a);
 if(a<0||b<0)throw Error('Base minimap anchor missing');
 const base=String.raw`
const raMapCache=new Map(), raMapMarks=[];
let raMapFrame=0;
function raMapSprite(key,img,x,y,w,h){
 if(raMapCache.has(key))return raMapCache.get(key);
 if(!img||!w||!h)return null;
 const c=document.createElement('canvas');c.width=32;c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const s=30/Math.max(w,h);g.drawImage(img,x,y,w,h,(32-w*s)/2,(32-h*s)/2,w*s,h*s);
 raMapCache.set(key,c);return c;
}
function raMapModel(id){
 if(!id)return null;const key='model:'+id;if(raMapCache.has(key))return raMapCache.get(key);
 const def=ASHM(id);if(!def)return null;
 const p=[];for(const part of def.parts)part.grid.each((x,y,z,c)=>{if(c)p.push([x-z*.45,y+z*.24]);});if(!p.length)return null;
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const [x,y] of p){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='white';const scale=28/Math.max(x1-x0+1,y1-y0+1);
 for(const [x,y] of p)g.fillRect(2+(x-x0)*scale,30-(y-y0+1)*scale,Math.max(1,scale),Math.max(1,scale));
 raMapCache.set(key,c);return c;
}
function raMapAtlasIcon(id){
 const key='icon:'+id;if(raMapCache.has(key))return raMapCache.get(key);const rows=AG.ICONS[id];if(!rows)return null;
 const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='white';rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!==' '&&v!=='.'&&v!=='0')g.fillRect(2+x*3.5,2+y*3.5,3.5,3.5);}));raMapCache.set(key,c);return c;
}
const raMapShapes=new WeakMap();
function raMapShape(c){if(raMapShapes.has(c))return raMapShapes.get(c);const d=c.getContext('2d').getImageData(0,0,32,32).data;let x0=32,y0=32,x1=-1,y1=-1,n=0;const colors=new Set();for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(d[i+3]<128)continue;n++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);colors.add(d[i]+','+d[i+1]+','+d[i+2]);}const coverage=n/Math.max(1,(x1-x0+1)*(y1-y0+1));const result={pixels:n,coverage,colors:colors.size,rectangle:coverage>.97&&colors.size===1};raMapShapes.set(c,result);return result;}
function raMapMark(type,x,z,icon,size=4,color=null){
 const shape=icon?raMapShape(icon):null;raMapMarks.push({type,x,z,shape});if(!shape||!shape.pixels||shape.rectangle)return;
 const asciiMode=document.querySelector('[aria-label="Графика ASCII"]')?.getAttribute('aria-pressed')==='true'&&document.querySelector('[aria-label="Чёрно-белая графика"]')?.getAttribute('aria-pressed')==='true';
 mmCtx.save();mmCtx.imageSmoothingEnabled=false;mmCtx.shadowColor='#080a12';mmCtx.shadowBlur=2;
 const tint=asciiMode?'#f2f4ee':color;if(tint){const key='tint:'+type+':'+tint;let c=raMapCache.get(key);if(!c||c._source!==icon){c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(icon,0,0);g.globalCompositeOperation='source-in';g.fillStyle=tint;g.fillRect(0,0,32,32);c._source=icon;raMapCache.set(key,c);}icon=c;}
 mmCtx.drawImage(icon,x-size/2,z-size/2,size,size);mmCtx.restore();
}
function raMapHero(){const im=heroTex.image,w=im.width/6;raMapMark('hero',player.pos.x,player.pos.z,raMapSprite('hero:'+heroTex.uuid,im,w*4,0,w,im.height),5.5,'#fff');}
function raMapFoe(f){raMapMark('foe:'+f.type,f.segs[0].x,f.segs[0].z,raMapModel(f.type)||raMapModel(f.def.ashKind)||raMapAtlasIcon('skull'),f.def.boss?6:4,f.def.boss?'#df7aff':'#ff766b');}
function raMapQuest(name,x,z,frame){const im=sprU.uMap.value.image,w=im.width/8,h=im.height/4;raMapMark(name,x,z,raMapSprite('quest:'+frame,im,(frame%8)*w,Math.floor(frame/8)*h,w,h),5);}
function drawMinimap(){
 const c=hud.mm;if(c.width!==W*4||c.height!==D*4){c.width=W*4;c.height=D*4;}
 mmCtx.setTransform(4,0,0,4,0,0);mmCtx.imageSmoothingEnabled=false;mmCtx.drawImage(mmBase,0,0);raMapMarks.length=0;raMapFrame++;
 for(const L of loot){if(!L.alive)continue;const r=WEAPONS[L.id]?.meta?.cell;const icon=r?raMapSprite('weapon:'+L.id,weaponsTex.image,...r):null;raMapMark('weapon:'+L.id,L.x,L.z,icon,4.5,RAR[WEAPONS[L.id].rar].css);}
 for(const v of coins)if(v.alive){const im=coinTex.image;raMapMark('coin',v.x,v.z,raMapSprite('coin',im,0,0,im.width/4,im.height),3.5,'#ffd246');}
 for(const v of heartsP)if(v.alive){const im=heartTex.image;raMapMark('heart',v.x,v.z,raMapSprite('heart',im,0,0,im.width/3,im.height),4,'#ff6e5c');}
 if(G.all&&G.wardenDown&&Math.floor(G.time*3)%2===0)raMapMark('portal',world.ring.x,world.ring.z,raMapAtlasIcon('compass'),6,'#aaff9a');
 for(const f of foes)if(foeAlive(f)&&(f.def.boss||Math.hypot(f.segs[0].x-player.pos.x,f.segs[0].z-player.pos.z)<=16))raMapFoe(f);
 raMapHero();
 if(!c.dataset.raIcons){c.dataset.raIcons='true';c.tabIndex=0;c.removeAttribute('aria-hidden');c.setAttribute('role','button');c.setAttribute('aria-label','Карта');c.setAttribute('aria-expanded','false');c.style.pointerEvents='auto';const toggle=()=>{const open=c.getAttribute('aria-expanded')!=='true';c.setAttribute('aria-expanded',String(open));Object.assign(c.style,open?{position:'fixed',width:'min(76vw,76vh,480px)',height:'min(76vw,76vh,480px)',left:'50%',top:'50%',right:'auto',transform:'translate(-50%,-50%)',zIndex:'100'}:{position:'',width:'',height:'',left:'',top:'',right:'',transform:'',zIndex:''});};c.addEventListener('click',toggle);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}else if(e.key==='Escape'&&c.getAttribute('aria-expanded')==='true')toggle();});}
 window.__raMapIcons=()=>({frame:raMapFrame,marks:raMapMarks.map(m=>({...m})),expanded:c.getAttribute('aria-expanded')==='true'});
}
`;
 // Quest sprite helper must live in the quest closure, where sprU is declared.
 const qhelper=base.match(/function raMapQuest\([^\n]+\n/)[0];
 game=game.slice(0,a)+base.replace(qhelper,'')+game.slice(b+2);
 return game;
}

import {patchIsleRenderBridge} from '../isle-render-fix.mjs';
const [,,input,output,mode='ascii']=process.argv;
if(!input||!output||!['ascii','baseline','--ascii-only'].includes(mode)||resolve(input)===resolve(output))throw Error('Usage: node adapters/ashen-sumerek.mjs SOURCE.html OUTPUT.html [ascii|baseline|--ascii-only]');
const html=await readFile(input,'utf8'),expected='00e6876e77167e06ed383b052e6a74331fba918f';
const bytes=Buffer.from(html);if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==expected)throw Error('Unexpected Ashen source revision; review new original before converting');
const directory=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const slices=html.match(/([\s\S]*?)<script type="importmap">[\s\S]*?<\/script>\s*<script type="module">([\s\S]*?)<\/script>([\s\S]*)/);if(!slices)throw Error('Source entry not found');
let [,head,game,tail]=slices;
head=head.replace(/^<link[^\n]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^\n]+\n/gm,'');
const fontDirectory=new URL('../fonts/',import.meta.url);let fontCSS=await readFile(new URL('font.css',fontDirectory),'utf8');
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
.wmeter .wmeter-icons .wico { --s: .4375; filter: none; }
.wmeter span { color: var(--paper); font-size: 11px; white-space: nowrap; text-shadow: 0 1px 0 var(--ink), 1px 0 0 var(--ink); }
.wmeter[data-state="reload"] .wmeter-fill { filter: drop-shadow(0 0 2px #62b6ff); }
.wmeter[data-state="hot"] .wmeter-fill { animation: hot .18s steps(2) infinite; }
@media (pointer: coarse) { .wmeter { height: auto; } .wmeter .wmeter-icons .wico { --s: .375; } }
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
game=patchAshenMapIcons(game);

// Reuse the game's icon atlas on controls and its heart sheet for enemy health.
head+=`<style>
button[data-pixel-art]::before { content: ""; display: inline-block; width: 1em; height: 1em;
  margin-right: .35em; vertical-align: -.12em; background: var(--button-art) center / contain no-repeat;
  image-rendering: pixelated; }
button[data-pixel-art]:active { transform: translateY(1px); }
.hpbar, .bossbar { background: none; box-shadow: none; width: max-content; height: auto; }
.health-pips { display: flex; gap: 1px; }
.health-pips i { position: static; inset: auto; width: 9px; height: 9px; background: var(--img-hearts) 0 0 / 27px 9px no-repeat; image-rendering: pixelated; }
.health-lost { opacity: .38; filter: grayscale(1); }
.health-live, .bossbar .lag, .bossbar .fill { position: absolute; inset: 0; background: none; clip-path: inset(0 var(--health-remaining, 100%) 0 0); }
.bossbar .health-pips i { width: 13px; height: 13px; background-size: 39px 13px; }
.bossbar .lag { opacity: .65; filter: grayscale(1) brightness(1.5); }
.bossbar .fill { filter: hue-rotate(260deg) drop-shadow(0 0 2px #b36aff); }
</style>`;
head=replaceExact(head,'<i class="lag" id="bossLag"></i><i class="fill" id="bossFill"></i>',
 '<div class="health-pips health-lost" id="bossLost" aria-hidden="true"></div><div class="health-pips lag" id="bossLag" aria-hidden="true"></div><div class="health-pips fill" id="bossFill" aria-hidden="true"></div>');
game=replaceExact(game,`    // swatch: the island's dusk sky, top to horizon to fog
    const p = Object.assign({}, PALETTES.dusk, (b.palette && b.palette.dusk) || {});
    const sw = document.createElement('i'); sw.className = 'sw';
    sw.style.setProperty('--a', p.skyTop); sw.style.setProperty('--b', p.skyHor); sw.style.setProperty('--c', p.fog);
    return menuChip(b.name, b.short || '', b.id === G.biome, () => pickBiome(b.id), sw, b.desc);`,
 `    const chip = menuChip(b.name, b.short || '', b.id === G.biome, () => pickBiome(b.id), null, b.desc);
    return raButtonArt(chip, {dusk:'compass',frost:'bolt',ashen:'radiation'}[b.id] || 'compass');`);
// Ashen has no island journal tab constructor; preserve its existing menu.
game=replaceExact(game,"const BARS = [];",`const raButtonArtUrls = new Map();
function raButtonArt(button, key) {
  if (!raButtonArtUrls.has(key)) raButtonArtUrls.set(key, raMapAtlasIcon(key).toDataURL());
  button.style.setProperty('--button-art', 'url("' + raButtonArtUrls.get(key) + '")');
  button.dataset.pixelArt = key;
  return button;
}
for (const [id, icon] of Object.entries({btnStart:'bolt',btnResume:'bolt',btnRestart:'gear',btnAgain:'bolt',btnNew:'compass'})) raButtonArt($(id), icon);
function healthPips(element, count) {
  for (let i=0; i<count; i++) element.append(document.createElement('i'));
  return element;
}
function healthFill(element, fraction) {
  element.style.setProperty('--health-remaining', ((1 - clamp(fraction,0,1)) * 100).toFixed(1) + '%');
}
for (const id of ['bossLost','bossLag','bossFill']) healthPips($(id), 8);
const BARS = [];`);
game=replaceExact(game,"const fill = document.createElement('i'); el.append(fill); whud.layer.append(el);",
 `const base = document.createElement('span'), fill = document.createElement('span');
  base.className = 'health-pips health-lost'; fill.className = 'health-pips health-live';
  el.append(healthPips(base, 5), healthPips(fill, 5)); whud.layer.append(el);`);
game=replaceExact(game,'b.fill.style.transform = \`scaleX(\${Math.max(0, f.hp / f.maxHp).toFixed(3)})\`;', 'healthFill(b.fill, f.hp / f.maxHp);');
game=replaceExact(game,'whud.bossFill.style.transform = \`scaleX(\${k.toFixed(3)})\`;', 'healthFill(whud.bossFill, k);');
game=replaceExact(game,'whud.bossLag.style.transform = \`scaleX(\${whud.lag.toFixed(3)})\`;', 'healthFill(whud.bossLag, whud.lag);');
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
 let bridge=patchIsleRenderBridge(await readFile(new URL('../isle-ascii.mjs',import.meta.url),'utf8'));bridge=replaceExact(bridge,'__RA_ASCII_ONLY__',String(mode==='--ascii-only'));
 // Preserve the game's pictogram-only mobile UI and avoid text overlays on the playfield.
 bridge=replaceExact(bridge,"b.textContent=text;","b.textContent='';b.style.minWidth='44px';");
 bridge=replaceExact(bridge,"asciiButton.textContent=ascii.enabled?'ASCII':'Оригинал';","asciiButton.textContent='';");
 bridge=replaceExact(bridge,"const asciiControls=document.createElement('div');","const asciiControls=document.createElement('div');asciiControls.className='ra-mode-controls';");
 head+='<style>.ra-mode-controls button[data-pixel-art]::before{width:22px;height:22px;margin:0;vertical-align:middle}</style>';
 game=replaceExact(game,'  composer.render(raw);','  refreshAscii();\n  raRender(raw);');
 game=replaceExact(game,'function frame(now) {',bridge+'\nfunction frame(now) {');
}
const bundle=await build({stdin:{contents:game,resolveDir:directory,sourcefile:'ashen-sumerek.mjs'},minify:true,bundle:true,write:false,format:'esm',target:'es2022',legalComments:'inline'});
const script=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const result=`${head}<script type="module">\n${script}</script>${tail}`;
await writeFile(output,result,{flag:'wx'});console.log(JSON.stringify({mode,bytes:Buffer.byteLength(result),sha256:createHash('sha256').update(result).digest('hex')}));
