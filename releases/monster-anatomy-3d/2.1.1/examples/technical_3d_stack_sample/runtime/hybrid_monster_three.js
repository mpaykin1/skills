/** Monster Anatomy 3D — HYBRID 3D + VOLUMETRIC SPRITE STACKING.
 *
 * Visible anatomy: CPU-baked independent RGBA XYZ volumes for each rig pose.
 * Hidden original GLB: one MONSTER_RIG for spatially correct attachments,
 * dynamic shadow casting and collision source geometry. Source body NEVER
 * appears as a second visible hero or a separate animation.
 *
 * Dependencies: the same installed Three.js instance, GLTFLoader from its
 * addons, and WebGL2. Requires local game assets and a server; no CDN usage.
 *
 * import * as THREE from 'three';
 * import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
 * import {loadHybridMonster} from './hybrid_monster_three.js';
 * const hero=await loadHybridMonster(THREE,{
 *   GLTFLoader,libraryUrl:'/monster/library.json',
 *   attachmentPrefix:'HYBRID_3D_', strictAnimation:true,
 * });
 * scene.add(hero.group);
 * await hero.play('IDLE_BREATH');
 * // All other actions only on game input, no unsolicited attack.
 * hero.update(deltaSeconds);
 */
import {loadSpriteStackLibrary} from './sprite_stack_three.js';

function absUrl(relative,base){return new URL(relative,new URL(base,document.baseURI)).href;}
function isBodyMesh(obj){return !!obj.isMesh || !!obj.isSkinnedMesh;}
function traverseParentsNamed(obj,prefix,root){
  let cur=obj;
  while(cur && cur!==root){if(cur.name?.startsWith(prefix))return true;cur=cur.parent;}
  return false;
}
function readonlyShadowMaterial(obj,disposables){
  const shadowMat=mat=>{
    const copy=mat.clone();
    copy.colorWrite=false;
    copy.depthWrite=false;
    copy.depthTest=false;
    // Keep all original maps, morph/skinning flags and alpha discard behavior.
    disposables.add(copy);
    return copy;
  };
  obj.material=Array.isArray(obj.material)?obj.material.map(shadowMat):shadowMat(obj.material);
  obj.castShadow=true;
  obj.receiveShadow=false;
  obj.frustumCulled=false;
  obj.userData.monsterHybridShadowOnly=true;
}
function ensureComparableBounds(THREE,stackGroup,sourceMeshes,tolerance=0.40){
  stackGroup.updateMatrixWorld(true);
  const a=new THREE.Box3().setFromObject(stackGroup);
  const b=new THREE.Box3();
  for(const mesh of sourceMeshes){
    mesh.updateWorldMatrix(true,false);
    b.union(new THREE.Box3().setFromObject(mesh));
  }
  if(a.isEmpty()||b.isEmpty())throw Error('Cannot align empty 3D and sprite-stack objects');
  const as=a.getSize(new THREE.Vector3()),bs=b.getSize(new THREE.Vector3());
  const ac=a.getCenter(new THREE.Vector3()),bc=b.getCenter(new THREE.Vector3());
  const scale=Math.max(as.length(),bs.length(),1e-4);
  if(Math.abs(as.length()-bs.length())/scale>tolerance||ac.distanceTo(bc)/scale>tolerance)
    throw Error('3D rig and sprite stack have incompatible model scale/pivot; refusing desynchronized hero');
}

/** Load sprite-stacked hero + original skinned GLB.
 *  `attachmentPrefix` selects objects already authored and bone-parented in GLB;
 *  they are rendered as actual 3D, with their original materials and animation.
 *  The scene is kept together under one returned root.
 */
export async function loadHybridMonster(THREE, options={}){
  if(!THREE?.AnimationMixer||!THREE?.Box3)throw Error('Pass an actual Three.js namespace');
  if(!options.GLTFLoader)throw Error('Pass the original Three.js GLTFLoader class');
  if(!options.libraryUrl)throw Error('Missing sprite-stack libraryUrl');
  const libUrl=absUrl(options.libraryUrl,document.baseURI);
  const metaResponse=await fetch(libUrl);
  if(!metaResponse.ok)throw Error('Hybrid manifest missing: '+libUrl);
  const library=await metaResponse.json();
  if(library.format!=='monster-sprite-stack-library-v2')throw Error('Unrecognized hybrid library');
  const rigUrl=options.glbUrl||library.hybrid?.rigGlb;
  if(!rigUrl)throw Error('No original animated rig GLB available; cannot claim a hybrid build');
  const rigGLB=absUrl(rigUrl,options.glbUrl?document.baseURI:libUrl);
  const stack=await loadSpriteStackLibrary(THREE,libUrl,{
    worldUp:options.worldUp??'Y',wetness:options.wetness??0.0,
    lightDirection:options.lightDirection??[0.42,0.80,0.45],
    ambient:options.ambient??0.35,stepScale:options.stepScale??0.75,
    maxCachedClips:options.maxCachedClips??1, maxCPUVolumeMB:options.maxCPUVolumeMB??160,
  });
  const loader=options.loader??new options.GLTFLoader();
  if(options.meshoptDecoder)loader.setMeshoptDecoder(options.meshoptDecoder);
  if(options.dracoLoader)loader.setDRACOLoader(options.dracoLoader);
  if(options.ktx2Loader)loader.setKTX2Loader(options.ktx2Loader);
  let gltf;
  try{gltf=await loader.loadAsync(rigGLB);}
  catch(err){stack.dispose();throw err;}
  const original=gltf.scene;
  original.name='MONSTER_RIG_INVISIBLE_SHADOW_AND_ATTACHMENTS';
  const mix=new THREE.AnimationMixer(original);
  const available=new Map((gltf.animations??[]).map(a=>[a.name,a]));
  const prefix=options.attachmentPrefix??library.hybrid?.attachmentPrefix??'HYBRID_3D_';
  const collisionPrefix=options.colliderPrefix??'COLLIDER_';
  const attachmentMeshes=[];
  const colliderMeshes=[];
  const hiddenMeshes=[];
  const ownMaterials=new Set();
  original.traverse(obj=>{
    if(!isBodyMesh(obj))return;
    if(traverseParentsNamed(obj,collisionPrefix,original)){
      obj.visible=false;
      colliderMeshes.push(obj);
      return;
    }
    if(traverseParentsNamed(obj,prefix,original)){
      obj.castShadow=true;
      attachmentMeshes.push(obj);
    }else{
      readonlyShadowMaterial(obj,ownMaterials);
      hiddenMeshes.push(obj);
    }
  });
  if(!hiddenMeshes.length)throw Error('Rig GLB has no body mesh to provide 3D shadow/physics reference');
  const group=new THREE.Group();group.name='MONSTER_HYBRID_SINGLE_CHARACTER';
  group.add(stack.group);group.add(original);
  // In the GLB importer, +Y is up. The stack loader transforms Blender +Z to +Y.
  // Compare before accepting attachments or dynamics to prevent double-hero offsets.
  if(options.strictBounds!==false)ensureComparableBounds(THREE,stack.group,hiddenMeshes,options.boundsTolerance??0.40);

  const clipMap=options.clipMap??{};
  let currentAction=null;
  let currentName=stack.clip;
  const actionCache=new Map();
  function clipFor(name){
    const mapped=Object.hasOwn(clipMap,name)?clipMap[name]:name;
    const anim=available.get(mapped);
    // STATIC is allowed to be a non-animated mesh; real motion is not invented.
    if(!anim && name!=='STATIC' && options.strictAnimation!==false)
      throw Error(`Missing original GLB animation '${mapped}' for sprite-stacked '${name}'`);
    return anim;
  }
  function selectRigAction(name){
    const anim=clipFor(name); // fail before interrupting a running clip
    mix.stopAllAction();
    currentAction=null;
    if(anim){
      const action=actionCache.get(anim.name)??mix.clipAction(anim);
      actionCache.set(anim.name,action);
      action.reset().setLoop(THREE.LoopRepeat,Infinity).play();
      currentAction=anim;
    }
    currentName=name;
    syncRigPose();
  }
  function syncRigPose(){
    if(currentAction){
      const duration=stack.durationSeconds;
      const originalDuration=currentAction.duration;
      if(!(duration>0 && originalDuration>0))throw Error('Invalid cross-representation animation duration');
      const phase=stack.timeSeconds/duration;
      mix.setTime(phase*originalDuration);
    }
    original.updateMatrixWorld(true);
  }
  // A sampled clip must map to the source rig in strict mode. Never crossfade
  // arbitrary uncorrelated actions or play attacks during idle on load.
  clipFor(currentName);
  selectRigAction(currentName);
  let destroyed=false;
  const controller={
    group,stack,source:original,rigGLB,attachmentMeshes,colliderMeshes,
    get clips(){return stack.clips;},get clip(){return currentName;},
    get timeSeconds(){return stack.timeSeconds;},get frame(){return stack.frame;},
    get animations(){return [...available.keys()];},
    async select(name){
      if(destroyed)throw Error('Hybrid monster has been disposed');
      clipFor(name);
      await stack.select(name);
      selectRigAction(name);
    },
    async play(name){
      if(destroyed)throw Error('Hybrid monster has been disposed');
      if(name)await this.select(name);
      stack.play();syncRigPose();
    },
    pause(){stack.pause();syncRigPose();},
    stop(){stack.stop();mix.setTime(0);syncRigPose();},
    setTime(seconds){stack.setTime(seconds);syncRigPose();},
    update(dt){
      if(destroyed)return;
      stack.update(dt);
      syncRigPose();
    },
    /** A 3D claw, horn, weapon or FX authored elsewhere, keyed to SAME bone. */
    attachToBone(boneName,object){
      const bone=original.getObjectByName(boneName);
      if(!bone?.isBone)throw Error('Original MONSTER_RIG bone not found: '+boneName);
      if(!object?.isObject3D)throw Error('Pass an actual Three.js object');
      bone.add(object);return object;
    },
    getBone(name){const bone=original.getObjectByName(name);return bone?.isBone?bone:null;},
    setWetness(value){
      const v=Number(value);if(!Number.isFinite(v)||v<0||v>1)throw RangeError('wetness must be 0..1');
      stack.group.traverse(o=>{if(o.isMesh&&o.material?.uniforms?.uWetness)o.material.uniforms.uWetness.value=v;});
    },
    setQuality(level){
      const scale=level==='mobile'?1.25:level==='high'?0.5:level==='medium'?0.75:null;
      if(scale===null)throw Error('quality must be mobile, medium or high');
      stack.group.traverse(o=>{
        if(o.isMesh&&o.material?.uniforms?.uStep){
          const s=o.material.uniforms.uVoxelSize.value;
          o.material.uniforms.uStep.value=Math.min(s.x,s.y,s.z)*scale;
        }
      });
    },
    dispose(){
      if(destroyed)return;
      destroyed=true;
      stack.dispose();mix.stopAllAction();mix.uncacheRoot(original);
      ownMaterials.forEach(m=>m.dispose());group.remove(original);group.remove(stack.group);
    }
  };
  return controller;
}
