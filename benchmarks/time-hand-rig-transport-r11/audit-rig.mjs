import fs from 'node:fs';
import {parseHandGLB,evaluate,cpuSkin} from './hand-skin-core.mjs';
import {installDigitRig,skinRuntime,DIGITS} from './source-digit-rig.mjs';
const names=['Robo-Hand-2K','SciFi-Hand-Glove-2K'],r=[];
for(let side=0;side<2;side++){
 let file='../time-engine-gauntlet/requested-sketchfab/runtime-candidates/'+names[side]+'.glb',a=parseHandGLB(fs.readFileSync(file)),base=evaluate(a),original=a.primitives.map(q=>cpuSkin(q,base)),rig=installDigitRig(a),result={name:names[side],vertices:rig.vertices,weighted:rig.weighted,counts:rig.counts,rootOnly:rig.rootOnly,scale:rig.scale,phases:[],indexSave:a.primitives.reduce((n,q)=>n+q.I.byteLength-q.I.length*2,0),weightSave:a.primitives.reduce((n,q)=>n+(q.runtimeSourceSkin?8:20)*q.count,0)};
 for(let phase of [0,.25,.5,.75,1]){
  let pose=rig.pose(side,phase),min=Infinity,max=0,over=0,collapsed=0,maxMove=0,changed=0,invalid=0,total=0,restExact=true,byBone=Array(16).fill(0),edges=[];
  for(let k=0;k<a.primitives.length;k++){
   let q=a.primitives[k],src=original[k],pos=skinRuntime(q,pose);if(!phase&&Buffer.compare(Buffer.from(src.buffer),Buffer.from(pos.buffer)))restExact=false;
   for(let i=0;i<q.count;i++){let d=Math.hypot(pos[3*i]-src[3*i],pos[3*i+1]-src[3*i+1],pos[3*i+2]-src[3*i+2]);maxMove=Math.max(maxMove,d);if(d>1e-5*rig.scale)changed++;if(q.runtimeSourceSkin&&d>1e-5*rig.scale){let id=q.W[4*i]>=q.W[4*i+1]?q.J[4*i]:q.J[4*i+1];byBone[id]++}for(let j=0;j<3;j++)if(!Number.isFinite(pos[3*i+j])||pos[3*i+j]<pose.box.lo[j]-1e-5||pos[3*i+j]>pose.box.hi[j]+1e-5)invalid++;}
   const I=q.I,len=(v,i,j)=>Math.hypot(v[3*i]-v[3*j],v[3*i+1]-v[3*j+1],v[3*i+2]-v[3*j+2]);
   for(let i=0;i<I.length;i+=3)for(let e=0;e<3;e++){let u=I[i+e],v=I[i+(e+1)%3],l=len(src,u,v);if(l<rig.scale*.00025)continue;let rat=len(pos,u,v)/l;min=Math.min(min,rat);max=Math.max(max,rat);if(rat>1.5)over++;if(rat<.45)collapsed++;total++;if((rat>2.0||rat<.4)&&edges.length<16)edges.push({q:k,u,v,ratio:rat,p:Array.from(src.subarray(3*u,3*u+3)),p2:Array.from(src.subarray(3*v,3*v+3))});}
  }
  result.phases.push({phase,restExact,changed,maxMove,minEdge:min,maxEdge:max,over1p5:over,under0p45:collapsed,total,invalid,byBone,edges});
 }
 r.push(result)
}
fs.writeFileSync('rig-audit.json',JSON.stringify(r,null,2));console.log(JSON.stringify(r.map(x=>({...x,phases:x.phases.map(({edges,...p})=>p)})),null,2));
