import {mkdtemp,mkdir,writeFile,readFile,readdir,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {reconcilePublication as run} from './reconcile-publication.mjs';
let passed=0;
async function scenario(name,fn){
 const root=await mkdtemp(join(tmpdir(),'ra-publish-')),site=join(root,'site'),green=join(root,'green');
 const put=async(p,s)=>{await mkdir(p.slice(0,p.lastIndexOf('/')),{recursive:true});await writeFile(p,s);};
 try{
  for(const n of ['index.html','ascii.html']){await put(join(site,'real-ascii-converter',n),'accepted-'+n);await put(join(green,'island',n),'accepted-'+n);}
  await put(join(site,'other','index.html'),'other');
  await put(join(site,'real-ascii-auto','red','index.html'),'previous-red');
  await put(join(site,'real-ascii-auto','game','index.html'),'old');
  await put(join(site,'real-ascii-auto','game','obsolete.js'),'obsolete');
  await put(join(green,'game','index.html'),'new');
  await put(join(green,'game','assets','new.js'),'fresh');
  await fn({site,green,put});passed++;console.log('PASS '+name);
 }finally{await rm(root,{recursive:true,force:true});}
}
const read=(...p)=>readFile(join(...p),'utf8');
await scenario('exact green replacement, old red and accepted bytes preserved',async({site,green})=>{
 assert.deepEqual(await run({site,green}),['game','island']);
 assert.deepEqual((await readdir(join(site,'real-ascii-auto','game'))).sort(),['assets','index.html']);
 assert.equal(await read(site,'real-ascii-auto','game','index.html'),'new');
 assert.equal(await read(site,'real-ascii-auto','red','index.html'),'previous-red');
 assert.equal(await read(site,'real-ascii-converter','index.html'),'accepted-index.html');
 assert.equal(await read(site,'other','index.html'),'other');
 await run({site,green});
});
await scenario('accepted parity failure leaves previous green untouched',async({site,green,put})=>{
 await put(join(green,'island','ascii.html'),'drift');await assert.rejects(run({site,green}),/Accepted Island differs/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old');
});
await scenario('candidate symlink rejected before mutation',async({site,green})=>{
 await symlink(join(site,'other'),join(green,'game','escape'));await assert.rejects(run({site,green}),/Not a regular file/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old');
});
await scenario('destination symlink rejected',async({site,green})=>{
 await rm(join(site,'real-ascii-auto','game'),{recursive:true});await symlink(join(site,'other'),join(site,'real-ascii-auto','game'));await assert.rejects(run({site,green}),/Unsafe existing destination/);assert.equal(await read(site,'other','index.html'),'other');
});
await scenario('invalid later game cannot partially publish earlier game',async({site,green,put})=>{
 await put(join(green,'zzz','not-index.txt'),'bad');await assert.rejects(run({site,green}),/Not a regular file/);assert.equal(await read(site,'real-ascii-auto','game','index.html'),'old');
});
await scenario('new target initialized only after validation',async({site,green})=>{
 await rm(join(site,'real-ascii-auto'),{recursive:true});await run({site,green});assert.equal(await read(site,'real-ascii-auto','game','assets','new.js'),'fresh');
});
console.log(`${passed}/6 synthetic cases passed`);
