/* Original optically enclosed lift shaft; source material pointers, no new textures.
   All decorative solids remain outside the controller's swept walking envelope. */
(function(g){
'use strict';
function addShaft(T,e,base,mat,{enabled=true,lights=true}={}){
 if(T.REVISION!=='160'||e.type!=='lift'||!base?.group||!mat?.factory||!mat?.applyBoxUV)throw Error('invalid shaft source');
 const half=e.width/2,L=e.landing,U=L+e.run,A=L-.60,B=U+.60,F=-1.18,C=e.rise+3.82,X=half+1.34;
 const root=new T.Group();root.name='Source PBR shaft enclosure';
 const roles={stone:mat.factory('wall',{type:'hub'}),plaster:mat.factory('wall',{type:'lift'}),trim:mat.factory('trim',{type:'lift'}),paint:mat.factory('gate',{type:'lift'})};
 const batches=new Map(),parts=[],owned=[],lamps=[];
 let seed=2166136261;
 for(const c of e.id){seed^=c.charCodeAt(0);seed=Math.imul(seed,16777619)}
 function rnd(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
 function box(role,x,y,z,w,h,d,label){
  if(![x,y,z,w,h,d].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('bad shaft dimensions');
  const q=new T.BoxGeometry(w,h,d);mat.applyBoxUV(q,w,h,d);q.translate(x,y,z);q.computeBoundingBox();
  parts.push({role,label,box:q.boundingBox.clone()});if(!batches.has(role))batches.set(role,[]);batches.get(role).push(q)
 }
 const block=(role,x0,x1,y0,y1,z0,z1,label)=>box(role,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,label);
 // Continuous backing means irregular stone courses cannot create an exterior sky leak.
 for(const side of [-1,1]){
  const mn=side<0?-X-.25:X,mx=side<0?-X:X+.25;
  block('plaster',mn,mx,F,C,A-.15,B+.15,'continuous side backing');
  // Metric, staggered, variable stone courses, thin attached facing outside guide rail sweep.
  let y=F+.06;
  while(y<C-.09){let h=Math.min(.42+rnd()*.31,C-.06-y);if(h<.08)break;
   let z=A+.035;while(z<B-.055){let w=Math.min(.48+rnd()*.56,B-.025-z);if(w<.07)break;
    let depth=.045+rnd()*.035,zz=z+w/2;
    box('stone',side*(X-depth/2),y+h/2,zz,depth,h-.025,w-.025,'staggered side stone course');z+=w;
   }y+=h;
  }
  // Two recessed fixture housings, exterior of the child and counterweight swept volumes.
  for(const level of [0,e.rise]){
   let y=level+2.22,z=(L+U)/2;
   box('paint',side*(X-.055),y,z,.11,.27,.53,'wall fixture backplate');
   box('trim',side*(X-.12),y+.13,z,.24,.12,.58,'attached lamp hood');
  }
 }
 // End bulkheads only below or above actual landing door openings; no panel in either open doorway.
 for(const end of [0,1]){
  const z=end?B:A,level=end?e.rise:0,sg=end?-1:1;
  for(const [lo,hi] of [[F,level-.24],[level+2.81,C]]){
   if(hi-lo<.08)continue;
   box('plaster',0,(lo+hi)/2,z,2*X,hi-lo,.25,'continuous end bulkhead');
   let y=lo+.03;while(y<hi-.06){let h=Math.min(.40+rnd()*.28,hi-.025-y);if(h<.07)break;
    let x=-X+.035;while(x<X-.05){let w=Math.min(.52+rnd()*.72,X-.025-x);if(w<.07)break;
     let d=.04+rnd()*.035;box('stone',x+w/2,y+h/2,z+sg*(.125+d/2),w-.024,h-.022,d,'weathered bulkhead course');x+=w;
    }y+=h;
   }
  }
  // High band above existing sleeve roof; opening remains full original lateral width.
  box('trim',0,level+2.92,z+sg*.15,2*X,.16,.13,'door lintel band');
 }
 block('plaster',-X,X,C,C+.22,A-.15,B+.15,'roof closure');
 for(const z of [L+.32,U-.32])box('trim',0,C-.12,z,2*X,.22,.18,'roof crossbeam');
 // Warm lower/neutral upper local fill. No shadow pass or moving/duplicated lights.
 if(lights){for(const [level,color,power,side] of [[0,0xffbd86,11,-1],[e.rise,0xc3d8ed,13,1]]){
  const lamp=new T.PointLight(color,power,5.4,2);lamp.position.set(side*(X-.25),level+2.11,(L+U)/2);lamp.castShadow=false;root.add(lamp);lamps.push(lamp)
 }}
 let stats={parts:parts.length,draws:0,triangles:0,bytes:0,lights:lamps.length,materialRoles:Object.keys(roles),textureAdditions:0};
 for(const [role,list] of batches){
  let nv=0,ni=0;for(const q of list){nv+=q.attributes.position.count;ni+=q.index.count}
  const p=new Float32Array(nv*3),n=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=nv<65536?new Uint16Array(ni):new Uint32Array(ni);let vi=0,ii=0;
  for(const q of list){p.set(q.attributes.position.array,vi*3);n.set(q.attributes.normal.array,vi*3);uv.set(q.attributes.uv.array,vi*2);for(const i of q.index.array)idx[ii++]=vi+i;vi+=q.attributes.position.count;q.dispose()}
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(p,3));geom.setAttribute('normal',new T.BufferAttribute(n,3));geom.setAttribute('uv',new T.BufferAttribute(uv,2));geom.setIndex(new T.BufferAttribute(idx,1));geom.computeBoundingBox();geom.computeBoundingSphere();owned.push(geom);
  const mesh=new T.Mesh(geom,roles[role]);mesh.name='source shaft '+role;mesh.receiveShadow=true;root.add(mesh);stats.draws++;stats.triangles+=ni/3;stats.bytes+=p.byteLength+n.byteLength+uv.byteLength+idx.byteLength
 }
 let active=!!enabled;root.visible=active;base.group.add(root);
 return {shaft:true,root,parts,stats,roles,lamps,enabled:()=>active,setEnabled(v){active=!!v;root.visible=active},dispose(){root.removeFromParent();for(const q of owned)q.dispose()}};
}
const api={addShaft};if(typeof module!=='undefined')module.exports=api;else g.META_LIFT_SHAFT_R1=api;
})(typeof globalThis!=='undefined'?globalThis:this);
