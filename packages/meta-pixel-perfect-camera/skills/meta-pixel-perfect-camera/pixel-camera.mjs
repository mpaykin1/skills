// META Pixel Perfect Camera — independent orthographic implementation.
export function createPixelCamera(THREE, renderer, {pixelScale=4, guard=3}={}) {
  const scale=Math.max(1,Math.round(pixelScale)), pad=Math.max(2,Math.ceil(guard));
  const target=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true,stencilBuffer:false});
  target.texture.generateMipmaps=false;
  const uni={image:{value:target.texture},size:{value:new THREE.Vector2()},screen:{value:new THREE.Vector2()},offset:{value:new THREE.Vector2()},scale:{value:scale},soft:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
    uniform sampler2D image;uniform vec2 size,screen,offset;uniform float scale,soft;
    void main(){
      vec2 p=(gl_FragCoord.xy-screen*.5)/scale+size*.5+offset;
      vec4 crisp=texture2D(image,(floor(p)+.5)/size);
      if(soft>0.){
        vec2 q=p-.5,i=floor(q),f=clamp((fract(q)-.5)*scale+.5,0.,1.);
        vec4 a=texture2D(image,(i+.5)/size),b=texture2D(image,(i+vec2(1.5,.5))/size),c=texture2D(image,(i+vec2(.5,1.5))/size),d=texture2D(image,(i+1.5)/size);
        crisp=mix(crisp,mix(mix(a,b,f.x),mix(c,d,f.x),f.y),soft);
      }
      gl_FragColor=crisp;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;
  const screenScene=new THREE.Scene();screenScene.add(mesh);
  const screenCam=new THREE.Camera(), cam=new THREE.OrthographicCamera();
  const pos=new THREE.Vector3(),q=new THREE.Quaternion(),right=new THREE.Vector3(),up=new THREE.Vector3(),sz=new THREE.Vector2(),vp=new THREE.Vector4(),sc=new THREE.Vector4();
  function render(scene,camera,{mode='compensated',rotationBlend=0}={}){
    if(!camera.isOrthographicCamera||camera.view?.enabled) throw Error('Full orthographic camera required');
    if(renderer.getRenderTarget()!==null) throw Error('Pixel camera must own final screen pass');
    camera.updateWorldMatrix(true,false);camera.getWorldPosition(pos);camera.getWorldQuaternion(q);
    right.set(1,0,0).applyQuaternion(q);up.set(0,1,0).applyQuaternion(q);
    renderer.getDrawingBufferSize(sz);const W=sz.x,H=sz.y;if(!W||!H)return;
    const tw=Math.ceil(W/scale)+2*pad,th=Math.ceil(H/scale)+2*pad;
    if(target.width!==tw||target.height!==th)target.setSize(tw,th);
    const sx=(camera.right-camera.left)/camera.zoom/(W/scale),sy=(camera.top-camera.bottom)/camera.zoom/(H/scale);
    const cx=(camera.left+camera.right)*.5,cy=(camera.bottom+camera.top)*.5;
    pos.addScaledVector(right,cx).addScaledVector(up,cy);
    const x=pos.dot(right),y=pos.dot(up);
    const dx=mode==='raw'?0:x-Math.round(x/sx)*sx,dy=mode==='raw'?0:y-Math.round(y/sy)*sy;
    cam.position.copy(pos).addScaledVector(right,-dx).addScaledVector(up,-dy);cam.quaternion.copy(q);
    cam.left=-tw*sx*.5;cam.right=tw*sx*.5;cam.top=th*sy*.5;cam.bottom=-th*sy*.5;cam.near=camera.near;cam.far=camera.far;cam.zoom=1;cam.layers.mask=camera.layers.mask;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    uni.size.value.set(tw,th);uni.screen.value.set(W,H);
    uni.offset.value.set(mode==='compensated'?Math.round(dx/sx*scale)/scale:0,mode==='compensated'?Math.round(dy/sy*scale)/scale:0);
    uni.soft.value=mode==='compensated'?Math.min(1,Math.max(0,rotationBlend)):0;
    renderer.getViewport(vp);renderer.getScissor(sc);const scissor=renderer.getScissorTest(),auto=renderer.autoClear;
    try{
      renderer.autoClear=true;renderer.setScissorTest(false);
      renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,cam);
      renderer.setRenderTarget(null);renderer.setViewport(0,0,W/renderer.getPixelRatio(),H/renderer.getPixelRatio());renderer.setScissorTest(false);renderer.render(screenScene,screenCam);
    }finally{renderer.setRenderTarget(null);renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(scissor);renderer.autoClear=auto;}
  }
  return {render,dispose(){target.dispose();geo.dispose();mat.dispose();}};
}
