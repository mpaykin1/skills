from pathlib import Path
s=Path('candidate.script2.js').read_text();a=s.index('const METAVisibility=(()=>{');b=s.index('let rockMat=',a)
code=s[a:b]
three=Path('Violet6-Visibility-Candidate.script0.js').read_text()
fixture=Path('source-fixture-private.json').read_text()
body='''const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.08,160);
const renderer=new T.WebGLRenderer({canvas:document.querySelector("canvas"),antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setClearColor(0x140a32);
scene.add(new T.AmbientLight(0xdee2ff,1.5));let light=new T.DirectionalLight(0xffedda,2);light.position.set(4,9,3);scene.add(light);
'''+code+'''
let meshes=[];
for(let f of DATA.fixture){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(f.normals,3));g.setIndex(f.indices);
let mat=new T.MeshStandardMaterial({color:f.kind==='leaf'?0x9e8269:0x665d60,roughness:.99,side:T.DoubleSide}),m=new T.InstancedMesh(g,mat,f.n);
m.instanceMatrix.array.set(f.matrices);m.instanceMatrix.needsUpdate=true;for(let i=0;i<f.n;i++)m.setColorAt(i,new T.Color().setRGB(...f.colors.slice(i*3,i*3+3)));
m.userData.metaVisibilitySafe=true;m.computeBoundingSphere();scene.add(m);meshes.push(m);METAVisibility.add(m);}
const z=p=>new T.Vector3(p[0],p[2],-p[1]);
window.replay=(w,h,i,q,mode)=>{renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?71:57;cam.updateProjectionMatrix();let a=DATA.cams[i],b=DATA.cams[(i+1)%DATA.cams.length],e=q*q*(3-2*q);cam.position.copy(z(a[0]).lerp(z(b[0]),e));cam.lookAt(z(a[1]).lerp(z(b[1]),e));METAVisibility.setMode(mode);let stats=METAVisibility.update(cam);renderer.render(scene,cam);return{stats,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,png:renderer.domElement.toDataURL('image/png').split(',')[1]};};
window.pickProof=()=>{let m=meshes[0],g=m.geometry;g.computeBoundingSphere();let mat=new T.Matrix4().fromArray(DATA.fixture[0].matrices,0);let c=g.boundingSphere.center.clone().applyMatrix4(mat),ray=new T.Raycaster(c.clone().add(new T.Vector3(0,10,0)),new T.Vector3(0,-1,0));let get=()=>ray.intersectObject(m,false).map(h=>[h.instanceId,h.distance,h.point.toArray()]);METAVisibility.setMode('off');let a=get();METAVisibility.setMode('obb');METAVisibility.update(cam);let b=get();return{before:a,after:b};};
window.ready=true;
'''
html='<!doctype html><html><canvas></canvas><script>'+three+'</script><script>const DATA='+fixture+';\n'+body+'</script></html>'
Path('source-replay-private.html').write_text(html)
