/* Violet SOL-05 — source-derived tree paths + original seeded graft grammar.
 * User supplied Violet5 source SHA256:
 * 923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b
 * Coordinates: source Z-up mapped to Y-up; metres in this independent scene.
 * No dependency on Three: geometry is generated once for WebGL or Blender.
 */
(function(root,factory){ const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VioletForest=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const PI=Math.PI,TAU=2*PI;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(len(a),1e-9)),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
function rng(seed){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function ground(x,z){return .085*Math.sin(x*.36+z*.18)*Math.cos(z*.29-x*.14)+.055*Math.sin(x*.89+z*.64);}
function tubeBuffers(){return {positions:[],indices:[],flex:[],bark:[],ids:[],paths:[],tips:[]}}
function tube(out,points,rs,n,kind,phase=0,rough=.06,flexTip=0,anchorInfo=null){
 if(points.length<3||points.length!==rs.length||n<5)throw Error('invalid path');
 const base=out.positions.length/3;let arc=0;let first=null;
 const ox=Math.sin(phase*2.17)*2.3,oy=Math.cos(phase*3.19)*1.1;
 for(let j=0;j<points.length;j++){
  const p=points[j],t=unit(sub(points[Math.min(j+1,points.length-1)],points[Math.max(j-1,0)])),a=unit(cross(t,Math.abs(t[1])<.94?[0,1,0]:[1,0,0])),b=unit(cross(t,a));
  if(j)arc+=len(sub(points[j],points[j-1]));
  for(let k=0;k<n;k++){const th=TAU*k/n,gr=1+rough*(.6*Math.sin(th*3+phase+j*.69)+.25*Math.cos(th*5-j*.38)),rr=Math.max(.002,rs[j]*gr),v=add(p,add(mul(a,rr*Math.cos(th)),mul(b,rr*Math.sin(th))));
   out.positions.push(...v);out.bark.push(rr*Math.cos(th)+ox,rr*Math.sin(th)+oy,arc);out.flex.push(flexTip*(j/(points.length-1))**2);out.ids.push(kind==='vine'?2:kind==='root'?1:0);
   if(j===0&&k===0)first=v;
  }
 }
 for(let j=0;j<points.length-1;j++)for(let k=0;k<n;k++){const u=base+j*n+k,v=base+j*n+(k+1)%n;out.indices.push(u,v,v+n,u,v+n,u+n)}
 for(let k=1;k<n-1;k++){out.indices.push(base,base+k+1,base+k);const e=base+(points.length-1)*n;out.indices.push(e,e+k,e+k+1)}
 const info={kind,base,count:n*points.length,ring:n,points,rs,anchor:anchorInfo};out.paths.push(info);out.tips.push({base,ring:n,point:points.at(-1)});return info;
}
function build(seed,family,data,options={}){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!data?.models?.length)throw Error('invalid seed or missing source');
 const r=rng(seed^Math.imul(family+1,0x9e3779b9)),source=data.models[family%data.models.length];if(!source)throw Error('source family missing');
 const origin=source.records.find(x=>x[0]==='generic')[1][0],height=source.bounds_zup[2][1];
 const scale=(.98+.11*r())*(options.giant?1.19:1.0),yaw=(r()-.5)*.9,cy=Math.cos(yaw),sy=Math.sin(yaw),position=options.position||[0,0],level=ground(...position);
 const toLocal=q=>{const x=(q[0]-origin[0])*scale,z=-(q[1]-origin[1])*scale;return [cy*x-sy*z,q[2]*scale,sy*x+cy*z]};
 const out={wood:tubeBuffers(),vines:tubeBuffers(),leaves:tubeBuffers(),stats:{sourceId:source.source_id,sourceSHA:source.source_sha256,seed,sourcePaths:0,newBranches:0,roots:0,vines:0,rejectedVines:0,leaves:0,archArms:0,sockets:[],windMax:0},position:[position[0],level,position[1]]};
 const branchPaths=[];
 for(const rec of source.records){let ps,rs,n,ph,rough;
  if(rec[0]==='generic'){ps=rec[1].map(toLocal);rs=rec[2].map(v=>v*scale);n=rec[3];ph=rec[4];rough=rec[5]}
  else if(rec[0]==='branch'){const [_,a,b,bend,k,rad,sides,phase]=rec;ps=[];rs=[];for(let j=0;j<k;j++){const t=j/(k-1),p=add(mix(a,b,t),mul(bend,Math.sin(PI*t)));ps.push(toLocal(p));rs.push(rad*scale*(1-.88*t)**.83)}n=sides;ph=phase;rough=.13}
  else continue;
  const type=rec[0]==='generic'?'trunk':'branch';const info=tube(out.wood,ps,rs,n,type,ph,rough,type==='trunk'?0:.045,null);out.stats.sourcePaths++;
  if(type==='branch'&&rs[0]>.07)branchPaths.push(info);
 }
 const trunk=out.wood.paths.find(x=>x.kind==='trunk');if(!trunk)throw Error('source lacks trunk');const top=height*scale;
 // Independent rooted buttresses: each begins inside the source trunk and terminates 4 cm beneath the sampler.
 const rootCount=7+Math.floor(r()*3);for(let j=0;j<rootCount;j++){
  const ang=TAU*(j+.14*(r()-.5))/rootCount+yaw,dist=(2.3+1.7*r())*scale,dir=[Math.cos(ang),0,Math.sin(ang)];
  const rootStart=trunk.points[0];let ps=[];for(let k=0;k<12;k++){
   const t=k/11,d=dist*(t**1.18),x=dir[0]*d+.12*Math.sin(t*6+seed*.18)*t,z=dir[2]*d+.09*Math.sin(t*5+seed*.29)*t,g=ground(position[0]+x,position[1]+z)-level;
   const y=g*t+.008*Math.sin(PI*t)-.04*(t**6);
   ps.push([x,y,z]);
  }
  ps[0]=rootStart;
  const rr=ps.map((_,k)=>.42*scale*(1-.84*k/11)**.83);const info=tube(out.wood,ps,rr,options.compact?10:12,'root',j+seed*.1,.11,0,{parent:'source trunk',parentPoint:rootStart,endpoint:ps.at(-1)});
  out.stats.sockets.push({type:'root',parent:'source trunk',error:len(sub(info.points[0],rootStart)),groundError:Math.abs(info.points.at(-1)[1]-(ground(position[0]+info.points.at(-1)[0],position[1]+info.points.at(-1)[2])-level-.04))});out.stats.roots++;
 }
 // Two high arch arms per source trunk, with multi-order tapered secondary branches.
 const archAngle=options.inwardAngle??(yaw+(family%2?PI*.21:-PI*.18)),arch=[];for(let arm=0;arm<2;arm++){
  const baseIndex=Math.min(trunk.points.length-1,Math.floor(trunk.points.length*(.54+.12*arm))),basePoint=trunk.points[baseIndex],ang=archAngle+arm*PI*.87,dir=[Math.cos(ang),0,Math.sin(ang)],ps=[];
  for(let k=0;k<20;k++){const t=k/19,reach=(5.1+1.8*r())*t,tipY=basePoint[1]+top*(.40*Math.sin(t*PI)-.13*t);ps.push([basePoint[0]+dir[0]*reach+.23*Math.sin(t*PI*2+seed)*t,tipY,basePoint[2]+dir[2]*reach+.2*Math.sin(t*PI*1.4+seed*.2)*t])}
  ps[0]=basePoint;const rr=ps.map((_,k)=>.72*scale*(1-.91*k/19)**.9);const info=tube(out.wood,ps,rr,options.compact?12:16,'arch',seed*.19+arm,.09,.025,{parent:'source trunk',parentPoint:basePoint});arch.push(info);branchPaths.push(info);out.stats.archArms++;out.stats.sockets.push({type:'arch',parent:'source trunk',error:len(sub(ps[0],basePoint))});
  for(let j=0;j<7;j++){
   const at=3+2*j,root=ps[at],tw=TAU*r(),L=(.9+2.4*r())*scale,ps2=[];
   for(let k=0;k<8;k++){let t=k/7;ps2.push([root[0]+Math.cos(tw)*L*t,root[1]+.65*Math.sin(t*PI)-.55*t,root[2]+Math.sin(tw)*L*t])}
   ps2[0]=root;const rad=.14*(1-.3*r()),rs=ps2.map((_,k)=>rad*(1-.86*k/7));const binfo=tube(out.wood,ps2,rs,options.compact?7:9,'branch',seed*.5+arm*7+j,.09,.06,{parent:'arch',parentPoint:root});branchPaths.push(binfo);out.stats.newBranches++;out.stats.sockets.push({type:'branch',parent:'arch',error:len(sub(ps2[0],root))});
  }
 }
 // Source-derived vine grammar, newly attached exactly to a wood ring vertex.
 const count=options.compact?76:82;for(let v=0;v<count;v++){
  const parent=branchPaths[Math.floor(r()*branchPaths.length)];if(!parent)throw Error('missing branch for vine');const j=Math.max(1,Math.min(parent.points.length-2,Math.floor((.20+.68*r())*parent.points.length))),sector=Math.floor(r()*parent.ring),ix=parent.base+j*parent.ring+sector,anchor=out.wood.positions.slice(ix*3,ix*3+3);
  const length=(.75+4.4*r())*scale;if(anchor[1]<length+.28){out.stats.rejectedVines++;continue}const bx=(r()-.5)*.55,bz=(r()-.5)*.55,phase=r()*TAU,n=10,ps=[];
  for(let k=0;k<n;k++){const t=k/(n-1);ps.push([anchor[0]+bx*t+.13*Math.sin(t*PI*1.8+phase)*t,anchor[1]-length*t,anchor[2]+bz*t+.13*Math.cos(t*PI*1.6+phase)*t]);}ps[0]=anchor;
  const rr=ps.map((_,k)=>Math.max(.003,(.022+.026*r())*(1-.81*k/(n-1))));
  // Exclude accidental penetrations of non-parent solid wood and already accepted vines.
  let collision=false;
  outer:for(let k=2;k<n;k++){
   const q=ps[k];
   for(const wp of out.wood.paths){
    if(wp===parent&&k<4)continue;
    for(let h=0;h<wp.points.length-1;h++){
     const a=wp.points[h],b=wp.points[h+1],ab=sub(b,a),u=Math.max(0,Math.min(1,dot(sub(q,a),ab)/Math.max(1e-8,dot(ab,ab)))),d=len(sub(q,mix(a,b,u)));
     if(d<(wp.rs[h]*(1-u)+wp.rs[h+1]*u)+rr[k]+.018){collision=true;break outer}
    }
   }
   for(const vp of out.vines.paths)for(let h=Math.max(0,k-2);h<Math.min(vp.points.length,k+2);h++)if(len(sub(q,vp.points[h]))<rr[k]+vp.rs[h]+.05){collision=true;break outer}
  }
  if(collision){out.stats.rejectedVines++;continue}
  const info=tube(out.vines,ps,rr,options.compact?5:6,'vine',phase,.035,1,{parent:'woodVertex',woodVertex:ix,sourcePoint:anchor});out.stats.vines++;out.stats.sockets.push({type:'vine',parent:'woodVertex',vertex:ix,error:len(sub(info.points[0],anchor))});
 }
 // Catenary-like branch-to-branch drapes with two exact source-derived wood sockets.
 for(let j=0;j<10;j++){
  const parent=arch[j%2],a=2+Math.floor(r()*4),b=parent.points.length-3-Math.floor(r()*3),va=parent.base+a*parent.ring+Math.floor(r()*parent.ring),vb=parent.base+b*parent.ring+Math.floor(r()*parent.ring),p=out.wood.positions.slice(va*3,va*3+3),q=out.wood.positions.slice(vb*3,vb*3+3),sag=.7+1.1*r(),ps=[];
  for(let k=0;k<18;k++){const t=k/17,pt=mix(p,q,t);ps.push([pt[0],pt[1]-sag*Math.sin(PI*t),pt[2]+.09*Math.sin(PI*t*2+j)])}ps[0]=p;ps[17]=q;
  const rs=ps.map((_,k)=>.025*(1-.35*Math.sin(PI*k/17)));
  tube(out.vines,ps,rs,6,'vine',j*.3,.03,.7,{parent:'woodVertices',vertices:[va,vb],sag});out.stats.vines++;out.stats.sockets.push({type:'vine-bridge',parent:'woodVertices',vertices:[va,vb],error:Math.max(len(sub(ps[0],p)),len(sub(ps.at(-1),q))),sag});
 }
 // Curved, thin original leaf lenses, attached to exact woody vertices, wind response increases toward the tip.
 for(let j=0;j<58;j++){
  const parent=branchPaths[Math.floor(r()*branchPaths.length)],ring=Math.max(1,parent.points.length-2),at=1+Math.floor(r()*ring),sector=Math.floor(r()*parent.ring),ix=parent.base+at*parent.ring+sector,p=out.wood.positions.slice(ix*3,ix*3+3);
  const yawLeaf=TAU*r(),dir=[Math.cos(yawLeaf),.12+.55*r(),Math.sin(yawLeaf)],side=unit(cross(dir,[0,1,0]));const L=.19+.27*r(),W=.045+.1*r(),base=out.leaves.positions.length/3;
  const pts=[p,add(p,add(mul(dir,L*.25),mul(side,-W*.55))),add(p,add(mul(dir,L*.28),mul(side,W*.52))),add(p,add(mul(dir,L*.57),mul(side,-W))),add(p,add(mul(dir,L*.59),mul(side,W))),add(p,add(mul(dir,L),[0,.04,0]))];
  pts.forEach((v,k)=>{out.leaves.positions.push(...v);out.leaves.bark.push(k*.2,r(),r());out.leaves.flex.push(k===0?0:(k===5?.5:.24));out.leaves.ids.push(3)});
  for(const [a,b,c] of [[0,1,2],[1,3,2],[2,3,4],[3,5,4]])out.leaves.indices.push(base+a,base+b,base+c,base+c,base+b,base+a);
  out.stats.leaves++;out.stats.sockets.push({type:'leaf',parent:'woodVertex',vertex:ix,error:len(sub(pts[0],p))});
 }
 out.stats.windMax=Math.hypot(.09,.045);
 for(const kind of ['wood','vines','leaves']){
  const mesh=out[kind];mesh.positions=new Float32Array(mesh.positions);mesh.indices=(mesh.positions.length/3<=65535)?new Uint16Array(mesh.indices):new Uint32Array(mesh.indices);mesh.flex=new Float32Array(mesh.flex);mesh.bark=new Float32Array(mesh.bark);mesh.ids=new Uint8Array(mesh.ids);
  if(mesh.indices.some(ix=>ix>=mesh.positions.length/3))throw Error('index outside mesh');
 }
 return out;
}
function transformWind(x,y,z,flex,t,seed){const s=.09*flex*Math.sin(t*.76+seed*.17+y*.25),q=.045*flex*Math.cos(t*.62+seed*.11+y*.31);return [x+s,y,z+q]}
return {build,ground,transformWind,version:'SOL-05-source-derived-1'};
});
