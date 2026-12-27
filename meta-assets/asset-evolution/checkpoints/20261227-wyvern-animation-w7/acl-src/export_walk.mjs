import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';const require=createRequire(new URL('../deps/package.json',import.meta.url));const {MeshoptDecoder:D}=require('meshoptimizer');await D.ready;
const names=['Ironback','Needlewing','Crownback','Reedclaw'];const dir='../../shared-q98';
function slerp(x,y,t){let d=x.reduce((a,v,i)=>a+v*y[i],0);if(d<0){d=-d;y=y.map(v=>-v)}d=Math.min(1,d);if(d>.9995){const q=x.map((v,i)=>v+(y[i]-v)*t),l=Math.hypot(...q);return q.map(v=>v/l)}const a=Math.acos(d),s=Math.sin(a);return x.map((v,i)=>(Math.sin((1-t)*a)*v+Math.sin(t*a)*y[i])/s)}
for(const name of names){const src=path.join(dir,name+'-Animated-Atlas.gltf');const j=JSON.parse(fs.readFileSync(src));const raw=fs.readFileSync(path.join(dir,j.buffers[0].uri));const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],e=v.extensions?.EXT_meshopt_compression;let data;if(e){data=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(data,e.count,e.byteStride,raw.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE')}else data=raw.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);return Array.from(new Float32Array(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)))};
 const sk=new Set(j.skins.flatMap(s=>s.joints));const nodes=[],parents=[];const root=j.scenes[j.scene].nodes[0];sk.add(root);
 const visit=(i,p)=>{if(!sk.has(i))throw Error('unexpected');const at=nodes.length;nodes.push(i);parents.push(p);for(const c of j.nodes[i].children||[])if(sk.has(c))visit(c,at)};visit(root,-1);if(nodes.length!==sk.size)throw Error('hierarchy');
 const ref=nodes.map(i=>{const n=j.nodes[i];return [...(n.rotation||[0,0,0,1]),...(n.translation||[0,0,0]),...(n.scale||[1,1,1])]});
 for(const a of j.animations.filter(a=>a.name.startsWith('Walk_'))){
  const tracks=a.channels.map(c=>{const s=a.samplers[c.sampler],target=c.target;return {node:nodes.indexOf(target.node),path:target.path,t:read(s.input),v:read(s.output)}});
  if(tracks.some(t=>t.node<0||!['rotation','translation','scale'].includes(t.path)))throw Error('unsupported track');
  const duration=tracks[0].t.at(-1),frames=Math.round(duration*120)+1;
  const times=Array.from({length:frames},(_,i)=>i/120);
  const rows=times.map(t=>{const pose=ref.map(v=>v.slice());for(const k of tracks){const n=k.path==='rotation'?4:3,offset=k.path==='rotation'?0:k.path==='translation'?4:7;
    let i=0;while(i+1<k.t.length&&k.t[i+1]<t)i++;const b=Math.min(i+1,k.t.length-1),ratio=b===i?0:Math.max(0,Math.min(1,(t-k.t[i])/(k.t[b]-k.t[i])));const x=k.v.slice(i*n,(i+1)*n),y=k.v.slice(b*n,(b+1)*n);const v=k.path==='rotation'?slerp(x,y,ratio):x.map((v,i)=>v+(y[i]-v)*ratio);pose[k.node].splice(offset,n,...v)
  }return pose});
  fs.writeFileSync(name+'-'+a.name+'.json',JSON.stringify({nodes:nodes.map(i=>j.nodes[i].name),parents,times,rows,duration}));}
}
