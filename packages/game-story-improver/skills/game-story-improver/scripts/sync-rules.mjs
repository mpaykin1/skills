// Synchronize the exact canonical Git blob; never replace it with a summary.
import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
const sha='36ba152798d97934180b6a547a5f1318500dc742';
const dest=new URL('../references/PRAVILA.md',import.meta.url);
const hash=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
let bytes;
try{bytes=await fs.readFile(dest)}catch{}
if(bytes&&hash(bytes)===sha){console.log('Canonical rules blob verified:',sha);process.exit(0)}
if(process.argv.includes('--check')){console.error('BLOCKED_RULES: exact canonical rules absent or different');process.exit(2)}
try{const r=await fetch(`https://raw.githubusercontent.com/mpaykin1/skills/140c543f672c000ce4773bb4b05500e26b11d7c7/packages/game-story-improver/skills/game-story-improver/references/PRAVILA.md`,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);bytes=Buffer.from(await r.arrayBuffer());if(hash(bytes)!==sha)throw Error('Git blob SHA mismatch');await fs.writeFile(dest,bytes);console.log('Canonical rules synchronized:',sha)}catch(e){console.error('BLOCKED_RULES:',String(e));process.exitCode=2}
