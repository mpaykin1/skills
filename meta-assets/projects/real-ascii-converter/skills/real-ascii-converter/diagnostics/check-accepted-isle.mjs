// Rebuild both accepted 0.7.7 distributions in isolation. Never overwrite a game.
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const source=process.argv[2];
if(!source)throw new Error('Usage: node diagnostics/check-accepted-isle.mjs SOURCE.html');
const sourcePath=resolve(source);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const expectedSource='955397a5965bc7e451e4b1972eb4fb5bc498c446ed3618c63201b566a1786d96';
if(digest(await readFile(sourcePath))!==expectedSource)throw new Error('Wrong accepted island source');
const cases=[
 {mode:'ascii',file:'dual.html',bytes:1317998,sha256:'c97f3ac8cb1c9202435704dc07834399cda7e4fac607a5f423f8f44bb4419081'},
 {mode:'--ascii-only',file:'ascii.html',bytes:1311398,sha256:'0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e'}
];
const build=fileURLToPath(new URL('../build-isle.mjs',import.meta.url));
const dir=await mkdtemp(join(tmpdir(),'ra-accepted-077-'));
let failed=false;
try{
 for(const expected of cases){
   const output=join(dir,expected.file);
   const run=spawnSync(process.execPath,[build,sourcePath,output,expected.mode],{stdio:'inherit'});
   if(run.error||run.status!==0)throw run.error||new Error('Build failed: '+expected.mode);
   const data=await readFile(output);
   const actual={bytes:data.length,sha256:digest(data)};
   const pass=actual.bytes===expected.bytes&&actual.sha256===expected.sha256;
   console.log(JSON.stringify({baseline:'0449021',mode:expected.mode,expected,actual,pass}));
   failed ||= !pass;
 }
}finally{await rm(dir,{recursive:true,force:true});}
if(failed)throw new Error('Accepted 0.7.7 distribution changed. Do not publish.');
