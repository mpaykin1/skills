import fs from 'node:fs';import vm from 'node:vm';import * as T from 'three';import {applyRepair} from './bridge.mjs';
const h=fs.readFileSync('original/Violet-Forest-HQ.html','utf8'),d=h.match(/^;const DONORS=.*;$/m)[0],profiles=vm.runInNewContext(d+'\nDONORS'),gen=vm.runInNewContext(d+'\n'+fs.readFileSync('original/forest.js','utf8')+'\nVioletForest',{THREE:T});let R=[];
for(let seed of [45173,7,920104]){
 let w=gen.generate(seed,profiles),repair=applyRepair(w,seed),vertices=0,triangles=0,invalidIndex=0,nonfinite=0,openEdges=0,degenerate=0,connectorErrors=0,rootContact=0,maxRootGap=0,rootSamples=0,leaves=w.leaves.position.length/33;
 for(let b of [...w.grove.map(x=>x.wood),w.arch,w.vines,w.leaves]){vertices+=b.position.length/3;triangles+=b.index.length/3;for(let p of b.position)if(!Number.isFinite(p))nonfinite++;for(let i of b.index)if(i<0||i>=b.position.length/3)invalidIndex++;
 for(let s of b.spans){let edges=new Map(),pt=i=>new T.Vector3().fromArray(b.position,3*i);for(let j=s.start;j<s.end;j+=3){let a=b.index.slice(j,j+3);if(new T.Triangle(...a.map(pt)).getArea()<1e-12)degenerate++;for(let k=0;k<3;k++){let x=a[k],y=a[(k+1)%3],key=Math.min(x,y)+':'+Math.max(x,y),e=edges.get(key)||[0,0];e[0]++;e[1]+=Math.sign(x-y);edges.set(key,e)}}for(let e of edges.values())if(e[0]!==2||e[1]!==0)openEdges++;
 if(s.kind==='branch'&&s.parent&&!s.parent.rings.some(p=>p.distanceTo(s.rings[0])<.00001))connectorErrors++;
 if(s.kind==='root'){let groundHit=false;for(let i=0;i<27;i++){let p=s.rings[i].clone().lerp(s.rings[i+1],.32),bottom=Infinity;for(let k=0;k<s.sides;k++)bottom=Math.min(bottom,pt(s.first+i*s.sides+k).lerp(pt(s.first+(i+1)*s.sides+k),.32).y);let gap=bottom-gen.height(p.x,p.z);rootSamples++;maxRootGap=Math.max(maxRootGap,gap);if(gap<=.02)groundHit=true}if(groundHit)rootContact++}}
 }
 R.push({seed,repair,vertices,triangles,invalidIndex,nonfinite,openEdges,degenerate,connectorErrors,rootContact,maxRootGap,rootSamples,leaves,vines:w.vines.spans.length});
 if(invalidIndex+nonfinite+openEdges+degenerate+connectorErrors)throw Error(JSON.stringify(R.at(-1)));
 console.log(R.at(-1));
}
fs.writeFileSync('topology-audit.json',JSON.stringify(R,null,2))
