import {mkdtemp,mkdir,writeFile,readFile,readdir,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {reconcilePublication:run}=await import(pathToFileURL(process.argv[2]||join(dirname(new URL(import.meta.url).pathname),'reconcile-publication.mjs')).href);
let pass=0,fail=0;
const put=async(p,s)=>{await mkdir(dirname(p),{recursive:true});await writeFile(p,s)};
const read=(...p)=>readFile(join(...p),'utf8');
async function check(name,fn){const root=await mkdtemp(join(tmpdir(),'v181-'));const site=join(root,'site'),green=join(root,'green');try{
 for(const n of ['index.html','ascii.html']){await put(join(site,'real-ascii-converter',n),'accepted '+n);await put(join(green,'island',n),'accepted '+n)}
 await put(join(site,'real-ascii-auto','game','index.html'),'old');await put(join(site,'real-ascii-auto','game','old.js'),'old asset');await put(join(site,'real-ascii-auto','red','index.html'),'last good red');await put(join(site,'other','index.html'),'unrelated');await put(join(green,'game','index.html'),'new');await put(join(green,'game','assets','new.js'),'new asset');await fn({root,site,green});console.log('PASS',name);pass++;
 }catch(e){console.log('FAIL',name,e.message);fail++;}finally{await rm(root,{recursive:true,force:true})}}
await check('replace entire green tree; preserve accepted and red; idempotent',async({site,green})=>{for(let i=0;i<2;i++){assert.deepEqual(await run({site,green}),['game','island']);assert.deepEqual((await readdir(join(site,'real-ascii-auto','game'))).sort(),['assets','index.html']);assert.equal(await read(site,'real-ascii-auto','red','index.html'),'last good red');assert.equal(await read(site,'real-ascii-converter','ascii.html'),'accepted ascii.html');assert.equal(await read(site,'other','index.html'),'unrelated');assert.equal(await read(site,'real-ascii-auto','game','assets','new.js'),'new asset')}});
await check('later invalid candidate leaves earlier green unchanged',async({site,green})=>{await put(join(green,'zz','index.html'),'');await assert.rejects(run({site,green}),/Empty index/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old')});
await check('accepted Island byte drift prevents replacement',async({site,green})=>{await put(join(green,'island','ascii.html'),'drift');await assert.rejects(run({site,green}),/Accepted Island differs/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old')});
await check('nested symlink rejected',async({site,green})=>{await symlink(join(site,'other'),join(green,'game','assets','escape'));await assert.rejects(run({site,green}),/Not a regular file/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old')});
await check('case insensitive .git rejected',async({site,green})=>{await put(join(green,'game','assets','.GIT','config'),'forbidden');await assert.rejects(run({site,green}),/Forbidden entry/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old')});
await check('publication root symlink rejected',async({site,green})=>{await rm(join(site,'real-ascii-auto'),{recursive:true});await symlink(join(site,'other'),join(site,'real-ascii-auto'));await assert.rejects(run({site,green}),/Unsafe publication root/);assert.equal(await read(site,'other','index.html'),'unrelated')});
await check('canonical root overlap via ancestor symlink rejected',async({root,site,green})=>{const {rename}=await import('node:fs/promises');await rename(green,join(site,'nested-green'));await symlink(site,join(root,'alias'));await assert.rejects(run({site,green:join(root,'alias','nested-green')}),/Roots must be disjoint/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old')});
console.log(JSON.stringify({pass,fail}));if(fail)process.exitCode=1;
