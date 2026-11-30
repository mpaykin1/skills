/** Monster Anatomy 3D — true sprite stack volume renderer for Three.js/WebGL2.
 * CPU-baked Z-stack PNGs are assembled into a Data3DTexture and ray-marched;
 * not a billboard, nor a decorative card, nor a flat orbit GIF.
 * Usage:
 *   import * as THREE from 'three';
 *   import { loadSpriteStackClip } from './sprite_stack_three.js';
 *   const hero = await loadSpriteStackClip(THREE, '/assets/monster/clip.json');
 *   scene.add(hero.group); hero.play(); // user chooses clip explicitly
 *   // in animation loop: hero.update(deltaSeconds)
 */
const VERTEX = `
  out vec3 vLocal;
  void main() {
    vLocal=position;
    gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`;
const FRAGMENT = `
  precision highp float;
  precision highp sampler3D;
  in vec3 vLocal;
  out vec4 finalColor;
  uniform highp sampler3D uVolume;
  uniform highp sampler3D uSurface;
  uniform bool uHasSurface;
  uniform float uWetness;
  uniform float uAmbient;
  uniform vec3 uDimensions;
  uniform vec3 uVoxelSize;
  uniform vec3 uCameraLocal;
  uniform vec3 uLightDirection;
  uniform float uAlphaThreshold;
  uniform float uStep;
  vec3 normalAt(vec3 uv) {
    vec3 e=1.0/uDimensions;
    vec3 n=vec3(
      texture(uVolume,uv-vec3(e.x,0.0,0.0)).a-texture(uVolume,uv+vec3(e.x,0.0,0.0)).a,
      texture(uVolume,uv-vec3(0.0,e.y,0.0)).a-texture(uVolume,uv+vec3(0.0,e.y,0.0)).a,
      texture(uVolume,uv-vec3(0.0,0.0,e.z)).a-texture(uVolume,uv+vec3(0.0,0.0,e.z)).a
    );
    if(dot(n,n)<0.001) return normalize(uCameraLocal-vLocal);
    return normalize(n);
  }
  void main() {
    vec3 dir=normalize(vLocal-uCameraLocal);
    vec3 d=vec3(abs(dir.x)<0.00001?(dir.x<0.0?-0.00001:0.00001):dir.x,
                abs(dir.y)<0.00001?(dir.y<0.0?-0.00001:0.00001):dir.y,
                abs(dir.z)<0.00001?(dir.z<0.0?-0.00001:0.00001):dir.z);
    vec3 halfsize=uDimensions*uVoxelSize*0.5;
    vec3 t0=(-halfsize-uCameraLocal)/d;
    vec3 t1=( halfsize-uCameraLocal)/d;
    vec3 lower=min(t0,t1),upper=max(t0,t1);
    float nearT=max(max(lower.x,lower.y),lower.z);
    float farT=min(min(upper.x,upper.y),upper.z);
    if(farT<max(0.0,nearT)) discard;
    float t=max(0.0,nearT)+uStep*0.18;
    // Three-dimensional occupancy raymarch: front-most filled cell wins.
    for(int i=0;i<512;i++) {
      if(t>farT)break;
      vec3 p=uCameraLocal+dir*t;
      vec3 uv=clamp(p/(uDimensions*uVoxelSize)+0.5, vec3(0.0),vec3(1.0));
      vec4 texel=texture(uVolume,uv);
      if(texel.a>=uAlphaThreshold) {
        vec4 surface= uHasSurface ? texture(uSurface,uv) : vec4(0.5,0.5,1.0,0.76);
        vec3 n=uHasSurface ? normalize(surface.rgb*2.0-1.0) : normalAt(uv);
        if(dot(n,n)<0.01) n=normalAt(uv);
        vec3 lightDir=normalize(uLightDirection);
        vec3 viewDir=normalize(-dir);
        float ndotl=max(0.0,dot(n,lightDir));
        float roughness=clamp(surface.a*(1.0-uWetness*0.73),0.06,1.0);
        vec3 h=normalize(lightDir+viewDir);
        // Surface roughness from the authored CPU atlas, not painted highlights.
        float gloss=pow(max(dot(n,h),0.0),mix(96.0,5.0,roughness));
        float lit=clamp(uAmbient + ndotl*0.78,0.05,1.4);
        float edge=pow(1.0-max(0.0,dot(n,viewDir)),3.0);
        vec3 rgb=texel.rgb*lit + vec3(0.045,0.065,0.085)*edge +
                 vec3(0.5,0.58,0.63)*gloss*(1.0-roughness)*0.85;
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.0);
        gl_FragDepth=clamp(0.5*(clip.z/clip.w)+0.5,0.0,1.0);
        finalColor=vec4(rgb,1.0);
        return;
      }
      t+=uStep;
    }
    discard;
  }
`;

function readAtlasIntoVolume(image, manifest) {
  const [nx,ny,nz]=manifest.dimensions;
  const cols=manifest.atlasCols;
  if(!Number.isInteger(cols)||cols<1||manifest.layers.length!==nz) throw Error('Invalid stack manifest');
  const cv=document.createElement('canvas');cv.width=image.width;cv.height=image.height;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw Error('2D canvas unavailable');
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,cv.width,cv.height).data;
  const volume=new Uint8Array(nx*ny*nz*4);
  for(let z=0;z<nz;z++){
    const tileX=(z%cols)*nx,tileY=Math.floor(z/cols)*ny;
    for(let y=0;y<ny;y++){
      const src=4*((tileY+ny-1-y)*cv.width+tileX);
      const dest=4*((z*ny+y)*nx);
      volume.set(pixels.subarray(src,src+nx*4),dest);
    }
  }
  return volume;
}
async function imageFromUrl(url) {
  const img=new Image();img.decoding='async';
  img.src=url;
  await img.decode();return img;
}
async function loadSingleFrame(THREE, base, path) {
  const metaUrl=new URL(path,base);
  const response=await fetch(metaUrl);
  if(!response.ok)throw Error(`Cannot load sprite stack ${metaUrl}: ${response.status}`);
  const manifest=await response.json();
  if(manifest.format!=='monster-sprite-stack-v2')throw Error('Invalid sprite stack asset');
  const [nx,ny,nz]=manifest.dimensions;
  const atlas=await imageFromUrl(new URL(manifest.atlas,metaUrl).href);
  if(atlas.width!==manifest.atlasCols*nx||atlas.height!==manifest.atlasRows*ny)
    throw Error('Atlas geometry does not match sprite stack');
  const bytes=readAtlasIntoVolume(atlas,manifest);
  const texture=new THREE.Data3DTexture(bytes,nx,ny,nz);
  texture.format=THREE.RGBAFormat;
  texture.type=THREE.UnsignedByteType;
  texture.minFilter=THREE.LinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.wrapS=texture.wrapT=texture.wrapR=THREE.ClampToEdgeWrapping;
  texture.unpackAlignment=1;
  texture.generateMipmaps=false;
  texture.needsUpdate=true;
  let surfaceTexture=null;
  if(manifest.surfaceAtlas){
    const surfaceImg=await imageFromUrl(new URL(manifest.surfaceAtlas,metaUrl).href);
    if(surfaceImg.width!==manifest.atlasCols*nx || surfaceImg.height!==manifest.atlasRows*ny)
      throw Error('Normal/roughness atlas dimensions do not match body stack');
    const maps=readAtlasIntoVolume(surfaceImg,manifest);
    surfaceTexture=new THREE.Data3DTexture(maps,nx,ny,nz);
    surfaceTexture.format=THREE.RGBAFormat;
    surfaceTexture.type=THREE.UnsignedByteType;
    surfaceTexture.minFilter=THREE.LinearFilter;
    surfaceTexture.magFilter=THREE.LinearFilter;
    surfaceTexture.unpackAlignment=1;
    surfaceTexture.generateMipmaps=false;
    surfaceTexture.wrapS=surfaceTexture.wrapT=surfaceTexture.wrapR=THREE.ClampToEdgeWrapping;
    surfaceTexture.needsUpdate=true;
  }
  return {texture,surfaceTexture,manifest};
}
export async function loadSpriteStackClip(THREE, clipUrl, options={}) {
  const base=new URL(clipUrl, document.baseURI);
  const res=await fetch(base);
  if(!res.ok)throw Error(`Cannot load sprite stack clip (${res.status})`);
  const clip=await res.json();
  if(clip.format!=='monster-sprite-stack-clip-v2')throw Error('Incorrect sprite stack clip format');
  if(!clip.frames?.length)throw Error('Empty sprite clip');
  const [dx,dy,dz]=clip.dimensions??[];
  const maxMB=options.maxCPUVolumeMB??160;
  if(![dx,dy,dz].every(x=>Number.isInteger(x)&&x>0&&x<=512))throw Error('Invalid sprite volume');
  const upperMB=clip.frames.length*dx*dy*dz*8/1048576; // RGBA + normals/roughness
  if(upperMB>maxMB)throw Error(`Sprite stacks need up to ${upperMB.toFixed(1)} MiB uncompressed; reduce poses/resolution`);
  const files=await Promise.all(clip.frames.map(f=>loadSingleFrame(THREE,base,f.path)));
  const main=files[0].manifest;
  for(const {manifest} of files){
    if(JSON.stringify(manifest.dimensions)!==JSON.stringify(main.dimensions)||
       JSON.stringify(manifest.spacing)!==JSON.stringify(main.spacing)||
       JSON.stringify(manifest.pivot)!==JSON.stringify(main.pivot))
       throw Error('Pose stacking cannot move or scale pivot; clip rejected');
  }
  const [nx,ny,nz]=main.dimensions;
  const [sx,sy,sz]=main.spacing;
  const geometry=new THREE.BoxGeometry(nx*sx,ny*sy,nz*sz);
  const uniform={
    uVolume:{value:files[0].texture},
    uSurface:{value:files[0].surfaceTexture || files[0].texture},
    uHasSurface:{value:!!files[0].surfaceTexture},
    uWetness:{value:Math.max(0,Math.min(1,Number(options.wetness ?? 0.0)))},
    uAmbient:{value:Math.max(0,Math.min(1.5,Number(options.ambient ?? 0.35)))},
    uDimensions:{value:new THREE.Vector3(nx,ny,nz)},
    uVoxelSize:{value:new THREE.Vector3(sx,sy,sz)},
    uCameraLocal:{value:new THREE.Vector3()},
    uLightDirection:{value:new THREE.Vector3(0.42,-0.55,0.8).normalize()},
    uAlphaThreshold:{value:0.46},
    uStep:{value:Math.min(sx,sy,sz)*Math.max(0.25,Math.min(2,Number(options.stepScale)||0.75))},
  };
  const mat=new THREE.ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,
    uniforms:uniform,glslVersion:THREE.GLSL3,side:THREE.FrontSide,transparent:false,
    depthTest:true,depthWrite:true});
  const mesh=new THREE.Mesh(geometry,mat);
  mesh.position.set(...main.pivot);
  mesh.frustumCulled=true;
  const inverse=new THREE.Matrix4(),localCamera=new THREE.Vector3();
  const worldLight=new THREE.Vector3(...(options.lightDirection ?? [0.42,0.80,0.45])).normalize();
  const normalMatrix=new THREE.Matrix3();
  mesh.onBeforeRender=(_,scene,camera)=>{
    inverse.copy(mesh.matrixWorld).invert();
    localCamera.copy(camera.position).applyMatrix4(inverse);
    uniform.uCameraLocal.value.copy(localCamera);
    normalMatrix.setFromMatrix4(inverse);
    uniform.uLightDirection.value.copy(worldLight).applyMatrix3(normalMatrix).normalize();
  };
  const group=new THREE.Group();group.name='MONSTER_SPRITE_STACK';group.add(mesh);
  // Source and slice volume are +Z-up; Three.js games are usually +Y-up.
  // Leave unchanged only when the game explicitly uses +Z-up.
  if(options.worldUp!=='Z') group.rotation.x=-Math.PI/2;
  let playing=false,elapsed=0,frame=0;
  const duration=Number(clip.durationSeconds)||files.length/(Number(clip.fps)||12);
  if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid clip duration');
  const setFrame=(index)=>{
    if(!Number.isInteger(index)||index<0||index>=files.length)throw RangeError('Invalid pose frame');
    frame=index;uniform.uVolume.value=files[index].texture;
    uniform.uHasSurface.value=!!files[index].surfaceTexture;
    uniform.uSurface.value=files[index].surfaceTexture||files[index].texture;
    return frame;
  };
  const setTime=(seconds)=>{
    if(!Number.isFinite(seconds))throw RangeError('Invalid timeline seconds');
    elapsed=((seconds%duration)+duration)%duration;
    let idx;
    if(clip.frames.every(f=>typeof f.timeSeconds==='number')){
      idx=0;
      for(let i=1;i<clip.frames.length;i++)if(clip.frames[i].timeSeconds<=elapsed)idx=i;
    }else idx=Math.min(files.length-1,Math.floor(elapsed/duration*files.length));
    setFrame(idx);
    return idx;
  };
  // A non-idle clip (e.g., attack) is never played on its own.
  const api={group,mesh,clip,frameCount:files.length,setFrame,
    play(){playing=true;},pause(){playing=false;},stop(){playing=false;elapsed=0;setFrame(0);},
    update(deltaSeconds){if(!playing||files.length<2)return;
      elapsed=Math.max(0,elapsed+Math.min(0.25,Math.max(0,deltaSeconds)));
      setFrame(Math.floor(elapsed*clip.fps)%files.length);
    },
    dispose(){playing=false;files.forEach(x=>x.texture.dispose());mat.dispose();geometry.dispose();}
  };
  return api;
}

/** Load a whole monster's verified sprite-stacked animation library.
 *
 * First clip defaults to IDLE_BREATH or STATIC. User interactions call
 * `await actor.play('STALK_LOOP')` or `await actor.play('GRAB_ATTACK')`.
 * No unrequested attack, no replacement of the monster's identity.
 */
export async function loadSpriteStackLibrary(THREE, libraryUrl, options={}) {
  const url=new URL(libraryUrl,document.baseURI);
  const res=await fetch(url);
  if(!res.ok)throw Error(`Cannot load sprite-stack library (${res.status})`);
  const lib=await res.json();
  if(lib.format!=='monster-sprite-stack-library-v2')throw Error('Not a sprite-stack library');
  const names=Object.keys(lib.clips);
  if(!names.length)throw Error('Sprite stack library is empty');
  const cache=new Map();
  const maxCache=Math.max(1,Math.min(4,options.maxCachedClips??1));
  async function get(name){
    if(!Object.prototype.hasOwnProperty.call(lib.clips,name))throw Error(`Unknown action ${name}`);
    if(!cache.has(name))cache.set(name,loadSpriteStackClip(THREE,new URL(lib.clips[name],url).href,options));
    return await cache.get(name);
  }
  const group=new THREE.Group();group.name='MONSTER_ANATOMY_STACK_LIBRARY';
  let currentName=lib.defaultClip||names[0];
  let actor=await get(currentName);group.add(actor.group);
  const controller={group,clips:names,
    get clip(){return currentName;},
    get timeSeconds(){return actor.timeSeconds;},
    get durationSeconds(){return actor.durationSeconds;},
    get playing(){return actor.playing;},
    get frame(){return actor.frame;},
    setTime(seconds){return actor.setTime(seconds);},
    async select(name){
      const next=await get(name);
      if(next!==actor){
        if(JSON.stringify(next.clip.dimensions)!==JSON.stringify(actor.clip.dimensions) ||
           JSON.stringify(next.clip.spacing)!==JSON.stringify(actor.clip.spacing) ||
           JSON.stringify(next.clip.pivot)!==JSON.stringify(actor.clip.pivot))
          throw Error('Switch would jump scale/pivot; refusing mismatched sprite action');
        actor.pause();group.remove(actor.group);
        actor=next;currentName=name;
        actor.stop();group.add(actor.group);
      }
      // Default retains one whole animation clip in memory; no uncontrolled
      // pose-texture accumulation on phones during action transitions.
      for(const [oldName,task] of [...cache]){
        if(cache.size<=maxCache)break;
        if(oldName===currentName)continue;
        cache.delete(oldName);
        (await task).dispose();
      }
      return actor;
    },
    async play(name){if(name)await this.select(name);actor.play();return actor;},
    pause(){actor.pause();},
    stop(){actor.stop();},
    update(dt){actor.update(dt);},
    dispose(){for(const task of cache.values())task.then(x=>x.dispose()).catch(()=>{});cache.clear();group.clear();}
  };
  // On creation hold first frame; game may explicitly start idle in its loop.
  return controller;
}
