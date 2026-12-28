root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
const refCamera=new T.PerspectiveCamera(57,844/490,.06,160);refCamera.position.set(.20,1.48,8.45);refCamera.lookAt(refCamera.position.clone().add(V(Math.sin(-.055)*Math.cos(.034),Math.sin(.034),-Math.cos(-.055)*Math.cos(.034))));refCamera.updateMatrixWorld(true);
const rfMetal=roofFabric.parts.filter(o=>!o.material.transparent&&/^RF /.test(o.material.name));
const counts={parts:rfMetal.length,vertices:rfMetal.reduce((s,o)=>s+o.geometry.attributes.position.count,0),triangles:rfMetal.reduce((s,o)=>s+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0),materials:[...new Set(rfMetal.map(o=>o.material))].map(m=>({name:m.name,metalness:m.metalness,roughness:m.roughness,map:m.roughnessMap?.image?.width,metalnessMap:!!m.metalnessMap})),roofProbe:roofFabric.probe()};
console.log('L05L06 SOURCE',JSON.stringify(counts));
