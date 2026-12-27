import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
const [major,minor,patch] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && (minor < 22 || (minor === 22 && patch < 1)))) throw Error('Node >=24.22.1 required');
const target = resolve(process.argv[2] || 'cheetah-sandbox');
if (existsSync(target)) throw Error('Refusing to overwrite existing project');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(args,cwd) {
 const r = spawnSync(npm,args,{cwd,stdio:'inherit',shell:process.platform==='win32'});
 if(r.error || r.status !== 0) throw r.error || Error('npm failed: '+r.status);
}
const docs = await fetch('https://purrnet.dev/api/mcp?engine=three-js');
if (!docs.ok) throw Error('Official setup instructions unavailable');
console.log(await docs.text());
run(['create','purr',target],process.cwd());
run(['install'],target);
run(['run','build'],target);
console.log('Sandbox built:',target);
