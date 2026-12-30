import {buildKnight,THREE as T,kit,printsControl,finishControl} from '../clay-volume-r3/model-r3.mjs';
import {footPath,solveIK,attackBody,attackFoot,jumpState,jumpTiming} from './gait.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z),arr=x=>x.toArray(),D=V(0,-1,0),Y=V(0,1,0);
const original=buildKnight({detailScale:1});original.root.updateMatrixWorld(true);
const pieces=original.pieces,sourceRef=new Map(pieces.map(m=>[m.uuid,m]));
function copyPart(m,parent){const o=m.clone(false);o.userData={...m.userData,sourcePart:m.uuid,sourceName:m.name};o.castShadow=o.receiveShadow=true;parent.add(o);return o}
function direct(parentName,target,filter=()=>true){let n=0;for(let m of pieces)if(m.parent.name===parentName&&filter(m)){copyPart(m,target);n++}if(!n)throw Error('missing source group '+parentName);return n}
function group(parent,name){let g=new T.Group();g.name=name;if(parent)parent.add(g);return g}
function boundsMinY(g){g.updateMatrixWorld(true);let min=Infinity;let v=new T.Vector3();g.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);min=Math.min(min,v.y)}});return min}
const defs={
 4:{rows:[.55,-.66],width:[.46,.44],feet:[1.05,1.04],scales:[1.09,1.04],height:.98,phase:[[0,.5],[.75,.25]],duty:.76},
 6:{rows:[.80,0,-.80],width:[.46,.50,.43],feet:[1.08,1.18,1.08],scales:[1.10,.97,1.06],height:1.03,phase:[[0,.5],[.5,0],[0,.5]],duty:.65}
};
function createCreature(count,big=false){
 const p=defs[count],root=group(null,'Clay-'+count+(big?'-head':'')),rig=group(root,'rig'),body=group(rig,'thorax'),neck=group(body,'helmet');
 const long=count===4?1.12:1.49;
 let thorax=group(body,'source cuirass horizontal');thorax.rotation.x=-Math.PI/2;thorax.position.set(0,0,.58*long);thorax.scale.set(1.06,long,.91);
 direct('torso',thorax,m=>!(/neck wrap|scarf roll/.test(m.name)));
 let abdomen=group(body,'source waist and tassets');abdomen.rotation.x=-Math.PI/2;abdomen.position.set(0,-.025,count===4?-.69:-.93);abdomen.scale.set(.88,1.0,.91);direct('pelvis',abdomen);
 let dorsal=group(body,'source shield dorsal carapace');dorsal.rotation.set(-Math.PI/2,.0,.04);dorsal.scale.set(count===4?.90:1.02,count===4?.94:1.13,.94);dorsal.position.set(0,.36,(count===4?-.35:-.46)-.57*dorsal.scale.y);direct('shield prop',dorsal);
 neck.position.set(0,.41,count===4?.89:1.16);let collar=group(neck,'original scarf collar');collar.position.y=-.79;collar.scale.set(.72,.72,.72);direct('torso',collar,m=>/neck wrap|scarf roll/.test(m.name));
 // Raised articulated source neck: the original layered clay scarf builds the lower connector.
 const bridge=group(body,'source scarf cervical connector');bridge.position.set(0,-.45,count===4?.76:1.03);bridge.scale.set(.65,.68,.65);bridge.rotation.x=-.12;direct('torso',bridge,m=>/neck wrap|scarf roll/.test(m.name));
 let helm=group(neck,'source sculpted head');helm.scale.copy(original.rig.helmetPivot.scale).multiplyScalar(big?1.42:1.04);helm.position.set(0,.02,.10+(big?.08:0));direct('helmetPivot',helm);
 const legs=[];
 for(let row=0;row<p.rows.length;row++)for(let s=0;s<2;s++){
  let side=s?1:-1,tag=side<0?'R':'L',scale=p.scales[row],arm=row===0;
  let upper=group(rig,'hip-'+row+'-'+tag),lower=group(rig,'knee-'+row+'-'+tag),foot=group(rig,'foot-'+row+'-'+tag);
  let l1=(arm?.58:.65)*scale,l2=(arm?.56:.62)*scale;
  upper.scale.setScalar(scale);lower.scale.setScalar(scale);foot.scale.setScalar(scale);
  direct((arm?'upper':'hip')+tag,upper);direct((arm?'elbow':'knee')+tag,lower);direct((arm?'wrist':'ankle')+tag,foot);
  const fingers=[];
  if(arm)for(let i=0;i<4;i++){let r=original.rig['finger'+tag+i],f=group(foot,'claw-'+tag+i);f.position.copy(r.position);f.quaternion.copy(r.quaternion);direct('finger'+tag+i,f);fingers.push({f,base:f.rotation.x})}
  const restFoot=new T.Quaternion().setFromAxisAngle(V(1,0,0),arm?-Math.PI/2:0);
  foot.quaternion.copy(restFoot);foot.updateMatrixWorld(true);
  let ground=-boundsMinY(foot);if(!(ground>.04&&ground<.45))throw Error('bad foot ground '+ground);
  legs.push({row,s,side,tag,arm,scale,l1,l2,upper,lower,foot,ground,restFoot,fingers});
 }
 // Real independent articulated source pieces rendered via per-source-mesh instancing.
 let instanceRoot=group(root,'instanced-source-pieces'),buckets=new Map();
 rig.traverse(m=>{if(m.isMesh){let id=m.userData.sourcePart;if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(m)}});
 const instances=[];
 for(let [id,list] of buckets){const src=sourceRef.get(id);let im=new T.InstancedMesh(src.geometry,src.material,list.length);im.name=src.name;im.castShadow=im.receiveShadow=true;im.frustumCulled=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);instanceRoot.add(im);instances.push({im,list});}
 rig.visible=false;root.scale.setScalar(.38);
 let inv=new T.Matrix4(),mat=new T.Matrix4();
 function sync(){root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();
 for(let o of instances){for(let i=0;i<o.list.length;i++){mat.multiplyMatrices(inv,o.list[i].matrixWorld);o.im.setMatrixAt(i,mat)}o.im.instanceMatrix.needsUpdate=true}}
 function pose(t,action){
  const idle=action==='idle',run=action==='run',atk=action==='attack',jump=action==='jump',duration=jump?jumpTiming.duration:atk?1.30:run?.76:1.45,q=idle?0:t/duration,duty=run?.58:p.duty,stride=idle||atk?0:run?.55:.37;
  const h=atk?attackBody(q,{height:p.height*.44}):null,j=jump?jumpState(q):null;
  body.position.set(0,j?p.height+j.rise-j.compress:h?h.y/.44:p.height+(idle?.012:.027)*Math.sin(q*Math.PI*4),h?h.z*1.75:0);body.rotation.set(j?(j.flight?-.055*Math.cos(j.u*Math.PI):.035*j.compress/.20):h?h.pitch*.76:0,0,j?0:h?h.weight*.70:idle?0:.024*Math.sin(q*Math.PI*2));
  neck.rotation.set(j?(j.flight?.06*Math.cos(j.u*Math.PI):.09*j.compress/.20):atk?h.headPitch:.055*Math.sin(q*Math.PI*2+.4),j?0:.035*Math.sin(q*Math.PI*2),0);
  const states=[];
  for(let L of legs){
   const row=L.row,s=L.s,side=L.side,phase=run&&count===4?((row+s)%2)*.5:p.phase[row][s];
   let path=j?{z:j.flight?j.tuck*(row===0?.088:row===p.rows.length-1?-.085:(side*.035)):0,y:j.rise+(j.flight?j.tuck*(row===0?.105:row===p.rows.length-1?.17:.14):0),stance:!j.flight}:idle?{z:0,y:0,stance:true}:atk?attackFoot(q,row,s,count):footPath(q,phase,duty,stride,run?.15:.10);
   if(atk)path={...path,y:path.y*1.85,z:path.z*1.60,x:path.x*1.5};
   let hip=V(side*p.width[row],-.055,p.rows[row]).applyEuler(body.rotation).add(body.position);
   let ankle=V(side*(p.feet[row]+(path.x||0)),L.ground+path.y,p.rows[row]+path.z+(row===0?.08:row===p.rows.length-1?-.08:0));
   const pole=[side,.28,row===0?.5:row===p.rows.length-1?-.47:0],knee=V(...solveIK(arr(hip),arr(ankle),L.l1,L.l2,pole));
   L.upper.position.copy(hip);L.upper.quaternion.setFromUnitVectors(D,knee.clone().sub(hip).normalize());L.lower.position.copy(knee);L.lower.quaternion.setFromUnitVectors(D,ankle.clone().sub(knee).normalize());
   L.foot.position.copy(ankle);L.foot.quaternion.setFromAxisAngle(Y,side*(row===0?.17:.12)).multiply(L.restFoot);
   const flex=j?j.tuck*.37:path.y>0?Math.min(1,path.y/(atk?.21:.10))*(atk?.36:.25):0;
   for(let i=0;i<L.fingers.length;i++)L.fingers[i].f.rotation.x=L.fingers[i].base+flex*(.75+.075*i);
   states.push({row,side,arm:L.arm,hip:arr(hip),knee:arr(knee),ankle:arr(ankle),l1:L.l1,l2:L.l2,stance:path.stance,ground:L.ground,rootZ:j?j.rootZ:q*stride,phase:j?j.phase:null,flight:j?j.flight:false,flex});
  }
  sync();return states
 }
 function auditFeet(){return legs.map(L=>({row:L.row,side:L.side,minY:boundsMinY(L.foot),floorOffset:L.ground,arm:L.arm}))}
 return {root,rig,body,neck,legs,pose,auditFeet,instances,sourcePieces:[...buckets.keys()].length,visibleInstances:[...buckets.values()].reduce((s,a)=>s+a.length,0),renderTriangles:instances.reduce((s,x)=>s+x.im.geometry.index.count/3*x.list.length,0),sourceTriangles:original.triangles,sourceCount:pieces.length};
}
export {createCreature,original,T,kit,printsControl,finishControl,defs};
