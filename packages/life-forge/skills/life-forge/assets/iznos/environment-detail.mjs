import {fieldHash, brokenPatch} from './road-surface.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
export function surfaceHistory({seed=1,x=0,z=0,material='concrete',age=.5,wet=.3,heat=0,traffic=.2}={}){
 const h=(n)=>fieldHash(seed,Math.floor(x*4),Math.floor(z*4),n),a=Math.max(0,Math.min(1,age));
 const exposure=.45+.55*h(1),drain=Math.max(0,wet*(.45+.55*h(2)));
 const chip=a*exposure*(material==='concrete'||material==='stone'?.65:.24);
 const rust=(material==='metal'?1:.08)*a*drain*(.4+.6*h(3));
 const rot=(material==='wood'?1:.03)*a*drain*(.45+.55*h(4));
 return {chip,rust,rot,soot:heat*a*(.35+.65*h(5)),moss:drain*a*(1-traffic)*(.3+.7*h(6)),dust:a*(1-wet)*(.3+.7*h(7)),fade:a*exposure*(.2+.5*h(8)),roughness:Math.min(1,.44+a*.28+wet*.11+h(9)*.13)};
}
export function jointGrowth({seed=1,x=0,z=0,length=1,wet=.5,traffic=.2,age=.5}={}){
 const strength=wet*age*(1-traffic),out=[];
 for(let i=0;i<Math.ceil(length*3);i++){
  const t=(i+.25+fieldHash(seed,i,3)*.5)/Math.ceil(length*3);
  if(fieldHash(seed,i,4)>strength)continue;
  const side=fieldHash(seed,i,5)<.5?-1:1,height=mix(.02,.22,fieldHash(seed,i,6))*strength;
  out.push({x:x+length*t,z,side,height,root:[x+length*t,z,x+length*t+side*height*.8,z+height*.3]});
 }return out;
}
export function dentedPanel({width=2,height=1,depth=.1,seed=1,damage=.3,segments=8}={}){
 const vertices=[],indices=[];
 for(let row=0;row<=2;row++)for(let col=0;col<=segments;col++){
  const u=col/segments,v=row/2,h=fieldHash(seed,col,row);
  const x=(u-.5)*width,z=(v-.5)*height;
  const edge=(v===0||v===1||col===0||col===segments)?1:.3;
  vertices.push(x+(h-.5)*damage*.08*edge,(fieldHash(seed,col,row,7)-.5)*damage*.09,z);
  if(row<2&&col<segments){const a=row*(segments+1)+col;indices.push(a,a+segments+1,a+1,a+1,a+segments+1,a+segments+2);}
 }return {vertices,indices};
}
export function debrisAtBreak({seed=1,x=0,z=0,radius=.5,count=9}={}){
 const chips=[];for(let i=0;i<count;i++){
  const a=fieldHash(seed,i,1)*Math.PI*2,r=radius*Math.sqrt(fieldHash(seed,i,2));
  chips.push({x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,size:.015+.065*fieldHash(seed,i,3),rotation:a});
 }return chips;
}
export function roofWear({x=0,z=0,width=2,depth=2,seed=1,age=.5,wet=.5}={}){
 const patches=[];for(let i=0;i<Math.ceil(width*depth*.22);i++){
  const px=x+(fieldHash(seed,i,1)-.5)*width,pz=z+(fieldHash(seed,i,2)-.5)*depth;
  if(fieldHash(seed,i,3)>age)continue;
  patches.push({outline:brokenPatch({x:px,z:pz,rx:.08+.24*fieldHash(seed,i,4),rz:.05+.16*fieldHash(seed,i,5),seed:seed+i,count:9}),kind:wet>.4&&fieldHash(seed,i,6)<wet?'moss':'delamination'});
 }return patches;
}
