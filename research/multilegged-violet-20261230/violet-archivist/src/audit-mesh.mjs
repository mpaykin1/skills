import {createMaterials,build,animate,initialize} from './models.mjs';import {distance} from './gait.mjs';import * as T from 'three';
await initialize();
let max=0,min=Infinity,maxStance=0,worst=null,samples=0,contacts=0,minSwing=Infinity;
for(let c of [4,6]){
 let m=build(c,createMaterials(null));
 for(let a of ['idle','walk','run','attack','jump']){let duration=a==='jump'?1.60:a==='run'?.76:a==='attack'?1.46:1.48;
  for(let k=0;k<=24;k++){let pose=animate(m,a,k/24*duration);
   for(let j=0;j<c;j++){let l=m.legs[j],p=pose.legs[j],minY=Infinity,v=new T.Vector3();
    for(let part of l.parts){let sk=part.sk,pa=sk.geometry.attributes.position;for(let i=0;i<pa.count;i++){sk.getVertexPosition(i,v);v.applyMatrix4(sk.matrixWorld);minY=Math.min(minY,v.y);samples++}}
    if(minY<min){min=minY;worst={c,a,k,j,key:l.key,minY}}if(p.stance){maxStance=Math.max(maxStance,Math.abs(minY));contacts++}else minSwing=Math.min(minSwing,minY);
    max=Math.max(max,Math.abs(distance(p.hip,p.knee)-p.l1),Math.abs(distance(p.knee,p.ankle)-p.l2));
   }
  }
 }
}
console.log(JSON.stringify({samples,contacts,min,maxStance,minSwing,maxBoneError:max,worst},null,2));
if(min<-.003||maxStance>.004)process.exitCode=1;
