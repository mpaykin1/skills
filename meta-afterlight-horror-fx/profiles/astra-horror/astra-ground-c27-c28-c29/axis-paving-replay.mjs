import {MILLED} from './axis-bed-stock.mjs';
// Rebuild only physically cut individual stones. Retain all old source geometry and surfaces for exact diagnostic OFF.
export async function applyRailRebates(T,deck,pav){
 const zipped=Uint8Array.from(atob(MILLED),x=>x.charCodeAt(0)),raw=await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),d=new DataView(raw),map=new Map();let k=0;const u=()=>{let x=d.getUint16(k,true);k+=2;return x},f=()=>{let x=d.getFloat32(k,true);k+=4;return x};
 const len=u();for(let si=0;si<len;si++){let seed=d.getInt32(k,true);k+=4;let n=u(),m=u(),pos=[],idx=[];for(let a=0;a<n;a++)pos.push([f(),f(),f()]);for(let b=0;b<m;b++)idx.push(u());map.set(seed,{pos,idx});}if(k!==raw.byteLength)throw Error('mortar rebate packet truncated');
 const src=pav.pairs.slice();const foundation=deck.find(m=>m.name==='solid foundation');if(map.has(-1)){const g=foundation.geometry,all=[{seed:-1,role:'solid stone foundation',start:0,first:0,vertices:g.attributes.position.count,count:g.index.count/3}];src.push({mesh:foundation,old:g,g,parts:all,original:foundation.userData.surfaceParts});}
 let used=0;for(let a of src){const o=a.mesh,old=a.g,source=old.attributes.position,idx=old.index.array,attrs={},outIx=[],parts=[],inv=o.matrixWorld.clone().invert();for(let [name,b]of Object.entries(old.attributes))if(name!=='normal')attrs[name]=[];
 for(let q of a.parts){const start=attrs.position.length/3,first=outIx.length/3;const replacement=map.get(q.seed);
 if(!replacement){for(let [name,arr]of Object.entries(attrs)){let src=old.attributes[name],n=src.itemSize;for(let i=q.start*n;i<(q.start+q.vertices)*n;i++)arr.push(src.array[i]);}for(let i=q.first*3;i<(q.first+q.count)*3;i++)outIx.push(start+idx[i]-q.start);}
 else{used++;const v=()=>new T.Vector3(),tri=new T.Triangle(),c=v(),bar=v();const local=Array.from({length:q.vertices},(_,i)=>v().fromBufferAttribute(source,i+q.start));
 for(let [x,y,z] of replacement.pos){let here=v().set(x,y,z).applyMatrix4(inv);attrs.position.push(here.x,here.y,here.z);let near=Infinity,id=null,W=null;for(let i=q.first*3;i<(q.first+q.count)*3;i+=3){const inds=[idx[i],idx[i+1],idx[i+2]];tri.set(...inds.map(j=>local[j-q.start]));tri.closestPointToPoint(here,c);const dist=c.distanceToSquared(here);if(dist>=near)continue;near=dist;tri.getBarycoord(c,bar);id=inds;W=bar.toArray();if(dist<1e-20)break;}
 for(let [name,arr]of Object.entries(attrs)){if(name==='position')continue;const data=old.attributes[name],s=data.itemSize;for(let j=0;j<s;j++){let value=W.reduce((m,w,i)=>m+w*data.array[id[i]*s+j],0);if(name==='color'&&near>0.00000225)value*=.90+Math.sin(x*41+z*53+y*29)*.028;arr.push(value);}}}
 for(let i of replacement.idx)outIx.push(start+i);}
 parts.push({...q,start,first,vertices:attrs.position.length/3-start,count:outIx.length/3-first});}
 const g=new T.BufferGeometry();for(let[name,vals]of Object.entries(attrs)){g.setAttribute(name,new T.Float32BufferAttribute(vals,old.attributes[name].itemSize));}g.setIndex(outIx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 // Only the foundation was an unrounded box: keep the large exposed uncut horizontal runs flat.
 if(o===foundation){const gp=g.attributes.position,nn=g.attributes.normal;for(let i=0;i<gp.count;i++)if(Math.abs(gp.getY(i)-.25)<2.e-7)nn.setXYZ(i,0,1,0);}
 a.g=g;a.parts=parts;if(!pav.pairs.includes(a))pav.pairs.push(a);}
 if(used!==len)throw Error('source paving IDs changed: '+used+' / '+len);pav.mode(true);pav.rebateCount=used;return pav;
}
