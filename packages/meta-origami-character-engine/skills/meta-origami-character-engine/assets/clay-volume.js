import * as THREE from 'three';
const clamp=THREE.MathUtils.clamp,TAU=Math.PI*2;
function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function clayStock(ctx,bump,size,r){
 const im=ctx.createImageData(size,size),h=bump.createImageData(size,size);
 const prints=Array.from({length:9},()=>({x:r()*size,y:r()*size,a:r()*TAU,rx:55+r()*107,ry:90+r()*105,phase:r()*8,depth:.35+r()*.65}));
 const dents=Array.from({length:26},()=>({x:r()*size,y:r()*size,r:25+r()*105,z:(r()-.58)*24}));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let i=(y*size+x)*4,rough=Math.sin(x*.041+Math.cos(y*.026)*2)*3.8+Math.sin(y*.034+Math.sin(x*.019))*3.1,v=128+rough+(r()-.5)*3;
  let ridges=0;
  for(const p of prints){let X=x-p.x,Y=y-p.y;if(Math.abs(X)>p.ry*1.35||Math.abs(Y)>p.ry*1.35)continue;let u=(X*Math.cos(p.a)+Y*Math.sin(p.a))/p.rx,w=(-X*Math.sin(p.a)+Y*Math.cos(p.a))/p.ry,rr=Math.hypot(u+.14*w*w,w);if(rr>=1)continue;let ang=Math.atan2(w,u),pressure=Math.pow(1-rr*rr,.72)*p.depth*(.62+.38*Math.sin(ang*3+p.phase)**2);let ripple=Math.sin(rr*TAU*(11.0+p.depth*3.0)+ang*.62+.77*Math.sin(ang*2+rr*7)+.31*Math.sin(ang*7+p.phase));let groove=Math.pow(Math.max(0,ripple),2.3);let breakup=.58+.42*Math.sin(w*17+u*9+p.phase)**2;ridges+=pressure*(groove*25*breakup-4+8*(1-rr));}
  for(const d of dents){let q=((x-d.x)**2+(y-d.y)**2)/d.r**2;if(q<1)v+=d.z*(1-q)**2;}
  v-=ridges;let tint=rough*.65+(v-128)*.25-ridges*.13;
  im.data[i]=clamp(174+tint,0,255);im.data[i+1]=clamp(150+tint,0,255);im.data[i+2]=clamp(129+tint,0,255);im.data[i+3]=255;
  h.data[i]=h.data[i+1]=h.data[i+2]=clamp(v,0,255);h.data[i+3]=255;
 }ctx.putImageData(im,0,0);bump.putImageData(h,0,0)
}
// Smooth shared topology, retain thin boundary silhouettes and joint attachment coordinates.
// Three.js BufferGeometry: indexed subdivision and actual irregular volume, not screen displacement.
function clayGeometry(g){
 const p=g.getAttribute('position');if(!p||p.count<3||g.index)return g;
 const uv=g.getAttribute('uv'),v=[],u=[],ids=[],map=new Map;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=[x,y,z].map(a=>Math.round(a*100000)).join(':');let id=map.get(key);if(id===undefined){id=v.length;map.set(key,id);v.push(new THREE.Vector3(x,y,z));u.push(new THREE.Vector2(uv?.getX(i)??x,uv?.getY(i)??y))}ids.push(id)}
 let tri=ids,points=v,tex=u;
 for(let pass=0;pass<(p.count<350?2:1);pass++){
  const edges=new Map,nt=[];
  function mid(a,b){const k=a<b?a+':'+b:b+':'+a;if(edges.has(k))return edges.get(k);const n=points.length;points.push(points[a].clone().add(points[b]).multiplyScalar(.5));tex.push(tex[a].clone().add(tex[b]).multiplyScalar(.5));edges.set(k,n);return n}
  for(let i=0;i<tri.length;i+=3){const a=tri[i],b=tri[i+1],c=tri[i+2],d=mid(a,b),e=mid(b,c),f=mid(c,a);nt.push(a,d,f,d,b,e,f,e,c,d,e,f)}tri=nt;
 }
 const neighbors=points.map(()=>new Set),edgeCount=new Map;
 for(let i=0;i<tri.length;i+=3)for(let j=0;j<3;j++){const a=tri[i+j],b=tri[i+(j+1)%3];neighbors[a].add(b);neighbors[b].add(a);const k=a<b?a+':'+b:b+':'+a;edgeCount.set(k,(edgeCount.get(k)||0)+1)}
 const border=new Set;for(const [k,n] of edgeCount)if(n===1)k.split(':').forEach(x=>border.add(+x));
 for(let iter=0;iter<2;iter++){let next=points.map((p,i)=>{const ns=neighbors[i];if(!ns.size)return p.clone();let m=new THREE.Vector3;for(const j of ns)m.add(points[j]);m.divideScalar(ns.size);return p.clone().lerp(m,border.has(i)?.12:.38)});points=next}
 const box=new THREE.Box3().setFromPoints(points),sz=box.getSize(new THREE.Vector3),amp=clamp(Math.max(sz.x,sz.y,sz.z)*.034,.004,.037);
 let geo=new THREE.BufferGeometry();geo.setIndex(tri);geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(p=>p.toArray()),3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(tex.flatMap(p=>p.toArray()),2));geo.computeVertexNormals();let pos=geo.attributes.position,n=geo.attributes.normal;
 for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),q=amp*(.62*Math.sin(14*x+Math.sin(17*y)*1.7+21*z)+.29*Math.sin(31*z+19*y+7*x)+.12*Math.sin(67*x-41*y+51*z));pos.setXYZ(i,x+q*n.getX(i),y+q*n.getY(i),z+q*n.getZ(i))}
 geo.computeVertexNormals();return geo;
}
// Preserve the rig and skinning of sketch-derived bodies. Shared positions receive
// the same small sculpting displacement so triangle seams cannot split.
function sculptSkinned(g){const p=g.attributes.position,n=g.attributes.normal;if(!p||!n)return;const groups=new Map();
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(':');
 for(let i=0;i<p.count;i++){const k=key(i);let q=groups.get(k);if(!q){q={ids:[],n:new THREE.Vector3(),p:new THREE.Vector3().fromBufferAttribute(p,i)};groups.set(k,q)}q.ids.push(i);q.n.add(new THREE.Vector3().fromBufferAttribute(n,i))}
 g.computeBoundingBox();const box=g.boundingBox,sz=box.getSize(new THREE.Vector3),amp=clamp(Math.max(sz.x,sz.y,sz.z)*.007,.003,.015);
 for(const q of groups.values()){let {x,y,z}=q.p,fade=clamp((y-box.min.y)/.09,0,1),d=amp*fade*(.63*Math.sin(14*x+Math.sin(17*y)*1.7+21*z)+.27*Math.sin(31*z+19*y+7*x)+.10*Math.sin(67*x-41*y+51*z));q.p.addScaledVector(q.n.normalize(),d);for(const i of q.ids)p.setXYZ(i,q.p.x,q.p.y,q.p.z)}
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
}
export function applyClay(actor,material){
 const remove=[];actor.root.traverse(o=>{if(o.isLineSegments){remove.push(o);return}if(!o.isMesh||/eye|visor slit/.test(o.name))return;
  o.material=material;if(!o.isSkinnedMesh){let next=clayGeometry(o.geometry);if(next!==o.geometry){o.geometry.dispose();o.geometry=next}}else sculptSkinned(o.geometry);
 });for(const o of remove){o.removeFromParent();o.geometry.dispose()}
}
