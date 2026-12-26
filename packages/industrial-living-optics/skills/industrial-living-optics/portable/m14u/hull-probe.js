diag.fightHullAudit=(t)=>{
 S.position.set(0,0,0);S.updateMatrixWorld(true);drivingFrame(t,false);S.updateMatrixWorld(true);
 function hull(points){
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lo=[],hi=[];
  for(let p of points){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),p)<=1e-11)lo.pop();lo.push(p);}
  for(let i=points.length-1;i>=0;i--){let p=points[i];while(hi.length>1&&turn(hi.at(-2),hi.at(-1),p)<=1e-11)hi.pop();hi.push(p);}
  return lo.slice(0,-1).concat(hi.slice(0,-1));
 }
 let rows=[];
 for(let i of [0,2]){let a=fightActors[i],p=V(),points=[],minY=Infinity,maxY=-Infinity;
  a.trunk.traverse(o=>{if(!o.isMesh||!o.visible)return;const a=o.geometry.attributes.position;for(let k=0;k<a.count;k++){p.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);points.push([p.x,p.z]);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}});
  rows.push({root:a.o.position.toArray(),vertCount:points.length,hull:hull(points),minY,maxY});
 }
 S.position.copy(origin);S.updateMatrixWorld(true);return {t,rows};
};
