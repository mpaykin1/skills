import {groupExactImages,textureIdentity,rgbaStorageBytes} from './texture-identity.mjs';
// Original independent camera-space WebGL2 viewmodel, candidate until native QA.
// No integration into Industrial world; draw to private color/depth FBO and restore host GL state.
// Host must establish actual geometry clearance, projection and physically motivated light positions.
export const vertexSource=(max)=>`#version 300 es
precision highp float;
precision highp int;
layout(location=0)in vec3 aPosition;
layout(location=1)in vec3 aNormal;
layout(location=2)in vec2 aUV;
layout(location=3)in uvec4 aJoint;
layout(location=4)in vec4 aWeight;
layout(location=5)in vec4 aTangent;
uniform mat4 uProjection,uModel,uNode;
uniform mat4 uBones[${max}];
uniform vec4 uDQReal[17],uDQDual[17];
uniform bool uRuntimeDQS,uSkinned,uHasTangent;
mat4 dqs(){
 vec4 r=vec4(0),d=vec4(0),base=uDQReal[aJoint.x];
 for(int i=0;i<4;i++){int j=int(aJoint[i]);float w=aWeight[i];float sg=dot(base,uDQReal[j])<0.?-1.:1.;r+=w*sg*uDQReal[j];d+=w*sg*uDQDual[j];}
 float n=max(length(r),1e-8);r/=n;d/=n;
 vec3 v=r.xyz,t=2.*(r.w*d.xyz-d.w*v+cross(v,d.xyz));
 vec3 x=vec3(1,0,0),y=vec3(0,1,0),z=vec3(0,0,1);
 x+=2.*cross(v,cross(v,x)+r.w*x);y+=2.*cross(v,cross(v,y)+r.w*y);z+=2.*cross(v,cross(v,z)+r.w*z);
 return mat4(vec4(x,0),vec4(y,0),vec4(z,0),vec4(t,1));
}
out vec3 vPosition,vNormal;
out vec4 vTangent;
out vec2 vUV;
void main(){
 mat4 S=uNode;
 if(uRuntimeDQS)S=dqs()*uNode; else if(uSkinned)S=(uBones[aJoint.x]*aWeight.x+uBones[aJoint.y]*aWeight.y+uBones[aJoint.z]*aWeight.z+uBones[aJoint.w]*aWeight.w)*uNode;
 mat4 M=uModel*S;vec4 p=M*vec4(aPosition,1.0);mat3 A=mat3(M);
 vec3 n=abs(determinant(A))>1e-10?transpose(inverse(A))*aNormal:A*aNormal;
 vPosition=p.xyz; vNormal=normalize(n); vec3 T=A*aTangent.xyz;T=T-vNormal*dot(vNormal,T);vTangent=uHasTangent?vec4(normalize(T),aTangent.w*sign(determinant(A))):vec4(0.0); vUV=aUV;gl_Position=uProjection*p;
}`;
export const fragmentSource=`#version 300 es
precision highp float;
in vec3 vPosition,vNormal;in vec4 vTangent;in vec2 vUV;out vec4 frag;
uniform sampler2D uBase,uMR,uNorm,uEmission,uAO,uSpec;
uniform vec4 uBaseFactor;
uniform vec3 uEmissionFactor,uSpecColor;
uniform float uMetal,uRough,uNormScale,uEmissionScale,uSpecFactor,uAlphaCutoff,uExposure;
uniform bool uAlphaMask,uHasTangent;
uniform vec3 uLightsP[3],uLightsC[3],uAmbient;
const float PI=3.14159265359;
vec3 linearToDisplay(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(0.0)),vec3(1.0/2.4))-.055,step(vec3(.0031308),c));}
vec3 safeNorm(vec3 v,vec3 d){float m=dot(v,v);return m>1e-14?v*inversesqrt(m):d;}
vec3 actualNormal(vec3 n){
 if(uHasTangent){vec3 T=safeNorm(vTangent.xyz-n*dot(n,vTangent.xyz),vec3(1,0,0));vec3 B=safeNorm(cross(n,T),vec3(0,1,0))*vTangent.w;vec3 map=texture(uNorm,vUV).xyz*2.-1.;map.xy*=uNormScale;return safeNorm(mat3(T,B,n)*map,n);}
 vec3 px=dFdx(vPosition),py=dFdy(vPosition);vec2 tx=dFdx(vUV),ty=dFdy(vUV);float det=tx.x*ty.y-tx.y*ty.x;
 if(abs(det)<1e-10)return n;
 vec3 T=(px*ty.y-py*tx.y)/det;T=safeNorm(T-n*dot(n,T),vec3(1,0,0));vec3 B=safeNorm(cross(n,T),vec3(0,1,0))*sign(det);
 vec3 map=texture(uNorm,vUV).xyz*2.-1.;map.xy*=uNormScale;
 return safeNorm(mat3(T,B,n)*map,n);
}
void main(){
 vec4 b=texture(uBase,vUV)*uBaseFactor;if(uAlphaMask&&b.a<uAlphaCutoff)discard;
 vec4 mr=texture(uMR,vUV);float metal=clamp(uMetal*mr.b,0.,1.),rough=clamp(uRough*mr.g,.065,1.);
 vec3 N=actualNormal(safeNorm(vNormal,vec3(0,0,1)));if(!gl_FrontFacing)N=-N;vec3 V=safeNorm(-vPosition,vec3(0,0,1));float Nv=max(dot(N,V),.0001);
 vec3 F0=mix(min(vec3(1.0),.04*uSpecColor)*uSpecFactor*texture(uSpec,vUV).a,b.rgb,metal);
 vec3 outL=uAmbient*b.rgb*(1.-metal)*texture(uAO,vUV).r;
 for(int i=0;i<3;i++){
  vec3 off=uLightsP[i]-vPosition;float dist2=max(dot(off,off),.0002);vec3 L=safeNorm(off,vec3(0,0,1));float Nl=max(dot(N,L),0.);if(Nl<=0.)continue;
  vec3 H=safeNorm(L+V,N);float Nh=max(dot(N,H),0.),Vh=max(dot(V,H),0.);
  float a=rough*rough,a2=a*a,d=Nh*Nh*(a2-1.)+1.;float D=a2/(PI*d*d+1e-8);
  float k=(rough+1.)*(rough+1.)*.125;float G=(Nv/(Nv*(1.-k)+k))*(Nl/(Nl*(1.-k)+k));
  vec3 F=F0+(1.-F0)*pow(1.-Vh,5.);vec3 spec=D*G*F/max(4.*Nv*Nl,.0001);
  vec3 diff=(1.-F)*(1.-metal)*b.rgb/PI;
  outL+=(diff+spec)*uLightsC[i]*(Nl/dist2);
 }
 outL+=texture(uEmission,vUV).rgb*uEmissionFactor*uEmissionScale;
 outL=outL*max(uExposure,0.);outL=outL/(1.+outL);
 frag=vec4(linearToDisplay(clamp(outL,0.,1.)),1.0);
}`;
export const compositeVS=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const compositeFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 frag;uniform sampler2D uLayer;
void main(){frag=texture(uLayer,uv);}`;
function assert(x,m){if(!x)throw Error('Hand viewmodel: '+m);}
function shader(gl,type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){let msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg);}return s;}
function program(gl,vs,fs){let p=gl.createProgram(),a=shader(gl,gl.VERTEX_SHADER,vs),b=shader(gl,gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);gl.deleteShader(a);gl.deleteShader(b);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){let e=gl.getProgramInfoLog(p);gl.deleteProgram(p);throw Error(e);}return p;}
const STATE_CAP=['DEPTH_TEST','CULL_FACE','BLEND','SCISSOR_TEST','POLYGON_OFFSET_FILL','STENCIL_TEST','RASTERIZER_DISCARD','SAMPLE_ALPHA_TO_COVERAGE','SAMPLE_COVERAGE','DITHER'];
function saved(gl){
 const get=n=>gl.getParameter(gl[n]),r={};for(const n of ['DRAW_FRAMEBUFFER_BINDING','READ_FRAMEBUFFER_BINDING','RENDERBUFFER_BINDING','VIEWPORT','SCISSOR_BOX','CURRENT_PROGRAM','VERTEX_ARRAY_BINDING','ARRAY_BUFFER_BINDING','ACTIVE_TEXTURE','DEPTH_WRITEMASK','DEPTH_FUNC','DEPTH_RANGE','COLOR_WRITEMASK','BLEND_SRC_RGB','BLEND_DST_RGB','BLEND_SRC_ALPHA','BLEND_DST_ALPHA','BLEND_EQUATION_RGB','BLEND_EQUATION_ALPHA','CULL_FACE_MODE','FRONT_FACE','COLOR_CLEAR_VALUE','DEPTH_CLEAR_VALUE','UNPACK_ALIGNMENT','UNPACK_FLIP_Y_WEBGL','UNPACK_PREMULTIPLY_ALPHA_WEBGL','UNPACK_COLORSPACE_CONVERSION_WEBGL','UNPACK_ROW_LENGTH','UNPACK_SKIP_PIXELS','UNPACK_SKIP_ROWS','PIXEL_UNPACK_BUFFER_BINDING'])r[n]=get(n);
 r.caps=Object.fromEntries(STATE_CAP.map(n=>[n,gl.isEnabled(gl[n])]));r.textures=[];r.samplers=[];for(let i=0;i<7;i++){gl.activeTexture(gl.TEXTURE0+i);r.textures.push(gl.getParameter(gl.TEXTURE_BINDING_2D));r.samplers.push(gl.getParameter(gl.SAMPLER_BINDING));}gl.activeTexture(r.ACTIVE_TEXTURE);return r;
}
function restore(gl,r){
 gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,r.DRAW_FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,r.READ_FRAMEBUFFER_BINDING);gl.bindRenderbuffer(gl.RENDERBUFFER,r.RENDERBUFFER_BINDING);
 gl.viewport(...r.VIEWPORT);gl.scissor(...r.SCISSOR_BOX);gl.useProgram(r.CURRENT_PROGRAM);gl.bindVertexArray(r.VERTEX_ARRAY_BINDING);gl.bindBuffer(gl.ARRAY_BUFFER,r.ARRAY_BUFFER_BINDING);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,r.PIXEL_UNPACK_BUFFER_BINDING);
 gl.depthMask(r.DEPTH_WRITEMASK);gl.depthFunc(r.DEPTH_FUNC);gl.depthRange(...r.DEPTH_RANGE);gl.colorMask(...r.COLOR_WRITEMASK);gl.blendFuncSeparate(r.BLEND_SRC_RGB,r.BLEND_DST_RGB,r.BLEND_SRC_ALPHA,r.BLEND_DST_ALPHA);gl.blendEquationSeparate(r.BLEND_EQUATION_RGB,r.BLEND_EQUATION_ALPHA);gl.cullFace(r.CULL_FACE_MODE);gl.frontFace(r.FRONT_FACE);gl.clearColor(...r.COLOR_CLEAR_VALUE);gl.clearDepth(r.DEPTH_CLEAR_VALUE);
 for(let n of ['UNPACK_ALIGNMENT','UNPACK_FLIP_Y_WEBGL','UNPACK_PREMULTIPLY_ALPHA_WEBGL','UNPACK_COLORSPACE_CONVERSION_WEBGL','UNPACK_ROW_LENGTH','UNPACK_SKIP_PIXELS','UNPACK_SKIP_ROWS'])gl.pixelStorei(gl[n],r[n]);
 for(let n of STATE_CAP)r.caps[n]?gl.enable(gl[n]):gl.disable(gl[n]);for(let i=0;i<7;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,r.textures[i]);gl.bindSampler(i,r.samplers[i]);}gl.activeTexture(r.ACTIVE_TEXTURE);
}
function unpack(gl){gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);}
async function imageFrom(im){
 let blob=new Blob([im.bytes],{type:im.mime});if(typeof createImageBitmap==='function'){try{return await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});}catch(e){/* Safari fallback */}}
 let url=URL.createObjectURL(blob);try{return await new Promise((ok,no)=>{let i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('embedded texture decode'));i.src=url;});}finally{URL.revokeObjectURL(url);}
}
function checkMat4(m){assert(m&&m.length===16&&Array.from(m).every(Number.isFinite),'finite transform');return m instanceof Float32Array?m:new Float32Array(m);}
function det3(m){return m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);}
const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export async function createHandViewmodel(gl,assets){
 assert(typeof WebGL2RenderingContext==='undefined'||gl instanceof WebGL2RenderingContext,'WebGL2 only');
 assert(assets.length>0,'no asset');let max=Math.max(1,...assets.flatMap(a=>a.skins.map(s=>s.joints.length)));
 assert(max*4+16<=gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),'insufficient bone uniforms');
 // Decode embedded images before any shared GL mutation.
 const grouped=groupExactImages(assets),settled=await Promise.allSettled(grouped.unique.map(imageFrom));
 let decoded=settled.filter(x=>x.status==='fulfilled').map(x=>x.value);
 if(settled.some(x=>x.status==='rejected')){for(const im of decoded)if(typeof im.close==='function')im.close();throw settled.find(x=>x.status==='rejected').reason;}
 const stats={inputImages:grouped.count,decodedImages:decoded.length,uploadedImageTextures:0,sharedTextureHits:0,allocatedImageBytes:0,avoidedImageBytes:0,uploads:[],indexBytesSaved:0,weightBytesSaved:0},sharedTextures=new Map();
 const snap=saved(gl),resources={textures:[],buffers:[],vaos:[],programs:[],framebuffers:[],renderbuffers:[]};
 let own=null;try{
  unpack(gl);for(let i=0;i<7;i++)gl.bindSampler(i,null);gl.activeTexture(gl.TEXTURE0);
  const p=program(gl,vertexSource(max),fragmentSource),cp=program(gl,compositeVS,compositeFS);resources.programs.push(p,cp);
  gl.useProgram(p);const U={};for(let n of ['uProjection','uModel','uNode','uBones[0]','uDQReal[0]','uDQDual[0]','uRuntimeDQS','uSkinned','uHasTangent','uBase','uMR','uNorm','uEmission','uAO','uSpec','uBaseFactor','uEmissionFactor','uSpecColor','uMetal','uRough','uNormScale','uEmissionScale','uSpecFactor','uAlphaCutoff','uExposure','uAlphaMask','uLightsP[0]','uLightsC[0]','uAmbient']){U[n]=gl.getUniformLocation(p,n);assert(U[n]!==null,'missing shader uniform '+n);}
  ['uBase','uMR','uNorm','uEmission','uAO','uSpec'].forEach((n,i)=>gl.uniform1i(U[n],i));gl.useProgram(cp);const CU=gl.getUniformLocation(cp,'uLayer');gl.uniform1i(CU,6);
  function tex(){let t=gl.createTexture();resources.textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);return t;}
  function solid(rgba){let t=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(rgba));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);return t;}
  const white=solid([255,255,255,255]),normal=solid([128,128,255,255]),black=solid([0,0,0,255]);
  function gpuAsset(a,ids,assetIndex){let cache=new Map();
   function tx(info,srgb,fallback){if(!info)return fallback;let k=info.index+':'+srgb;if(cache.has(k))return cache.get(k);let desc=a.textures[info.index],id=ids[desc.source],src=decoded[id],sam=textureIdentity(id,srgb,a.j.samplers?.[desc.sampler]||{}),w=src.width,h=src.height,bytes=rgbaStorageBytes(w,h,sam.mipmap);
    if(sharedTextures.has(sam.key)){let t=sharedTextures.get(sam.key);cache.set(k,t);stats.sharedTextureHits++;stats.avoidedImageBytes+=bytes;stats.uploads.push({assetIndex,texture:info.index,image:id,w,h,srgb,shared:true,bytes});return t;}
    let t=tex();gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,sam.wrapS);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,sam.wrapT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,sam.mag);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,sam.min);if(sam.mipmap)gl.generateMipmap(gl.TEXTURE_2D);cache.set(k,t);sharedTextures.set(sam.key,t);stats.uploadedImageTextures++;stats.allocatedImageBytes+=bytes;stats.uploads.push({assetIndex,texture:info.index,image:id,w,h,srgb,shared:false,bytes});return t;}
   function material(m){m=m||{};const x=m.pbrMetallicRoughness||{},s=m.extensions?.KHR_materials_specular||{},e=m.extensions?.KHR_materials_emissive_strength||{};return{tex:[tx(x.baseColorTexture,true,white),tx(x.metallicRoughnessTexture,false,white),tx(m.normalTexture,false,normal),tx(m.emissiveTexture,true,white),tx(m.occlusionTexture,false,white),tx(s.specularTexture,false,white)],
    base:x.baseColorFactor||[1,1,1,1],metal:x.metallicFactor??1,rough:x.roughnessFactor??1,norm:m.normalTexture?(m.normalTexture.scale??1):0,emission:m.emissiveFactor||[0,0,0],emissiveStrength:e.emissiveStrength??1,spec:s.specularFactor??1,specColor:s.specularColorFactor??[1,1,1],alpha:m.alphaMode==='MASK',cut:m.alphaCutoff??.5,double:!!m.doubleSided};}
   const mats=a.materials.map(material),def=material({});const type=d=>d instanceof Uint8Array?gl.UNSIGNED_BYTE:d instanceof Uint16Array?gl.UNSIGNED_SHORT:d instanceof Uint32Array?gl.UNSIGNED_INT:gl.FLOAT;
   function buf(target,data){let b=gl.createBuffer();resources.buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;}
   const meshes=a.primitives.map(q=>{let vao=gl.createVertexArray();resources.vaos.push(vao);gl.bindVertexArray(vao);function attrib(i,data,n,integer=false,normalized=false){buf(gl.ARRAY_BUFFER,data);gl.enableVertexAttribArray(i);if(integer)gl.vertexAttribIPointer(i,n,type(data),0,0);else gl.vertexAttribPointer(i,n,type(data),normalized,0,0);}
    attrib(0,q.P,3);attrib(1,q.N,3);attrib(2,q.UV,2);if(q.T){attrib(5,q.T,4);}else{gl.disableVertexAttribArray(5);}if(q.skin>=0){attrib(3,q.J,4,true);attrib(4,q.W,4,false,q.runtimeSourceSkin===true);if(q.runtimeSourceSkin)stats.weightBytesSaved+=8*q.count;}else{gl.disableVertexAttribArray(3);gl.vertexAttribI4ui(3,0,0,0,0);gl.disableVertexAttribArray(4);gl.vertexAttrib4f(4,1,0,0,0);stats.weightBytesSaved+=20*q.count;}let ix=q.I;if(q.count<=65536&&ix instanceof Uint32Array){ix=new Uint16Array(ix);stats.indexBytesSaved+=q.I.byteLength-ix.byteLength;}buf(gl.ELEMENT_ARRAY_BUFFER,ix);return{q,vao,indexType:type(ix),mat:q.material<0?def:mats[q.material]};});return{a,meshes};}
  const gpus=assets.map((a,k)=>gpuAsset(a,grouped.indices[k],k));
  let layer=tex();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  let fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer(),compVAO=gl.createVertexArray();resources.framebuffers.push(fbo);resources.renderbuffers.push(depth);resources.vaos.push(compVAO);let W=0,H=0,dead=false;
  function resize(w,h){assert(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=gl.getParameter(gl.MAX_TEXTURE_SIZE)&&h<=gl.getParameter(gl.MAX_TEXTURE_SIZE),'private layer dimensions');if(w===W&&h===H)return;gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,layer);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,layer,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);assert(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'private layer incomplete');W=w;H=h;}
  function draw({projection,slots,exposure=1,ambient=[.04,.045,.05]}){
   assert(!dead,'disposed');assert(Array.from(ambient).every(Number.isFinite)&&ambient.length===3&&Number.isFinite(exposure),'environment parameters');let savedState=saved(gl);let counts={slots:0,draws:0,skippedClearance:0};
   try{
    let vp=savedState.VIEWPORT;resize(vp[2],vp[3]);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,W,H);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.disable(gl.RASTERIZER_DISCARD);gl.disable(gl.POLYGON_OFFSET_FILL);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.disable(gl.SAMPLE_COVERAGE);gl.disable(gl.DITHER);for(let i=0;i<7;i++)gl.bindSampler(i,null);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.depthRange(0,1);gl.colorMask(true,true,true,true);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.frontFace(gl.CCW);gl.cullFace(gl.BACK);gl.useProgram(p);gl.uniformMatrix4fv(U.uProjection,false,checkMat4(projection));gl.uniform3fv(U.uAmbient,ambient);gl.uniform1f(U.uExposure,exposure);
    for(let e of slots){if(e.clearanceConfirmed!==true){counts.skippedClearance++;continue;}assert(Number.isInteger(e.asset)&&e.asset>=0&&e.asset<gpus.length,'asset index');assert(Number.isFinite(e.emissiveGain??1)&&(e.emissiveGain??1)>=0,'emissive gain');let gpu=gpus[e.asset];assert(e.slot.asset===gpu.a,'slot/asset identity');let pose=e.slot.getPose();let lights=e.lights;assert(Array.isArray(lights)&&lights.length===3&&lights.every(l=>l.p.length===3&&l.c.length===3&&[...l.p,...l.c].every(Number.isFinite)),'three camera-space motivated lights');
     gl.uniform3fv(U['uLightsP[0]'],lights.flatMap(l=>l.p));gl.uniform3fv(U['uLightsC[0]'],lights.flatMap(l=>l.c));gl.uniformMatrix4fv(U.uModel,false,checkMat4(e.matrix));counts.slots++;
     for(let m of gpu.meshes){let q=m.q,a=m.mat;gl.bindVertexArray(m.vao);gl.uniform1i(U.uSkinned,q.skin>=0&&(!q.runtimeSourceSkin||pose.runtimeActive)?1:0);gl.uniform1i(U.uRuntimeDQS,pose.dq&&pose.runtimeActive?1:0);if(pose.dq&&pose.runtimeActive){gl.uniform4fv(U["uDQReal[0]"],pose.dq.real);gl.uniform4fv(U["uDQDual[0]"],pose.dq.dual);}gl.uniform1i(U.uHasTangent,q.T?1:0);gl.uniformMatrix4fv(U.uNode,false,q.skin<0||q.runtimeSourceSkin?new Float32Array(pose.world[q.node]):ID);if(q.skin>=0)gl.uniformMatrix4fv(U['uBones[0]'],false,pose.palettes[q.skin]);
      let handed=det3(e.matrix)*(q.skin<0?det3(pose.world[q.node]):1);assert(Number.isFinite(handed)&&Math.abs(handed)>1e-12,'singular model transform');gl.frontFace(handed<0?gl.CW:gl.CCW);a.double?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE);a.tex.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);});gl.uniform4fv(U.uBaseFactor,a.base);gl.uniform1f(U.uMetal,a.metal);gl.uniform1f(U.uRough,a.rough);gl.uniform1f(U.uNormScale,a.norm);gl.uniform3fv(U.uEmissionFactor,a.emission);gl.uniform1f(U.uEmissionScale,a.emissiveStrength*(e.emissiveGain??1));gl.uniform1f(U.uSpecFactor,a.spec);gl.uniform3fv(U.uSpecColor,a.specColor);gl.uniform1i(U.uAlphaMask,a.alpha?1:0);gl.uniform1f(U.uAlphaCutoff,a.cut);gl.drawElements(gl.TRIANGLES,q.I.length,m.indexType,0);counts.draws++;}}
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,savedState.DRAW_FRAMEBUFFER_BINDING);gl.viewport(...vp);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendEquationSeparate(gl.FUNC_ADD,gl.FUNC_ADD);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(cp);gl.bindVertexArray(compVAO);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,layer);gl.drawArrays(gl.TRIANGLES,0,3);
    return {...counts,textureCache:{...stats}};
   }finally{restore(gl,savedState);}
  }
  function dispose(){if(dead)return;dead=true;for(let a of resources.vaos)gl.deleteVertexArray(a);for(let a of resources.buffers)gl.deleteBuffer(a);for(let a of resources.textures)gl.deleteTexture(a);for(let a of resources.programs)gl.deleteProgram(a);for(let a of resources.framebuffers)gl.deleteFramebuffer(a);for(let a of resources.renderbuffers)gl.deleteRenderbuffer(a);}
  own={draw,dispose,assetCount:gpus.length,privateLayer:()=>[W,H]};
 }catch(error){for(let a of resources.vaos)gl.deleteVertexArray(a);for(let a of resources.buffers)gl.deleteBuffer(a);for(let a of resources.textures)gl.deleteTexture(a);for(let a of resources.programs)gl.deleteProgram(a);for(let a of resources.framebuffers)gl.deleteFramebuffer(a);for(let a of resources.renderbuffers)gl.deleteRenderbuffer(a);throw error;}finally{restore(gl,snap);for(let im of decoded)if(typeof im.close==='function')im.close();}
 return own;
}
