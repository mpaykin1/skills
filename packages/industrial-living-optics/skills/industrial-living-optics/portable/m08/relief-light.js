// M08: a physically located fixture illuminates the existing curved iron casing.
// Reuse the two real PointLights, evaluate relief incidence on the existing geometry.
// No added lamp, mesh, draw pass, shadow map, texture or animation.
let m08ReliefSource=null,m08Enabled=true;
const m08Clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const m08Ease=x=>{x=m08Clamp(x);return x*x*(3-2*x);};
function m08ReliefPlan(nearest,source,weight,enabled=true){
 const entries=nearest.slice(0,2).map(e=>({x:e.x,scale:1}));
 const w=enabled&&source?m08Clamp(weight):0;
 let index=entries.findIndex(e=>e.x===source);
 const dist=source?source.position.distanceTo(source.receiver):0;
 // Design target: magnitude allocation from real measured emitter-to-casing distance;
 // the renderer still performs inverse-square falloff and native normal/material response.
 const base=source?source.base:0,requested=source?m08Clamp(12*dist*dist,base,base*2.35):0;
 let transfer=false,active=false;
 if(w>0&&source){
  if(index>=0){entries[index].scale=1+(requested/base-1)*m08Ease(w);active=true;}
  else if(w>.24){
   index=1;
   if(w<.52){
    if(entries[index])entries[index].scale=1-m08Ease((w-.24)/.28);
   }else{
    // If another fixture occupies the weaker slot, fade it to zero before moving it.
    // Never move a light with nonzero intensity and call it a source.
    entries[index]={x:source,scale:m08Ease((w-.52)/.48)*requested/base};transfer=true;active=true;
   }
  }
 }
 return {entries,w,index,active,transfer,dist,base,requested};
}
