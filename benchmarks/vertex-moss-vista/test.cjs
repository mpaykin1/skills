'use strict';
const assert=require('node:assert/strict'),T=require(process.env.THREE_PATH||'three'),V=require('./vista.cjs');assert.equal(T.REVISION,'160');
const E={a:'a',b:'b',length:12,landing:1,type:'gallery'}, port={edge:E}, I=new T.Matrix4(), S={basisHub:()=>I.clone(),basisConnector:(t,q,e,from)=>from==='a'?I.clone():new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,12)}, API={equal:(x,y)=>x===y};
const plain=new T.MeshStandardMaterial(),moss=new T.MeshStandardMaterial({vertexColors:true});const root=new T.Group();
function geom(coords,mat,opt={}){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex([0,1,2]);g.computeVertexNormals();
 if(!opt.moss&&!opt.noUV)g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));
 if(opt.moss){g.setAttribute('color',new T.Float32BufferAttribute([.1,.2,.3,.4,.5,.6,.7,.8,.9],3));g.setAttribute('mossPosition',g.attributes.position);g.userData.metaSourceVertexMoss=true;}
 const o=new T.Mesh(g,mat);root.add(o);return o;
}
const source={group:root,gateMeshes:[]};
const p=geom([-1,0,2,1,0,2,0,1,4],plain);const before=V.geometryVista(T,API,S,port,'a',source);
const old=before.root.children[0].geometry;const m=geom([-2,0,2,2,0,3,0,1,5],moss,{moss:true});
const out=V.geometryVista(T,API,S,port,'a',source);
const G=out.root.children.find(x=>x.material===plain).geometry,M=out.root.children.find(x=>x.material===moss).geometry;assert.ok(M.index.count>3);
for(const k in G.attributes)assert.deepEqual(G.attributes[k].array,old.attributes[k].array);assert.deepEqual(G.index.array,old.index.array);
for(let i=0;i<M.attributes.position.count;i++){
 const a=M.attributes.position,b=M.attributes.mossPosition,c=M.attributes.color;assert.equal(a.getX(i),b.getX(i));assert.equal(a.getY(i),b.getY(i));assert.equal(a.getZ(i),b.getZ(i));assert.ok(Math.abs(a.getX(i))<=1.47001);const y=a.getY(i),z=a.getZ(i),beta=z-2-3*y,alpha=1-y-beta;const expected=[.1*alpha+.4*beta+.7*y,.2*alpha+.5*beta+.8*y,.3*alpha+.6*beta+.9*y];for(let j=0;j<3;j++)assert.ok(Math.abs(c.array[i*3+j]-expected[j])<2e-6);
}
assert.equal(m.geometry.attributes.position,m.geometry.attributes.mossPosition);
function reject(mut,undo){mut();assert.throws(()=>V.geometryVista(T,API,S,port,'a',source));undo();}
const cl=m.geometry.attributes.color;reject(()=>m.geometry.deleteAttribute('color'),()=>m.geometry.setAttribute('color',cl));
const mp=m.geometry.attributes.mossPosition;reject(()=>m.geometry.deleteAttribute('mossPosition'),()=>m.geometry.setAttribute('mossPosition',mp));
reject(()=>m.geometry.userData.metaSourceVertexMoss=false,()=>m.geometry.userData.metaSourceVertexMoss=true);
reject(()=>moss.vertexColors=false,()=>moss.vertexColors=true);
reject(()=>moss.map=new T.Texture(),()=>{moss.map.dispose();moss.map=null});
const bad=geom([0,0,2,1,0,3,0,1,5],plain,{noUV:true});assert.throws(()=>V.geometryVista(T,API,S,port,'a',source));root.remove(bad);bad.geometry.dispose();
out.dispose();before.dispose();m.geometry.dispose();p.geometry.dispose();plain.dispose();moss.dispose();console.log(JSON.stringify({scope:'actual Three r160 synthetic geometry; source PBR untouched, barycentric RGB and material coordinates preserved; six malformed attribute cases rejected',clippedTriangles:M.index.count/3,vertices:M.attributes.position.count,negative:6}));
