import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,cp,symlink,lstat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {snapshot,verify} from './check-artifact-integrity.mjs';
const dir=await mkdtemp(join(tmpdir(),'v179-'));const root=join(dir,'green');const game=join(root,'island');
try {
 await mkdir(game,{recursive:true});await writeFile(join(game,'index.html'),'<html>island</html>');
 const a=await snapshot(root);assert.equal(a.files.length,1);const dst=join(dir,'copy');await cp(root,dst,{recursive:true});assert.deepEqual(await verify(dst,a),a);
 await writeFile(join(dst,'island','index.html'),'<html>ISLAND</html>');await assert.rejects(verify(dst,a),/manifest mismatch/);
 await symlink('index.html',join(game,'alias'));await assert.rejects(snapshot(root),/Non-regular/);await rm(join(game,'alias'));
 console.log('3 independent baseline cases passed');
 await writeFile(join(game,'.env'), 'SYNTHETIC_TEST_VALUE=not-a-secret');const b=await snapshot(root);assert.equal(b.files.length,2);await rm(join(game,'.env'));await assert.rejects(verify(root,b),/manifest mismatch/);console.log('REPRO hidden .env accepted by snapshot; omission at upload causes verify failure');
 const alias=join(dir,'alias');await symlink(root,alias,'dir');const res=spawnSync(process.execPath,['check-artifact-integrity.mjs','snapshot',root,join(alias,'manifest.json')],{encoding:'utf8'});assert.equal(res.status,0);assert.equal((await lstat(join(root,'manifest.json'))).isFile(),true);console.log('REPRO outside-path check bypassed by symlink parent, manifest actually written inside green root');
}finally{await rm(dir,{recursive:true,force:true})}
