let m14lRig=null;
function m14lInit(){
 const road=world.children.find(o=>o.userData?.m14jRoad);if(!road)throw Error('M14l source road unavailable');road.updateWorldMatrix(true,false);const p=road.geometry.attributes.position,ix=road.geometry.index,bins=new Map(),triangles=[];let roadMaxY=-Infinity;
 for(let i=0;i<ix.count;i+=3){let a=[0,1,2].map(k=>V().fromBufferAttribute(p,ix.getX(i+k)).applyMatrix4(road.matrixWorld).toArray());triangles.push(a);for(let v of a)roadMaxY=Math.max(roadMaxY,v[1]);let lo=Math.floor(Math.min(...a.map(v=>v[2]))),hi=Math.floor(Math.max(...a.map(v=>v[2])));for(let z=lo;z<=hi;z++){if(!bins.has(z))bins.set(z,[]);bins.get(z).push(a);}}
 const wheels=[],meshes=[],audit={sourceWheels:4,sourceParts:0,sourceContactTriangles:0,mutableTriangles:0,sourceVertices:0,mutableVertices:0,drawsAdded:0,texturesAdded:0,geometryAdded:0,sourceRoadTriangles:triangles.length,actualRoadMaxY:roadMaxY,lowContactThreshold:roadMaxY+.003,rootTrajectoryUnchanged:true,pivotsUnchanged:true};
 for(let i=0;i<4;i++)wheels.push({id:i,x:i<2?-.91:.91,z:i%2?-1.54:1.54,parts:[],hx:0,hz:0}); // replaced by actual source pivot from tagged range (ordering not assumed).
 car.traverse(o=>{if(!o.isMesh||!o.userData.m14lRanges?.length)return;let pp=o.geometry.attributes.position,nn=o.geometry.attributes.normal,record={o,p:pp,n:nn,dirty:false};meshes.push(record);
  for(let r of o.userData.m14lRanges){let w=wheels[r.wheel];w.x=r.x;w.z=r.z;let part={r,record,sourceP:pp.array.slice(r.start*3,r.end*3),sourceN:nn.array.slice(r.start*3,r.end*3),active:false,minY:Infinity};w.parts.push(part);audit.sourceParts++;audit.sourceVertices+=r.end-r.start;audit.sourceContactTriangles+=(r.end-r.start)/3;
   let va=part.sourceP,limit=roadMaxY+.003;const extent=(x,z)=>{w.hx=Math.max(w.hx,Math.abs(x-w.x));w.hz=Math.max(w.hz,Math.abs(z-w.z));};
   // The real contact domain is the projection of every source triangle clipped below the maximum actual road height + 3 mm.
   // Higher source surface points are already clear; don't elevate the tyre to an unrelated high spot beyond this physical contact domain.
   for(let i=0;i<va.length;i+=9){for(let k=0;k<3;k++){let j=i+k*3,l=i+((k+1)%3)*3,y=va[j+1],yy=va[l+1];part.minY=Math.min(part.minY,y);if(y<=limit)extent(va[j],va[j+2]);if((y<=limit)!==(yy<=limit)){let f=(limit-y)/(yy-y);extent(va[j]+(va[l]-va[j])*f,va[j+2]+(va[l+2]-va[j+2])*f);}}}
   if(part.minY<.12){audit.mutableTriangles+=(r.end-r.start)/3;audit.mutableVertices+=r.end-r.start;}}
 });
 if(wheels.some(w=>!w.parts.length||w.parts.filter(p=>p.r.kind==='tire').length!==1||w.hx>.25||w.hz>.50))throw Error('M14l actual source tire ranges incomplete');
 for(let w of wheels){w.hx+=.0005;w.hz+=.0005;}audit.wheels=wheels.map(w=>({id:w.id,x:w.x,z:w.z,hx:w.hx,hz:w.hz,parts:w.parts.length}));
 m14lRig={road,wheels,meshes,bins,audit};
 window.__winterTireAudit=audit;
 // Only actual source geometry is amended. No generated replacement model or new draw pass.
 mobile.m14lPlanAudit=()=>{let active=0,inactive=0,maxResidual=0,maxPlane=0,minCov=1,range=[Infinity,-Infinity];for(let i=0;i<=1600;i++){let {q,yaw}=poseAt(i*37/1600);for(let w of wheels){let p=m14lWheelPlan(w,q,yaw);if(!p.active){inactive++;continue;}active++;minCov=Math.min(minCov,p.coverage);maxResidual=Math.max(maxResidual,p.residual);maxPlane=Math.max(maxPlane,p.h);range[0]=Math.min(range[0],i);range[1]=Math.max(range[1],i);}}return{active,inactive,maxResidual,maxPlane,minCov,range};};
 mobile.m14lDenseAudit=()=>m14lDenseAudit();
}
function m14lWheelPlan(w,q,yaw){
 let c=Math.cos(yaw),s=Math.sin(yaw),cx=q.x+c*w.x+s*w.z,cz=q.z-s*w.x+c*w.z,rr=Math.abs(s)*w.hx+Math.abs(c)*w.hz,seen=new Set();
 for(let z=Math.floor(cz-rr)-1;z<=Math.floor(cz+rr)+1;z++)for(let tri of m14lRig.bins.get(z)||[])seen.add(tri);
 return m14lPlan(Array.from(seen),cx,cz,yaw,w.hx,w.hz);
}
function m14lApply(q,yaw){
 if(!m14lRig)return;let states=[];
 for(let w of m14lRig.wheels){let plan=m14lWheelPlan(w,q,yaw),maxShift=0,changed=0;
  if(plan.active&&(plan.residual>.035||plan.h>.09))throw Error('M14l actual support envelope excessive');
  for(let part of w.parts){if(part.minY>=.12)continue;let {r,record,sourceP:a,sourceN:b}=part,pp=record.p.array,nn=record.n.array,base=r.start*3,dy=0;
   if(!plan.active&&!part.active)continue;
   if(plan.active&&r.kind!=='tire'){for(let i=0;i<a.length;i+=3){let h=plan.h+plan.sx*(a[i]-w.x)+plan.sz*(a[i+2]-w.z)-q.y;dy=Math.max(dy,h-a[i+1]);}}
   let n=plan.active?V(plan.sx,-1,plan.sz).normalize():null,partChanged=false;
   for(let j=0;j<a.length;j+=3){let y=a[j+1],d=0;if(plan.active){if(r.kind==='tire'){let h=plan.h+plan.sx*(a[j]-w.x)+plan.sz*(a[j+2]-w.z)-q.y;d=y<=m14lRig.audit.lowContactThreshold?Math.max(0,h-y):0;}else d=dy;}
    let val=Math.fround(y+d);if(pp[base+j+1]!==val){pp[base+j+1]=val;record.dirty=true;}if(d>1e-7){partChanged=true;maxShift=Math.max(maxShift,d);changed++;}
    // Source tire smooth normals are retained away from the physical contact patch.
    let k=d>0&&r.kind==='tire'?Math.min(1,d/.012):0;
    for(let l=0;l<3;l++){let orig=b[j+l],tar=k?orig*(1-k)+[n.x,n.y,n.z][l]*k:orig;tar=Math.fround(tar);if(nn[base+j+l]!==tar){nn[base+j+l]=tar;record.dirty=true;}}
   }part.active=partChanged;
  }states.push({...plan,wheel:w.id,maxShift,changed});
 }
 for(let m of m14lRig.meshes)if(m.dirty){m.p.needsUpdate=true;m.n.needsUpdate=true;m.dirty=false;}
 m14lRig.audit.current=states;
}
function m14lDenseAudit(){
 const {wheels,road}=m14lRig;car.updateMatrixWorld(true);const ray=new T.Raycaster(),down=V(0,-1,0),q=car.position,yaw=car.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw),out=[];
 for(let w of wheels){let plan=m14lWheelPlan(w,q,yaw),stats={wheel:w.id,active:plan.active,oldPen:0,newPen:0,oldWorst:0,newWorst:0,newMinGap:Infinity,oldSamples:0,newSamples:0,roadMiss:0,degenerateBefore:0,degenerateAfter:0,maxMove:0,contactSamples:0};
  if(plan.active){for(let part of w.parts){let {r,record,sourceP:a}=part,pp=record.p.array,base=r.start*3;for(let j=0;j<a.length;j+=9){let old=[0,1,2].map(k=>V(a[j+k*3],a[j+k*3+1],a[j+k*3+2])),now=[0,1,2].map(k=>V(pp[base+j+k*3],pp[base+j+k*3+1],pp[base+j+k*3+2]));if(Math.min(...old.map(v=>v.y))>.15)continue;let ar=vs=>vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).length()*.5;if(ar(old)<1e-10)stats.degenerateBefore++;if(ar(now)<1e-10)stats.degenerateAfter++;for(let k=0;k<3;k++)stats.maxMove=Math.max(stats.maxMove,old[k].distanceTo(now[k]));
    for(let f of [[1/3,1/3,1/3],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]]){let a0=V(),a1=V();for(let k=0;k<3;k++){a0.addScaledVector(old[k],f[k]);a1.addScaledVector(now[k],f[k]);}a0.applyMatrix4(car.matrixWorld);a1.applyMatrix4(car.matrixWorld);ray.set(V(a0.x,3,a0.z),down);let h=ray.intersectObject(road,false)[0]?.point.y;if(h===undefined){stats.roadMiss++;continue;}let oldGap=a0.y-h,newGap=a1.y-h;stats.oldSamples++;stats.newSamples++;if(oldGap<-.00005){stats.oldPen++;stats.oldWorst=Math.max(stats.oldWorst,-oldGap);}if(newGap<-.00005){stats.newPen++;stats.newWorst=Math.max(stats.newWorst,-newGap);}stats.newMinGap=Math.min(stats.newMinGap,newGap);if(newGap>=-.00005&&newGap<=.003)stats.contactSamples++;}
   }}
  }out.push(stats);
 }return{phase:mobile.worldTime,root:q.toArray(),yaw,states:out};
}
