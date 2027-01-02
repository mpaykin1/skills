const T=require(process.argv[2]||'three'),assert=require('node:assert/strict');require('./surface.js');require('./fill.js');
let cases=0,triangles=0,reject=0;
function coords(g){const a=g.attributes.position,i=g.index;return [...i.array].flatMap(j=>[a.getX(j),a.getY(j),a.getZ(j)])}
for(let i=0;i<21;i++){
 const g=new T.BoxGeometry(.1+i*.02,1.2+i*.01,.18);const old=coords(g),u=META_CONNECTOR_SURFACE_R1.remap(T,g);assert.deepEqual(coords(u.geo),old);assert.equal(u.geo.index.count,g.index.count);assert.ok(u.stats.minUVArea>0);triangles+=u.stats.triangles;cases++;u.geo.dispose();g.dispose();
}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-0,0,0,0,1,0,1,0,0,0,0,0],3));g.setIndex([0,1,2,3,2,1]);const n=META_CONNECTOR_SURFACE_R1.remap(T,g);assert.deepEqual(coords(g),coords(n.geo));n.geo.dispose();g.dispose();
const bad=new T.BufferGeometry();bad.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,2,0,0],3));bad.setIndex([0,1,2]);try{META_CONNECTOR_SURFACE_R1.remap(T,bad)}catch(e){reject++}assert.equal(reject,1);
for(let i=0;i<17;i++){
 const scene=new T.Scene(),hemi=new T.HemisphereLight(0x99afc9,0x2b2930,.5+i*.01),key=new T.DirectionalLight(0xa7bbd5,1.7);scene.add(hemi,key);const initial=hemi.intensity,col=hemi.groundColor.toArray(),ptr=scene.children.slice();const fill=META_GALLERY_FILL_R1.apply(scene);assert.equal(hemi.intensity,initial*1.66);fill.set('legacy');assert.equal(hemi.intensity,initial);assert.deepEqual(hemi.groundColor.toArray(),col);fill.set('mapped');fill.dispose();assert.deepEqual(scene.children,ptr);assert.equal(hemi.intensity,initial);assert.equal(key.intensity,1.7);
}
console.log(JSON.stringify({cases,triangles,degenerateRejected:reject,signedZeroExact:true,fillCases:17,extraLights:0}));
