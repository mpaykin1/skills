// Original META A02 antique cast station clock. Exact R4/R5 donor root and radial dimensions.
// All mesh geometry, PBR maps and glyphs are authored locally. No reference pixel copied.
export const CLOCK_CONTRACT={id:'A02-STD-04',source:'METAWorldKit.clock',sourceRef:'4382e2468565e5b6d9e8e5ec37943aba7a44acda',donorBlob:'bf8c814f2f77c8607c0acaabc062807c04856abb',caseRadius:.88,caseThickness:.22,faceRadius:.77,baseSourceRotation:[-.86,.15,-.3],r4Rotation:[-.91,.50,-.49],r4Scale:1.055,r4InitialPosition:[-2.73,.59,4.12],localFaceNormal:[0,0,1],referenceCandidateRotation:[-.74,.55,.38]};
function rand(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function noise(x,y,s){let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(i,j)=>{let n=Math.imul(i+39,374761393)+Math.imul(j-97,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295};return lerp(lerp(h(a,b),h(a+1,b),u),lerp(h(a,b+1),h(a+1,b+1),u),v)}
function fbm(x,y,s){return .54*noise(x,y,s)+.26*noise(x*2.06,y*2.06,s+7)+.13*noise(x*4.21,y*4.21,s+19)+.07*noise(x*8.5,y*8.5,s+91)}
function canvas(T,w,h,arr,linear=false){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),im=ctx.createImageData(w,h);im.data.set(arr);ctx.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
export function makeClockMaterials(T,seed=281,size=256){
 if(size<64||size>1024||size!==Math.floor(size))throw Error('textureSize must be integer 64..1024');
 const kinds={patina:{base:[93,72,49],ox:[30,64,52],rough:.62,metal:.9},bronze:{base:[111,80,46],ox:[43,56,39],rough:.52,metal:.85},brass:{base:[152,115,64],ox:[75,77,47],rough:.34,metal:.92},copper:{base:[124,78,52],ox:[42,79,64],rough:.54,metal:.86},iron:{base:[56,60,54],ox:[74,46,34],rough:.76,metal:.74},enamel:{base:[172,163,127],ox:[79,91,78],rough:.79,metal:0},ink:{base:[37,39,34],ox:[73,67,52],rough:.78,metal:.07},stone:{base:[76,82,77],ox:[43,48,42],rough:.94,metal:0}};
 let m={},manifest={};
 for(const [kind,tab] of Object.entries(kinds)){const sn=seed+Object.keys(m).length*163;let al=new Uint8ClampedArray(size*size*4),rm=new Uint8ClampedArray(al.length),nm=new Uint8ClampedArray(al.length),mm=new Uint8ClampedArray(al.length),h=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let u=x/size,v=y/size,p=y*size+x,i=p*4;let broad=fbm(u*5,v*5,sn),small=fbm(u*17,v*17,sn+41),micro=noise(u*140,v*140,sn+65),streak=clamp((noise(u*47,v*2.3,sn+129)-.57)*3.8),pitting=clamp((small-.56)*5),scratch=clamp((noise(u*156,v*4.8,sn+277)-.79)*5)*clamp((noise(u*9,v*19,sn+4)-.35)*2);
 let ox=clamp((broad-.33)*1.6+pitting*.47+streak*.26),metal=tab.metal*(1-.55*ox),rough=clamp(tab.rough+(ox-.25)*.28+(micro-.5)*.13-scratch*.13);
 if(kind==='enamel'){ox=clamp((broad-.39)*1.45+pitting*.34+streak*.29);h[p]=pitting*.52+micro*.13;metal=0;rough=clamp(.65+ox*.26);}
 else if(kind==='ink'){ox*=.62;h[p]=micro*.16+pitting*.22}
 else h[p]=.57*pitting+.25*micro+.10*streak-scratch*.25;
 let detail=(micro-.5)*20+(small-.5)*24+(scratch*.19-ox*.05)*63;
 for(let c=0;c<3;c++){al[i+c]=clamp(lerp(tab.base[c],tab.ox[c],ox)+detail,0,255);rm[i+c]=rough*255;mm[i+c]=clamp(metal)*255}al[i+3]=rm[i+3]=mm[i+3]=255;}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=(y*size+x)*4,dx=h[y*size+(x+1)%size]-h[y*size+(x+size-1)%size],dy=h[((y+1)%size)*size+x]-h[((y+size-1)%size)*size+x],a=-dx*1.95,b=-dy*1.95,c=1/Math.hypot(a,b,1);nm[i]=(a*c*.5+.5)*255;nm[i+1]=(b*c*.5+.5)*255;nm[i+2]=(c*.5+.5)*255;nm[i+3]=255;}
 m[kind]=new T.MeshStandardMaterial({name:'station-clock-'+kind,map:canvas(T,size,size,al),roughnessMap:canvas(T,size,size,rm,true),normalMap:canvas(T,size,size,nm,true),metalnessMap:canvas(T,size,size,mm,true),roughness:1,metalness:1,color:0xffffff});m[kind].normalScale.setScalar(kind==='enamel'?.24:.48);
 manifest[kind]={seed:sn,size,maps:['sRGB albedo','linear roughness','linear tangent normal','linear metallic'],base:tab.base,oxidation:tab.ox};
 }
 m.glass=new T.MeshPhysicalMaterial({name:'station-clock-glass-retained',color:0x9cbab9,roughness:.19,metalness:.02,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide});
 m.glassCloud=m.glass.clone();m.glassCloud.name='station-clock-glass-clouded';m.glassCloud.roughness=.40;m.glassCloud.opacity=.29;m.glassCloud.color.setHex(0x7e9690);
 return {materials:m,manifest};
}
const TAU=2*Math.PI;
function scUv(T,g){let p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;if(!u||!n)return g;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));if(nz>=nx&&nz>=ny)u.setXY(i,x*.83+.5,y*.83+.5);else if(nx>=ny)u.setXY(i,y*.8+.5,z*.8+.5);else u.setXY(i,x*.8+.5,z*.8+.5)}return g}
export function createDetailedClock(T,kit,parent,opt={}){
 const {seed=281,x=0,y=0,z=0,scale=1,tilt=CLOCK_CONTRACT.referenceCandidateRotation,damage=.53,ornamentStyle=0,handMinutes=5,handHour=3.35,textureSize=256}=opt;
 if(!kit?.clock)throw Error('exact source METAWorldKit.clock required');if(!Number.isInteger(seed)||!Number.isFinite(scale)||scale<=0||!Array.isArray(tilt)||tilt.length!==3||tilt.some(a=>!Number.isFinite(a))||damage<0||damage>1||![0,1,2].includes(ornamentStyle))throw Error('invalid clock source parameters');
 const sourceMat={metal:new T.MeshStandardMaterial(),brass:new T.MeshStandardMaterial(),dark:new T.MeshStandardMaterial()};
 const q=kit.clock(parent,sourceMat,x,y,z);const old=q.children.find(o=>o.geometry?.type==='CylinderGeometry'&&Math.abs(o.geometry.parameters.radiusTop-.88)<1e-8);
 const oldFace=q.children.find(o=>o.geometry?.type==='CylinderGeometry'&&Math.abs(o.geometry.parameters.radiusTop-.77)<1e-8);
 if(!old||!oldFace||Math.abs(old.geometry.parameters.height-.22)>1e-8||q.name!=='fallen station clock'){q.removeFromParent();throw Error('clock donor source dimensions mismatch');}
 const donorDims=[old.geometry.parameters.radiusTop,old.geometry.parameters.height,oldFace.geometry.parameters.radiusTop],donorRotation=[q.rotation.x,q.rotation.y,q.rotation.z];for(let o of [...q.children]){q.remove(o);o.geometry?.dispose();o.material?.dispose();}
 q.rotation.set(...tilt);q.scale.setScalar(scale);q.userData.assetId='A02-STD-04';q.userData.contract={...CLOCK_CONTRACT,donorDims,donorRotation,requestedTilt:tilt,seed,damage};
 const {materials:m,manifest}=makeClockMaterials(T,seed,textureSize),rr=rand(seed),V=(x,y,z)=>new T.Vector3(x,y,z);
 const stats={caseSections:0,ornamentalLugs:0,castScrolls:0,fasteners:0,rearDetails:0,romanNumerals:0,minuteTicks:0,glassShards:0,cracks:0,handMeshes:0,apertures:0};
 function group(p,n,x=0,y=0,z=0){let o=new T.Group();o.name=n;o.position.set(x,y,z);p.add(o);return o}
 function add(p,g,mat,n,x=0,y=0,z=0){let o=new T.Mesh(g,mat);o.name=n;o.position.set(x,y,z);o.castShadow=!mat.transparent;o.receiveShadow=true;p.add(o);return o}
 function path(p,pts,r,mat,n,steps=24,closed=false){return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed,'centripetal'),steps,r,8,closed),mat,n)}
 function extrude(p,pts,d,mat,n,x=0,y=0,z=0,bevel=.002){let sh=new T.Shape();sh.moveTo(...pts[0]);for(let pt of pts.slice(1))sh.lineTo(...pt);sh.closePath();let g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1,curveSegments:12});g.translate(0,0,-d/2);return add(p,scUv(T,g),mat,n,x,y,z)}
 function oval(p,x,y,z,sx,sy,sz,mat,n){let o=add(p,new T.SphereGeometry(1,16,12),mat,n,x,y,z);o.scale.set(sx,sy,sz);return o}
 function bolt(p,x,y,z,r=.022,mat=m.brass){let b=add(p,new T.CylinderGeometry(r,r*.96,.014,8),mat,'recessed octagonal cast fastener',x,y,z);b.rotation.x=Math.PI/2;let slot=add(p,new T.BoxGeometry(r*1.27,.004,.004),m.ink,'screw slot',x,y,z+.008);slot.rotation.z=rr()*Math.PI;stats.fasteners++;}
 const phase=rr()*TAU,dent=(a)=>.009*Math.sin(a*7+phase)+.006*Math.sin(a*13-phase)+.004*Math.sin(a*29+phase*.7)-(.027+.018*damage)*Math.exp(-Math.pow(Math.atan2(Math.sin(a+1.38),Math.cos(a+1.38))/.16,2));
 // Watertight swept profile segments, with mechanically coherent dents shared across rim sections.
 function sweep(p,profile,mat,n,warp=1,N=128){let pp=[],uv=[],ix=[];const K=profile.length;for(let j=0;j<=N;j++){let a=j/N*TAU;for(let i=0;i<K;i++){let [r,z]=profile[i],rrr=Math.max(.001,r+dent(a)*warp*Math.min(1,r/.6));let zz=z+warp*.006*Math.sin(a*9+phase)*Math.min(1,r/.6);pp.push(rrr*Math.cos(a),rrr*Math.sin(a),zz);uv.push(j/N*3.4,i/(K-1)*.55);}}
 for(let j=0;j<N;j++)for(let i=0;i<K-1;i++){let a=j*K+i,b=(j+1)*K+i;ix.push(a,b,b+1,a,b+1,a+1)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();stats.caseSections++;return add(p,g,mat,n);}
 let shell=group(q,'solid aged cast bronze housing and rear'),front=group(q,'layered front bezel and dial'),orn=group(q,'authored mount crown and heavy cast ornaments');
 // Each ring profile is closed at edge, the rear cover physically closes the back.
 sweep(shell,[[.63,-.31],[.76,-.31],[.82,-.26],[.865,-.18],[.891,-.12],[.895,.10],[.865,.15],[.80,.145],[.80,-.18],[.71,-.27],[.63,-.31]],m.patina,'deep cast bronze structural case');
 sweep(shell,[[.724,-.315],[.77,-.306],[.815,-.258],[.811,-.234],[.77,-.267],[.728,-.276],[.724,-.315]],m.bronze,'layered rear coupling shoulder');
 sweep(shell,[[.85,-.11],[.906,-.10],[.913,-.07],[.909,-.04],[.864,-.021],[.85,-.11]],m.copper,'rear copper seam and rolled lip');
 sweep(front,[[.77,.105],[.894,.102],[.951,.145],[.956,.18],[.91,.227],[.85,.251],[.804,.238],[.777,.209],[.77,.105]],m.patina,'deep sculpted raised front casting');
 sweep(front,[[.844,.217],[.872,.230],[.888,.254],[.884,.269],[.854,.281],[.835,.268],[.832,.242],[.844,.217]],m.bronze,'raised cast bead with uneven ridges');
 sweep(front,[[.796,.221],[.815,.238],[.822,.257],[.814,.269],[.797,.268],[.783,.25],[.781,.229],[.796,.221]],m.brass,'inner partly polished bezel edge');
 sweep(front,[[.754,.149],[.776,.157],[.792,.179],[.792,.199],[.776,.214],[.756,.213],[.746,.199],[.754,.149]],m.iron,'recessed dial holder inner collar',.22);
 // Rear circular plate and lower service casing, real full rear geometry.
 let back=add(shell,new T.CylinderGeometry(.738,.744,.061,96),m.iron,'rear solid cast access plate',0,0,-.292);back.rotation.x=Math.PI/2;stats.rearDetails++;
 let back2=add(shell,new T.CylinderGeometry(.35,.39,.048,64),m.bronze,'raised circular rear access cover',0,0,-.334);back2.rotation.x=Math.PI/2;stats.rearDetails++;
 for(let i=0;i<12;i++){let a=i*TAU/12;bolt(shell,.70*Math.cos(a),.70*Math.sin(a),-.333,.021,m.iron);let slot=add(shell,new T.BoxGeometry(.028,.009,.015),m.brass,'rear exposed screw engagement',.70*Math.cos(a),.70*Math.sin(a),-.343);slot.rotation.z=a;stats.rearDetails++;}
 for(let a of [.94,3.80]){const g=group(shell,'hinged back-panel clasp',.67*Math.cos(a),.67*Math.sin(a),-.343);g.rotation.z=a;extrude(g,[[-.05,-.035],[.09,-.04],[.11,.02],[.07,.06],[-.05,.06]],.025,m.bronze,'rear wrought clasp leaf');path(g,[V(-.045,0,-.023),V(-.02,.02,-.045),V(.03,.025,-.045),V(.065,0,-.023)],.013,m.iron,'rear clasp pivot',16);stats.rearDetails+=2;}
 // Cast peripheral scalloped foliage reliefs and inset bolts, not a bare torus.
 function reliefLeaf(p,a,r,z,s,mirror=1){let g=group(p,'cast acanthus leaf relief',Math.cos(a)*r,Math.sin(a)*r,z);g.rotation.z=a;let pts=[[-.078*s,0],[.018*s,-.072*s*mirror],[.085*s,-.055*s*mirror],[.12*s,-.016*s*mirror],[.15*s,0],[.09*s,.045*s*mirror],[.015*s,.038*s*mirror]];extrude(g,pts,.024*s,m.bronze,'raised chipped acanthus relief',0,0,0,.009*s);path(g,[V(-.046*s,0,.018*s),V(.018*s,.008*s,.03*s),V(.08*s,.002*s,.028*s),V(.13*s,0,.017*s)],.007*s,m.brass,'cast leaf polished raised spine',12);stats.ornamentalLugs++;}
 const leafN=ornamentStyle===1?16:ornamentStyle===2?10:12;
 for(let i=0;i<leafN;i++){let a=i*TAU/leafN+.04*rr();reliefLeaf(front,a,.848,.254,.45+.12*rr(),i%2?1:-1);if(i%2===0)bolt(front,Math.cos(a+.12)*.901,Math.sin(a+.12)*.901,.229,.012,m.brass);}
 function scroll(p,x,y,z,ang,s,mirror=1){let g=group(p,'cast ornamental spiral-scroll',x,y,z);g.rotation.z=ang;let pts=[];for(let j=0;j<=32;j++){let t=j/32,theta=2.3*Math.PI*t,r=(.095*(1-t)+.012)*s;pts.push(V(r*Math.cos(theta),mirror*r*Math.sin(theta),.012*Math.sin(theta)*s))}path(g,pts,.018*s,m.bronze,'solid cast scroll stem',38);path(g,pts.map(v=>v.clone().add(V(0,0,.011*s))),.007*s,m.brass,'polished scroll ridge',38);stats.castScrolls++;}
 // Asymmetric mounting lugs, heavy scroll base and old winding crown.
 for(let i of [1,3,5,7]){let a=i*Math.PI/4,g=group(orn,'structural protruding antique mounting lug',.877*Math.cos(a),.877*Math.sin(a),-.012);g.rotation.z=a;extrude(g,[[-.035,-.095],[.135,-.065],[.19,-.025],[.19,.025],[.135,.065],[-.035,.095]],.12,m.patina,'heavy cast mounting lug block',0,0,0,.015);scroll(g,.113,.006,.069,0,.76,1);bolt(g,.121,-.021,.08,.016,m.brass);stats.ornamentalLugs++}
 let crown=group(orn,'thick original style former mounting crown',-.105,.895,-.052);crown.rotation.z=.26+ornamentStyle*.05;crown.scale.setScalar(1.18);
 extrude(crown,[[-.136,-.03],[.143,-.03],[.17,.04],[.145,.12],[.08,.17],[-.075,.17],[-.155,.11]],.17,m.patina,'cast neck and stepped mounting shoulder',0,0,0,.018);
 let cap=add(crown,new T.CylinderGeometry(.089,.134,.09,28),m.bronze,'heavy upper mounting crown collar',0,.18,0);cap.rotation.x=0;
 let spool=add(crown,new T.CylinderGeometry(.098,.11,.085,32),m.copper,'crown former pin guide',0,.232,0);
 for(let yy of [.158,.267]){let band=add(crown,new T.TorusGeometry(.104,.018,10,32),m.bronze,'worn raised mounting barrel moulding',0,yy,0);band.rotation.x=Math.PI/2;}
 for(let n of [-1,1]){let o=extrude(crown,[[-.035,-.068],[.06,-.06],[.085,.012],[.042,.072],[-.035,.052]],.072,m.patina,'former architectural mounting metal shoulder',n*.137,.095,.007,.012);o.rotation.z=n*.28;}
 let ring=add(crown,new T.TorusGeometry(.097,.025,12,36),m.patina,'genuine hollow cast suspension eye',0,.313,0);ring.rotation.y=.14;
 for(let j=0;j<6;j++){let a=j*TAU/6;let rib=add(crown,new T.BoxGeometry(.028,.065,.02),m.brass,'raised mount collar ridge',.084*Math.cos(a),.232,.084*Math.sin(a));rib.rotation.y=-a;}
 scroll(crown,-.19,.055,.09,Math.PI*.68,1.13,-1);scroll(crown,.19,.055,.09,Math.PI*.32,1.13,1);
 // Lower ornate bracket and rear reinforcing struts.
 for(let s of [-1,1]){let g=group(orn,'lower curled supporting bracket',s*.53,-.70,-.03);g.rotation.z=s*.37;extrude(g,[[-.09,-.14],[.10,-.14],[.14,-.02],[.09,.14],[-.11,.10]],.19,m.patina,'thick former architectural foot',0,0,0,.018);scroll(g,s*.015,-.08,.105,s*.5,.92,s);stats.ornamentalLugs++;}
 // Actual enamel dial with polygonal missing break and closed walls; no texture decal masquerading as hole.
 const dial=group(front,'separate aged enamel dial and physical marks'),s=new T.Shape();s.absarc(0,0,.756,0,TAU,false);
 let apertureBase=[[.064,-.23],[.132,-.155],[.213,-.191],[.29,-.258],[.26,-.345],[.329,-.448],[.253,-.548],[.15,-.49],[.108,-.408],[.044,-.351]],aperture=apertureBase.map(([x,y],i)=>[x*(.73+damage*.54)+.011*(rr()-.5),y*(.79+damage*.35)+.009*(rr()-.5)]);
 if(damage>.1){let hole=new T.Path();hole.moveTo(...aperture[0]);for(let a of aperture.slice(1))hole.lineTo(...a);hole.closePath();s.holes.push(hole);stats.apertures++}
 let dg=new T.ExtrudeGeometry(s,{depth:.025,bevelEnabled:false,steps:1,curveSegments:100});dg.translate(0,0,.142);add(dial,scUv(T,dg),m.enamel,'genuine cut aged enamel clockface');let backPlate=add(dial,new T.CircleGeometry(.754,96),m.iron,'dark recessed backing seen through dial hole',0,0,.105);
 if(damage>.1){let pts=aperture.map(a=>V(...a,.169));path(dial,pts,.0055,m.ink,'broken enamel jagged lip',36,true);for(let i=0;i<4;i++){let aa=aperture[i*2],bb=aperture[(i*2+2)%aperture.length];extrude(dial,[aa,bb,[(aa[0]+bb[0])*.5+.032,(aa[1]+bb[1])*.5-.025]],.011,m.enamel,'separate chipped dial fragment',0,0,.154,.001)}}
 // Physically raised dark Roman glyphs; original typography made from beveled strokes.
 function stroke(p,x1,y1,x2,y2,w,z,mat=m.ink){let d=Math.hypot(x2-x1,y2-y1),o=extrude(p,[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],.004,mat,'raised Roman/tick stroke',(x1+x2)/2,(y1+y2)/2,z,.0007);o.rotation.z=Math.atan2(-(x2-x1),y2-y1);}
 let Romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 for(let i=0;i<12;i++){let a=i*TAU/12,g=group(dial,'raised Roman '+Romans[i],Math.sin(a)*.61,Math.cos(a)*.61,.173);g.rotation.z=-a;let str=Romans[i],w=.029,h=.078,space=.014,total=str.length*w+(str.length-1)*space;for(let j=0;j<str.length;j++){let x=-total/2+w/2+j*(w+space),ch=str[j];if(ch==='I'){stroke(g,x,-h/2,x,h/2,.008,.001);stroke(g,x-.011,h/2,x+.011,h/2,.0045,.001);stroke(g,x-.011,-h/2,x+.011,-h/2,.0045,.001)}else if(ch==='V'){stroke(g,x-w/2,h/2,x,-h/2,.008,.001);stroke(g,x+w/2,h/2,x,-h/2,.008,.001)}else if(ch==='X'){stroke(g,x-w/2,-h/2,x+w/2,h/2,.007,.001);stroke(g,x+w/2,-h/2,x-w/2,h/2,.007,.001)}}stats.romanNumerals++;}
 for(let i=0;i<60;i++){let a=i*TAU/60,r=.710,l=i%5===0?.038:.019,g=group(dial,'fine raised minute graduation '+i,Math.sin(a)*r,Math.cos(a)*r,.171);g.rotation.z=-a;stroke(g,0,-l/2,0,l/2,i%5===0?.006:.003,.001);stats.minuteTicks++;}
 // Enamel fracture branching out from true hole; old irregular discolored glyphs and minute markers remain.
 if(damage>.1)for(let i=0;i<13;i++){let p=aperture[i%aperture.length],angle=Math.atan2(p[1]+.32,p[0]-.18),pts=[V(p[0],p[1],.1682)];for(let j=0;j<4;j++){angle+=(rr()-.5)*.7;let last=pts.at(-1),len=.035+rr()*.055,x=last.x+Math.cos(angle)*len,y=last.y+Math.sin(angle)*len;if(Math.hypot(x,y)>.735)break;pts.push(V(x,y,.1682));}if(pts.length>1){path(dial,pts,.0015+rr()*.0018,m.ink,'fine true raised hairline enamel fracture',12);stats.cracks++;}}
 // Authentic sculptural hands with tapered stems, decorative counterweights and pivot.
 const hs=group(dial,'separate stopped clock hands');function hand(a,l,w,name,z){let g=group(hs,name,0,0,z);g.rotation.z=-a;let pts=[[-.041,-.10],[-.027,-.05],[-w*.34,.045],[-w*.47,l*.56],[-w*.20,l*.92],[0,l], [w*.20,l*.92],[w*.47,l*.56],[w*.34,.045],[.027,-.05],[.041,-.10],[0,-.138]];extrude(g,pts,.012,m.iron,'forged tapered hand and ornate counterweight',0,0,0,.003);path(g,[V(0,-.03,.008),V(0,l*.48,.012),V(0,l*.86,.007)],.003,m.brass,'polished clock hand raised ridge',12);stats.handMeshes++;}
 hand(handHour*TAU/12,.395,.057,'ornate hour hand',.20);hand(handMinutes*TAU/60,.585,.035,'long minute hand',.223);oval(hs,0,0,.239,.043,.043,.019,m.bronze,'central metal pivot cap');bolt(hs,0,0,.257,.016,m.brass);
 // Real separate retained thick glass fragments along the rim. Each shard has thickness and torn angular edge.
 const glass=group(q,'independent broken glass retained in front rim');const shards=damage>.4?8:12;for(let i=0;i<shards;i++){let a=(i/shards)*TAU+.026*rr(),b=a+.24+.14*rr(),r=.754,ri=.59+.10*rr();if(i===Math.floor(shards*.60)&&damage>.3)continue;let pts=[];for(let j=0;j<=4;j++){let t=j/4,ang=lerp(a,b,t);pts.push([r*Math.cos(ang),r*Math.sin(ang)])}for(let j=4;j>=0;j--){let t=j/4,ang=lerp(a,b,t),rad=ri-(j%2?.070+.06*rr():.00);pts.push([rad*Math.cos(ang),rad*Math.sin(ang)])}let shard=extrude(glass,pts,.009,i%3===0?m.glassCloud:m.glass,'separate retained jagged glass shard '+i,0,0,.234+(rr()-.5)*.009,.0008);shard.rotation.x=(rr()-.5)*.018;shard.rotation.y=(rr()-.5)*.018;stats.glassShards++;}
 q.updateMatrixWorld(true);return {root:q,stats,materialManifest:manifest,contract:q.userData.contract,options:{seed,tilt,damage,ornamentStyle,scale}};
}
export function trueClockBounds(T,root){root.updateWorldMatrix(true,true);let b=new T.Box3(),v=new T.Vector3();root.traverse(o=>{if(o.isMesh){let a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);b.expandByPoint(v)}}});return b}
export function clockContact(T,root,heightAt=()=>0){root.updateWorldMatrix(true,true);let min=Infinity,max=-Infinity,count=0,penetrating=0,contact=0,v=new T.Vector3(),lowest=[];root.traverse(o=>{if(o.isMesh){let a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);let ground=heightAt(v.x,v.z);if(!Number.isFinite(ground))throw Error('invalid ground height');let gap=v.y-ground;min=Math.min(min,gap);max=Math.max(max,gap);count++;if(gap<-.00001)penetrating++;if(Math.abs(gap)<.003)contact++;if(gap<.03)lowest.push({p:v.toArray(),gap})}}});return {samples:count,minGap:min,maxGap:max,penetrating,contact,lowest:lowest.sort((a,b)=>a.gap-b.gap).slice(0,6)}}
export function seatClockOnPlane(T,root,height=0){if(!Number.isFinite(height))throw Error('invalid plane');if(root.parent && (!root.parent.matrixWorld.equals(new T.Matrix4())))throw Error('seat requires identity parent; use explicit world pose otherwise');let b=trueClockBounds(T,root);root.position.y+=height-b.min.y;return clockContact(T,root,()=>height)}
export function compactClock(T,build,mergeGeometries){
 let q=build.root,sets=new Map(),qinv=new T.Matrix4().copy(q.matrixWorld).invert(),count=0;let descendants=[];
 q.traverse(o=>{if(o.isMesh&&o.geometry&&!o.material.transparent&&!o.material.isMeshBasicMaterial&&!o.parent?.isLight&&!o.material.isShaderMaterial){descendants.push(o);}});
 for(let o of descendants){let mat=o.material,k=mat.uuid;if(!sets.has(k))sets.set(k,{mat,parts:[],sources:[]});let set=sets.get(k),g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(qinv,o.matrixWorld));set.parts.push(g);set.sources.push(o);count++}
 let merged=0;for(let [_,s] of sets){let g=mergeGeometries(s.parts,false);if(!g)throw Error('geometry merge mismatch '+s.mat.name);g=exactReindex(T,g);let o=new T.Mesh(g,s.mat);o.name='compact material batch '+s.mat.name;o.castShadow=true;o.receiveShadow=true;q.add(o);s.sources.forEach(x=>x.removeFromParent());s.parts.forEach(x=>x.dispose());merged++}
 q.updateMatrixWorld(true);return {originalDraws:count,batches:merged,exactReindex:true};
}

// Exact IEEE float-key deduplication: no quantization, no geometric simplification.
function exactReindex(T,g){
 const names=Object.keys(g.attributes).sort(),attrs=names.map(k=>g.attributes[k]),bits=attrs.map(a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length)),store=attrs.map(()=>[]),map=new Map(),indices=[];
 for(let i=0;i<attrs[0].count;i++){let key='';for(let j=0;j<attrs.length;j++){let a=attrs[j];for(let k=0;k<a.itemSize;k++)key+=bits[j][i*a.itemSize+k].toString(36)+','}let id=map.get(key);
  if(id===undefined){id=map.size;map.set(key,id);for(let j=0;j<attrs.length;j++){let a=attrs[j];for(let k=0;k<a.itemSize;k++)store[j].push(a.array[i*a.itemSize+k])}}indices.push(id)}
 const out=new T.BufferGeometry();for(let j=0;j<attrs.length;j++){let a=attrs[j];out.setAttribute(names[j],new T.BufferAttribute(new a.array.constructor(store[j]),a.itemSize,a.normalized))}
 out.setIndex(indices);g.dispose();return out
}
// Conservative exact geometric support audit: clip each projected clock triangle against the convex
// hull of the entire support's x/z footprint; y is interpolated on the original triangle.
// This proves separation from a prism of the given upper height, and hence from any rubble
// contained by that prism. Contact with an irregular real world still needs its actual footprint.
export function clockProjectedMin(T,root,points){
 if(!Array.isArray(points)||points.length<3||points.flat().some(x=>!Number.isFinite(x)))throw Error('invalid support footprint');
 let a=points.map(p=>[...p]).sort((p,q)=>p[0]-q[0]||p[1]-q[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lo=[],hi=[];
 for(let p of a){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p)}for(let p of [...a].reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p)}let hull=lo.slice(0,-1).concat(hi.slice(0,-1));if(hull.length<3)throw Error('degenerate support footprint');
 let min=Infinity,total=0,hit=0,location=null;root.updateWorldMatrix(true,true);let v=new T.Vector3();
 const half=(p,a,b)=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 root.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,pos=g.attributes.position,index=g.index,n=index?.count??pos.count;for(let k=0;k<n;k+=3){total++;let poly=[];for(let j=0;j<3;j++){v.fromBufferAttribute(pos,index?index.getX(k+j):k+j).applyMatrix4(o.matrixWorld);poly.push(v.toArray())}
 for(let j=0;j<hull.length&&poly.length;j++){let a=hull[j],b=hull[(j+1)%hull.length],out=[];for(let i=0;i<poly.length;i++){let P=poly[i],Q=poly[(i+1)%poly.length],u=half(P,a,b),w=half(Q,a,b),ip=u>=-1e-12,iq=w>=-1e-12;if(ip)out.push(P);if(ip!==iq){let t=u/(u-w);out.push(P.map((v,k)=>v+(Q[k]-v)*t))}}poly=out}
 if(poly.length){hit++;for(let p of poly){if(p[1]<min){min=p[1];location=p}}}}});
 return {trianglesTested:total,trianglesWithFootprintProjection:hit,minY:Number.isFinite(min)?min:null,location,hull};
}
