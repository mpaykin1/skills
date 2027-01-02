import assert from 'node:assert/strict';import {removeTriangleRuns,relocateClusters} from './reanchor.mjs';
let vertices=0,triangles=0,checks=0;
for(let k=1;k<=128;k++){
 const n=k*3+5,ix=new Uint16Array(n*3);for(let i=0;i<ix.length;i++)ix[i]=i;
 const old=ix.slice(),a=Math.floor(n/3),b=k%a+1,got=removeTriangleRuns(ix,[[a,b]],b);
 assert.deepEqual(ix,old);assert.deepEqual([...got],[...ix.slice(0,a*3),...ix.slice((a+b)*3)]);triangles+=n;
 const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=Math.round(Math.sin(i*2.71+k)*20000)/1e5;
 const orig=p.slice(),d=[119,-257,98],v=relocateClusters(p,3,[[1,k,...d]]);assert.deepEqual(p,orig);
 for(let i=0;i<n;i++){for(let j=0;j<3;j++){let at=i*3+j;if(i>=4&&i<4+k)assert.equal(v[at],Math.fround(Math.round((p[at]+d[j]/1e5)*1e5)/1e5));else assert.equal(v[at],p[at]);checks++}}vertices+=n;
}
let rejected=0;for(const f of [()=>removeTriangleRuns(new Uint16Array(6),[[0,2],[1,1]],3),()=>removeTriangleRuns(new Uint16Array(6),[[0,3]],3),()=>removeTriangleRuns(new Uint16Array(6),[[0,1]],2),()=>relocateClusters(new Float32Array(15),3,[[1,2,0,0,0]]),()=>relocateClusters(new Float32Array(15),0,[[0,2,1,2,3],[1,1,2,3,4]]),()=>relocateClusters(new Float32Array(15),0,[[0,2,15001,0,0]])]){assert.throws(f);rejected++}
console.log(JSON.stringify({triangles,vertices,checks,fixtures:128,rejected}))
