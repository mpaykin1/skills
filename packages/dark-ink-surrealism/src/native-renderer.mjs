// Dedicated WebGL2 renderer for Living Ink. Geometry/math objects are retained from Three r160.
import {Matrix4, Vector3, Frustum, Color, Vector4, BackSide, DoubleSide, HalfFloatType, LinearFilter, NearestFilter} from 'three';
export class WebGLRenderer{
 constructor({canvas,antialias=false,powerPreference='high-performance'}){
  this.domElement=canvas;this.gl=canvas.getContext('webgl2',{antialias,powerPreference,alpha:false,depth:true,stencil:false});
  if(!this.gl)throw Error('WebGL2 unavailable');const g=this.gl;
  this.gl.getExtension('EXT_color_buffer_float');this.gl.getExtension('OES_texture_float_linear');
  this.target=null;this.targets=new WeakMap();this.textures=new WeakMap();this.geometry=new WeakMap();this.programs=new Map();this.ratio=1;this.autoClear=true;this.xr={enabled:false};this.shadowMap={autoUpdate:false};this.color=new Color(0);
  this.state={buffers:{depth:{setMask:v=>g.depthMask(v)}},viewport:v=>g.viewport(v.x,v.y,v.z,v.w)};
  this.info={render:{calls:0,triangles:0,lines:0,points:0}};this.native=true;g.clearDepth(1);g.depthFunc(g.LEQUAL);g.frontFace(g.CCW);
 }
 getContext(){return this.gl}setClearColor(c){this.color.set(c)}setPixelRatio(r){this.ratio=r}
 setSize(w,h,style=true){const c=this.domElement;c.width=Math.floor(w*this.ratio);c.height=Math.floor(h*this.ratio);if(style){c.style.width=w+'px';c.style.height=h+'px'}if(!this.target)this.gl.viewport(0,0,c.width,c.height);}
 getRenderTarget(){return this.target}
 makeTarget(t){
  const g=this.gl;let o=this.targets.get(t);
  if(o&&o.w===t.width&&o.h===t.height)return o;
  if(o){g.deleteTexture(o.tex);g.deleteFramebuffer(o.fb);if(o.depth)g.deleteRenderbuffer(o.depth)}
  const fb=g.createFramebuffer(),tex=g.createTexture(),half=t.texture.type===HalfFloatType;
  g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,half?g.RGBA16F:g.RGBA8,t.width,t.height,0,g.RGBA,half?g.HALF_FLOAT:g.UNSIGNED_BYTE,null);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,t.texture.minFilter===NearestFilter?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,t.texture.magFilter===NearestFilter?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
  let depth=null;if(t.depthBuffer){depth=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,depth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,t.width,t.height);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth);}
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Native framebuffer incomplete');
  o={fb,tex,depth,w:t.width,h:t.height};this.targets.set(t,o);this.textures.set(t.texture,{tex,target:true});return o;
 }
 setRenderTarget(t){this.target=t;const g=this.gl,o=t?this.makeTarget(t):null;g.bindFramebuffer(g.FRAMEBUFFER,o?.fb||null);g.viewport(0,0,t?t.width:this.domElement.width,t?t.height:this.domElement.height)}
 clear(){const g=this.gl;g.depthMask(true);g.colorMask(true,true,true,true);g.clearColor(this.color.r,this.color.g,this.color.b,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)}
 texture(t){
  const g=this.gl;let o=this.textures.get(t);if(o&&(o.target||o.version===t.version))return o.tex;
  if(!o)o={tex:g.createTexture()};g.bindTexture(g.TEXTURE_2D,o.tex);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,!!t.flipY);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!t.premultiplyAlpha);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,t.image);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,t.minFilter===NearestFilter?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,t.magFilter===NearestFilter?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);o.version=t.version;this.textures.set(t,o);return o.tex;
 }
 program(m){
  const g=this.gl,basic=!m.isShaderMaterial;
  const vs=basic?'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}':m.vertexShader;
  const fs=basic?'uniform vec3 diffuse;uniform float opacity;void main(){gl_FragColor=vec4(diffuse,opacity);}':m.fragmentShader;
  const key=vs+'\0'+fs;let p=this.programs.get(key);if(p)return p;
  const base='#version 300 es\nprecision highp float;\nprecision highp int;\n';
  const vh=base+'#define attribute in\n#define varying out\n#define texture2D texture\nuniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;\nuniform vec3 cameraPosition;\nin vec3 position,normal;\nin vec2 uv;\n';
  const fh=base+'#define varying in\n#define texture2D texture\nout highp vec4 fragColor;\n#define gl_FragColor fragColor\nuniform mat4 viewMatrix;\nuniform vec3 cameraPosition;\n';
  const compile=(type,src)=>{let sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error('Native GLSL: '+g.getShaderInfoLog(sh));return sh};
  let v=compile(g.VERTEX_SHADER,vh+vs),f=compile(g.FRAGMENT_SHADER,fh+fs),pr=g.createProgram();g.attachShader(pr,v);g.attachShader(pr,f);g.linkProgram(pr);g.deleteShader(v);g.deleteShader(f);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));
  let attrs=[],unis=[];for(let i=0;i<g.getProgramParameter(pr,g.ACTIVE_ATTRIBUTES);i++){let a=g.getActiveAttrib(pr,i);attrs.push({name:a.name,loc:g.getAttribLocation(pr,a.name)});}
  for(let i=0;i<g.getProgramParameter(pr,g.ACTIVE_UNIFORMS);i++){let a=g.getActiveUniform(pr,i);unis.push({name:a.name,type:a.type,loc:g.getUniformLocation(pr,a.name)});}
  p={pr,attrs,unis,basic};this.programs.set(key,p);return p;
 }
 buffer(a,index=false){
  const g=this.gl;let o=this.geometry.get(a);if(!o)o={b:g.createBuffer(),version:-1};
  const target=index?g.ELEMENT_ARRAY_BUFFER:g.ARRAY_BUFFER;g.bindBuffer(target,o.b);
  if(o.version!==a.version){g.bufferData(target,a.array,g.STATIC_DRAW);o.version=a.version;this.geometry.set(a,o);}return o.b;
 }
 render(scene,camera){
  const g=this.gl;scene.updateMatrixWorld();if(camera.parent===null)camera.updateMatrixWorld();const pv=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),fr=new Frustum().setFromProjectionMatrix(pv),cp=new Vector3().setFromMatrixPosition(camera.matrixWorld),opaque=[],transparent=[];
  function walk(o,group=0){if(!o.visible)return;if(o.isGroup)group=o.renderOrder;
   if(o.isMesh||o.isLine||o.isPoints){const m=o.material;if(m.visible&&(!o.frustumCulled||fr.intersectsObject(o))){let v=new Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(pv);(m.transparent?transparent:opaque).push({o,m,z:v.z,group});}}
   for(const c of o.children)walk(c,group);}
  walk(scene);opaque.sort((a,b)=>a.group-b.group||a.o.renderOrder-b.o.renderOrder||a.m.id-b.m.id||a.z-b.z||a.o.id-b.o.id);transparent.sort((a,b)=>a.group-b.group||a.o.renderOrder-b.o.renderOrder||b.z-a.z||a.o.id-b.o.id);
  if(this.autoClear)this.clear();
  for(const {o,m} of opaque.concat(transparent)){
   if(!o.visible)continue;o.onBeforeRender(this,scene,camera,o.geometry,m,null);
   this.draw(o,m,camera,cp);
  }
 }
 draw(o,m,camera,cp){
  const g=this.gl,p=this.program(m),geo=o.geometry;g.useProgram(p.pr);
  if(m.depthTest)g.enable(g.DEPTH_TEST);else g.disable(g.DEPTH_TEST);g.depthMask(m.depthWrite);g.colorMask(m.colorWrite,m.colorWrite,m.colorWrite,m.colorWrite);
  if(m.side===DoubleSide)g.disable(g.CULL_FACE);else{g.enable(g.CULL_FACE);g.cullFace(m.side===BackSide?g.FRONT:g.BACK);}
  if(m.transparent){g.enable(g.BLEND);g.blendEquationSeparate(g.FUNC_ADD,g.FUNC_ADD);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);}else g.disable(g.BLEND);
  const mv=new Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
  let unit=0;for(const u of p.unis){let v;
   switch(u.name){case'modelMatrix':v=o.matrixWorld;break;case'modelViewMatrix':v=mv;break;case'viewMatrix':v=camera.matrixWorldInverse;break;case'projectionMatrix':v=camera.projectionMatrix;break;case'cameraPosition':v=cp;break;case'diffuse':v=m.color;break;case'opacity':v=m.opacity;break;default:v=m.uniforms?.[u.name]?.value;}
   if(v===undefined||v===null)continue;
   switch(u.type){case g.FLOAT:g.uniform1f(u.loc,v);break;case g.FLOAT_VEC2:g.uniform2f(u.loc,v.x,v.y);break;case g.FLOAT_VEC3:g.uniform3f(u.loc,v.isColor?v.r:v.x,v.isColor?v.g:v.y,v.isColor?v.b:v.z);break;case g.FLOAT_VEC4:g.uniform4f(u.loc,v.x,v.y,v.z,v.w);break;case g.FLOAT_MAT4:g.uniformMatrix4fv(u.loc,false,v.elements);break;case g.SAMPLER_2D:g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,this.texture(v));g.uniform1i(u.loc,unit++);break;case g.BOOL:case g.INT:g.uniform1i(u.loc,v?Number(v):0);break;default:throw Error('Unknown uniform '+u.name);}
  }
  for(const a of p.attrs){const v=geo.attributes[a.name];if(!v){g.disableVertexAttribArray(a.loc);g.vertexAttribDivisor(a.loc,0);g.vertexAttrib4f(a.loc,0,0,0,1);continue;}this.buffer(v);g.enableVertexAttribArray(a.loc);g.vertexAttribPointer(a.loc,v.itemSize,g.FLOAT,v.normalized,0,0);g.vertexAttribDivisor(a.loc,v.isInstancedBufferAttribute?v.meshPerAttribute:0);}
  const mode=o.isPoints?g.POINTS:o.isLineSegments?g.LINES:o.isLine?g.LINE_STRIP:g.TRIANGLES,idx=geo.index,n=idx?idx.count:geo.attributes.position.count,inst=geo.isInstancedBufferGeometry?geo.instanceCount:0;
  if(idx){this.buffer(idx,true);const type=idx.array instanceof Uint32Array?g.UNSIGNED_INT:g.UNSIGNED_SHORT;if(inst)g.drawElementsInstanced(mode,n,type,0,inst);else g.drawElements(mode,n,type,0);}else if(inst)g.drawArraysInstanced(mode,0,n,inst);else g.drawArrays(mode,0,n);
  for(const a of p.attrs){g.disableVertexAttribArray(a.loc);g.vertexAttribDivisor(a.loc,0);}this.info.render.calls++;
 }
}
