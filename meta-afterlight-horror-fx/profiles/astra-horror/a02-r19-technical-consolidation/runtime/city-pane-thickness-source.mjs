// C13: real 6mm closed pane in one exact original NONLIT arched city window.
// Actual old opening cap triangles define the visible contour. No new material or light.
export function installCityPaneThickness(T,root,{enabled=true}={}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),P=(x,y)=>[x,y],EPS=1e-9,depth=.006;
 const building=root.getObjectByName('terraced city house 199'),upper=building?.getObjectByName('waterfront palace upper volume'),facade=upper?.children.find(q=>q.name==='actual segmented wall 0');
 const pane=facade?.children.find(o=>{if(!o.isMesh||o.name!=='actual recessed arched pane'||o.material?.name!=='weathered cool opaque glass'||o.geometry.type!=='ShapeGeometry')return false;o.geometry.computeBoundingBox();return Math.abs(o.geometry.boundingBox.min.x-1.793493628501892)<1e-6});
 if(!pane||pane.material.transparent||pane.material.isMeshBasicMaterial)throw Error('C13 exact non-lit pane absent');
 const src=pane.geometry,attrs=src.attributes,ix=src.index?.array,N=attrs.position.count;
 if(N!==21||!ix||ix.length!==57||Object.keys(attrs).sort().join(',')!=='normal,position,uv')throw Error('C13 old planar source topology changed');
 root.updateMatrixWorld(true);const inv=pane.matrixWorld.clone().invert();
 const get=(g,i)=>V().fromBufferAttribute(g.attributes.position,i),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const area=q=>q.reduce((n,p,j)=>{let b=q[(j+1)%q.length];return n+p[0]*b[1]-p[1]*b[0]},0)/2;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function clean(p){let q=[];for(let x of p)if(!q.length||dist(x,q.at(-1))>1e-10)q.push(x);if(q.length>1&&dist(q[0],q.at(-1))<1e-10)q.pop();return q.length>=3&&Math.abs(area(q))>1e-13?q:[];}
 function ccw(p){return area(p)>=0?p:p.slice().reverse();}
 function clip(poly,a,b,positive){let out=[];for(let i=0;i<poly.length;i++){let u=poly[i],v=poly[(i+1)%poly.length],s=cross(a,b,u)*(positive?1:-1),t=cross(a,b,v)*(positive?1:-1);if(s>=-EPS)out.push(u);if((s>EPS&&t< -EPS)||(s< -EPS&&t>EPS)){let f=s/(s-t);out.push(P(u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f));}}return clean(out);}
 function intersect(p,q){for(let j=0;j<q.length&&p.length;j++)p=clip(p,q[j],q[(j+1)%q.length],true);return p;}
 function subtract(p,q){let h=intersect(p,q);if(!h.length||Math.abs(area(h))<1e-12)return[p];let out=[],inside=p;for(let j=0;j<q.length&&inside.length;j++){let a=q[j],b=q[(j+1)%q.length],r=clip(inside,a,b,false);if(r.length)out.push(ccw(r));inside=clip(inside,a,b,true);}return out;}
 // Exact oriented boundary of the original pane triangles, not an ideal re-created semicircle.
 const edges=new Map();for(let j=0;j<ix.length;j+=3){let f=Array.from(ix.slice(j,j+3));let z=f.map(i=>get(src,i));if(Math.abs(z[0].z)+Math.abs(z[1].z)+Math.abs(z[2].z)>1e-8)throw Error('source pane no longer a plane');if(cross(...z.map(x=>P(x.x,x.y)))<=0)throw Error('source pane front winding changed');for(let k=0;k<3;k++){let a=f[k],b=f[(k+1)%3],key=Math.min(a,b)+','+Math.max(a,b),r=edges.get(key)||[];r.push([a,b]);edges.set(key,r);}}
 const ringEdges=[...edges.values()].filter(q=>q.length===1).map(q=>q[0]),ringMap=new Map(ringEdges),original=[];let i=ringEdges[0][0],first=i;
 do{let p=get(src,i);original.push(P(p.x,p.y));i=ringMap.get(i);if(i===undefined||original.length>ringEdges.length)throw Error('C13 source boundary open');}while(i!==first);
 if(original.length!==ringEdges.length||area(original)<=0)throw Error('source pane outline invalid');
 const oldArea=area(original),b=src.boundingBox,slab=new T.Box3(V(b.min.x,b.min.y,-depth),V(b.max.x,b.max.y,0)).applyMatrix4(pane.matrixWorld),obstacles=[],supports=[];
 function capBoundary(t){const e=new Map();for(let q of t)for(let j=0;j<3;j++){const k=[q[j],q[(j+1)%3]].map(x=>x.map(y=>Math.round(y*1e6)).join(',')).sort().join('|');e.set(k,(e.get(k)||0)+1);}return [...e].filter(([k,n])=>n===1).map(([k])=>k).sort().join(';')}
 root.traverseVisible(o=>{if(o===pane||!o.isMesh||!o.geometry?.attributes.position)return;let bb=new T.Box3().setFromObject(o,true);if(!bb.clone().expandByScalar(2e-5).intersectsBox(slab))return;
  if(o.parent!==facade||!(/^(masonry side segment|masonry below opening|structural radial opening head|voussoir infill to masonry course)$/.test(o.name))||o.isInstancedMesh||o.material?.transparent)throw Error('C13 unexpected physical old pane neighbor: '+o.name);
  const g=o.geometry,jx=g.index?.array??Array.from({length:g.attributes.position.count},(_,i)=>i),v=Array.from({length:g.attributes.position.count},(_,j)=>get(g,j).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
  const z0=Math.min(...v.map(q=>q.z)),z1=Math.max(...v.map(q=>q.z));if(z0> -depth+1e-6||z1< -1e-6||v.some(p=>Math.min(Math.abs(p.z-z0),Math.abs(p.z-z1))>1e-6))throw Error('C13 source wall slice not invariant over actual 6mm thickness');
  let F=[],R=[];for(let j=0;j<jx.length;j+=3){let a=Array.from(jx.slice(j,j+3)).map(i=>v[i]),t=ccw(a.map(p=>P(p.x,p.y)));if(Math.abs(area(t))<1e-13)continue;if(a.every(p=>Math.abs(p.z-z1)<1e-6))F.push(t);else if(a.every(p=>Math.abs(p.z-z0)<1e-6))R.push(t);}
  if(!F.length||capBoundary(F)!==capBoundary(R)||Math.abs(F.reduce((n,t)=>n+area(t),0)-R.reduce((n,t)=>n+area(t),0))>1e-7)throw Error('C13 actual source front/back cap silhouette differs '+o.name);
  for(let t of F)obstacles.push({o,t});supports.push({o,front:F,rear:R,z0,z1});
 });
 if(!supports.length||!supports.some(q=>q.o.name==='masonry below opening'))throw Error('C13 no actual original seat');
 let pieces=[original];for(const q of obstacles)pieces=pieces.flatMap(p=>subtract(p,q.t));
 const visibleArea=pieces.reduce((s,q)=>s+area(q),0);if(!(visibleArea>.2&&visibleArea<=oldArea+1e-8))throw Error('C13 actual aperture remaining area invalid');
 // Union the disjoint exact aperture polygon pieces. Split every collinear shared edge at
 // the actual piece vertices before cancelling opposing interior segments; no T-junctions.
 const weld=new Map(),points=[],key=p=>p.map(x=>Math.round(x*1e6)).join(',');
 const id=p=>{let k=key(p);if(!weld.has(k)){weld.set(k,points.length);points.push(p);}return weld.get(k)};
 const polys=pieces.map(q=>q.map(id)),net=new Map();
 function add(a,b){if(a===b)return;let k=Math.min(a,b)+','+Math.max(a,b),v=net.get(k)||0;net.set(k,v+(a<b?1:-1));}
 for(const q of polys)for(let j=0;j<q.length;j++){let ai=q[j],bi=q[(j+1)%q.length],a=points[ai],b=points[bi],x=b[0]-a[0],y=b[1]-a[1],D=x*x+y*y;if(D<1e-16)continue;
  const split=[[0,ai],[1,bi]];for(let k=0;k<points.length;k++){if(k===ai||k===bi)continue;let p=points[k],t=((p[0]-a[0])*x+(p[1]-a[1])*y)/D;if(t>1e-8&&t<1-1e-8&&Math.abs(cross(a,b,p))/Math.sqrt(D)<1.5e-6)split.push([t,k]);}split.sort((a,b)=>a[0]-b[0]);for(let k=1;k<split.length;k++)add(split[k-1][1],split[k][1]);}
 const outEdges=[];for(const[k,v]of net){if(!v)continue;if(Math.abs(v)!==1)throw Error('C13 overlapping aperture pieces');let [a,b]=k.split(',').map(Number);outEdges.push(v>0?[a,b]:[b,a]);}
 const next=new Map(),incoming=new Map();for(let[a,b]of outEdges){if(next.has(a)||incoming.has(b))throw Error('C13 source aperture not single manifold outline');next.set(a,b);incoming.set(b,a)}
 const contour=[];i=outEdges[0][0];first=i;do{contour.push(points[i]);i=next.get(i);if(i===undefined||contour.length>outEdges.length)throw Error('C13 clipped aperture outline open');}while(i!==first);
 if(contour.length!==outEdges.length||area(contour)<=0||Math.abs(area(contour)-visibleArea)>1e-6)throw Error('C13 aperture outline union area/loops mismatch');
 let outline=contour.slice();for(let k=0;k<outline.length&&outline.length>3;){const a=outline[(k+outline.length-1)%outline.length],b=outline[k],c=outline[(k+1)%outline.length];if(Math.abs(cross(a,b,c))/Math.max(dist(a,c),1e-9)<1e-7){outline.splice(k,1);k=0;}else k++;}
 const B=outline.length;if(Math.abs(area(outline)-visibleArea)>1e-6)throw Error('C13 visible contour cleanup changed area');
 const pos=[],uv=[],normal=[],indices=[],frontTris=T.ShapeUtils.triangulateShape(outline.map(q=>new T.Vector2(...q)),[]);
 // Exact old ShapeGeometry stored metric raw XY UV. Preserve the same material and mapping.
 for(let j=0;j<N;j++){const p=get(src,j);if(Math.abs(attrs.uv.getX(j)-p.x)+Math.abs(attrs.uv.getY(j)-p.y)>1e-6)throw Error('old raw metric glazing UV changed');}
 function vertex(p,z,n){let j=pos.length/3;pos.push(p[0],p[1],z);uv.push(...p);normal.push(...n);return j;}
 const F=outline.map(p=>vertex(p,0,[0,0,1])),R=outline.map(p=>vertex(p,-depth,[0,0,-1]));
 for(let f of frontTris){let[a,b,c]=f;if(cross(outline[a],outline[b],outline[c])<0)[b,c]=[c,b];indices.push(F[a],F[b],F[c],R[a],R[c],R[b]);}
 for(let j=0;j<B;j++){let k=(j+1)%B,a=outline[j],b=outline[k],d=dist(a,b),n=[(b[1]-a[1])/d,-(b[0]-a[0])/d,0],p=[vertex(a,0,n),vertex(a,-depth,n),vertex(b,-depth,n),vertex(b,0,n)];indices.push(p[0],p[1],p[2],p[0],p[2],p[3]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
 // Actual Float32 new front cap, intersect every original structural cap: positive area
 // must remain numerical-only; actual old hidden overlap measured rather than extruded blindly.
 let overlap=0,frontArea=0,maxOne=0;for(let j=0;j<indices.length;j+=6){if(j>=frontTris.length*6)break;let t=Array.from(indices.slice(j,j+3)).map(k=>get(g,k)).map(p=>P(p.x,p.y));frontArea+=area(t);for(let o of obstacles){let q=intersect(t,o.t),a=q.length?Math.abs(area(q)):0;overlap+=a;maxOne=Math.max(maxOne,a);}}
 if(overlap>1e-7||Math.abs(frontArea-visibleArea)>1e-6)throw Error('C13 actual new solid intrudes old source aperture '+JSON.stringify({overlap,maxOne,frontArea,visibleArea}));
 const record={owner:building.name,facade:facade.name,material:pane.material.name,oldTriangles:ix.length/3,oldVertices:N,oldThicknessM:0,newThicknessM:depth,newTriangles:indices.length/3,newVertices:g.attributes.position.count,oldOutline:original,visibleOutline:outline,oldPlaneAreaM2:oldArea,visibleAreaM2:visibleArea,hiddenOldOverlapAreaM2:oldArea-visibleArea,newActualFrontAreaM2:frontArea,newOverlapAreaM2:overlap,maxNewTriangleOverlapM2:maxOne,oldObstacleCapTriangles:obstacles.map(q=>({name:q.o.name,xy:q.t})),supports:supports.map(q=>({name:q.o.name,z0:q.z0,z1:q.z1,capTriangles:q.front.length})),scope:'actual original nonlit pane contour clipped to original invariant solid aperture, only hidden old overlap removed; exact source material and front plane, no room source edits'};
 if(enabled)pane.geometry=g;let active=!!enabled;return{pane,src,dst:g,facade,building,supports,obstacles,record,mode(v){active=!!v;pane.geometry=active?g:src;return active},probe(){return{enabled:active,...record}}};
}
