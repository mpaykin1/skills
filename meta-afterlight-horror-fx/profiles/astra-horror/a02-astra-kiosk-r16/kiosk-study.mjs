import {OPT as opticalCache} from './kiosk-light-cache.mjs';
// A02 C26/L10 stand-alone local architectural study, exact source KIOSK_CONTRACT retained.
// All authored changes live in the ticket kiosk root; lamps/exposure/water mesh untouched.
export function createKioskStudy(T,build,{mergeGeometries,compactAsset,compact=true,water,debug=false}={}){
 const {root:k,lamp,light,emitters}=build,find=(q,text)=>{let o=null;q.traverse(n=>{if(!o&&(n.name===text||n.name.endsWith(' / '+text)))o=n});if(!o)throw Error('Missing R16 kiosk source: '+text);return o},V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=2*Math.PI;
 const roof=find(k,'ribbed roof'),facade=find(k,'facade and glazing'),interior=find(k,'desk and interior'),roofAlt=new T.Group(),facAlt=facade.clone(true),furn=new T.Group(),opt={value:1},tog={value:1},glassPanes=[],contacts=[],materials={};
 k.traverse(o=>{if(o.material&&!materials[o.material.name])materials[o.material.name]=o.material});
 const oak=materials['kiosk-oak'],iron=materials['kiosk-iron'],bronze=materials['kiosk-bronze'],paint=materials['kiosk-paint'],paper=materials['kiosk-paper'],dark=materials['kiosk-dark'];if(!oak||!iron||!bronze||!paint)throw Error('Unavailable actual kiosk PBR sets');
 roofAlt.name='bell crown / raised folded sheet metal';facAlt.name='rebated transoms and true recessed panels';furn.name='left ticket punch station';
 const stats={panels:0,reverseBead:0,patchedSashes:0,originalGlassPanes:0,addedRoofPieces:0,ogeeSeams:0,rootPose:k.matrix.toArray(),buildSeason:'Autumn ticket office: restoration joints, oxidized rolled metal and recessed quarter-sawn oak'};const R=n=>{let t=Math.sin(n*62.931+71.802)*37821.1234;return t-Math.floor(t)};
 const obj=(par,g,mat,name,pos=null)=>{let o=new T.Mesh(g,mat);o.name=name;o.castShadow=!mat.transparent;o.receiveShadow=true;if(pos)o.position.copy(pos);par.add(o);return o};
 const plane=(p)=>{let sh=new T.Shape();sh.moveTo(p[0][0],p[0][1]);p.slice(1).forEach(v=>sh.lineTo(v[0],v[1]));sh.closePath();return sh};
 function ext(par,poly,h,mat,name,x=0,y=0,z=0){const g=new T.ExtrudeGeometry(plane(poly),{depth:h,steps:1,bevelEnabled:false,curveSegments:2});return obj(par,g,mat,name,V(x,y,z))}
 function block(par,x,y,z,w,h,d,mat,name){return obj(par,new T.BoxGeometry(w,h,d),mat,name,V(x,y,z))}
 function sweep(par,name,points,r,mat,seg=5){let curve=new T.CatmullRomCurve3(points,false,'centripetal');return obj(par,new T.TubeGeometry(curve,(points.length-1)*2,r,seg,false),mat,name)}
 function cyl(par,n,b,t,h,mat,x,y,z,seg=14){return obj(par,new T.CylinderGeometry(t,b,h,seg),mat,n,V(x,y,z))}
 // Flared bell → ogee dome. An outward-pressed standing seam is formed IN each watertight plate.
 // The eight eave flats gradually round into a lobed crown; there is no floating duplicate ridge underneath.
 const profile=[[0,1.221,2.121],[.07,1.201,2.153],[.14,1.169,2.173],[.24,1.122,2.198],[.34,1.055,2.252],[.44,.948,2.345],[.55,.822,2.433],[.67,.644,2.545],[.79,.452,2.619],[.88,.306,2.656],[.95,.184,2.690],[1,.121,2.708]];
 const pp=t=>{let j=0;while(j<profile.length-2&&profile[j+1][0]<t)j++;const a=profile[j],b=profile[j+1],s=(t-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*s,a[2]+(b[2]-a[2])*s]};
 function roofP(i,t,u,under=false){const angle=TAU*(i+u)/16,rp=pp(t),delta=((angle+Math.PI/8)%(Math.PI/4))-Math.PI/8,fac=Math.cos(Math.PI/8)/Math.cos(delta),bell=1-(1-fac)*(.37+.63*(1-t)**2),fold=(Math.exp(-Math.pow((u-.046)/.029,2))+.43*Math.exp(-Math.pow((u-.912)/.04,2)))*(.022+.014*(i%2===0))*Math.sin(Math.PI*Math.min(.985,.12+t*.80)),dent=.006*Math.sin(t*10+i*1.9)*Math.sin(Math.PI*u)**2,rr=rp[0]*bell+fold*.57+dent;return V(Math.cos(angle)*rr,rp[1]+fold+dent*.47-(under?.014:0),Math.sin(angle)*rr)}
 for(let i=0;i<16;i++){
  const us=[.001,.019,.033,.047,.066,.094,.22,.45,.68,.84,.89,.915,.945,.998],W=us.length,H=22,K=W*(H+1),pos=[],uv=[],idx=[],co=[],key=(l,j,a)=>l*K+j*W+a;
  for(let l=0;l<2;l++)for(let j=0;j<=H;j++)for(let a=0;a<W;a++){const u=us[a],t=j/H,p=roofP(i,t,u,!!l),lum=(l?.44:1)*(.82+.10*Math.sin(i*2.9+t*6)+.08*R(i*203+33*j+a)),ridge=Math.exp(-Math.pow((u-.044)/.044,2));pos.push(...p.toArray());uv.push((i+u)*.37,t*1.28);co.push(lum*(1+.25*ridge),lum*(.99+.12*ridge),lum*(.89+.1*ridge));}
  for(let l=0;l<2;l++)for(let j=0;j<H;j++)for(let a=0;a<W-1;a++){let A=key(l,j,a),B=key(l,j+1,a),C=B+1,D=A+1;l?idx.push(A,C,B,A,D,C):idx.push(A,B,C,A,C,D)}
  const quad=(a,b)=>idx.push(a,b,b+K,a,b+K,a+K);for(let j=0;j<H;j++){quad(key(0,j+1,0),key(0,j,0));quad(key(0,j,W-1),key(0,j+1,W-1))}for(let a=0;a<W-1;a++){quad(key(0,0,a),key(0,0,a+1));quad(key(0,H,a+1),key(0,H,a))}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(co,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const mat=i%7===2?paint:iron;if(!materials['roof '+mat.name]){const v=mat.clone();v.vertexColors=true;v.color.setHex(i%7===2?0xb8c3aa:0xc4bca9);materials['roof '+mat.name]=v}const sh=obj(roofAlt,geo,materials['roof '+mat.name],'14 mm closed ogee sheet '+i);sh.userData.boundaryTest=true;stats.ogeeSeams++;stats.addedRoofPieces++;
 }
 // Fully revolved undercut drip beads: functional gutters with two projecting lips and a recessed shadow line.
 function turned(par,n,pr,mat,seg=80){return obj(par,new T.LatheGeometry(pr.map(([r,y])=>new T.Vector2(r,y)),seg),mat,n)}
 // Wax-cast lyre ridge ornaments grow from exact roof metal seats. Their curved open negative space
 // catches the cool sky at the crown; solid shoulder pads meet the actual panel instead of hanging in air.
 for(let i=0;i<16;i+=2){const pts=[],sz=.035+.012*R(i+21);for(let j=0;j<=16;j++){let u=j/16,t=.56+.33*u,theta=.15+.47*u+.18*Math.sin(TAU*u),base=roofP(i,t,theta);base.y+=sz*Math.sin(Math.PI*u)**.8;pts.push(base)}sweep(roofAlt,'hand forged crown scroll support '+i,pts,.0065,bronze,6);
  let outer=[];for(let j=0;j<=12;j++){let u=j/12,t=.645+.145*u,theta=.42+.25*Math.sin(Math.PI*u);let q=roofP(i,t,theta);q.y+=sz*.62*Math.sin(Math.PI*u);outer.push(q)}sweep(roofAlt,'turning scroll return '+i,outer,.0048,bronze,5);}
 const eaveProf=[[1.109,2.061],[1.112,2.034],[1.151,2.034],[1.153,2.052],[1.164,2.068],[1.191,2.080],[1.205,2.082],[1.220,2.096],[1.217,2.110],[1.194,2.115],[1.176,2.117],[1.164,2.116],[1.145,2.106],[1.133,2.086],[1.109,2.061]];
 turned(roofAlt,'cast hollow drip moulding and rain groove',eaveProf,bronze);
 // Octagonal punched frieze directly below the eight eaves. Negative spaces really are open.
 for(let i=0;i<8;i++){const a=i*TAU/8,o=new T.Group();o.position.set(1.137*Math.cos(a),0,1.137*Math.sin(a));o.rotation.y=Math.PI/2-a;roofAlt.add(o);
    let outer=plane([[-.404,1.994],[.404,1.994],[.422,2.062],[-.422,2.062]]);
    for(let j=0;j<7;j++){let xx=(j-3)*.102,w=.024,h=.020,pa=new T.Path();pa.moveTo(xx-w,2.026);pa.quadraticCurveTo(xx-.013,2.026+h,xx,2.030+h);pa.quadraticCurveTo(xx+.015,2.026+h,xx+w,2.026);pa.quadraticCurveTo(xx+.010,2.026-h,xx,2.024-h);pa.quadraticCurveTo(xx-.010,2.026-h,xx-w,2.026);pa.closePath();outer.holes.push(pa)}
    for(const sx of [-.33,.33])block(o,sx,2.050,-.0065,.018,.017,.013,iron,'riveted stand-off below cornice');
    obj(o,new T.ExtrudeGeometry(outer,{depth:.014,steps:1,bevelEnabled:false,curveSegments:3}),i%3?paint:bronze,'pierced cornice plate '+i);
 }
 turned(roofAlt,'ogee top collar and hollow weather cap',[[0,2.705],[.124,2.705],[.14,2.715],[.138,2.730],[.102,2.739],[.100,2.748],[.079,2.754],[.060,2.760],[.044,2.778],[.026,2.784],[0,2.786]],bronze,40);
 // Keep glass coordinates and broken pane topology absolutely untouched. Actual panel apertures replace old solid slabs:
 // at R16 the painted slab and carved field fronts were at z=.0855 and .0850m, masking the carving.
 const throwAway=[];facAlt.traverse(o=>{if(o.material?.transparent||/^(fillet moulding relief|raised framed lower panel|recessed worn panel field)$/.test(o.name))throwAway.push(o)});throwAway.forEach(o=>o.removeFromParent());
 const measures=[];for(let j=0;j<8;j++){let side=find(facAlt,'bay-'+j);for(let n=0;n<2;n++){const cx=(n-.5)*.35,fw=.322,fh=.596,iw=.252,ih=.497,y0=.607,b=.049,top=.096,field=.075;
   const pos=[],uv=[],idx=[],rect=(w,h,cut,z)=>[[-w/2+cut,-h/2], [w/2-cut,-h/2],[w/2,-h/2+cut],[w/2,h/2-cut],[w/2-cut,h/2],[-w/2+cut,h/2],[-w/2,h/2-cut],[-w/2,-h/2+cut]].map(([x,y])=>[cx+x,y0+y,z]);
   // One connected watertight frame from the rear of the opening up over the stepped bead and into the rebate.
   for(const [w,h,ch,z]of[[iw,ih,.011,b],[fw,fh,.018,b],[fw,fh,.018,.081],[fw-.010,fh-.010,.016,.089],[fw-.038,fh-.038,.014,top],[iw+.020,ih+.020,.012,top-.005],[iw,ih,.011,.081],[iw,ih,.011,field]]){for(const pt of rect(w,h,ch,z)){pos.push(...pt);uv.push(pt[0]*1.2,pt[1]*1.2)}}
   for(let a=0;a<8;a++)for(let b=0;b<8;b++){let n=a*8+b,q=a*8+(b+1)%8,k=((a+1)%8)*8+b,f=((a+1)%8)*8+(b+1)%8;idx.push(n,q,f,n,f,k)}
   let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();let trim=obj(side,geo,j%3?paint:oak,'watertight ogee frame with true open rebate');trim.userData.boundaryTest=true;
   let fp=rect(iw-.0007,ih-.0007,.010+.002*R(32*j+n),0).map(([x,y])=>[x,y]);const raised=ext(side,fp,field-b,oak,'quarter-sawn recessed oak field',0,0,b);const ua=raised.geometry.attributes.uv;for(let k=0;k<ua.count;k++){const u=ua.getX(k),v=ua.getY(k);ua.setXY(k,u*(.88+.18*R(2*j+n))+R(57*j+n+6)*2.3,v*.94+R(j*43+n+17)*2.9)}ua.needsUpdate=true;stats.panels++;
   measures.push({id:j+':'+n,frameFront:top,fieldFront:field,insetM:top-field,edgeClearanceM:.00035,backboardMax:.0465,fieldBack:b});
  }
  // Differing but compatible repaired glazing profiles: never erase a missing real pane or change a glazing seat.
  let q=0;side.traverse(o=>{if(o.name!=='thin true glazing vertical')return;let old=o.geometry,a=old.attributes.position,g=old.clone(),p=g.attributes.position;const phase=R(j*17+q++*3)*6.28;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);let front=Math.max(0,(z-.003)/.029),wear=.0018*Math.sin(11*y+phase)+.0009*Math.sin(23*y+phase*2);p.setXYZ(i,x*(1+.13*front*Math.sin(phase)) + wear*front,y,z+front*(.003+.002*Math.cos(phase)));}g.computeVertexNormals();o.geometry=g;stats.patchedSashes++});}
 const desk=find(interior,'weathered desk top'),up=V(0,1,0),down=V(0,-1,0);k.updateWorldMatrix(true,true);
 const dRay=new T.Raycaster();function tableY(x,z){const p=k.localToWorld(V(x,1.23,z));dRay.set(p,down);dRay.near=0;dRay.far=.42;let h=dRay.intersectObject(desk,false)[0];if(!h)throw Error('Ticket punch unsupported');const y=k.worldToLocal(h.point.clone()).y;contacts.push({x,z,tableTop:y,sourceFace:h.faceIndex,source:desk.name});return y}
 const Y=tableY(-.382,.215);for(const x of [-.495,-.265])for(const z of [.143,.287])tableY(x,z);
 // A weighted cast ticket canceller: supported base, hardened anvil / real air gap / cam handle and dated used ticket.
 const bx=-.382,bz=.215;block(furn,bx,Y+.008,bz,.240,.016,.154,iron,'ticket punch iron foot');
 let cheek=plane([[-.105,.016],[-.093,.083],[-.073,.110],[.030,.110],[.052,.094],[.038,.081],[-.042,.077],[-.049,.044],[.010,.041],[.018,.023],[-.016,.016]]);
 for(const dz of [-.052,.039])obj(furn,new T.ExtrudeGeometry(cheek,{depth:.013,bevelEnabled:false}),iron,'shaped cast punch cheek',V(bx,Y,bz+dz));
 let axle=cyl(furn,'ticket punch pivot pin',.009,.009,.122,bronze,bx-.045,Y+.089,bz);axle.rotation.x=Math.PI/2;
 let lever=sweep(furn,'brass cam and bent handle',[V(bx-.045,Y+.089,bz),V(bx-.012,Y+.111,bz),V(bx+.051,Y+.160,bz),V(bx+.112,Y+.170,bz)],.0065,bronze,7);
 block(furn,bx+.021,Y+.019,bz,.057,.006,.060,bronze,'stationary anvil');cyl(furn,'round cancelling die',.015,.016,.041,iron,bx+.021,Y+.067,bz);
 let ticket=ext(furn,[[-.054,-.022],[.058,-.022],[.058,.017],[.052,.023],[-.054,.023]],.0017,paper,'card waiting in accessible ticket punch slot');ticket.rotation.x=-Math.PI/2;ticket.position.set(bx+.063,Y+.023,bz);let dateBar=block(furn,bx+.068,Y+.0251,bz,.060,.0008,.0019,dark,'faded ticket serial rule');
 for(let ii=0;ii<9;ii++)block(furn,bx+.047+ii*.0044,Y+.0251,bz+.006,(ii%3===1?.0018:.0009),.0007,.0045+.002*R(ii+4),dark,'small letterpress serial stroke');
 for(let x of [-.081,.081])for(let z of [-.051,.051])cyl(furn,'slotted foot fixing',.0054,.0053,.002,bronze,bx+x,Y+.017,bz+z,9);
 // The original oil lamp, flame, light and 2.1 metre donor decay field stay put. The light through its chimney
 // now has an actual milk-glass collar around the wick. This is not a halo billboard.
 const lampGlow=new T.MeshPhysicalMaterial({name:'true opaline burner collar / wick illumination',color:0xcac0a4,transparent:true,opacity:.44,metalness:0,roughness:.39,side:T.DoubleSide,depthWrite:false,emissive:0xffad59,emissiveIntensity:0});
 const chim=turned(new T.Group(),'thin opaline glass physical collar',[[.079,-.045],[.085,-.045],[.087,-.029],[.088,.035],[.090,.056],[.099,.071],[.112,.098],[.122,.118],[.118,.120],[.105,.097],[.093,.073],[.083,.057],[.082,.036],[.081,-.029],[.079,-.045]],lampGlow,40);chim.renderOrder=0;
 // Build optical strata ONLY for actual authored window panes. Prebaked transmission comes from the same local meshes.
 const opaque=[],carries=[];k.updateWorldMatrix(true,true);
 function descendant(o,p){for(;o;o=o.parent)if(o===p)return true;return false}
 for(const [g,parent] of [[roofAlt,roof],[facAlt,facade],[furn,interior]]){let c=new T.Group();c.matrixAutoUpdate=false;c.matrix.copy(parent.matrixWorld);c.add(g);c.updateMatrixWorld(true);carries.push(c);g.traverseVisible(n=>{if(n.isMesh&&!n.material.transparent)opaque.push(n)});}
 k.traverseVisible(o=>{if(o.isMesh&&!o.material?.transparent&&!emitters.includes(o)&&!descendant(o,roof)&&!descendant(o,facade))opaque.push(o);if(o.isMesh&&/^aged glass (clear|cloudy)/.test(o.material?.name||''))glassPanes.push(o)});
 const bounds=o=>{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)}, colliders=opaque.map(o=>({o,bb:bounds(o)}));
 let panelRows=[],atlasW=8,atlasH=6,atlas=null,newPanes=[],phase=0,on=false,uploaded=false;
 const clearRay=(origin,p)=>{const delta=p.clone().sub(origin),d=delta.length();if(d<.01)return{d,clear:false};const dir=delta.multiplyScalar(1/d);dRay.set(origin,dir);dRay.near=.003;dRay.far=d-.003;let test=colliders.filter(x=>dRay.ray.intersectsBox(x.bb)&&x.bb.distanceToPoint(origin)<d).map(x=>x.o),h=dRay.intersectObjects(test,false)[0];return {d,dir,clear:!h,hit:h?{name:h.object.name,face:h.faceIndex,d:h.distance}:null}};
 function opticalBake(){
   const lampSource=light.getWorldPosition(V()),pos=[],packed=[],offenders={},blockExamples=[],clearExamples=[];let maxE=0,none=0,each=0,mixed=0;
   for(let gi=0;gi<glassPanes.length;gi++){let o=glassPanes[gi],bb=o.geometry.boundingBox|| (o.geometry.computeBoundingBox(),o.geometry.boundingBox),s=bb.getSize(V()),norm=V(0,0,1).transformDirection(o.matrixWorld),traces=0,valid=0,clearN=0,visN=0,zeroN=0;
    // UV lookup is bounded to the source pane (including retained irregular glass). Empty triangles never shade.
    for(let y=0;y<atlasH;y++)for(let x=0;x<atlasW;x++){let u=(x+.5)/atlasW,v=(y+.5)/atlasH,p=o.localToWorld(V(bb.min.x+s.x*u,bb.min.y+s.y*v,(bb.min.z+bb.max.z)*.5)),e=0,cnt=0;
     for(let off of [-.011,0,.011]){let h=clearRay(lampSource.clone().add(V(0,off,0)),p);traces++;if(!h.clear){if(h.hit){offenders[h.hit.name]=(offenders[h.hit.name]||0)+1;if(blockExamples.length<8)blockExamples.push({pane:gi,ix:x,iy:y,blocker:h.hit,receiver:p.toArray()});}continue}
      let nd=Math.abs(h.dir.dot(norm)),li=28/(4*Math.PI*h.d*h.d),r0=((1.51-1)/(1.51+1))**2,fr=r0+(1-r0)*(1-nd)**5,thick=Math.max(.002,s.z*k.scale.x),beer=Math.exp(-.9*thick/Math.max(.15,nd));e+=li*nd*(1-fr)*(1-fr)*beer;cnt++;if(clearExamples.length<8)clearExamples.push({pane:gi,ix:x,iy:y,incidence:nd,d:h.d,thickness:thick,receiver:p.toArray()})}
     clearN+=cnt;valid++;if(cnt===0){none++;zeroN++}else if(cnt===3){each++;visN++}else mixed++;
     e=e/3;maxE=Math.max(maxE,e);packed.push(Math.max(0,Math.min(255,Math.round(255*e/2))),Math.round(255*cnt/3),0,255);
    }panelRows.push({pane:gi,name:o.name,rays:traces,clear:clearN,visibleCells:visN,shadowedCells:zeroN,worldThicknessM:s.z*k.scale.x})
   }
   atlas=new T.DataTexture(new Uint8Array(packed),atlasW,atlasH*glassPanes.length,T.RGBAFormat);atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearFilter;atlas.generateMipmaps=false;atlas.needsUpdate=true;
   return {lamp:lampSource.toArray(),w:atlasW,h:atlasH,panes:glassPanes.length,traces:glassPanes.length*atlasW*atlasH*3,clearCells:each,shadowedCells:none,penumbraCells:mixed,maxIrradiance:maxE,occluders:offenders,clearExamples,blockExamples,scope:'actual donor wick→each donor pane bounding parameter cell, three source samples, actual original kiosk triangle blockers, finite thickness and Fresnel transmission; no claim of complete light transport or water shadow'}}
 // Fast immutable-source key; a changed vertex, index, transform, opacity role, number of panes or wick
 // invalidates the cache. The live fallback recomputes against changed local housing, never using stale irradiance.
 function key(){let h=2166136261;const buf=new ArrayBuffer(8),dv=new DataView(buf),num=n=>{dv.setFloat64(0,n,true);for(let i=0;i<8;i++)h=Math.imul(h^dv.getUint8(i),16777619)},seen=new Set(),text=s=>{for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)};
  for(let o of [...opaque,...glassPanes]){text(o.name);o.matrixWorld.elements.forEach(num);let g=o.geometry;for(let a of [g.attributes.position,g.index]){if(!a)continue;if(seen.has(a)){num(a.count);continue}seen.add(a);let bb=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(let i=0;i<bb.length;i++)h=Math.imul(h^bb[i],16777619)}}for(let n of light.getWorldPosition(V()).toArray())num(n);return (h>>>0).toString(16)}
 const fingerprint=key(),cache=typeof opticalCache==='undefined'?null:opticalCache;let cacheUsed=false;
 function cached(){if(!cache||cache.fingerprint!==fingerprint||debug)return null;const data=Uint8Array.from(atob(cache.rg),c=>c.charCodeAt(0));if(data.length!==atlasW*atlasH*glassPanes.length*2)return null;let rgba=new Uint8Array(data.length*2);for(let i=0;i<data.length;i+=2){rgba[i*2]=data[i];rgba[i*2+1]=data[i+1];rgba[i*2+3]=255}atlas=new T.DataTexture(rgba,atlasW,atlasH*glassPanes.length,T.RGBAFormat);atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearFilter;atlas.generateMipmaps=false;atlas.needsUpdate=true;cacheUsed=true;return cache.receipt}
 const bake=cached()||opticalBake();const geomMeasurements=[];
 if(debug){for(let j=0;j<8;j++)for(let n=0;n<2;n++){const src=find(facade,'bay-'+j),dst=find(facAlt,'bay-'+j),cx=(n-.5)*.35;
   function h(q,xx,y,filter=null){q.updateWorldMatrix(true,true);const a=q.localToWorld(V(xx,y,.40)),dir=V(0,0,-1).transformDirection(q.matrixWorld),r=new T.Raycaster(a,dir,0,1),buf=[];q.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent&&(!filter||filter(o)))buf.push(o)});let hit=r.intersectObjects(buf,false)[0];return hit?{z:q.worldToLocal(hit.point.clone()).z,name:hit.object.name,tri:hit.faceIndex}:null}
   let middle=h(dst,cx,.607),rim=h(dst,cx+( .322-.038)/2,.607),empty=h(dst,cx,.607,o=>o.name==='watertight ogee frame with true open rebate'),old=h(src,cx,.607);geomMeasurements.push({j,n,old,middle,rim,throughFrame:empty===null,measuredRecess:rim?.z-middle?.z,fieldVisible:middle?.name==='quarter-sawn recessed oak field'});}}
 stats.originalGlassPanes=glassPanes.length;
 function prepPane(o,i){const old=o.material,origG=o.geometry,bb=origG.boundingBox,s=bb.getSize(V()),a=origG.attributes.position,uv=new Float32Array(a.count*2);for(let j=0;j<a.count;j++){const x=clamp((a.getX(j)-bb.min.x)/s.x),y=clamp((a.getY(j)-bb.min.y)/s.y);uv[2*j]=(.5+x*(atlasW-1))/atlasW;uv[2*j+1]=(i*atlasH+.5+y*(atlasH-1))/(atlasH*glassPanes.length)}
  let g=new T.BufferGeometry();g.setIndex(origG.index);for(let key of Object.keys(origG.attributes))g.setAttribute(key,origG.attributes[key]);g.setAttribute('wickLutUv',new T.BufferAttribute(uv,2));g.groups=origG.groups;g.boundingBox=origG.boundingBox;g.boundingSphere=origG.boundingSphere;g.drawRange={...origG.drawRange};
  const m=old.clone();m.onBeforeCompile=function(s,r){old.onBeforeCompile.call(old,s,r);s.uniforms.wickEnergy={value:atlas};s.uniforms.wickOn=opt;s.vertexShader='attribute vec2 wickLutUv;varying vec2 a02WickUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\na02WickUv=wickLutUv;');s.fragmentShader='varying vec2 a02WickUv;uniform sampler2D wickEnergy;uniform float wickOn;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 wick=texture2D(wickEnergy,a02WickUv).rg;totalEmissiveRadiance+=vec3(.092,.034,.007)*wick.x*2.*wickOn;')};m.customProgramCacheKey=()=>old.customProgramCacheKey()+'-real-wick-lut-C26-L10';return{old,m,o,g,origG}}
 const clamp=t=>Math.max(0,Math.min(1,t));const records=glassPanes.map(prepPane);let roofBase=[],facBase=[];carries.forEach(c=>c.clear());const geoProof=[],boxProof=[],originalGlass=glassPanes.map(o=>o.geometry),statsO={};
 function closed(o){let ix=o.geometry.index,edges=new Map(),direction=new Map(),p=o.geometry.attributes.position,volume=0;for(let i=0;i<ix.count;i+=3){let a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),A=V().fromBufferAttribute(p,a),B=V().fromBufferAttribute(p,b),C=V().fromBufferAttribute(p,c);volume+=A.dot(B.cross(C))/6;for(let [j,k]of[[a,b],[b,c],[c,a]]){let key=Math.min(k,j)+':'+Math.max(k,j);edges.set(key,(edges.get(key)||0)+1);direction.set(key,(direction.get(key)||0)+(j<k?1:-1))}}return{n:o.name,tri:ix.count/3,nonTwo:[...edges].filter(e=>e[1]!==2).length,unpairedWinding:[...direction].filter(e=>e[1]!==0).length,volM3:volume}}
 roofAlt.traverse(o=>{if(o.userData.boundaryTest)geoProof.push(closed(o))});facAlt.traverse(o=>{if(o.userData.boundaryTest)geoProof.push(closed(o))});
 statsO.roof=compactAsset(T,mergeGeometries,roofAlt,new Set(),compact);statsO.facade=compactAsset(T,mergeGeometries,facAlt,new Set(),compact);statsO.furniture=compactAsset(T,mergeGeometries,furn,new Set(),compact);
 function mount(){if(uploaded)return;uploaded=true;roofBase=[...roof.children].map(o=>[o,o.visible]);facade.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)facBase.push([o,o.visible])});roof.add(roofAlt);facade.add(facAlt);interior.add(furn);lamp.add(chim);roofAlt.visible=facAlt.visible=furn.visible=chim.visible=false}
 function set(v){on=!!v;if(!uploaded)return;roofAlt.visible=facAlt.visible=furn.visible=chim.visible=on;for(let [o,vis] of [...roofBase,...facBase])o.visible=on?false:vis;for(let q of records){q.o.material=on?q.m:q.old;q.o.geometry=on?q.g:q.origG}update(phase)}
 function update(t){phase=t;const actual=light.visible&&emitters.some(e=>e.visible);opt.value=on&&actual&&tog.value?light.intensity/28:0;
  if(on)for(let q of records){q.m.emissiveIntensity=q.old.emissiveIntensity;q.m.emissive.copy(q.old.emissive)}lampGlow.emissiveIntensity=opt.value*.66;}
 const optics=v=>{tog.value=+!!v;update(phase)};function probe(){return {stats,components:statsO,solidGeometry:geoProof,joints:measures,actualPanelRayTests:geomMeasurements,deskContact:contacts,optics:bake,lutRows:panelRows,actualSourceState:{enabled:on,sourceVisible:light.visible,cacheUsed,fingerprint,wickGain:opt.value,luxRaw:light.intensity,position:light.getWorldPosition(V()).toArray(),range:light.distance},occlusionScope:'Original 8 glazing bearings and donor light. No change to geometry, shaders or receiver masks of water. Additional reflection, if any, must be measured on original planar target; no propagation claim until native frames.'}}
 function data(){return{records,facBase,roofBase,roofAlt,facAlt,furn,chim,geoProof,panelRows,atlas,glassPanes,opt,set,update,tableY}}
 return {set,update,mount,optics,probe,data}
}
