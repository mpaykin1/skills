import {createWindowInteriorFactory} from "./city-window-interior.mjs";
// Original procedural hillside city module; geometric facade voids, authentic architectural relief,
// distinct tiers and house families. Independent seed: does not alter R5 rain/vines/rails.
export function buildHillCity(T,root,art,materials,ctx,stats,options={}){
 const rng=ctx.rng,seed=options.seed??82371,R=rng(seed),V=(...a)=>new T.Vector3(...a),pi=Math.PI;
 const audit={seed,houses:[],tiers:[],actualOpenings:0,archedOpenings:0,glazed:0,lit:0,rearOpenings:0,balconies:0,chimneys:0,dormers:0,towerCount:0,roofFamilies:{},terrainSections:0,roads:0,terraceArches:0,grounded:0,minimumGap:Infinity,overlapPairs:[],meshParts:0};
 const fm=(name,c,tex,rough=.94,em=0)=>new T.MeshStandardMaterial({name,color:c,map:tex?.map??null,normalMap:tex?.normalMap??null,roughness:rough,normalScale:new T.Vector2(.55,.55),emissive:em?c:0,emissiveIntensity:em});
 const walls=[fm('weathered pale ochre lime over masonry',0x7f8275,art.plaster,.94,.09),fm('cold aged limestone ashlar',0x69777b,art.stone,.92,.075),fm('smoked umber mortar facade',0x777068,art.stone,.93,.065),fm('weathered chalk gray plaster',0x8c8880,art.plaster,.94,.09),fm('blue slate and brick rendered facade',0x64747f,art.plaster,.96,.065),fm('dark aged brick endwall',0x716762,art.stone,.95,.055)];
 const trims=[fm('recessed limestone frame',0x8a8e83,art.stone,.93,.045),fm('broken mineral sandstone coping',0x77786b,art.stone,.96,.045),fm('weathered lead and rim iron',0x3e4a50,art.metal,.77),fm('old dark oiled oak',0x3f3a30,materials.barkwood,.94),fm('black iron balcony and gutter',0x2d3737,art.metal,.85)];
 const roofs=[fm('uneven dark terracotta tile',0x4b4039,art.stone,.91,.045),fm('blue gray mineral slate',0x3e4b52,art.stone,.90,.050),fm('oxidized dark zinc roof',0x454c49,art.metal,.77,.035)];
 const inner=fm('interior shadow alcove',0x1b2226,null,1),glass=fm('weathered cool opaque glass',0x202a31,null,.48,.03);
 const lamp=[0x9c6b44,0xca935f,0xc88047,0xd4aa71].map((c,i)=>new T.MeshBasicMaterial({name:'localized old room glow '+i,color:c,toneMapped:true}));
 const localRoom=createWindowInteriorFactory(T,{art,materials,rng,seed,legacyLamp:lamp,compact:globalThis.DETAIL_SIZE===512});
 const groundM=fm('damp hill soil and stone',0x454e48,art.stone,.98),roadM=fm('weathered elevated cobbled lanes',0x626b68,art.stone,.97),treeM=fm('dark old cypress foliage',0x303b34,null,.96),woodM=trims[3];
 const terrainMeshes=[];function G(name,x=0,y=0,z=0,p=root){const o=new T.Group();o.name=name;o.position.set(x,y,z);p.add(o);return o}
 function mesh(p,g,m,x=0,y=0,z=0,name=''){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.name=name;o.castShadow=false;o.receiveShadow=true;p.add(o);audit.meshParts++;return o}
 function box(p,m,x,y,z,w,h,d,name=''){if(Math.min(w,h,d)<.014)return null;
  const g=new T.BoxGeometry(w,h,d),pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  // A continuous metric material field shared by adjoining facade pieces. Every wall family uses a
  // different building-local origin; no identical 0..1 texture stamp per brick/window panel.
  let key=(p.parent?.name??'')+' / '+(p.name??''),hash=2166136261;for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
  let fr=rng((hash>>>0)^seed),u0=fr()*11,v0=fr()*11,scale=walls.includes(m)?.145:roofs.includes(m)?.28:trims.includes(m)?.34:.25;
  for(let i=0;i<pos.count;i++){let a=pos.getX(i)+x,b=pos.getY(i)+y,c=pos.getZ(i)+z,ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
   let u=ax>=.9?c: a,v=ay>=.9?c:b;uv.setXY(i,u*scale+u0,v*scale+v0);
  }uv.needsUpdate=true;
  return mesh(p,g,m,x,y,z,name);
 }
 function cyl(p,m,x,y,z,r,h,r2=r,n=12,name=''){return mesh(p,new T.CylinderGeometry(r2,r,h,n),m,x,y,z,name)}
 function beam(p,m,a,b,w=.045,d=w,name=''){let delta=b.clone().sub(a),o=box(p,m,0,0,0,w,delta.length(),d,name);if(o){o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize())}return o}
 function tube(p,m,pts,r=.025,seg=10,name=''){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),seg,r,5,false),m,0,0,0,name)}
 function archShape(cx,y,r,out){const s=new T.Shape();s.moveTo(cx-r,y);for(let i=0;i<=14;i++){let t=pi-i*pi/14;s.lineTo(cx+r*Math.cos(t),y+r*Math.sin(t))}for(let i=0;i<=14;i++){let t=i*pi/14;s.lineTo(cx+out*Math.cos(t),y+out*Math.sin(t))}s.closePath();return s}
 function arch(p,cx,y,z,r,thick,mat,depth=.16,name='stone arched surround'){const g=new T.ExtrudeGeometry(archShape(cx,y,r,r+thick),{depth,bevelEnabled:false,curveSegments:10});return mesh(p,g,mat,0,0,z-depth*.5,name)}
 function slab(p,m,vertices,faces,name){let a=[],uv=[];for(const f of faces)for(const i of f){const q=vertices[i];a.push(...q);uv.push(q[0]*.30+q[2]*.09,q[1]*.32+q[2]*.30)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return mesh(p,g,m,0,0,0,name)}
 function facade(p,wall,width,height,depth,face,storyN,family,index,tier){
  let rr=rng(seed+index*271+face*91),f=G('actual segmented wall '+face,0,0,0,p);f.rotation.y=face*pi/2;f.position.set(face===1?depth/2:face===3?-depth/2:0,0,face===0?depth/2:face===2?-depth/2:0);
  // caller provides width along facade and depth perpendicular; local z is outward.
  const thickness=.23,fl=height/storyN,cols=Math.max(1,Math.min(5,Math.floor(width/(family===1?1.9:family===3?2.55:2.22))));
  for(let k=0;k<storyN;k++){let y=k*fl,base=y+.12,top=y+fl-.10,rowcols=cols-(k===storyN-1&&index%4===0&&cols>1?1:0),spacing=width/rowcols;
   for(let j=0;j<rowcols;j++){let left=-width/2+j*spacing,right=left+spacing,wx=(left+right)/2+(rr()-.5)*.19,ww=Math.min(spacing*.61,.60+rr()*.33),door=k===0&&j===Math.floor(rowcols/2)&&face===0&&index%3===0;
    let wh=door?Math.min(1.85,fl-.28):Math.min(fl*.61,.82+rr()*.38),bottom=door?y+.03:y+fl*.37,head=bottom+wh,arched=(family===1&&k===0)||(family===2&&k===1&&face===0&&index%2===0)||door&&index%2===0;
    if(head>top-.08){head=top-.08;wh=head-bottom}const l=wx-ww/2,r=wx+ww/2;
    // physically open slit between independent left/right/below/above segments, real depth on back and side.
    box(f,wall,(left+l)/2,y+fl*.5,-thickness*.5,l-left,fl,thickness,'masonry side segment');
    box(f,wall,(right+r)/2,y+fl*.5,-thickness*.5,right-r,fl,thickness,'masonry side segment');
    box(f,wall,wx,(y+bottom)/2,-thickness*.5,ww,bottom-y,thickness,'masonry below opening');
    if(arched){let rad=ww*.5,sy=head-rad;arch(f,wx,sy,-thickness*.5,rad,.095,wall,thickness,'structural radial opening head');
      for(let u=0;u<6;u++){let xx=l+ww*(u+.5)/6,q=sy+Math.sqrt(Math.max(0,rad*rad-(xx-wx)**2))+0.025;box(f,wall,xx,(q+y+fl)/2,-thickness*.5,ww/6+.006,y+fl-q,thickness,'voussoir infill to masonry course')}
      arch(f,wx,sy,.035,rad-.035,.10,trims[index%2],.13,'curved chipped stone reveal');audit.archedOpenings++;
    }else{box(f,wall,wx,(head+y+fl)/2,-thickness*.5,ww,y+fl-head,thickness,'masonry above actual opening');box(f,trims[index%2],wx,head+.035,.045,ww+.16,.10,.15,'carved stone lintel');}
    // Genuine inset glass/door on back of reveal, not painted window on flat shell.
    const warmDraw=rr();const chosenWarm=([199,34,35,36,64,65,66,93,94,221].includes(index)&&k===storyN-1&&j===Math.floor(rowcols/2));const lit=!door&&face===0&&(chosenWarm||(tier===0?warmDraw<.11:tier===1?warmDraw<.07:warmDraw<.035));
    const paneMat=door?woodM:lit?lamp[(index+j+k)%4]:glass;
    if(arched){let s=new T.Shape(),rad=ww*.5,sy=head-rad;s.moveTo(l,bottom);s.lineTo(r,bottom);s.lineTo(r,sy);s.absarc(wx,sy,rad,0,pi,false);s.lineTo(l,bottom);s.closePath();mesh(f,new T.ShapeGeometry(s,9),paneMat,0,0,-.185,'actual recessed arched pane');}
    else box(f,paneMat,wx,(bottom+head)/2,-.185,ww-.025,wh-.025,.025,door?'aged set-back oak entrance':'actual recessed window pane');
    if(lit)localRoom.make(f,{wx,ww,bottom,head,arched,index,j,k,tier});
    if(!door){let trim=trims[index%2];box(f,trim,wx,bottom-.055,.075,ww+.25,.12,.29,'projecting chipped stone sill');for(let s of [-1,1])box(f,trim,wx+s*(ww/2+.035),(bottom+head)/2,.035,.085,wh,.16,'deep limestone jamb');
      box(f,woodM,wx,(bottom+head)/2,-.115,.042,wh*.90,.065,'physical timber mullion');
      if((j+k+index)%3===0)box(f,woodM,wx,bottom+wh*.53,-.115,ww*.90,.042,.065,'timber transom');
      if(face===0&&(j+k+index)%5===1&&k>0){const bd=.48+rr()*.18,bw=ww+.47;box(f,trim,wx,bottom-.14,bd*.5,bw,.14,bd,'structural corbel balcony slab');for(let q=0;q<5;q++)box(f,trims[4],wx-bw*.43+q*bw*.215,bottom+.22,bd-.035,.034,.65,.035,'iron balcony vertical');box(f,trims[4],wx,bottom+.55,bd-.035,bw,.055,.065,'iron balcony rail');audit.balconies++;}
      if(face===0&&index%4===1&&(k+j)%3===0){for(let sign of [-1,1]){let o=box(f,woodM,wx+sign*(ww*.65+.07),(bottom+head)/2,.055,ww*.29,wh*.96,.06,'wooden opened shutters');o.rotation.y=sign*.26;}}
      audit.glazed++;if(lit){audit.lit++;stats.litWindows++;}stats.cityWindows++;
    }else{box(f,woodM,wx,(bottom+head)/2,-.11,.05,wh*.95,.05,'split oak doors');box(f,trims[2],wx+.12,bottom+.88,-.08,.055,.07,.045,'door latch');}
    audit.actualOpenings++;if(face!==0)audit.rearOpenings++;
   }
   if(k>0&&(family===1||family===2&&k===storyN-1))box(f,trims[index%2],0,y+.035,.025,width+.045,.075,.15,'limestone relief stringcourse');
  }
  // low frequency irregular, nonpatterned masonry / plaster scars with geometric shallow delamination.
  for(let i=0;i<Math.min(5,width);i++){let x=(rr()-.5)*width*.92,y=.15+rr()*.45,w=.18+rr()*.48,h=.095+rr()*.18;let sh=new T.Shape();for(let j=0;j<7;j++){let a=j*pi*2/7,rx=.73+rr()*.27,qx=w*.5*Math.cos(a)*rx,qy=h*.5*Math.sin(a)*rx;if(!j)sh.moveTo(qx,qy);else sh.lineTo(qx,qy);}sh.closePath();let g=new T.ExtrudeGeometry(sh,{depth:.025,bevelEnabled:false});let o=mesh(f,g,trims[index%2],x,y,.008,'irregular thin mineral base fragment');o.rotation.z=(rr()-.5)*.25;}
  for(let s of [-1,1]){let y=.02,k=0;while(y<height-.12){let h0=Math.min(.44+rr()*.17,height-y),w0=(k%2?.20:.14)+rr()*.035,proj=.11+rr()*.04;let o=box(f,trims[index%2],s*(width/2-.085)+.008*(rr()-.5),y+h0*.5,.046,w0,h0-.018,proj,'individual uneven dressed corner quoin');if(o)o.rotation.z=(rr()-.5)*.025;y+=h0;k++;}}

  if(face===0&&index%3===0){let x=width*.48; tube(f,trims[4],[V(x,height-.2,.13),V(x-.025,height*.58,.15),V(x+.02,.6,.15),V(x-.13,.2,.26)],.036,8,'weathered downspout');}
 }
 function roof(p,w,d,h,family,index,rr){let peak=(family===2?1.65:family===1?1.05:1.25)+rr()*.55,over=.20,wx=w/2+over,dz=d/2+over,s= (rr()-.5)*w*.12,offset=(rr()-.5)*d*.055;
  const base=[[-wx,h,-dz],[wx,h,-dz],[wx,h,dz],[-wx,h,dz]],m=roofs[index%3];let vertices=base.slice(),faces=[];
  if(family===1){ // hipped mansard, lower steep slopes and upper low flanks
   vertices.push([-wx*.69,h+peak*.71,-dz*.68],[wx*.69,h+peak*.73,-dz*.68],[wx*.69,h+peak*.72,dz*.68],[-wx*.69,h+peak*.68,dz*.68],[s,h+peak,-dz*.50],[s+.07,h+peak*.95,dz*.50]);
   faces=[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,8],[5,6,9],[5,9,8],[6,7,9],[7,4,8],[7,8,9],[0,3,2],[0,2,1]];
  }else if(family===3){vertices.push([s,h+peak,-dz*.48],[s+.09,h+peak*.94,dz*.48]);faces=[[0,1,4],[1,2,5],[1,5,4],[2,3,5],[3,0,4],[3,4,5],[0,3,2],[0,2,1]];}
  else{vertices.push([s,h+peak,-dz],[s+.07,h+peak*.94,dz]);faces=[[0,1,4],[1,2,5],[1,5,4],[2,3,5],[3,0,4],[3,4,5],[0,3,2],[0,2,1]];}
  // Triangle winding: choose normals outward by roof face centroid compared to internal point.
  const center=V(0,h+.2,0);for(let f of faces){let a=V(...vertices[f[0]]),b=V(...vertices[f[1]]),c=V(...vertices[f[2]]),n=b.clone().sub(a).cross(c.clone().sub(a));if(n.dot(a.clone().add(b).add(c).divideScalar(3).sub(center))<0)[f[1],f[2]]=[f[2],f[1]]}
  slab(p,m,vertices,faces,'closed multi-plane '+['asymmetrical gable','mansard hip','tall gable','clipped hipped'][family]);
  audit.roofFamilies[family]=(audit.roofFamilies[family]||0)+1;
 if(family===2&&index%3===0){for(let side of [-1,1]){let z=side*(dz-.08),stepW=w*.145;for(let j=0;j<5;j++){let x=(j-2)*stepW,hh=peak*(.35+.18*(2-Math.abs(j)));box(p,walls[(index+1)%walls.length],x,h+hh*.5,z,stepW+.015,hh,.21,'stepped civic masonry gable');box(p,trims[1],x,h+hh+.025,z,stepW+.10,.06,.28,'chipped stone gable cap');}}}

  // Real ridge and eave edges, roof dormers and chimney. Roof slope breaks read in silhouette.
  let r0=vertices[vertices.length-2],r1=vertices[vertices.length-1];beam(p,trims[2],V(...r0),V(...r1),.09,.10,'lead ridge cap');
  for(let s0 of [-1,1])box(p,trims[2],s0*wx,h-.05,0,.10,.095,d+.42,'aged roof eaves gutter');
  let cx=(rr()-.5)*w*.61,cz=(rr()-.5)*d*.55,baseH=h+peak*.40,ch=.75+rr()*.65;box(p,walls[(index+2)%walls.length],cx,baseH+ch*.5,cz,.40,ch,.43,'drawn masonry chimney');box(p,trims[1],cx,baseH+ch+.025,cz,.55,.12,.57,'stack weathered chimney cap');audit.chimneys++;
  if(family===1||family===3){let dx=(rr()-.5)*w*.35,dz=d*.34,dy=h+peak*.54;box(p,walls[(index+1)%walls.length],dx,dy,dz,.75,.73,.68,'real projecting roof dormer');box(p,glass,dx,dy+.06,dz+.36,.40,.44,.035,'dormer glass');beam(p,m,V(dx-.47,dy+.35,dz+.35),V(dx,dy+.64,dz+.35),.10,.53,'dormer pitched fascia');beam(p,m,V(dx,dy+.64,dz+.35),V(dx+.47,dy+.35,dz+.35),.10,.53,'dormer pitched fascia');audit.dormers++;}
  return peak;
 }
 function house(a,tier,index,site){let [x,z,w,d,h,family]=a,rr=rng(seed+index*937);if(seed!==82371){h+=.72*(rr()-.5);w*=.95+rr()*.06;d*=.94+rr()*.08;if(index%4===1)family=(family+1+Math.abs(seed)%2)%4;}let y=site(x,z),rot=(rr()-.5)*.066;const p=G('terraced city house '+index,x,y,z);p.rotation.y=rot;let wall=walls[(index*3+tier+Math.floor(rr()*3))%walls.length],stories=Math.max(2,Math.round(h/2.15));
  for(let f=0;f<4;f++)facade(p,wall,f%2?d:w,h,f%2?w:d,f,stories,family,index,tier);
  // Floors and interior backs, real perimeter wall opening depth; front panes don't represent open living interiors.
  box(p,wall,0,-.31,0,w+.14,.63,d+.13,'grounded foundation plinth');for(let k=1;k<=stories;k++)box(p,inner,0,k*h/stories-.09,0,w-.34,.14,d-.34,'interior floor plate');
  box(p,trims[index%2],0,h-.045,0,w+.29,.18,d+.30,'carved roof cornice');const peak=roof(p,w,d,h,family,index,rr);
  if(family===2&&index%3===0){let bw=w*.28,bh=h*.68,bx=w*.29;box(p,wall,bx,bh*.5,d*.5+.26,bw,bh,.56,'projecting stone staircase bay');box(p,trims[1],bx,bh,d*.5+.26,bw+.19,.15,.71,'projecting bay stone crown');}
  audit.houses.push({id:index,tier,x,y,z,w,d,h,roofHeight:peak,family,rot,foundation:y-.625});audit.grounded++;stats.cityBuildings++;ctx.addProp(p,false);return p;
 }
 // Four genuinely distinct neighborhoods, uneven footprints and tiers. The ascending ground follows a
 // smooth height profile but the front contour meanders; separate rear and front faces, not a painted wall.
 const tiers=[
 {z:-38,y:.1,span:[-35,37],rise:0.019,depth:12,sites:[[-30,-39,5.9,6.0,6.0,2],[-22.1,-37.1,6.2,5.6,7.4,1],[-13.7,-39.4,5.5,6.2,6.1,0],[5.8,-41,5.6,6.1,5.5,3],[13.2,-37.5,5.1,5.6,6.1,1],[21.5,-39,6.2,6.1,7.4,2],[30,-40,6.7,6.3,5.8,0]]},
 {z:-49,y:3.9,span:[-35,41],rise:.078,depth:12,sites:[[-30,-48.4,5.6,6.3,7.1,0],[-22.5,-51.3,5.7,6.4,7.8,3],[-14.3,-49.0,6.0,6.5,6.8,2],[-6.1,-51.9,5.6,6.1,7.0,1],[1.4,-47.8,5.0,5.8,6.6,0],[9.1,-50,5.2,5.8,6.4,3],[17.2,-50.7,6.0,6.2,7.3,1],[25,-49.1,5.5,6.0,6.0,2],[34.2,-49,6.6,6.1,6.3,3]]},
 {z:-61,y:9.2,span:[-26,45.5],rise:.10,depth:14,sites:[[-21.5,-59.6,4.8,6.3,6.4,2],[-14.5,-62.4,5.4,6.0,7.1,0],[-7,-59.4,5.1,6.4,7.0,1],[.4,-62.5,5.4,6.1,8.5,2],[8.6,-60,5.6,6.2,6.0,3],[16.8,-62.1,5.4,6.2,6.2,0],[25,-60,5.7,6.1,6.5,1],[34.1,-61.4,6.5,6.3,7.3,2],[41.3,-62.4,4.9,5.7,6.8,0]]},
 {z:-75,y:15.4,span:[-13,54],rise:.095,depth:14,sites:[[-9.3,-75.3,4.6,5.5,6.0,2],[-2.5,-76.7,5.1,6.1,6.7,3],[5.3,-73.7,5.4,5.6,6.2,1],[13.0,-76.2,5.5,5.9,7.7,2],[20.3,-75.4,5.0,6.2,5.1,0],[43,-76.7,6.0,6.5,6.0,3],[50,-74.8,5.0,5.7,6.2,1]]}
 ];
 function siteHeight(t,x,z){return t.y+t.rise*Math.max(-5,x-2)+.20*Math.sin(x*.20+t.z*.11)+.13*Math.sin(z*.41+x*.12)}
 function terrace(t,i){let p=G('hillside terrace '+i),[lo,hi]=t.span,N=Math.ceil((hi-lo)/2.8),front=[],back=[];for(let j=0;j<=N;j++){let x=lo+(hi-lo)*j/N,z=t.z+t.depth*.51+.47*Math.sin(j*1.91+i);front.push([x,siteHeight(t,x,z),z]);let bz=t.z-t.depth*.52+.40*Math.sin(j*1.73);back.push([x,siteHeight(t,x,bz),bz]);}
  let verts=[],faces=[];for(let j=0;j<=N;j++){let f=front[j],b=back[j],low=i===0?-1.0:Math.max(-1,tiers[i-1].y-1);verts.push(f,b,[f[0],low,f[2]+.22],[b[0],low,b[2]-.15]);}
  for(let j=0;j<N;j++){let a=j*4,b=a+4;faces.push([a,a+1,b+1],[a,b+1,b],[a,b,a+2],[b,b+2,a+2],[a+1,a+3,b+1],[b+1,a+3,b+3],[a+2,b+2,b+3],[a+2,b+3,a+3]);}
  faces.push([0,2,3],[0,3,1],[N*4,N*4+1,N*4+3],[N*4,N*4+3,N*4+2]);
  for(let f of faces)[f[1],f[2]]=[f[2],f[1]];terrainMeshes.push(slab(p,groundM,verts,faces,'closed uneven terrace terrain'));
  // Actual stepped masonry retaining front with individually shaped openings and a narrow pedestrian lane.
  for(let j=0;j<N;j++){let a=front[j],b=front[j+1],mid=(a[0]+b[0])/2,z=(a[2]+b[2])/2,y=(a[1]+b[1])/2,ww=b[0]-a[0],base=i===0?-.45:tiers[i-1].y-.18,hh=Math.max(.65,y-base);
   box(p,walls[(i+j)%walls.length],mid,y-hh*.5,z,.95*ww,hh,.48,'retaining masonry wall segment');
   if(i>0){box(p,trims[i%2],mid,y-.045,z+.08,ww+.02,.15,.65,'broken stone terrace coping');if(j%4===0){box(p,trims[1],mid,y-hh*.48,z+.26,.27,hh,.28,'retaining masonry pier');}}
   let lowz=z-1.0,ly=siteHeight(t,mid,lowz);let lane=box(p,roadM,mid,ly+.025,lowz,ww+.06,.10,1.7,'actual lane surface follows slope');if(lane)lane.rotation.z=Math.atan2(b[1]-a[1],ww);
   audit.terrainSections++;
  }
  audit.roads++;ctx.addProp(p,false);audit.tiers.push({id:i,z:t.z,height:t.y,depth:t.depth,span:t.span,siteCount:t.sites.length});
 }
 tiers.forEach((t,i)=>{terrace(t,i);t.sites.forEach((s,j)=>house(s,i,i*30+j,(x,z)=>siteHeight(t,x,z)))});
 // Sculpted lower waterfront customs hall, true arcaded basement and two distinct roof masses.
 const p=G('terraced city house 199',-2.5,.05,-34.0),pw=10.5,pd=5.7,ph=4.35,wr=1.18;
 for(let j=0;j<5;j++){let x=-5.0+j*2.5;box(p,walls[1],x,1.23,pd*.5,.48,2.46,.90,'waterfront arcade masonry pier');box(p,trims[0],x,.20,pd*.5,.76,.35,1.1,'masonry pier plinth');if(j<4){arch(p,x+1.25,2.27,pd*.5,wr,.24,walls[1],.87,'lower actual open waterfront arch');audit.terraceArches++;}}
 // Open arch back and true side walls; independent upper floors sitting above arch crown.
 const upper=G('waterfront palace upper volume',0,3.74,0,p);
 for(let f=0;f<4;f++)facade(upper,walls[3],f%2?pd:pw,ph,f%2?pw:pd,f,2,1,199,0);
 box(p,trims[1],0,3.70,0,pw+.2,.28,pd+.18,'supported arcade upper floor');box(upper,trims[0],0,ph-.05,0,pw+.21,.18,pd+.25,'palace eave');roof(upper,pw,pd,ph,1,199,rng(seed+199));
 for(let s of [-1,1])box(p,walls[1],s*(pw*.5-.16),1.7,-.34,.30,3.4,pd-.6,'arcade end wall');
 box(p,inner,0,1.65,-pd*.5+.15,pw-.3,3.30,.25,'shadowed arcade far wall');
 stats.cityBuildings++;ctx.addProp(p,false);audit.grounded++;audit.houses.push({id:199,tier:0,x:-2.5,y:.05,z:-34,w:pw,d:pd,h:8.09,family:1,rot:0,foundation:-.05});
 // Distinct compact waterfront arch row behind terminal; irregular width, alternating height, true openings.
 const q=G('distant waterfront masonry colonnade',0,0,-29.9);
 let xx=-18;for(let i=0;i<7;i++){let w=3.6+R()*.80,y=2.15+R()*.24;box(q,walls[(i+1)%walls.length],xx,y*.5,0,.58,y,.84,'waterfront quay real pier');
  box(q,trims[1],xx,.18,0,.89,.35,1.12,'quay pier footing');
  if(i<6){let r=(w-.58)*.5;arch(q,xx+w*.5,y,0,r,.235,walls[1],.72,'open waterfront lateral arch');audit.terraceArches++;}xx+=w;
 }ctx.addProp(q,false);
 // Civic cupola on its own supported terrace, located to keep spacing from moon. 
 const domeX=34.4,domeZ=-75.7,domeY=siteHeight(tiers[3],domeX,domeZ),dome=G('hilltop civic dome',domeX,domeY,domeZ);
 let dw=7.1,dd=6.5,dh=4.55;box(dome,walls[1],0,-.34,0,dw+.14,.70,dd+.14,'grounded civic foundation');for(let f=0;f<4;f++)facade(dome,walls[1],f%2?dd:dw,dh,f%2?dw:dd,f,2,2,221,3);
 box(dome,trims[0],0,dh,0,dw+.34,.30,dd+.34,'civic stone cornice');cyl(dome,trims[1],0,dh+.42,0,2.86,.47,2.86,24,'dome lower stepped base');
 cyl(dome,walls[1],0,dh+1.13,0,2.46,1.22,2.44,24,'stone drum geometry');for(let j=0;j<12;j++){let a=j*pi/6;let b=box(dome,trims[0],2.39*Math.cos(a),dh+1.16,2.39*Math.sin(a),.18,1.05,.22,'drum pilaster');b.rotation.y=-a;let aa=a+.24,win=box(dome,inner,2.46*Math.cos(aa),dh+1.18,2.46*Math.sin(aa),.11,.69,.39,'recessed drum window');win.rotation.y=-aa;}
 let r=2.46,dy=dh+1.74,dg=new T.SphereGeometry(r,32,16,0,2*pi,0,pi/2);mesh(dome,dg,roofs[1],0,dy,0,'actual curved civic cupola');for(let k=0;k<12;k++){let a=k*pi/6,pts=[];for(let j=0;j<=12;j++){let s=j*pi/24;pts.push(V(r*Math.cos(s)*Math.cos(a),dy+r*Math.sin(s),r*Math.cos(s)*Math.sin(a)))}tube(dome,trims[2],pts,.038,12,'curved bronze-seamed rib');}
 cyl(dome,trims[1],0,dy+r+.24,0,.27,.45,.16,10,'roof lantern stem');cyl(dome,trims[2],0,dy+r+.55,0,.135,.52,.05,10,'civic cupola finial');ctx.addProp(dome,false);audit.towerCount++;audit.houses.push({id:221,tier:3,x:domeX,y:domeY,z:domeZ,w:dw,d:dd,h:dh,rot:0,family:'dome',foundation:domeY-.69});audit.cupola={x:domeX,y:domeY,z:domeZ,top:domeY+dy+r+.81};
 // Two slim bell towers and a clockless apex, differentiated silhouette; no arbitrary giant rectangular towers.
 for(let [i,x,z,h]of [[0,4.28,-57.5,9.2],[1,24.5,-72.8,8.2]]){let t=i?tiers[3]:tiers[2],y=siteHeight(t,x,z),g=G('terraced city house '+(251+i),x,y,z);let w=1.78,d=2.08;box(g,walls[1],0,-.30,0,w+.12,.62,d+.12,'grounded tower foundation');
  for(let f=0;f<4;f++)facade(g,walls[1],f%2?d:w,h-1.75,f%2?w:d,f,3,2,251+i,2);
  for(let s of [-1,1])for(let ss of [-1,1])box(g,trims[0],s*(w*.5-.16),h-.89,ss*(d*.5-.16),.25,1.78,.25,'open bell tower stone pier');box(g,trims[1],0,h-.08,0,w+.3,.24,d+.35,'open belfry entablature');roof(g,w,d,h,3,251+i,rng(seed+251+i));ctx.addProp(g,false);audit.towerCount++;audit.houses.push({id:251+i,tier:i?3:2,x,y,z,w,d,h,rot:0,family:'tower',foundation:y-.61});
 }
 // Slender trees at planted lane pockets, subtly layered volume (no repeated billboard cones).
 for(let i=0;i<22;i++){let t=tiers[i%4],x=t.span[0]+R()*(t.span[1]-t.span[0]),z=t.z+t.depth*.43,y=siteHeight(t,x,z),g=G('cypress silhouette '+i,x,y,z),h=2.3+R()*2.1;
  cyl(g,woodM,0,h*.20,0,.075,h*.40,.055,7,'cypress trunk');
  for(let j=0;j<5;j++){let o=mesh(g,new T.IcosahedronGeometry((.60+R()*.22)*(1-j*.12),1),treeM,(R()-.5)*.13,h*(.30+j*.135),(R()-.5)*.15,'faceted irregular foliage cluster');o.scale.set(.77+j*.04,1.25,(.75+R()*.13));}
  ctx.addProp(g,false);stats.cityTrees++;
 }
 // Scoped footprint audit: same-tier house AABB conservative x+z; separate terraces in depth.
 for(let i=0;i<audit.houses.length;i++)for(let j=i+1;j<audit.houses.length;j++){let a=audit.houses[i],b=audit.houses[j];if(a.tier!==b.tier)continue;let ax=Math.abs(Math.cos(a.rot))*a.w/2+Math.abs(Math.sin(a.rot))*a.d/2,az=Math.abs(Math.cos(a.rot))*a.d/2+Math.abs(Math.sin(a.rot))*a.w/2,bx=Math.abs(Math.cos(b.rot))*b.w/2+Math.abs(Math.sin(b.rot))*b.d/2,bz=Math.abs(Math.cos(b.rot))*b.d/2+Math.abs(Math.sin(b.rot))*b.w/2,dx=Math.abs(a.x-b.x)-ax-bx-.42,dz=Math.abs(a.z-b.z)-az-bz-.42;
  if(dx<0&&dz<0)audit.overlapPairs.push([a.id,b.id,dx,dz]);else audit.minimumGap=Math.min(audit.minimumGap,Math.hypot(Math.max(0,dx),Math.max(0,dz)));
 }
 // Actual sampled foundation support on generated terrain. Waterfront palace excluded: sits at quay edge, independent plinth.
 root.updateMatrixWorld(true);let ray=new T.Raycaster(V(0,80,0),V(0,-1,0),0,100),support=[];
 for(let h of audit.houses){if(h.id===199)continue;let valid=0,maxAbove=0,maxBelow=0;for(let u of [-.43,0,.43])for(let v of [-.43,0,.43]){let a=h.rot??0,x=h.x+u*h.w*Math.cos(a)+v*h.d*Math.sin(a),z=h.z-u*h.w*Math.sin(a)+v*h.d*Math.cos(a);ray.ray.origin.set(x,80,z);let hits=ray.intersectObject(terrainMeshes[h.tier],false);if(hits.length){valid++;maxAbove=Math.max(maxAbove,h.y-hits[0].point.y);maxBelow=Math.max(maxBelow,hits[0].point.y-h.y)}}support.push({id:h.id,validSamples:valid,groundAboveBase:maxBelow,groundBelowBase:maxAbove,foundationDepth:h.y-(h.foundation??h.y),clear:valid===9&&maxAbove<=h.y-(h.foundation??h.y)+.01});}
 audit.support={samples:support.length*9,validSamples:support.reduce((n,v)=>n+v.validSamples,0),clearBuildings:support.filter(v=>v.clear).length,buildingCount:support.length,records:support,scope:'actual downward terrain triangle rays, nine points per foundation; palace remains distinct quay structure'};

 stats.hillCity=audit;localRoom.finalize();stats.windowInterior=localRoom.probe();root.userData.cityWindowController=localRoom;return audit;
}
