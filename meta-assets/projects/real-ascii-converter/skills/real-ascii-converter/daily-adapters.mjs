// Daily build extension point. No adapter is silently skipped.
import {readdir, mkdir, stat, cp, readFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';

const [checksArg, greenArg] = process.argv.slice(2);
if (!checksArg || !greenArg) throw Error('Usage: node daily-adapters.mjs CHECKS GREEN');
const checks = resolve(checksArg), green = resolve(greenArg);
const directory = fileURLToPath(new URL('./adapters/', import.meta.url));
let entries;
try { entries = await readdir(directory, {withFileTypes:true}); }
catch (e) { if (e.code !== 'ENOENT') throw e; entries = []; }
const files = entries.filter(e => e.isFile()).map(e => e.name).sort();
const adapters = files.filter(f => f.endsWith('.mjs') && !f.endsWith('.ci.mjs'));
for (const file of adapters) {
  const id = file.slice(0,-4);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || id === 'island') throw Error('Invalid or reserved game ID: '+id);
  const runner = id+'.ci.mjs';
  if (!files.includes(runner)) throw Error('Adapter has no CI build/gates: '+file);
  const candidate = join(checks,id,'candidate'), diagnostics = join(checks,id,'diagnostics');
  await mkdir(candidate,{recursive:true});
  await mkdir(diagnostics,{recursive:true});
  const {build, verify} = await import(pathToFileURL(join(directory,runner)).href);
  if(typeof build !== 'function' || typeof verify !== 'function') throw Error('Missing build/verify: '+runner);
  const context = {adapter:join(directory,file), candidate, diagnostics};
  await build(context);
  const html = join(candidate,'index.html');
  const meta = await stat(html);
  if (!meta.isFile() || !meta.size || !/<html[\s>]/i.test(await readFile(html,'utf8'))) throw Error('Missing playable HTML: '+id);
  // verify must run the actual game-specific visual, gameplay, mobile and
  // performance gates and throw on any failure; no truthy substitute.
  if (await verify(context) !== true) throw Error('Gate did not explicitly pass: '+id);
  await cp(candidate,join(green,id),{recursive:true,errorOnExist:true,force:false});
  console.log('GREEN: '+id);
}
for(const file of files.filter(f=>f.endsWith('.ci.mjs'))) {
  if(!adapters.includes(file.slice(0,-7)+'.mjs')) throw Error('Orphan CI runner: '+file);
}
console.log('Additional adapters: '+adapters.length);
