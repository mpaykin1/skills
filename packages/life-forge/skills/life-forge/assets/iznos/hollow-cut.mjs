import {raggedCut} from './ragged-cut.mjs';
// Cap simple, disjoint seam loops. Reject ambiguous topology rather than silently filling holes.
export function hollowCut(THREE, geometry, options={}) {
 const {negative,positive,seams}=raggedCut(THREE,geometry,options);
 const eps=options.tolerance??1e-5;if(!(eps>0))throw Error('Invalid tolerance');
 const nodes=[],adj=[]; const id=p=>{let i=nodes.findIndex(q=>Math.hypot(...q.map((x,j)=>x-p[j]))<=eps);if(i<0){i=nodes.length;nodes.push(p);adj.push([]);}return i;};
 for(const [a,b] of seams){const i=id(a),j=id(b);if(i===j)continue;if(adj[i].includes(j))throw Error('Duplicate seam');adj[i].push(j);adj[j].push(i);}
 if(!nodes.length||adj.some(a=>a.length!==2))throw Error('Cut has no simple closed seam');
 const n=new THREE.Vector3(...(options.normal??[1,0,0])).normalize(),u=new THREE.Vector3().crossVectors(n,Math.abs(n.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0)).normalize(),v=new THREE.Vector3().crossVectors(n,u);
 const seen=new Set(),loops=[];for(let i=0;i<nodes.length;i++){if(seen.has(i))continue;let j=i,prev=-1,loop=[];do{if(seen.has(j))throw Error('Invalid loop');seen.add(j);loop.push(j);const next=adj[j].find(k=>k!==prev);prev=j;j=next;}while(j!==i);if(loop.length<3)throw Error('Degenerate loop');loops.push(loop);}
 const projected=loops.map(l=>l.map(i=>{const p=new THREE.Vector3(...nodes[i]);return new THREE.Vector2(p.dot(u),p.dot(v));}));
 const inside=(p,l)=>{let b=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],c=l[j];if((a.y>p.y)!==(c.y>p.y)&&p.x<(c.x-a.x)*(p.y-a.y)/(c.y-a.y)+a.x)b=!b;}return b;};
 const depth=projected.map((p,i)=>projected.reduce((d,l,j)=>d+(i!==j&&inside(p[0],l)?1:0),0));
 const caps=[];
 for(let k=0;k<loops.length;k++){
 if(depth[k]%2)continue;
 const holes=loops.map((_,i)=>i).filter(i=>depth[i]===depth[k]+1&&inside(projected[i][0],projected[k]));
 const ids=[...loops[k],...holes.flatMap(i=>loops[i])];
 const p=[...projected[k],...holes.flatMap(i=>projected[i])];
 const faces=THREE.ShapeUtils.triangulateShape(projected[k].map(v=>v.clone()),holes.map(i=>projected[i].map(v=>v.clone())));
 if(faces.length!==ids.length+2*holes.length-2)throw Error('Cap triangulation failed');
 for(let f of faces){f=[...f];const a=p[f[0]],b=p[f[1]],c=p[f[2]];const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(Math.abs(area)<eps*eps)throw Error('Degenerate cap');if(area<0)f.reverse();caps.push(f.map(i=>({xyz:nodes[ids[i]],uv:p[i].toArray()})));}
 }
 function finish(g,reverse){const pos=Array.from(g.attributes.position.array),uv=g.attributes.uv?Array.from(g.attributes.uv.array):null,start=pos.length/3;for(const t of caps)for(const a of reverse?[...t].reverse():t){pos.push(...a.xyz);if(uv)uv.push(...a.uv);}const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(uv)out.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));out.addGroup(0,start,0);out.addGroup(start,pos.length/3-start,1);out.computeVertexNormals();return out;}
 return {negative:finish(negative,false),positive:finish(positive,true),seams};
}
