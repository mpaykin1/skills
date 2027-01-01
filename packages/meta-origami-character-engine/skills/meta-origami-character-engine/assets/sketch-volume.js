import * as THREE from 'three';
import { metaWearGeometry,metaWearMaterial } from './paper-wear.js';
const clamp=THREE.MathUtils.clamp;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function node(parent,name,x,y,z){const g=new THREE.Bone();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
const distSeg=(x,y,a,b)=>{let dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/Math.max(.00001,dx*dx+dy*dy),0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)};
function distance(mask,W,H,inside){const d=new Float32Array(W*H);for(let i=0;i<d.length;i++)d[i]=(mask[i]===inside?1e5:0);let pass=(x,y,k)=>{let i=y*W+x;for(let [dx,dy,v] of [[k,0,1],[0,k,1],[k,k,1.414],[-k,k,1.414]]){let xx=x+dx,yy=y+dy;if(xx>=0&&xx<W&&yy>=0&&yy<H)d[i]=Math.min(d[i],d[yy*W+xx]+v)}};for(let y=0;y<H;y++)for(let x=0;x<W;x++)pass(x,y,-1);for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--)pass(x,y,1);return d}
function runsAt(mask,W,H,y){const runs=[];let start=-1;for(let x=0;x<=W;x++){let b=x<W&&mask[y*W+x];if(b&&start<0)start=x;if(!b&&start>=0){if(x-start>=2)runs.push([start,x-1]);start=-1}}return runs}
export function makeSketchVolume(root,profile,material){
 const {mask,width:W,height:H}=profile.volume;const h=2.48,scale=h/(H-4),cx=(W-1)/2,px=x=>(x-cx)*scale,py=y=>(H-3-y)*scale+.033;
 const at=(f)=>runsAt(mask,W,H,clamp(Math.round((H-4)*f+2),1,H-2));const span=f=>{let r=at(f);return r.length?[px(r[0][0]),px(r.at(-1)[1])]:[-.13,.13]};const mid=f=>{let r=span(f);return (r[0]+r[1])*.5};
 // Actual support clusters: sample the lower silhouette and find distinct floor-contact regions.
 let feet=[];for(let f=.96;f>=.74;f-=.035){let r=at(f);if(r.length>feet.length)feet=r;if(feet.length>=4)break}
 if(!feet.length)feet=[[W*.26,W*.42],[W*.58,W*.74]];
 if(feet.length===1){const [a,b]=feet[0];feet=[[a,a+(b-a)*.42],[a+(b-a)*.58,b]]}
 feet=feet.slice(0,4);if(feet.length===3)feet=[feet[0],feet[2]];
 const pelvisY=h*.43,body=node(root,'sketch pelvis',mid(.57),pelvisY,0),head=node(body,'sketch neck',mid(.21)-body.position.x,h*.77-pelvisY,0);
 const a={root,body,bodyRest:body.position.clone(),head,type:3,legs:[],arms:[],tail:[],wings:[],cape:null,sketchVolume:true};
 const bones=[],segments=[];function reg(b,start,end,bias=1){let id=bones.length;bones.push(b);segments.push({id,a:start,b:end,bias});return id}
 const vec=(x,y)=>V(x,y,0);
 const chestY=h*.71,headTop=h*.99;
 reg(body,vec(body.position.x,pelvisY),vec(mid(.32),chestY),.82);
 reg(head,vec(mid(.21),h*.77),vec(mid(.08),headTop),.72);
 // Individual paper limb skeletons, independent of the old character families.
 for(let j=0;j<feet.length;j++){
   let fr=feet[j],fx=px((fr[0]+fr[1])*.5),ankleY=.092,hipY=pelvisY-.03;
   let hip=node(root,'sketch hip '+j,fx,hipY,0),L1=(hipY-ankleY)*.51,L2=hipY-ankleY-L1,lo=node(hip,'sketch knee '+j,0,-L1,0),foot=node(lo,'sketch ankle '+j,0,-L2,0);
   reg(hip,vec(fx,hipY),vec(fx,hipY-L1));reg(lo,vec(fx,hipY-L1),vec(fx,ankleY));reg(foot,vec(fx,ankleY),vec(fx,.015),.80);
   a.legs.push({hip,lo,foot,L1,L2,kneeSign:1,sole:.09,restHip:hip.position.clone()});
 }
 let shoulderSpan=span(.31),torsoSpan=span(.48),center=mid(.40);const shoulderY=h*.69;
 // Detect the outer limbs using actual silhouette extents; no sword/head from a stock model.
 for(let s of [-1,1]){
  let inner=clamp(Math.abs((s<0?torsoSpan[0]:torsoSpan[1])-center)*.45,.18,.38);
  let sx=center+s*inner;let extreme=-Infinity,handX=sx+s*.24,handY=h*.35;
  for(let y=Math.round(H*.27);y<H*.69;y++){let row=runsAt(mask,W,H,y);if(!row.length)continue;let x=px(s<0?row[0][0]:row.at(-1)[1]);let score=s*x+.16*(y/H);if(score>extreme){extreme=score;handX=x-s*.035;handY=py(y)}}
  // If the outline has no arm-like extension, keep the shell on the torso.
  if(Math.abs(handX-center)<inner+.10)continue;
  handY=Math.min(shoulderY-.12,handY);let len=clamp(Math.hypot(handX-sx,handY-shoulderY),.31,.90),angle=Math.atan2(handX-sx,shoulderY-handY);
  let upper=node(body,'sketch upper arm '+s,sx-body.position.x,shoulderY-pelvisY,0);upper.rotation.z=angle;
  let lower=node(upper,'sketch elbow '+s,0,-len*.51,0),wrist=node(lower,'sketch wrist '+s,0,-len*.49,0);
  let elbow=vec(sx+Math.sin(angle)*len*.51,shoulderY-Math.cos(angle)*len*.51),hand=vec(sx+Math.sin(angle)*len,shoulderY-Math.cos(angle)*len);
  reg(upper,vec(sx,shoulderY),elbow);reg(lower,elbow,hand);reg(wrist,hand,vec(hand.x+s*.045,hand.y-.045),.92);a.arms.push({upper,lower,wrist,s,restZ:angle});
 }
 root.updateMatrixWorld(true);
 // Signed-distance field gives the actual outline a varying front/back depth.
 const inD=distance(mask,W,H,1),outD=distance(mask,W,H,0);let field=(x,y)=>{let ix=clamp(Math.round(x),0,W-1),iy=clamp(Math.round(y),0,H-1),i=iy*W+ix;return mask[i]?inD[i]-.5:.5-outD[i]};
 const frontWidths=Array.from({length:H},(_,y)=>{let rr=runsAt(mask,W,H,y);return rr.length?(rr.at(-1)[1]-rr[0][0]+1)*scale:0});
 const side=profile.sideVolume,sideSpans=side?Array.from({length:H},(_,y)=>{let sy=clamp(Math.round(y/(H-1)*(side.height-1)),0,side.height-1),r=runsAt(side.mask,side.width,side.height,sy);if(!r.length)return null;let ss=h/(side.height-4),c=(side.width-1)*.5;return [(r[0][0]-c)*ss,(r.at(-1)[1]-c)*ss]}):null;
 const vertex=(x,y,sign)=>{let d=Math.max(0,field(x,y))*scale,t=.012+Math.min(.34,Math.pow(d,.79)*.81);let crease=(Math.sin(x*.21+y*.15)+Math.cos(x*.17-y*.18))*.010*Math.min(1,d/.09);let z=sign*(t+crease);
 let iy=clamp(Math.round(y),0,H-1),rr=sideSpans?.[iy];
 if(rr){let center=(rr[0]+rr[1])/2,half=(rr[1]-rr[0])/2,shape=clamp(Math.sqrt(d/Math.max(.04,frontWidths[iy]*.35)),.02,1);z=center+sign*Math.min(.64,half)*shape+sign*.009}
 return [px(x),Math.max(.013,py(y)),z]};
 let pos=[],uv=[],col=[],si=[],sw=[],triCount=0;
 function influence(x,y){let ds=segments.map(q=>({id:q.id,d:distSeg(x,y,q.a,q.b)*q.bias})).sort((a,b)=>a.d-b.d);let d0=ds[0].d,d1=ds[1]?.d??1;let b=clamp((.072-(d1-d0))/.144,0,.5);return [[ds[0].id,ds[1]?.id??0,0,0],[1-b,b,0,0]]}
 function tri(A,B,C){if(++triCount>38000)return;let tint=.95+((Math.sin((A[0]+B[1])*223.7)*43758.54)%1)*.024;for(let p of [A,B,C]){pos.push(...p);uv.push(p[0]*.90+.53,p[1]*.90+.06);col.push(tint,tint,tint);let [i,w]=influence(p[0],p[1]);si.push(...i);sw.push(...w)}}
 // Clip each coarse grid triangle against the silhouette, connect front/back on every true cut edge.
 const stride=Math.max(2,Math.floor(Math.max(W,H)/37));const gridX=[],gridY=[];for(let x=0;x<W-1;x+=stride)gridX.push(x);gridX.push(W-1);for(let y=0;y<H-1;y+=stride)gridY.push(y);gridY.push(H-1);
 function cut(A,B){let fa=field(...A),fb=field(...B),u=fa/(fa-fb);return [A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u]}
 function clipped(points){let p=[],edges=[];for(let i=0;i<3;i++){let A=points[i],B=points[(i+1)%3],ain=field(...A)>0,bin=field(...B)>0;if(ain)p.push(A);if(ain!==bin){let c=cut(A,B);p.push(c);edges.push(c)}}if(p.length<3)return;for(let i=1;i<p.length-1;i++){tri(vertex(...p[0],1),vertex(...p[i+1],1),vertex(...p[i],1));tri(vertex(...p[0],-1),vertex(...p[i],-1),vertex(...p[i+1],-1))}if(edges.length===2){let [a,b]=edges;let A=vertex(...a,1),B=vertex(...b,1),C=vertex(...a,-1),D=vertex(...b,-1);tri(A,C,D);tri(A,D,B)}}
 for(let j=0;j<gridY.length-1;j++)for(let i=0;i<gridX.length-1;i++){let a=[gridX[i],gridY[j]],b=[gridX[i+1],gridY[j]],c=[gridX[i+1],gridY[j+1]],d=[gridX[i],gridY[j+1]];if((i+j)%2){clipped([a,b,d]);clipped([b,c,d])}else{clipped([a,b,c]);clipped([a,c,d])}}
 if(pos.length<90)throw Error('Контур слишком тонкий для объёмной модели.');
 let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geo.computeVertexNormals();
 metaWearGeometry(geo);let mesh=new THREE.SkinnedMesh(geo,metaWearMaterial(material));mesh.name='Original folded sketch shell';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));mesh.normalizeSkinWeights();a.sketchMesh=mesh;return a;
}
