import * as THREE from 'three';
import {createGiantMist} from '../../../../../runtime/giant_mist.js';

// Optional scene hook: preserve all gameplay, original fog and postprocessing.
export function createMistPass(renderer,scene,camera,{mobile=false}={}) {
 if (!camera.isPerspectiveCamera || renderer.capabilities.logarithmicDepthBuffer || renderer.capabilities.reversedDepthBuffer) throw new Error('Standard perspective depth required');
 const depth=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
 const rt=new THREE.WebGLRenderTarget(1,1,{depthTexture:depth,depthBuffer:true,stencilBuffer:false});
 const mist=createGiantMist({origin:new THREE.Vector3(-22,-1,-24),size:new THREE.Vector3(44,16,48),steps:mobile?24:32,density:.075,color:0x8495aa});
 scene.add(mist.mesh);
 const size=new THREE.Vector2();
 let tier=mobile?1:2, disposed=false, low=0;
 return {
  prepare(time,dt) {
   if(disposed)return false;
   low=dt>1/30?low+dt:Math.max(0,low-dt*.5);
   if(low>3){low=0;if(tier===0){this.dispose();return false;}tier--;mist.setSteps([16,24,32][tier]);}
   renderer.getDrawingBufferSize(size);
   if(size.x<1||size.y<1){mist.mesh.visible=false;return false;}
   if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y);
   const target=renderer.getRenderTarget(), face=renderer.getActiveCubeFace(), mip=renderer.getActiveMipmapLevel();
   const auto=renderer.autoClear, hidden=[];
   mist.mesh.visible=false;
   // Opaque and cutout meshes write real depth; transparent particles do not.
   scene.traverse(o=>{if(o.visible&&o.material){const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.every(m=>m.transparent||m.depthWrite===false)){hidden.push(o);o.visible=false;}}});
   try {
    renderer.setRenderTarget(rt);
    renderer.autoClear=true;
    renderer.render(scene,camera);
   } finally {
    renderer.setRenderTarget(target,face,mip);
    renderer.autoClear=auto;
    for(const o of hidden)o.visible=true;
   }
   return mist.update(time,rt.depthTexture,camera);
  },
  dispose(){if(disposed)return;disposed=true;mist.dispose();rt.dispose();}
 };
}
