import {createCreature,T} from './creator.mjs';
const V=()=>new T.Vector3();
const result=[];
for(let count of [4,6])for(let big of [false,true]){
 const m=createCreature(count,big),r={count,big,minY:Infinity,pairs:0,broadOverlap:0,samples:0,overlapDetail:[]};
 for(let mode of ['idle','walk','run','attack']){
  let dur=mode==='attack'?1.3:mode==='run'?.76:1.45;
  for(let i=0;i<=10;i++){
   m.pose(dur*i/10,mode);m.root.updateMatrixWorld(true);r.samples++;
   const box=new T.Box3();
   m.rig.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let j=0;j<a.count;j++){const v=V().fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);r.minY=Math.min(r.minY,v.y)}}});
   const limbBoxes=m.legs.map(l=>[l.upper,l.lower,l.foot].map(o=>new T.Box3().setFromObject(o,true)));
   for(let a=0;a<limbBoxes.length;a++)for(let b=a+1;b<limbBoxes.length;b++)for(let x=0;x<3;x++)for(let y=0;y<3;y++){r.pairs++;if(limbBoxes[a][x].intersectsBox(limbBoxes[b][y])){r.broadOverlap++;if(r.overlapDetail.length<7)r.overlapDetail.push({mode,i,a,b,x,y})}}
  }
 }result.push(r);console.log(JSON.stringify(r))
}
