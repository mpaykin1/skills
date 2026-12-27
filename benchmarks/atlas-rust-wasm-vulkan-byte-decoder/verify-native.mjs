import fs from 'node:fs';import crypto from 'node:crypto';import {spawnSync} from 'node:child_process';
const manifest=JSON.parse(fs.readFileSync('fixtures/manifest.json'));let out=[];
for(let r of manifest.records){let dest='results/'+r.id+'.decoded';let x=spawnSync('./results/native-decoder',[r.codecId,'fixtures/'+r.id+'.pkt',r.decodedBytes,r.hash32,dest]);if(x.status!==0)throw Error(r.id+' '+x.stderr);let d=fs.readFileSync(dest),raw=fs.readFileSync('fixtures/'+r.id+'.raw');out.push({id:r.id,exact:d.equals(raw),sha256:crypto.createHash('sha256').update(d).digest('hex')})}
fs.writeFileSync('results/native-proof.json',JSON.stringify(out,null,2));console.log('native exact',out.filter(a=>a.exact).length,'/',out.length);
