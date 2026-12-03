// T11 daily adapter: build a private copy with the original offline exporter.
// Do not publish a candidate without complete gates; this first pass deliberately blocks promotion.
import {mkdir,readFile,writeFile,cp,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {chromium} from 'playwright-core';
import {patchThreeWorldsEntry,patchThreeWorldsUnderwater} from './three-worlds-game.mjs';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const pin='648d2cb57361051a4cc9023dbb099340a894d690';
const game='three-worlds-game';
function git(cwd,...args){return execFileSync('git',args,{cwd,stdio:['ignore','pipe','inherit'],encoding:'utf8',timeout:300000}).trim();}
export async function build({adapter,candidate,diagnostics}){
  const tmp=await mkdtemp(join(tmpdir(),'real-ascii-t11-'));
  try{
    git(tmp,'init');git(tmp,'remote','add','origin','https://github.com/mpaykin1/meta6.git');
    git(tmp,'sparse-checkout','init','--no-cone');
    git(tmp,'sparse-checkout','set','/three-worlds-game/','!/three-worlds-game/tools/node_modules/','!/three-worlds-game/evidence/','!/three-worlds-game/models-lab/');
    git(tmp,'fetch','--depth=1','--filter=blob:none','origin',pin);git(tmp,'checkout','--detach','FETCH_HEAD');
    if(git(tmp,'rev-parse','HEAD')!==pin)throw Error('Source revision mismatch');
    const src=join(tmp,game),entry=join(src,'index.source.html');
    const original=await readFile(entry,'utf8');
    const local=join(src,'ra-t11');await mkdir(join(local,'adapters'),{recursive:true});
    for(const f of ['three-ascii.mjs','surface.mjs'])await cp(join(root,f),join(local,f));
    await cp(adapter,join(local,'adapters','three-worlds-game.mjs'));
    const env={...process.env,THREE_WORLDS_ESBUILD:require.resolve('esbuild'),THREE_WORLDS_THREE:dirname(dirname(require.resolve('three')))};
    function bundle(output){execFileSync(process.execPath,[join(src,'tools','build-offline.cjs')],{cwd:src,env:{...env,THREE_WORLDS_OUTPUT:output},stdio:'inherit',timeout:180000});}
    bundle(join(diagnostics,'original.html'));
    await writeFile(entry,patchThreeWorldsEntry(original));
    const water=join(src,'underwater-runtime.js');await writeFile(water,patchThreeWorldsUnderwater(await readFile(water,'utf8')));
    bundle(join(candidate,'index.html'));
    await writeFile(join(diagnostics,'source-revision.txt'),pin+'\n');
  }finally{await rm(tmp,{recursive:true,force:true});}
}
export async function verify({candidate,diagnostics}){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const results=[];
  try{
    for(const viewport of [{width:390,height:844},{width:844,height:390}]){
      const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true});
      const errors=[],external=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      await page.route(/^https?:/i,r=>{external.push(r.request().url());return r.abort();});
      try{
        await page.goto(pathToFileURL(join(candidate,'index.html')).href);
        await page.waitForFunction(()=>window.__isle?.G?.state==='play'&&window.__realAscii?.mode()==='replace',{},{timeout:60000});
        await page.waitForTimeout(1500);
        const suffix=viewport.width+'x'+viewport.height;
        const read=()=>page.evaluate(()=>{const a=window.__isle,b=window.__realAscii;const info=a.renderer.info;return {mode:b.mode(),unsupported:b.visibleUnsupported(),position:a.player.pos.toArray(),calls:info.render.calls,triangles:info.render.triangles,programs:info.programs?.length??0,scroll:[scrollX,scrollY],rect:JSON.stringify(a.canvas.getBoundingClientRect().toJSON())};});
        const initial=await read();
        await page.screenshot({path:join(diagnostics,suffix+'-ascii.png')});
        await page.evaluate(()=>window.__realAscii.setEnabled(false));await page.waitForTimeout(1000);
        const original=await read();await page.screenshot({path:join(diagnostics,suffix+'-original.png')});
        await page.evaluate(()=>window.__realAscii.setEnabled(true));await page.waitForTimeout(1000);
        const after=await read();
        results.push({viewport,initial,original,after,errors,external});
        if(errors.length||external.length||after.mode!=='replace'||original.mode!=='original'||after.unsupported.length||after.scroll.some(Boolean)||after.rect!==initial.rect)throw Error('Three Worlds initial render gate failed: '+suffix+' '+JSON.stringify({errors,external,unsupported:after.unsupported.length,types:[...new Set(after.unsupported.map(x=>x.material+'|'+x.reason+'|normal='+x.normal+'|flat='+x.flatShading))],scroll:after.scroll,initialRect:initial.rect,afterRect:after.rect}));
      }finally{await page.close();}
    }
  }finally{await browser.close();await writeFile(join(diagnostics,'initial-gates.json'),JSON.stringify(results,null,2));}
  // A screenshot pair and initial shader inventory alone cannot prove the full
  // three-world quest, all map icons, 20s WebKit/Chromium touch lock, 15% perf,
  // or 3x semantic glyph acceptance. Fail closed until these gates are implemented.
  throw Error('T11 candidate: full three-world gameplay, map, touch, performance and visual acceptance gates outstanding; not publishable');
}
