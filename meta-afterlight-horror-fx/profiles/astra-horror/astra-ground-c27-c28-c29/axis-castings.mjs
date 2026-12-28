import {CAST} from './axis-cast-recipe.mjs';
// Each casting is a different closed two-plane section. It is a real local repair, not a generic spacer box.
export function installCastRailSupports(T,root,track,fittings,add){let b=Uint8Array.from(atob(CAST),v=>v.charCodeAt(0)),d=new DataView(b.buffer),k=0,n=b[k++],ps=[],uv=[],ix=[],parts=[];
 for(let j=0;j<n;j++){let id=d.getUint16(k,true);k+=2;let nv=b[k++],ni=b[k++],start=ps.length/3,first=ix.length/3;
 for(let i=0;i<nv;i++){let x=d.getFloat32(k,true),y=d.getFloat32(k+4,true),z=d.getFloat32(k+8,true);k+=12;ps.push(x,y,z);uv.push(x*.49+z*.16,y*.83+z*.31);}
 for(let i=0;i<ni;i++)ix.push(start+b[k++]);parts.push({role:'cast tapered rail seat / stone station '+id,start,first,count:ni/3,vertices:nv});}
 if(k!==b.length)throw Error('chair stop castings truncated');const g=new T.BufferGeometry();for(let [a,data,c]of [['position',ps,3],['legacyRest',ps,3],['uv',uv,2]])g.setAttribute(a,new T.Float32BufferAttribute(data,c));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const src=track.children.find(o=>o.material?.userData?.std08?.role==='rail-fastener').material,m=src.clone();m.userData={...src.userData};m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey;m.color.setHex(0x786750);m.roughness=.81;
 const o=new T.Mesh(g,m);o.name='A02 supplementary tapered steel seats';o.castShadow=o.receiveShadow=true;o.userData.surfaceParts=parts;root.add(o);add(o,false);fittings.roots.push(o);fittings.castingCount=n;return o;}
