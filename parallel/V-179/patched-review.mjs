import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink,cp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {snapshot,verify} from './patched.mjs';
const d=await mkdtemp(join(tmpdir(),'v179-patch-')),root=join(d,'green'),game=join(root,'island');
const run=(mode,path)=>spawnSync(process.execPath,['patched.mjs',mode,root,path],{encoding:'utf8'});
try{
 await mkdir(game,{recursive:true});await writeFile(join(game,'index.html'),'<html>island</html>');const m=await snapshot(root);const copy=join(d,'copy');await cp(root,copy,{recursive:true});assert.deepEqual(await verify(copy,m),m);
 await writeFile(join(game,'.env'),'synthetic');await assert.rejects(snapshot(root),/Unsafe artifact path/);await rm(join(game,'.env'));
 await mkdir(join(game,'.hidden'));await assert.rejects(snapshot(root),/Unsafe artifact path/);await rm(join(game,'.hidden'),{recursive:true});
 const alias=join(d,'alias');await symlink(root,alias,'dir');let res=run('snapshot',join(alias,'manifest.json'));assert.equal(res.status,1);assert.match(res.stderr,/outside/);
 const outside=join(d,'manifest.json');assert.equal(run('snapshot',outside).status,0);assert.equal(run('verify',outside).status,0);
 await writeFile(join(game,'manifest.json'),JSON.stringify(await snapshot(root)));const sy=join(d,'manifest-link');await symlink(join(game,'manifest.json'),sy);res=run('verify',sy);assert.equal(res.status,1);assert.match(res.stderr,/outside/);
 console.log('6 patched cases PASS');
}finally{await rm(d,{recursive:true,force:true})}
