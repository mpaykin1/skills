// Solely selects likely screen sample coordinates for native GPU pick tests.
// It does not produce hit IDs or substitute for the GPU-ID pass.
import * as T from 'three';import {makePath,studies,TAU} from './upstream/src/paths.js';import {makeGarden} from './upstream/src/garden.js';
const phase=8.5/30,loop=phase*TAU,k=3,study=studies[k],p=makePath(k),d=p.tex.image.data;
const frac=x=>x-Math.floor(x),smooth=(a,b,x)=>{let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const band=(a,b,e,t)=>smooth(a-e,a+e,t)*(1-smooth(b-e,b+e,t));
function get(u,row){let v=frac(u)*1024,i=Math.floor(v)%1024,j=(i+1)%1024,t=frac(v);return new T.Vector3().fromArray(d,(row*1024+i)*4).lerp(new T.Vector3().fromArray(d,(row*1024+j)*4),t)}
const a=new T.Euler(study.rotation[0]+study.sway[0]*Math.sin(loop*2),study.rotation[1]+study.sway[1]*Math.sin(loop),study.rotation[2]+study.sway[2]*Math.sin(loop*2));let out={};
for(let [w,h]of[[390,844],[844,390]]){
 let garden=makeGarden(3,{},w<700),bloom=garden.children.find(m=>m.material.defines.BLOOM),root=bloom.geometry.attributes.root,traits=bloom.geometry.attributes.traits,span=Math.max(study.span,8.43/(w/h));let rows=[];
 for(let i=0;i<root.count;i++){let u=root.getX(i),ang=root.getY(i),scale=root.getZ(i),seed=root.getW(i),len0=traits.getX(i),lean=traits.getY(i),tilt=traits.getZ(i),s=frac(u+phase),z=s*TAU;
  let o=get(s,0).multiplyScalar(1+.042*Math.sin(3*z+phase*TAU*2)),t=get(s,1).normalize(),n=get(s,2).normalize(),b=get(s,3).normalize(),dir=n.multiplyScalar(Math.cos(ang)).addScaledVector(b,Math.sin(ang));
  let sz=.353+.082*Math.sin(s*TAU),body=1-.21*(band(.055,.466,.054,u)+band(.625,.853,.038,u));let base=o.addScaledVector(dir,sz*body),side=new T.Vector3().crossVectors(dir,t);
  let wavefront=Math.sin(5*loop+u*TAU*6+Math.sin(ang+2*loop)*.7+seed*1.6),grow=.778+.174*wavefront+.144*Math.sin(loop*2+u*41+seed*13),wind=Math.sin(4*s*TAU+loop*11+ang)*.19;
  let stem=dir.clone().addScaledVector(t,lean+wind).addScaledVector(side,tilt).normalize();
  let c=base.addScaledVector(stem,len0*grow+.075*scale).applyEuler(a);c.y+=.11+Math.sin(loop*3)*.069;let px=.5+c.x/(span*(w/h)),py=.5-c.y/span;
  if(px>.08&&px<.92&&py>.08&&py<.92)rows.push({uv:[px,py],z:c.z,instance:i,scale});
 }
 rows.sort((a,b)=>b.z-a.z||b.scale-a.scale);let picked=[];for(let c of rows){if(picked.every(q=>Math.hypot(c.uv[0]-q.uv[0],c.uv[1]-q.uv[1])>.025))picked.push(c);if(picked.length>=16)break}out[w===390?'portrait':'landscape']=picked;
}
console.log(JSON.stringify(out,null,2))
