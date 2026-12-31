// Independent abstract finite 2-slot ownership oracle; NOT the source Mixer.
import assert from 'node:assert/strict';
const initial={ids:[1,0],w:[2,0],phase:[0,0],dir:[1,0],target:0,last:0,previous:0};
function fp(s){return s.ids[0]+4*s.ids[1]+16*s.w[0]+64*s.w[1]+256*s.phase[0]+1024*s.phase[1]+4096*s.dir[0]+16384*s.dir[1]+65536*s.target}
function unpack(v){return {ids:[v&3,(v>>2)&3],w:[(v>>4)&3,(v>>6)&3],phase:[(v>>8)&3,(v>>10)&3],dir:[(v>>12)&3,(v>>14)&3],target:(v>>16)&1}}
function step(s,op,fault=0){
 const q=structuredClone(s);q.previous=fp(s);q.last=1;let other=1-s.target,id=s.ids[s.target];
 if(op===3){q.previous=q.last=0;for(let j=0;j<2;j++)if(q.ids[j])q.phase[j]=(q.phase[j]+(q.dir[j]===1?1:2))%3;
  if(q.w[q.target]<2){q.w[q.target]++;q.w[other]--}
  if(!q.w[other])q.ids[other]=q.phase[other]=q.dir[other]=0;
  if(fault===3)q.w[q.target]++;return q;
 }
 if(op===4){q.dir[q.target]=3-q.dir[q.target];return q}
 let req=op===2?id:op+1;
 if(op!==2&&req===id){q.last=2;return q}
 if(op!==2&&q.ids[other]===req){q.target=other;if(fault===1&&q.w[0]===1&&q.w[1]===1){q.w[other]=2;q.w[1-other]=0}return q}
 if(q.ids[other]){q.last=2;if(fault===2)q.dir[q.target]=3-q.dir[q.target];return q}
 q.ids[other]=req;q.w[other]=q.phase[other]=0;q.dir[other]=1;q.target=other;return q
}
function broken(s){
 if(s.w[0]+s.w[1]!==2||s.w.some(x=>x>2))return 'weight-sum';
 if(!s.ids[s.target]||s.ids.some((i,j)=>!i&&(s.w[j]||s.phase[j]||s.dir[j])))return 'ownership';
 if(s.last===2&&fp(s)!==s.previous)return 'transaction';
 if(s.last===1){const p=unpack(s.previous);for(let j=0;j<2;j++)if(p.ids[j]?(s.ids[j]!==p.ids[j]||s.w[j]!==p.w[j]||s.phase[j]!==p.phase[j]):s.ids[j]&&(s.w[j]||s.phase[j]))return 'zero-dt'}
 return null
}
function bfs(fault){const q=[{s:initial,steps:[]}],seen=new Set([JSON.stringify(initial)]);let edges=0,depth=0;
 for(let i=0;i<q.length;i++){const {s,steps}=q[i],v=broken(s);depth=Math.max(depth,steps.length);if(v)return {kind:'Violated',failure:v,steps,visited:seen.size};for(let op=0;op<5;op++){let next=step(s,op,fault),k=JSON.stringify(next);edges++;if(!seen.has(k)){seen.add(k);q.push({s:next,steps:[...steps,op]})}}}
 return {kind:'Proved',states:seen.size,edges,stateDepth:depth,exploredEdgeDepth:depth+1}
}
const r={positive:bfs(0),snap:bfs(1),reject:bfs(2),norm:bfs(3)};assert.equal(r.positive.kind,'Proved');assert.deepEqual([r.snap.steps.length,r.reject.steps.length,r.norm.steps.length],[3,2,1]);console.log(JSON.stringify(r,null,2));
