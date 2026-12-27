// Original A02 kiosk extension, scaffolded on the exact METAWorldKit.kiosk donor.
// Asset-root local units metres. Root, eight wall bearings, lamp attachment and
// outer height preserved. No dependency on scene-global camera, water or light.
export const KIOSK_CONTRACT={schema:1,id:'flooded-ticket-kiosk',donor:'METAWorldKit.kiosk',sourceRef:'8d8eb4f878c307198a391848509d4a7340d93576',sourceRadius:1.05,bayWidth:.87,wallHeight:2.1,sourceLampAnchor:[0,1.31,0],r4Root:[-3.68,0,1.10],r4Scale:1.18,basePlane:0};
function rand(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function noise(x,y,s){let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(i,j)=>{let n=Math.imul(i+39,374761393)+Math.imul(j-97,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295};return lerp(lerp(h(a,b),h(a+1,b),u),lerp(h(a,b+1),h(a+1,b+1),u),v)}
function fbm(x,y,s){return .54*noise(x,y,s)+.26*noise(x*2.06,y*2.06,s+7)+.13*noise(x*4.21,y*4.21,s+19)+.07*noise(x*8.5,y*8.5,s+91)}
function canvas(T,w,h,arr,linear=false){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),im=ctx.createImageData(w,h);im.data.set(arr);ctx.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
export function makeKioskMaterials(T,seed=844,size=256){
 const tables={oak:{base:[63,47,36],dest:[91,70,51],rough:.78,metal:0},paint:{base:[42,57,49],dest:[88,53,37],rough:.68,metal:.42},iron:{base:[48,52,45],dest:[110,65,38],rough:.62,metal:.77},bronze:{base:[100,83,53],dest:[62,82,65],rough:.48,metal:.82},paper:{base:[133,122,91],dest:[71,61,44],rough:.94,metal:0},dark:{base:[27,31,28],dest:[50,39,28],rough:.78,metal:.1},ceramic:{base:[106,102,83],dest:[76,66,53],rough:.54,metal:0}};
 let m={},manifest={};
 for(const [kind,tab] of Object.entries(tables)){let arr=new Uint8ClampedArray(size*size*4),rm=new Uint8ClampedArray(arr.length),heights=new Float32Array(size*size),nm=new Uint8ClampedArray(arr.length);const sn=seed+Object.keys(m).length*113;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){let p=y*size+x,i=p*4,u=x/size,v=y/size,macro=fbm(u*4,v*4,sn);let micro=noise(u*120,v*96,sn+33),edge=noise(u*12,v*5,sn+22);
   let worn=clamp((macro-.38)*2.7),detail=0,height=0;
   if(kind==='oak'){const bend=.017*Math.sin(v*9+macro*2)+.012*noise(u*1.5,v*5,sn);const grain=Math.pow(Math.abs(Math.sin((u+bend)*Math.PI*87+fbm(u*7,v*2,sn+51)*11)),7);let long=noise(u*85,v*3,sn+18);height=.31*grain+.45*long+.13*micro;detail=(long-.5)*24-grain*14+(micro-.5)*9;worn=clamp((macro-.52)*3+edge*.28);}
   else if(kind==='iron'||kind==='bronze'||kind==='paint'){const corrosion=clamp((fbm(u*8,v*6,sn+25)-.44)*4.0),drip=clamp((noise(u*36,v*1.6,sn+44)-.61)*3);worn=clamp(.73*corrosion+.25*drip);height=.55*corrosion+.18*micro+.16*drip;detail=(micro-.5)*17+(edge-.5)*12;}
   else{height=.45*edge+.17*micro;detail=(micro-.5)*13+(macro-.5)*17;worn*=.45}
   heights[p]=height;
   for(let c=0;c<3;c++)arr[i+c]=clamp(lerp(tab.base[c],tab.dest[c],worn)+detail,0,255);arr[i+3]=255;
   let rough=clamp(tab.rough+(worn-.4)*.26+(micro-.5)*.12);for(let c=0;c<3;c++)rm[i+c]=rough*255;rm[i+3]=255;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=(y*size+x)*4,dx=heights[y*size+(x+1)%size]-heights[y*size+(x+size-1)%size],dy=heights[((y+1)%size)*size+x]-heights[((y+size-1)%size)*size+x];const nx=-dx*1.4,ny=-dy*1.4,z=1/Math.hypot(nx,ny,1);nm[i]=(nx*z*.5+.5)*255;nm[i+1]=(ny*z*.5+.5)*255;nm[i+2]=(z*.5+.5)*255;nm[i+3]=255;}
  const map=canvas(T,size,size,arr),roughnessMap=canvas(T,size,size,rm,true),normalMap=canvas(T,size,size,nm,true);
  m[kind]=new T.MeshStandardMaterial({name:'kiosk-'+kind,map,normalMap,roughnessMap,roughness:.95,metalness:tab.metal,color:0xffffff});m[kind].normalScale.setScalar(kind==='oak'?.56:.34);manifest[kind]={generatedMaps:['srgb-albedo','linear-roughness','linear-tangent-normal'],size,seed:sn,feature:'source-local grain or corrosion'};
 }
 m.glass=new T.MeshPhysicalMaterial({name:'aged glass clear',color:0x9ba89b,metalness:.02,roughness:.22,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
 m.glassDirty=m.glass.clone();m.glassDirty.name='aged glass cloudy';m.glassDirty.opacity=.34;m.glassDirty.roughness=.43;m.glassDirty.color.setHex(0x768681);
 m.emitter=new T.MeshBasicMaterial({name:'kiosk-lamp-flame',color:0xffce81});
 m.flameCore=new T.MeshBasicMaterial({name:'kiosk-lamp-core',color:0xfff4d6});m.chimney=new T.MeshPhysicalMaterial({name:'lamp-chimney-glass',color:0xffe5bd,roughness:.16,transparent:true,opacity:.16,metalness:0,depthWrite:false,side:T.DoubleSide});
 return {materials:m,manifest};
}
function uvMeters(T,g){let p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;if(!u)return g;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));if(ny>=nx&&ny>=nz)u.setXY(i,x*.95,z*.95);else if(nx>=nz)u.setXY(i,z*.95,y*.95);else u.setXY(i,x*.95,y*.95);}u.needsUpdate=true;return g}
export function createDetailedKiosk(T,kit,parent,opt={}){
 const {seed=844,x=0,z=0,scale=1,panelStyle=0,roofStyle=0,damage=.32,glassLayout=0}=opt,rr=rand(seed);
 if(!kit?.kiosk)throw Error('exact source METAWorldKit.kiosk required');
 const sourceArt={wood:new T.MeshStandardMaterial(),metal:new T.MeshStandardMaterial(),brass:new T.MeshStandardMaterial(),glass:new T.MeshPhysicalMaterial({transparent:true,opacity:.21}),glow:new T.MeshBasicMaterial()};
 // Invoke the actual original donor and derive its geometry/pivot and same lamp group.
 const q=kit.kiosk(parent,sourceArt,x,z);q.scale.setScalar(scale);
 const lamp=q.getObjectByName('caged amber lamp'),oldLight=lamp?.children.find(o=>o.isPointLight),oldPos=lamp?.position.toArray();
 const donorWall=q.children.find(o=>o.isMesh&&o.geometry?.parameters?.width===.87);
 if(!lamp||!oldLight||!donorWall||Math.abs(donorWall.position.x-1.05)>1e-8)throw Error('source contract mismatch');
 for(const o of [...q.children])if(o!==lamp){q.remove(o);if(o.geometry)o.geometry.dispose()}
 for(const o of [...lamp.children])if(o!==oldLight){lamp.remove(o);if(o.geometry)o.geometry.dispose()}
 q.name='flooded ticket kiosk';q.userData.assetId='A02-STD-05';q.userData.contract={...KIOSK_CONTRACT,actualDonorWall:[donorWall.geometry.parameters.width,donorWall.position.x,donorWall.geometry.parameters.height],actualDonorLamp:oldPos};
 const {materials:m,manifest}=makeKioskMaterials(T,seed,opt.textureSize??256);
 const counters={bays:0,panels:0,planks:0,glassPanes:0,missingPanes:0,glassFragments:0,ribs:0,roofPanels:0,fasteners:0,corbels:0,ornaments:0,interior:0};
 const vec=(a,b,c)=>new T.Vector3(a,b,c);
 function group(p,n,xx=0,y=0,zz=0){let g=new T.Group();g.name=n;g.position.set(xx,y,zz);p.add(g);return g}
 function add(p,geo,mat,name,xx=0,y=0,zz=0){const o=new T.Mesh(geo,mat);o.name=name;o.position.set(xx,y,zz);o.castShadow=!mat.transparent;o.receiveShadow=true;p.add(o);return o}
 function extrusion(p,pts,depth,mat,name,xx=0,y=0,zz=0,b=.006){let sh=new T.Shape();sh.moveTo(...pts[0]);for(let v of pts.slice(1))sh.lineTo(...v);sh.closePath();let geo=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1,curveSegments:8});geo.translate(0,0,-depth/2);return add(p,uvMeters(T,geo),mat,name,xx,y,zz)}
 function plate(p,w,h,d,mat,n,xx=0,y=0,zz=0,ch=.008,bevel=.005){let cut=()=>ch*(.65+.45*rr());let a=cut(),b=cut(),c=cut(),e=cut();const pts=[[-w/2+a,-h/2],[w/2-b,-h/2],[w/2,-h/2+b],[w/2,h/2-c],[w/2-c,h/2],[-w/2+e,h/2],[-w/2,h/2-e],[-w/2,-h/2+a]];return extrusion(p,pts,d,mat,n,xx,y,zz,Math.min(bevel,w*.13,h*.13,d*.3))}
 function ring(p,r,y,rad,mat,n,seg=8){let pts=[];for(let j=0;j<=seg;j++){let a=2*Math.PI*j/seg;pts.push(vec(Math.cos(a)*r,y,Math.sin(a)*r))}return path(p,pts,rad,mat,n,seg*4,true)}
 function path(p,pts,rad,mat,n,seg=24,closed=false){let crv=new T.CatmullRomCurve3(closed?pts.slice(0,-1):pts,closed,'centripetal');return add(p,new T.TubeGeometry(crv,seg,rad,7,closed),mat,n)}
 function lathe(p,profile,mat,n,xx=0,y=0,zz=0,segments=48){return add(p,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),segments),mat,n,xx,y,zz)}
 function screw(p,xx,y,zz,r=.009){let o=add(p,new T.CylinderGeometry(r,r*.9,.008,6),m.bronze,'recessed six-sided fastener',xx,y,zz);o.rotation.x=Math.PI/2;counters.fasteners++;return o}
 const shell=group(q,'architectural shell');const facade=group(shell,'facade bearing and panels');
 // Exact octagonal dimensions donor apothem=1.05, tangential width .87. Closed floor and layered plinth.
 let ap=1.05,outerCirc=ap/Math.cos(Math.PI/8);
 let base=add(shell,new T.CylinderGeometry(outerCirc+.015,outerCirc+.025,.12,8),m.dark,'solid octagonal foundation / contact plane',0,.06,0);base.rotation.y=Math.PI/8;
 let floor=add(shell,new T.CylinderGeometry(outerCirc-.025,outerCirc-.025,.065,8),m.oak,'octagonal worn internal floor',0,.152,0);floor.rotation.y=Math.PI/8;
 // Windows have non-overlapping separate panes and real absent panes. Door is a full rear panel with hinge and handle.
 for(let j=0;j<8;j++){counters.bays++;let a=j*Math.PI/4,side=group(facade,'bay-'+j,ap*Math.cos(a),0,ap*Math.sin(a));side.rotation.y=Math.PI/2-a;const rear=j===4;
  let matTrim=rear?m.oak:m.paint;
  plate(side,.863,1.018,.072,m.oak,'lower timber backboard',0,.602,-.014,.012,.008);counters.panels++;
  for(let i=0;i<4;i++){let w=.178+(rr()-.5)*.005,xx=(i-1.5)*.188;plate(side,w,.844,.025,m.oak,'individual aged timber board '+i,xx,.598,.034,.019+rr()*.009,.006);counters.planks++;}
  // Molded projecting, beveled fielded panels with a recessed center.
  const fields=panelStyle===1?1:2;
  for(let i=0;i<fields;i++){let wid=.70/fields-.025,cx=(i-(fields-1)/2)*(.70/fields);
   plate(side,wid,.60,.043,matTrim,'raised framed lower panel',cx,.607,.064,.012,.010);
   plate(side,wid-.074,.51,.028,m.oak,'recessed worn panel field',cx,.607,.071,.012,.005);
   let ornamental=group(side,'fillet moulding relief',cx,.60,.10);
   for(let s of [-1,1]){plate(ornamental,.025,.54,.019,m.bronze,'thin panel vertical moulding',s*(wid-.045)/2,0,0,.005,.003);plate(ornamental,wid-.045,.025,.02,m.bronze,'thin panel horizontal moulding',0,s*.268,0,.006,.003)}
  }
  for(let [y,h,d] of [[.146,.10,.11],[.22,.045,.10],[1.106,.115,.118],[1.183,.042,.09],[1.995,.058,.09],[2.071,.085,.11]])plate(side,.875,h,d,matTrim,'layered sill/plinth profile',0,y,.025,.007,.006);
  let postW=rear?.066:.057;
  for(let s of [-1,1]){let u=s*.413;plate(side,postW,1.97,.110,m.paint,'octagon corner stile',u,1.11,.008,.008,.009);plate(side,.074,.085,.119,m.bronze,'cast corner capital',u,2.048,.019,.008,.006);
   plate(side,.076,.08,.113,m.iron,'base shoe',u,.254,.018,.009,.007);
   for(let y of [.24,1.104,1.956])screw(side,u,y,.083);
   let upper=[[-.026,0],[.026,0],[.033,.09],[.061,.17],[.051,.21],[-.051,.21],[-.045,.12]];
   let corbel=extrusion(side,upper,.059,m.bronze,'cast shaped roof corbel',u,1.89,.055,.004);counters.corbels++;
  }
  const cols=glassLayout===1?2:3,rows=2,innerW=.766,low=1.225,high=1.96,cellW=innerW/cols,cellH=(high-low)/rows;
  for(let i=1;i<cols;i++)plate(side,.027,.755,.055,m.paint,'thin true glazing vertical',-innerW/2+i*cellW,1.594,.008,.004,.003);
  plate(side,.783,.033,.064,m.iron,'thin true midrail',0,(high+low)/2,.012,.004,.003);
  for(let u of [-innerW/2,innerW/2])plate(side,.036,.762,.059,m.paint,'inner glazing jamb',u,1.594,.009,.004,.004);
  for(let yy of [low,high])plate(side,.785,.032,.061,m.paint,'inner glazing sill and header',0,yy,.01,.004,.004);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){let cx=(col+.5)*cellW-innerW/2,cy=low+(row+.5)*cellH,w=cellW-.029,h=cellH-.037;let r=rr();const mat=(rr()<.36)?m.glassDirty:m.glass;
   if(r<damage*.30){counters.missingPanes++;continue;}
   if(r<damage*.82){let pts=[[-w/2,-h/2],[w/2,-h/2],[w*.12,-h*.12],[w*.41,h*.04],[-w*.17,h*.18],[-w/2,h/2]];extrusion(side,pts,.009,mat,'real retained jagged glass shard',cx,cy,.025,.0);counters.glassFragments++;continue;}
   plate(side,w,h,.009,mat,'separate aged translucent glazing',cx,cy,.021,.001,.0);counters.glassPanes++;
  }
  // Corner rosettes, actual structural fasteners and separate narrow copper drip flashings.
  for(let s of [-1,1]){for(let yy of [.30,.91,1.17,2.025])screw(side,s*.363,yy,.087,.008+rr()*.004);
   plate(side,.025,.80,.019,m.bronze,'thin rain-screen edging',s*.388,1.594,.048,.003,.002);
  }
  if(rear){let hinge=group(side,'rear service-door hinge assembly',-.366,.78,.087);for(let y of [-.35,.35]){plate(hinge,.09,.055,.022,m.iron,'hinge leaf',0,y,0,.006,.003);let o=add(hinge,new T.CylinderGeometry(.017,.017,.078,12),m.bronze,'hinge pin',-.035,y,.023);screw(hinge,.022,y,.017);}
   plate(side,.072,.13,.02,m.bronze,'service-door handle backplate',.313,.91,.089,.008,.004);path(side,[vec(.31,.95,.104),vec(.34,.95,.14),vec(.37,.92,.15),vec(.35,.89,.135),vec(.315,.89,.103)],.012,m.bronze,'forged handle',12);
  }
 }
 const roof=group(shell,'layered ribbed domed roof');
 // Profile chosen from source donor dimensions, capped roof within existing R4 envelope; true independent watertight metal seams.
 function profile(t){let top=roofStyle===1?1:0;return [lerp(1.232,.075,t)*(.98+.02*Math.sin(t*Math.PI)),2.115+.58*Math.sin(t*Math.PI/2)+(top?.035*Math.sin(t*Math.PI):0)]}
 function roofPanel(a,b,seedOffset){const pos=[],uv=[],idx=[],N=14,M=4;for(let layer=0;layer<2;layer++)for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){let t=i/N,u=j/M,angle=lerp(a,b,u),[r,y]=profile(t);let dents=Math.sin(t*9+seedOffset)*Math.sin(u*Math.PI)*.009;let r2=r-(layer?.016:0);pos.push(Math.cos(angle)*r2,y+dents-(layer?.022:0),Math.sin(angle)*r2);uv.push(u*.55,t*.82);}
  const K=(N+1)*(M+1),index=(l,i,j)=>l*K+i*(M+1)+j;
  for(let l=0;l<2;l++)for(let i=0;i<N;i++)for(let j=0;j<M;j++){let a0=index(l,i,j),b0=index(l,i+1,j),c0=index(l,i+1,j+1),d0=index(l,i,j+1);if(l===0)idx.push(a0,b0,c0,a0,c0,d0);else idx.push(a0,c0,b0,a0,d0,c0);}
  for(let i=0;i<N;i++)for(let j of [0,M]){let a0=index(0,i,j),b0=index(0,i+1,j),c0=index(1,i+1,j),d0=index(1,i,j);if(j===0)idx.push(a0,d0,c0,a0,c0,b0);else idx.push(a0,c0,d0,a0,b0,c0);}
  for(let j=0;j<M;j++)for(let i of [0,N]){let a0=index(0,i,j),b0=index(0,i,j+1),c0=index(1,i,j+1),d0=index(1,i,j);if(i===0)idx.push(a0,b0,c0,a0,c0,d0);else idx.push(a0,c0,b0,a0,d0,c0);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 const ribs=roofStyle===1?16:16;for(let j=0;j<ribs;j++){let a=2*Math.PI*j/ribs,b=2*Math.PI*(j+1)/ribs;
  add(roof,roofPanel(a+.004,b-.004,seed+j*.78),j%4===1?m.paint:m.iron,'closed individual curved metal roof plate '+j);counters.roofPanels++;
  let pts=[];for(let i=0;i<=15;i++){let t=i/15,[r,y]=profile(t);pts.push(vec((r+.012)*Math.cos(a),y+.016,(r+.012)*Math.sin(a)))}path(roof,pts,.024,j%2===0?m.bronze:m.iron,'rolled raised ribbed standing roof seam',30);counters.ribs++;
  let curl=[];for(let i=0;i<=14;i++){let t=i/14,[r,y]=profile(.10+t*.40),ang=a+.075*Math.sin(t*Math.PI);curl.push(vec((r+.018)*Math.cos(ang),y+.023,(r+.018)*Math.sin(ang)))}if(j%2===0){path(roof,curl,.011,m.bronze,'cast scrolling seam fillet',17);counters.ornaments++;}
 }
 for(let [r,y,w] of [[1.165,2.084,.038],[1.218,2.115,.028],[1.19,2.16,.023]])ring(roof,r,y,w,m.bronze,'octagonal layered drip eave',8);
 ring(roof,1.207,2.125,.018,m.iron,'second circular seam',48);
 // Hollow plate crown revealed by roof ribs; turned collar and decorative finial, max height within source shell.
 lathe(roof,[[0,0],[.14,0],[.15,.019],[.12,.044],[.09,.060],[.11,.073],[.084,.093],[.05,.112],[.00,.119]],m.bronze,'turned cast roof collar and finial',0,2.67,0,32);
 // Internal standing desk, drawers, physically supported objects.
 const interior=group(q,'original kiosk worked interior');
 plate(interior,1.28,.86,.07,m.oak,'weathered desk top',0,0,0);let table=interior.children[0];table.rotation.x=-Math.PI/2;table.position.set(0,1.0,0);
 for(let sx of [-1,1])for(let sz of [-1,1])plate(interior,.052,.82,.052,m.oak,'desk turned square leg',sx*.53,.57,sz*.34,.012,.005);
 plate(interior,1.13,.17,.07,m.oak,'front desk apron',0,.874,.40,.012,.006);
 for(let i=0;i<3;i++){let z=.413,x=(i-1)*.28;plate(interior,.252,.113,.035,m.paint,'ticket desk drawer face',x,.875,z,.01,.005);let knob=add(interior,new T.SphereGeometry(.018,12,8),m.bronze,'cast drawer pull',x,.875,z+.034);knob.scale.set(1.2,.8,.7);counters.interior+=2;}
 for(let i=0;i<4;i++){let book=plate(interior,.24,.18,.028,i%2?m.paper:m.paint,'aged ledger and ticket books',.35,1.057+i*.027,.13,.01,.003);book.rotation.x=Math.PI/2;book.rotation.y=.15-i*.06;counters.interior++;}
 plate(interior,.28,.12,.20,m.oak,'ticket cash box',-.35,1.103,-.15,.009,.005);plate(interior,.052,.046,.017,m.bronze,'ticket case clasp',-.35,1.108,-.043,.005,.002);counters.interior+=2;
 lathe(interior,[[0,0],[.041,0],[.055,.009],[.060,.08],[.055,.10],[.049,.10],[.05,.09],[.044,.02],[0,.02]],m.ceramic,'open tin-glazed ceramic cup',.22,1.045,-.18,24);path(interior,[vec(.27,1.07,-.18),vec(.30,1.08,-.18),vec(.31,1.115,-.18),vec(.27,1.13,-.18)],.006,m.ceramic,'cup handle',12);counters.interior+=2;
 let stool=group(interior,'ticket clerk stool',.56,.15,-.53);let sit=add(stool,new T.CylinderGeometry(.20,.19,.045,20),m.oak,'rounded stool seat',0,.44,0);for(let j=0;j<3;j++){let a=j*Math.PI*2/3;path(stool,[vec(.12*Math.cos(a),.42,.12*Math.sin(a)),vec(.16*Math.cos(a),.21,.16*Math.sin(a)),vec(.195*Math.cos(a),.00,.195*Math.sin(a))],.022,m.oak,'stool shaped leg',12)}
 // Source lamp anchor and actual original PointLight retained, restored as a real, visible tabletop lamp.
 lamp.scale.setScalar(.64);oldLight.intensity=15;oldLight.distance=2.1;oldLight.decay=2;oldLight.position.set(0,-.01,0);oldLight.name='kiosk-donor-local-amber-source';lamp.userData.lightAnchor=true;
 lathe(lamp,[[0,-.429],[.14,-.429],[.20,-.39],[.20,-.355],[.14,-.34],[.12,-.28],[.16,-.20],[.17,-.13],[.13,-.09],[.09,-.07],[.09,-.045],[0,-.045]],m.bronze,'cast foot and oil reservoir',0,0,0,40);
 lathe(lamp,[[.061,-.063],[.079,-.042],[.08,.056],[.117,.13],[.106,.25],[.083,.36],[.070,.365],[.065,.35],[.090,.25],[.10,.14],[.062,.058],[.06,-.05],[.061,-.063]],m.chimney,'real hollow glass oil lamp chimney',0,0,0,40);
 let flame=add(lamp,new T.SphereGeometry(.07,18,12),m.emitter,'local flame emitter',0,.056,0);flame.scale.set(.46,1.42,.46);
 let core=add(lamp,new T.SphereGeometry(.035,12,8),m.flameCore,'local bright core',0,.054,0);core.scale.set(.42,1.34,.42);
 for(let j=0;j<4;j++){let a=j*Math.PI/2;path(lamp,[vec(.14*Math.cos(a),-.13,.14*Math.sin(a)),vec(.10*Math.cos(a),.01,.10*Math.sin(a)),vec(.11*Math.cos(a),.21,.11*Math.sin(a)),vec(.087*Math.cos(a),.33,.087*Math.sin(a))],.010,m.iron,'forged glass protective cage rod',16)}
 q.updateMatrixWorld(true);
 return {root:q,lamp,light:oldLight,emitters:[flame,core],materialManifest:manifest,counters,contract:q.userData.contract,seed,options:{panelStyle,roofStyle,damage,glassLayout}};
}
// Static material batching, identical triangle topology and mapped attributes.
// No merge for transparent panes, original lamp, or emitters. Geometry remains inspectable.
export function compactKiosk(T,build,mergeGeometries){
 let q=build.root,sets=new Map(),qinv=new T.Matrix4().copy(q.matrixWorld).invert(),count=0;let descendants=[];
 q.traverse(o=>{if(o.isMesh&&o.geometry&&!o.material.transparent&&!o.material.isMeshBasicMaterial&&!o.parent?.isLight&&!o.material.isShaderMaterial){let a=o;while(a&&a!==q&&a!==build.lamp)a=a.parent;if(a===build.lamp)return;descendants.push(o);}});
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
