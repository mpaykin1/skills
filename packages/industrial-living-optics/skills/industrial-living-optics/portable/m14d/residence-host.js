const m14dAudit={houses:[],windows:0,doors:0,tiles:0,grilles:0,segments:0,trim:0,wallTriangles:0,actualOpeningRays:0,actualBlockedRays:0,maxAreaError:0,maxBoundsError:0};
function m14dBox(p,m,x,y,z,a,b,c,n,extent){
 let geom=new T.BoxGeometry(a,b,c);const u=geom.attributes.uv,v=geom.attributes.position,no=geom.attributes.normal,[w,d,h]=extent;
 for(let i=0;i<v.count;i++){let xx=v.getX(i)+x,yy=v.getY(i)+y,zz=v.getZ(i)+z,nx=no.getX(i),ny=no.getY(i),nz=no.getZ(i),s,t;if(Math.abs(nx)>.5){s=nx>0?.5-zz/d:.5+zz/d;t=yy/h;}else if(Math.abs(nz)>.5){s=nz>0?.5+xx/w:.5-xx/w;t=yy/h;}else{s=.5+xx/w;t=ny>0?.5-zz/d:.5+zz/d;}u.setXY(i,s,t);}
 let o=deMesh(geom,m,p,x,y,z,n);geom.computeBoundingBox();return o;
}
function m14dShell(g,wall,p){
 const parts=[],{w,d,h,t}=p,ex=[w,d,h];
 for(let f of p.faces){for(let a of f.tiles){let uc=(a.u0+a.u1)*.5,y=(a.y0+a.y1)*.5,l=a.u1-a.u0,yy=a.y1-a.y0,z=f.sign*(f.extent-t*.5);
 let o=f.axis==='z'?m14dBox(g,wall,uc,y,z,l,yy,t,'Кладка вокруг настоящего проёма',ex):m14dBox(g,wall,z,y,uc,t,yy,l,'Кладка вокруг настоящего проёма',ex);parts.push(o);m14dAudit.tiles++;m14dAudit.wallTriangles+=o.geometry.index.count/3;}
 m14dAudit.maxAreaError=Math.max(m14dAudit.maxAreaError,Math.abs(f.solid+f.removed-f.span*f.height));}
 // Ceiling cap within original bounds, never a bare shell or lost roof.
 let cap=m14dBox(g,wall,0,h-.04,0,w-2*t,.08,d-2*t,'Потолок под прежней крышей',ex);parts.push(cap);m14dAudit.wallTriangles+=cap.geometry.index.count/3;
 g.updateWorldMatrix(true,true);
 let ray=new T.Raycaster();
 for(let f of p.faces){
   let uSign=f.axis==='z'?V(1,0,0):V(0,0,1),n=f.axis==='z'?V(0,0,f.sign):V(f.sign,0,0),worldDir=n.clone().transformDirection(g.matrixWorld);
   function hits(u,y){let pos=n.clone().multiplyScalar(f.extent+.02).addScaledVector(uSign,u);pos.y=y;g.localToWorld(pos);ray.set(pos,worldDir.clone().negate());ray.near=0;ray.far=t+.025;return ray.intersectObjects(parts,false).length}
   for(let a of f.holes){let u=(a.u0+a.u1)*.5,y=(a.y0+a.y1)*.5;if(hits(u,y))throw Error('M14d physical aperture blocked by its shell');m14dAudit.actualOpeningRays++;
    let b=f.tiles.find(x=>x.y0<y&&x.y1>y&&x.u1<=a.u0+1e-7);if(!b)b=f.tiles.find(x=>x.y0<y&&x.y1>y&&x.u0>=a.u1-1e-7);if(!b||!hits((b.u0+b.u1)*.5,y))throw Error('M14d wall jamb not solid');m14dAudit.actualBlockedRays++;
   }
 }
 // Actual local shell bounds exactly preserve original building volume boundaries.
 let b=new T.Box3();for(let o of parts)b.union(o.geometry.boundingBox.clone().translate(o.position));let err=Math.max(...b.min.toArray().map((v,i)=>Math.abs(v-[-w/2,0,-d/2][i])),...b.max.toArray().map((v,i)=>Math.abs(v-[w/2,h,d/2][i])));if(err>1e-5)throw Error('M14d footprint drift');m14dAudit.maxBoundsError=Math.max(m14dAudit.maxBoundsError,err);
 // Plinth foundation front edge cut at actual door; remaining foundation is complete and supports threshold.
 let pw=w+.07,pd=d+.08,v=.28,left=.3-.41,right=.3+.41;
 iwB(g,coConcrete,0,.22,-v*.5,pw,.44,pd-v,'Старый цоколь вне проёма');
 for(let z of [[-pw/2,left],[right,pw/2]])iwB(g,coConcrete,(z[0]+z[1])*.5,.22,pd/2-v/2,z[1]-z[0],.44,v,'Цоколь около входа');
 m14dAudit.windows+=p.windowCount;m14dAudit.doors++;m14dAudit.houses.push({key:p.k,windows:p.windowCount,door:1,footprint:[w,h,d],solidArea:p.faces.reduce((s,f)=>s+f.solid,0),openingArea:p.faces.reduce((s,f)=>s+f.removed,0)});
}
function m14dWindowDetail(g,w,h,k,row,col,style,state,frame,kind){
 const x=w*.5,y=h*.5;
 // Varied lintel profile: genuine 3D weathered edge, not dirt decals; structural supports retain full bearing.
 let rnd=tf.rng(881+k*113+row*61+col*17),r=.067+.010*(style%3),l=x+.068,sh=new T.Shape();
 sh.moveTo(-l,y+.032);sh.lineTo(l,y+.032);sh.lineTo(l-.012,y+.11+r*.17);for(let i=5;i>=0;i--){let xx=-l+2*l*(i+.15)/5.3;sh.lineTo(xx,y+.116+r*.26-(.008+.014*rnd())*(i%2));}sh.lineTo(-l+.008,y+.11);sh.closePath();
 let geom=new T.ExtrudeGeometry(sh,{depth:.078,bevelEnabled:false,curveSegments:1,steps:1});geom.translate(0,0,.018);let m=(kind==='wood'?frame:coConcrete);deMesh(geom,m,g,0,0,0,'Сколотый оконный наличник');m14dAudit.trim++;
 for(let sign of [-1,1]){let casing=iwB(g,frame,sign*(x+.044),0,.036,.045,h+.07,.066,'Старая стойка оконного наличника');casing.rotation.z=sign*.006*Math.sin(k+col*2+row);}
 let bars=m14dGrille(w,h,k,row,col,style,state);if(bars.length){m14dAudit.grilles++;m14dAudit.segments+=bars.length;for(let b of bars)iwR(g,style%2?coRust:coDark,b.a,b.b,b.r,b.r*.92,'Кованая оконная решётка');}
}
window.__winterResidenceAudit=m14dAudit;
