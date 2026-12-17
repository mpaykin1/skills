import {MOTION,LOOK,VERTEX,FRAGMENT,causticAtlas,waveAtlas} from './living-masses-core.mjs';
import {attachThree,supported} from './living-masses-adapters.mjs';
export const families=Object.freeze(Object.keys(MOTION)),materials=Object.freeze(Object.keys(LOOK));
function replaceOnce(s,a,b){if(s.split(a).length!==2)throw Error('Reference shader changed: '+a);return s.replace(a,b);}
export function shaderPair({terrainGLSL}={}){
 let v=replaceOnce(VERTEX,'vec4 project(vec3 p){','uniform mat4 lmViewProjection;\nvec4 lmLegacyProject(vec3 p){');
 v=replaceOnce(v,'layout(location=0) in vec4 p;', 'vec4 project(vec3 p){return lmViewProjection*vec4(p,1.);}\nlayout(location=0) in vec4 p;');
 let f=FRAGMENT;
 if(terrainGLSL){if(typeof terrainGLSL!=='string'||!terrainGLSL.includes('float lmHostHeight('))throw Error('Host terrain function required');for(const kind of ['v','f']){let s=kind==='v'?v:f;s=replaceOnce(s,'float groundH(vec2 p){',terrainGLSL+'\nfloat lmReferenceHeight(vec2 p){');s=replaceOnce(s,'float starLayer(', 'float groundH(vec2 p){return lmHostHeight(p);}\nfloat starLayer(');if(kind==='v')v=s;else f=s;}}
 return {vertex:v,fragment:f};
}
const defaults={t:0,lens:1,uL:160,uWater:-99,uHill:0,uRiver:0,uFog:0,uLight:1,uStars:0,uRidge:0,uSpeed:1,res:[1,1],eye:[0,3,8],fw:[0,0,-1],rt:[1,0,0],up:[0,1,0],uHaze:[.45,.55,.6],uTop:[.3,.45,.65],uSun:[.4,.8,.447],uSunCol:[1,.9,.75],uHero:[0,0,1,0],uWind:[1,.38,.23,.65],uFocus:[0,0],look:0,uTint:[1,1,1],uMoon:[0,.6,.8],uSunAt:[.4,.8,.447],uNight:0,uMoonOn:0,uDisc:1,mode:0,place:6,c0:[1,1,1],c1:[1,1,1],c2:[1,1,1],uPatch:0,uFrom:0,uTo:0,uShadow:0,uGlow:1,uGround:0};
const ints=new Set(['mode','look','place']);
const soft=new Set(['soft','streak','aurora','halo','beam']);
function group(g){if(!Object.hasOwn(MOTION,g.motion)||!Object.hasOwn(LOOK,g.look))throw Error('Unknown motion/material');
 if(g.decorative!==true||g.referenceMaterialApproved!==true)throw Error('Explicit decorative use and reference material approval required');
 if(!g.items?.length||g.items.length%8||!Array.from(g.items).every(Number.isFinite))throw Error('Invalid 8-float instances');
 if(g.items.some((x,i)=>i%8===3&&x<=0))throw Error('Positive instance scale required');
 if(!g.mesh?.length||g.mesh.length%12||!Array.from(g.mesh).every(Number.isFinite))throw Error('Expected nonindexed triangle xyzw vertices');
 if(!Array.isArray(g.colors)||g.colors.length!==3||g.colors.some(x=>x.length!==3||!x.every(Number.isFinite)))throw Error('Three explicit palette colors required');
 if((g.place??6)!==6&&g.hostPlacementApproved!==true)throw Error('Reference ground/wrap placement needs approval');
 if(g.motion==='ground'&&g.hostPlacementApproved!==true)throw Error('Terrain motion needs approval');
 return {...g,count:g.items.length/8,vertices:g.mesh.length/4,pass:soft.has(g.look)?'soft':'solid'};
}
function values(g){return {mode:MOTION[g.motion],look:LOOK[g.look],place:g.place??6,uL:g.area??160,uPatch:g.patch??0,uGlow:g.glow??1,uSpeed:g.speed??1,uFrom:g.from??0,uTo:g.to??0,uGround:g.motion==='ground'?1:0,c0:g.colors[0],c1:g.colors[1],c2:g.colors[2]};}
function frameCheck(f){if(!f||!Number.isFinite(f.t)||!f.lmViewProjection||f.lmViewProjection.length!==16||!['eye','fw','rt','up','res','uSun','uFocus','uWind','uHero','uNight'].every(k=>Object.hasOwn(f,k)))throw Error('Host time, camera, light and simulation uniforms required');}
export function makeThreeAtlases(THREE,glyphs){if(!glyphs?.isTexture)throw Error('Host 12-glyph atlas required');const make=a=>{let t=new THREE.DataTexture(a.data,a.size,a.size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};const c=make(causticAtlas()),w=make(waveAtlas());return {uCausticAtlas:c,uWaves:w,glyphs,dispose(){c.dispose();w.dispose();}};}
/** Full original reference material on explicitly approved decorative geometry only.
 *  i0/i1 carry the original world-space positions and semantic parameters. Identity mesh transform required.
 */
export function createThreeReferenceBatch(THREE,input,atlases,options={}){
 const g=group(input),pair=shaderPair(options),u=Object.fromEntries(Object.entries({...defaults,...values(g),lmViewProjection:new THREE.Matrix4(),uCausticAtlas:atlases.uCausticAtlas,uWaves:atlases.uWaves,glyphs:atlases.glyphs}).map(([k,v])=>[k,{value:v}]));
 const geo=new THREE.InstancedBufferGeometry(),p=new Float32Array(g.mesh),xyz=new Float32Array(g.vertices*3),a=new Float32Array(g.count*4),b=new Float32Array(g.count*4);
 for(let i=0;i<g.vertices;i++)xyz.set(p.subarray(i*4,i*4+3),i*3);
 for(let i=0;i<g.count;i++){a.set(g.items.slice(i*8,i*8+4),i*4);b.set(g.items.slice(i*8+4,i*8+8),i*4);}
 geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));geo.setAttribute('p',new THREE.BufferAttribute(p,4));geo.setAttribute('i0',new THREE.InstancedBufferAttribute(a,4));geo.setAttribute('i1',new THREE.InstancedBufferAttribute(b,4));geo.instanceCount=g.count;
 const strip=s=>s.replace(/^#version 300 es\s*/,'');
 const mat=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:strip(pair.vertex),fragmentShader:strip(pair.fragment),uniforms:u,transparent:g.pass==='soft',depthWrite:g.pass!=='soft',side:THREE.DoubleSide,blending:g.add?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:false});
 const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.userData.livingMassesReference=true;
 return {mesh,pass:g.pass,update(frame,density=1){frameCheck(frame);for(const [k,v] of Object.entries(frame)){if(u[k])u[k].value=k==='lmViewProjection'?u[k].value.fromArray(v):v;}geo.instanceCount=Math.floor(g.count*Math.max(0,Math.min(1,density)));},dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
/** Existing GL context, caller controls framebuffer, depth, blending, stencil and texture bindings. No RAF or clear. */
export function createNativePass(gl,options={}){
 const pair=shaderPair(options);let v,f,program;
 function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;}
 try{v=compile(gl.VERTEX_SHADER,pair.vertex);f=compile(gl.FRAGMENT_SHADER,pair.fragment);program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){if(program)gl.deleteProgram(program);throw e;}finally{if(v)gl.deleteShader(v);if(f)gl.deleteShader(f);}
 const loc=new Map(),batches=new Set();function at(k){if(!loc.has(k))loc.set(k,gl.getUniformLocation(program,k));return loc.get(k);}
 function upload(k,x){let l=at(k);if(l===null)return;if(k==='lmViewProjection')gl.uniformMatrix4fv(l,false,x);else if(ints.has(k)||['uCausticAtlas','uWaves','glyphs'].includes(k))gl.uniform1i(l,x);else if(typeof x==='number')gl.uniform1f(l,x);else if(x.length===2)gl.uniform2fv(l,x);else if(x.length===3)gl.uniform3fv(l,x);else if(x.length===4)gl.uniform4fv(l,x);}
 function add(input){const g=group(input),vao=gl.createVertexArray(),p=gl.createBuffer(),i=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.mesh),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.bindBuffer(gl.ARRAY_BUFFER,i);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.items),gl.STATIC_DRAW);for(let n=1;n<=2;n++){gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,4,gl.FLOAT,false,32,(n-1)*16);gl.vertexAttribDivisor(n,1);}gl.bindVertexArray(null);const b={g,vao,p,i,dispose(){if(!batches.delete(b))return;gl.deleteVertexArray(vao);gl.deleteBuffer(p);gl.deleteBuffer(i);}};batches.add(b);return b;}
 return {program,add,draw(batch,frame,{density=1,textureUnits,shadow=false}={}){if(!batches.has(batch))throw Error('Invalid batch');frameCheck(frame);if(!textureUnits||!['uCausticAtlas','uWaves','glyphs'].every(k=>Number.isInteger(textureUnits[k])))throw Error('Bind host textures first');gl.useProgram(program);for(const [k,x] of Object.entries({...defaults,...frame,...values(batch.g),...textureUnits,uShadow:shadow?1:0}))upload(k,x);gl.bindVertexArray(batch.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,batch.g.vertices,Math.floor(batch.g.count*Math.max(0,Math.min(1,density))));},dispose(){for(const b of [...batches])b.dispose();gl.deleteProgram(program);}};
}
const aliases={grass:['grass','reed','fern','трав','камыш','папоротник'],flag:['flag','banner','флаг','знамя'],rope:['rope','laundry','верев','верёв'],sea:['sea','ocean','море'],river:['river','water','река','вода'],flock:['flock','birds','стая','птиц'],school:['school of fish','fish school','косяк'],herd:['herd','стадо'],stream:['traffic','поток машин'],smoke:['smoke','дым'],mist:['mist','fog','туман'],snow:['snowfall','снегопад'],rain:['rain','дожд'],fire:['flame','fire','пламя','огонь'],firefly:['firefly','светляч'],mill:['windmill','мельниц'],kelp:['kelp','ламинар'],butterfly:['butterfly','бабоч'],lamp:['lantern','lamp','фонар'],jelly:['jellyfish','медуз']};
export function classifyScene(scene){const candidates=[];scene.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isSprite)return;const u=o.userData||{},protected_=o.isSkinnedMesh||o.morphTargetInfluences||u.collider||u.physicsBody||u.gameplay||u.protected||u.animated||u.livingMassesActive||u.livingMassesReference;const label=[o.name,u.semantic,u.category].filter(Boolean).join(' ').toLowerCase();let matches=Object.entries(aliases).filter(([,a])=>a.some(x=>label.includes(x))).map(([k])=>k);const exact=u.semanticMotion;if(Object.hasOwn(MOTION,exact))matches=[exact];const approved=!protected_&&u.decorative===true&&Object.hasOwn(MOTION,exact);candidates.push({object:o,family:matches.length===1?matches[0]:null,matches,approved,protected:!!protected_,action:protected_?'preserve':approved?'adapt':'review'});});return candidates;}

/** Apply only to explicitly approved semantics, keeping original materials. No heuristic-only edits. */
export function installRecognizedThree(THREE,scene,clock){
 const attached=[],pending=[];
 for(const c of classifyScene(scene)){
  if(c.protected)continue;
  const o=c.object,u=o.userData;
  let blocked=false;for(let p=o.parent;p;p=p.parent){const d=p.userData||{};if(d.protected||d.gameplay||d.physicsBody||d.collider||d.animated){blocked=true;break;}}
  if(blocked)continue;
  if(!c.approved||!supported.includes(c.family)||!o.isMesh){if(c.family)pending.push(c);continue;}
  const cfg=u.livingMasses||{};
  if(!Number.isFinite(cfg.base)||!Number.isFinite(cfg.span)||cfg.span<=0){pending.push({...c,reason:'Attachment bounds required'});continue;}
  try{attached.push(attachThree(THREE,o,clock,{...cfg,family:c.family}));}catch(e){pending.push({...c,reason:e.message});}
 }
 return {attached,pending,dispose(){for(const a of attached.reverse())a.dispose();attached.length=0;}};
}
