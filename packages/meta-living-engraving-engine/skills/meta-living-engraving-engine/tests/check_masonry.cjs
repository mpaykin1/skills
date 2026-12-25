const vm=require('vm'),fs=require('fs'),assert=require('assert'),path=require('path');
if(!process.argv[2])throw Error('Supply a separately authorized compatible Three.js vendor path');
let c={console};c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../runtime/abbey-masonry.js'),'utf8'),c);const T=c.THREE,B=c.METAAbbeyMasonry;
function key(a){return a.map(Math.fround).join(',')}
let sums={seeds:0,parts:0,triangles:0,rawBytes:0,indexedBytes:0,nonfinite:0,degenerate:0,openEdges:0,nonmanifold:0,wrongVolume:0,expansionMismatch:0,negative:0,minArea:Infinity};
for(let seed of [27,0,1,2,3,4,5,9,15,100,2345,99999]){
 let d=B.build(T,seed),raw=B.build(T,seed,{unindexed:true});sums.seeds++;sums.parts+=d.parts.length;sums.triangles+=d.stats.triangles;sums.rawBytes+=d.stats.rawBytes;sums.indexedBytes+=d.stats.indexedBytes;
 for(let k of Object.keys(d.geometry)){let A=d.geometry[k],R=raw.geometry[k],idx=A.index.array;for(let attr of ['position','normal','uv']){let size=A.attributes[attr].itemSize,a=A.attributes[attr].array,r=R.attributes[attr].array;
  assert.equal(r.length,idx.length*size);for(let i=0;i<idx.length;i++)for(let j=0;j<size;j++){if(a[idx[i]*size+j]!==r[i*size+j])sums.expansionMismatch++;if(!Number.isFinite(r[i*size+j]))sums.nonfinite++;}}
 }
 for(let part of d.parts){
  let geo=raw.geometry[part.mat],a=geo.attributes.position.array,edges=new Map(),volume=0,center=part.lo.map((x,i)=>(x+part.hi[i])*.5);
  for(let i=part.triStart;i<part.triStart+part.triCount;i++){
    let p=[...a.slice(i*9,i*9+3)],q=[...a.slice(i*9+3,i*9+6)],r=[...a.slice(i*9+6,i*9+9)],u=q.map((v,j)=>v-p[j]),v=r.map((w,j)=>w-p[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],area=Math.hypot(...n)*.5;
    sums.minArea=Math.min(sums.minArea,area);if(!(area>1e-9))sums.degenerate++;volume+=p.reduce((s,v,j)=>s+(v-center[j])*n[j],0)/6;
    for(let [a,b] of [[p,q],[q,r],[r,p]]){let k=[key(a),key(b)].sort().join('|');edges.set(k,(edges.get(k)||0)+1);}
  }
  for(let n of edges.values()){if(n===1)sums.openEdges++;if(n>2)sums.nonmanifold++}
  if(volume<=0)sums.wrongVolume++;
 }
 for(let g of Object.values(d.geometry))g.dispose();for(let g of Object.values(raw.geometry))g.dispose();
}
for(let args of [[T,-1],[T,1.4],[T,Infinity],[T,1000001],[T,4,null],[null,27]])try{B.build(...args);throw Error('unexpected_accept')}catch(e){if(e.message==='unexpected_accept')throw e;sums.negative++;}
for(let k of ['nonfinite','degenerate','openEdges','nonmanifold','wrongVolume','expansionMismatch'])assert.equal(sums[k],0,k);
assert(sums.indexedBytes<sums.rawBytes*.8);assert.equal(sums.negative,6);
console.log(sums)
