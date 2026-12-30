import fs from 'node:fs';import crypto from 'node:crypto';import zlib from 'node:zlib';import {performance} from 'node:perf_hooks';import {jumpState} from '../../violet-titans-quadruped/R2/models.mjs';
const bytes=fs.readFileSync(new URL('./jump.wasm',import.meta.url));const mod=new WebAssembly.Module(bytes);if(WebAssembly.Module.imports(mod).length)throw Error('imports');
const w=new WebAssembly.Instance(mod,{}).exports;w.__wasm_call_ctors?.();
const scalar=t=>{const launch=.34,land=.70,H=.115,d=land-launch,v=4*H/d;let y=0,f=0;const s=x=>x*x*(3-2*x),h=(a,b,m0,m1,u)=>{let u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b+(u3-u2)*m1};
if(t<.19)y=-.047*s(t/.19);else if(t<launch)y=h(-.047,0,0,v*(launch-.19),(t-.19)/(launch-.19));else if(t<land){let u=(t-launch)/d;y=4*H*u*(1-u);f=y+.024*16*u*u*(1-u)*(1-u)}else if(t<.84)y=h(0,-.047,-v*(.84-land),0,(t-land)/(.84-land));else y=-.047*(1-s((t-.84)/(1-.84)));return y+f;};
let maxBody=0,maxSole=0;for(let i=0;i<=10000;i++){let t=i/10000,j=jumpState(t);maxBody=Math.max(maxBody,Math.abs(j.y-w.jump_body(t)));maxSole=Math.max(maxSole,Math.abs(j.foot-w.jump_sole(t)));}if(maxBody>1e-12||maxSole>1e-12)throw Error('parity');
const js=n=>{let sum=0;for(let i=0;i<n;i++){const t=(i%1001)/1000,j=jumpState(t);sum+=j.y+j.foot;}return sum};const opt=n=>{let sum=0;for(let i=0;i<n;i++){sum+=scalar((i%1001)/1000)}return sum};const wasm=n=>w.jump_sum(BigInt(n));
for(let f of [js,opt,wasm])for(let j=0;j<4;j++)f(250000);
let rounds=[],N=2000000;
for(let k=0;k<9;k++){let row={};for(let [name,f] of (k%2?[['wasm',wasm],['jsScalar',opt],['jsSource',js]]:[['jsSource',js],['jsScalar',opt],['wasm',wasm]])){let t=performance.now(),v=f(N);row[name]={ms:performance.now()-t,sum:v};}if(Math.abs(row.wasm.sum-row.jsSource.sum)>1e-8||Math.abs(row.wasm.sum-row.jsScalar.sum)>1e-8)throw Error('aggregate parity');rounds.push(row)}
const med=name=>rounds.map(x=>x[name].ms).sort((a,b)=>a-b)[4];
let r={compiler:'Blood 0.0.28',sha:crypto.createHash('sha256').update(bytes).digest('hex'),wasmBytes:bytes.length,gzipBytes:zlib.gzipSync(bytes).length,imports:WebAssembly.Module.imports(mod),paritySamples:10001,maxBody,maxSole,iterations:N,rounds,medianMs:{wasm:med('wasm'),jsSource:med('jsSource'),jsScalar:med('jsScalar')}};
fs.writeFileSync(new URL('./bench-receipt.json',import.meta.url),JSON.stringify(r,null,2));console.log(JSON.stringify(r,null,2));
