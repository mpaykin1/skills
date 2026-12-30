from pathlib import Path
P=Path(__file__).parent;s=(P/'source/src/tideline.js').read_text();old=s
def ch(a,b):
 global s
 assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
ch("import { createMetaSparks } from './meta-sparks.mjs';","import { createMetaSparks } from './meta-sparks.mjs';\nimport {createMetaRipple,rippleGLSL,ORIGIN as RIPPLE_ORIGIN} from './meta-ripple.mjs';")
ch("const waterVertex = /* glsl */ `\n  uniform", "const waterVertex = /* glsl */ `\n  ${rippleGLSL}\n  uniform")
ch("const waterFragment = /* glsl */ `\n  uniform", "const waterFragment = /* glsl */ `\n  ${rippleGLSL}\n  uniform")
ch("    #endif\n    vWorldPosition = displaced;","    #endif\n    if(uMetaRippleEnabled>.5)displaced.y+=metaRipple(p).x;\n    vWorldPosition = displaced;")
ch("    vec3 normal = normalize(vec3(-slope.x, 1.0 + qSum * 0.5, -slope.y));","    vec3 metaR=vec3(0.);if(uMetaRippleEnabled>.5){metaR=metaRipple(p);elevation+=metaR.x;slope+=metaR.yz;}\n    vec3 normal = normalize(vec3(-slope.x, 1.0 + qSum * 0.5, -slope.y));")
ch("    uDay: { value: 1 },\n  };\n  cloudOptics.bind(waterUniforms", "    uDay: { value: 1 },\n    uMetaRipples:{value:hdrBlack},uMetaRippleEnabled:{value:0},uMetaRippleOrigin:{value:new THREE.Vector2(...RIPPLE_ORIGIN)},\n  };\n  const metaRipple=createMetaRipple(renderer,waterUniforms);\n  cloudOptics.bind(waterUniforms")
ch("  const buoy = createBuoy(); buoy.position.set(-10, 0, -18); buoy.scale.setScalar(0.9); scene.add(buoy);", """  const buoy = createBuoy(); buoy.position.set(-10, 0, -18); buoy.scale.setScalar(0.9); scene.add(buoy);
  // Exact existing authored hull vertices, not invented contact geometry.
  const hull=galleon.children[0],hp=hull.geometry.attributes.position;
  const hullContacts=[];
  for(const side of [-1,1])for(const z of [-3.333,3.333]){
    let best=Infinity,index=-1;for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),zz=hp.getZ(i);const d=(x-side*1.6)**2+(y-.433)**2+(zz-z)**2;if(d<best){best=d;index=i;}}
    hullContacts.push({index,local:new THREE.Vector3().fromBufferAttribute(hp,index),last:null,lastTime:null,emitted:-100});
  }
  let hullContactCount=0,lastHullEvent=null;
  function rippleHull(elapsed){if(!metaRipple.supported||!metaRipple.enabled||metaRipple.manual)return;galleon.updateMatrixWorld(true);
    for(const c of hullContacts){const w=hull.localToWorld(c.local.clone()),clear=w.y-sampleWave(w.x,w.z,elapsed),dt=c.lastTime===null?0:elapsed-c.lastTime;
     if(dt>0&&dt<.2&&c.last!==null){const speed=(clear-c.last)/dt;
      if(speed<-.05&&Math.abs(clear)<.27&&elapsed-c.emitted>.22){
       const amp=Math.min(.10,Math.max(.014,-speed*.035));
       if(metaRipple.queueWorld(w.x,w.z,amp,.70,'hull')){c.emitted=elapsed;hullContactCount++;lastHullEvent={index:c.index,local:c.local.toArray(),world:w.toArray(),clearance:clear,relativeVelocity:speed,elapsed,amp};}
      }
     }c.last=clear;c.lastTime=elapsed;
    }
  }
  const waterRay=new THREE.Raycaster(),tapPoints=new Set();let waterTap=null;
  renderer.domElement.addEventListener('pointerdown',e=>{tapPoints.add(e.pointerId);if(e.isPrimary&&tapPoints.size===1)waterTap={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};else waterTap=null;});
  renderer.domElement.addEventListener('pointercancel',e=>{tapPoints.delete(e.pointerId);waterTap=null;});
  renderer.domElement.addEventListener('pointerup',e=>{
   tapPoints.delete(e.pointerId);const a=waterTap;waterTap=null;
   if(!a||a.id!==e.pointerId||tapPoints.size||!e.isPrimary||Math.hypot(e.clientX-a.x,e.clientY-a.y)>8||e.timeStamp-a.t>400||!metaRipple.enabled)return;
   const rect=renderer.domElement.getBoundingClientRect(),mouse=new THREE.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
   waterRay.setFromCamera(mouse,camera);const o=waterRay.ray.origin,d=waterRay.ray.direction;if(d.y>-.025||o.y<0)return;
   let t=-o.y/d.y;if(t<=0||t>150)return;
   for(let k=0;k<5;k++){const x=o.x+d.x*t,z=o.z+d.z*t;t=(sampleWave(x,z,0)-o.y)/d.y;}
   if(t<=0||t>150)return;const x=o.x+d.x*t,z=o.z+d.z*t;
   if(floorHeight(x,z)>-.15||waterRay.intersectObjects([galleon,buoy],true).some(h=>h.distance<t-.12))return;
   metaRipple.queueWorld(x,z,.23,.82,'touch');
  });
""")
ch("    metaSparks.step(elapsed);","    rippleHull(elapsed);metaRipple.step(elapsed);\n    metaSparks.step(elapsed);")
ch("    metaSparks,\n    hdrState", "    metaSparks,metaRipple,\n    rippleContacts(){return {count:hullContactCount,last:lastHullEvent,vertices:hullContacts.map(c=>({index:c.index,local:c.local.toArray()}))};},\n    hdrRefraction(enabled){waterUniforms.uRefraction.value=enabled?refractionRT.texture:hdrBlack;},\n    hdrState")
ch('float detailFade = uDetailAmp / (1.0 + dist * 0.055);','float detailFade = uDetailAmp / (1.0 + dist * 0.055);\n    if(uMetaRippleEnabled>.5)detailFade*=1.-.32*smoothstep(.035,.32,length(metaR.yz));')
ch('foamMask = max(foamMask, shoreFoam * 0.7);','foamMask = max(foamMask, shoreFoam * 0.7);\n    if(uMetaRippleEnabled>.5){float impactFoam=smoothstep(.025,.13,metaR.x)*smoothstep(.055,.30,length(metaR.yz))*.42;foamMask=max(foamMask,impactFoam);}')
assert old!=s
(P/'source/src/tideline.js').write_text(s)
