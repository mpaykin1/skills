diag.fightGeometryAudit=(t)=>{
 S.position.set(0,0,0); S.updateMatrixWorld(true);const st=drivingFrame(t,false); S.updateMatrixWorld(true);
 const ground=terrainHeights.get(sceneA),out=[];
 for(let i=0;i<4;i++){
   const a=fightActors[i], all=[],v=V(); let min=Infinity,counts=0,penetrations=0;
   a.o.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry.attributes.position)return;let cur=o;while(cur!==a.o){if(!cur.visible)return;cur=cur.parent;}const p=o.geometry.attributes.position;
   let low=Infinity,high=-Infinity,maxAbs=0;for(let k=0;k<p.count;k++){v.set(p.getX(k),p.getY(k),p.getZ(k)).applyMatrix4(o.matrixWorld);let d=v.y-ground(v.x,v.z);if(d<-.003)penetrations++;low=Math.min(low,d);high=Math.max(high,d);counts++;}min=Math.min(min,low);all.push([o.userData.pickName||o.parent.userData.pickName||'(mesh)',low,high,p.count]); });
   const body=[...a.legs.map(l=>l.m),...a.arms.map(l=>l.sleeve)];let bad=0,ratioMin=Infinity,ratioMax=0;
   for(let o of body){let p=o.geometry.attributes.position,idx=o.geometry.index;for(let k=0;k<idx.count;k+=3){let A=V().fromBufferAttribute(p,idx.getX(k)),B=V().fromBufferAttribute(p,idx.getX(k+1)),C=V().fromBufferAttribute(p,idx.getX(k+2));let ar=B.clone().sub(A).cross(C.clone().sub(A)).length();if(ar<1e-9)bad++;} }
   const minimum=all.sort((a,b)=>a[1]-b[1]).slice(0,4);
   out.push({name:a.name,root:a.o.position.toArray(),rotation:a.o.quaternion.toArray(),groundMin:min,counts,penetrations,minimum,badTriangles:bad,pose:st.actorAudit[i],trunk:a.trunk.position.toArray(),head:a.head.position.toArray()});
 }
 S.position.copy(origin); S.updateMatrixWorld(true);return {t,out};
};
