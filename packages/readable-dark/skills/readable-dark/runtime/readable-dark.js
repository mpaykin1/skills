// ЧИТАЕМАЯ ТЬМА (readable-dark) v1.0 — native WebGL2 runtime, no dependencies.
// Measures how dark the frame is ON THE GPU (16x16 + 1x1, no readPixels), adapts exposure smoothly,
// places one key lamp on the main subject, projects the subject to the screen for the haze behind it.
// Usage: const RD=ReadableDark(gl,{maxGain:2.6}); every frame after the scene is in sceneTex:
//   RD.frame(sceneTex,dtSeconds); RD.setScene(cfg,subjectPos,subjectSize,camPos,viewProj,subjectDepth);
//   in the scene program: RD.bindScene(prog);  in the post program: RD.bindPost(prog,unit);
const ReadableDark=(gl,opt={})=>{
 // gamma: how the post encodes after tonemap (2.2 = usual pow(c,1/2.2); 1 = no encoding, like Winter Noir). Thresholds are in that DISPLAY space.
 // Winter Noir v0.7 exact: {gamma:1,target:.030,darkLo:.016,darkHi:.031}
 const o=Object.assign({gamma:2.2,target:.115,darkLo:.085,darkHi:.125,maxGain:2.6,speed:1.6,srgb:false,hazeStrength:.085,hazeFalloff:9.5},opt);
 const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
 // 1) MEASURE: 16x16 cells, each averages 4x4 samples of the frame, tonemapped l/(1+l).
 const MF=`#version 300 es
precision highp float;out vec4 col;uniform sampler2D image;uniform float srgb,gam;
void main(){vec2 b=floor(gl_FragCoord.xy);float s=0.;for(int j=0;j<4;j++)for(int i=0;i<4;i++){
 vec3 c=max(texture(image,(b+(vec2(i,j)+.5)/4.)/16.).rgb,0.);if(srgb>.5)c=pow(c,vec3(2.2));
 float l=dot(c,vec3(.2126,.7152,.0722));s+=pow(l/(1.+l),1./gam);}col=vec4(s/16.,0.,0.,1.);}`;
 // 2) ADAPT: 1x1 ping-pong, two 16-bit values packed in RGBA8 (gain/4, darkness). Only near-black frames get gain.
 const AF=`#version 300 es
precision highp float;out vec4 col;uniform sampler2D lum,prev;uniform float dt;uniform vec4 P;uniform float speed,gam;
float u16(vec2 v){return (floor(v.x*255.+.5)+v.y)/255.;}vec2 p16(float v){v=clamp(v,0.,.99998)*255.;return vec2(floor(v)/255.,fract(v));}
void main(){float m=0.,lo=0.;for(int y=0;y<16;y++)for(int x=0;x<16;x++){float t=texelFetch(lum,ivec2(x,y),0).r;m+=t;lo+=step(t,P.x*.83);}m/=256.;lo/=256.;
 vec4 q=texture(prev,vec2(.5));float E0=u16(q.rg)*4.,D0=u16(q.ba);
 float dark=(1.-smoothstep(P.y,P.z,m))*mix(.8,1.,smoothstep(.35,.8,lo));
 float Et=mix(1.,clamp(pow(P.x/max(m,.003),gam),1.,P.w),dark);float k=1.-exp(-dt*speed);
 col=vec4(p16(mix(E0,Et,k)/4.),p16(mix(D0,dark,k)));}`;
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x};
 const prog=f=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);return p};
 const mp=prog(MF),ap=prog(AF),vao=gl.createVertexArray(),U=new Map();
 const u=(p,n)=>{let m=U.get(p);if(!m)U.set(p,m=new Map());if(!m.has(n))m.set(n,gl.getUniformLocation(p,n));return m.get(n)};
 const rt=(sz,data)=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,sz,sz,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,f}};
 const lumT=rt(16,null),ex=[rt(1,new Uint8Array([64,0,0,0])),rt(1,new Uint8Array([64,0,0,0]))];let cur=0;
 const st={keyPos:[0,5,0],keyDir:[0,-1,0],keyCone:[.9,.95,0,25],snow:0,fade:0,scene:null,focus:[.5,.5,10,4],focusPos:[0,0,0],enabled:o.enabled!==false};
 // Call once per frame after the scene is rendered into sceneTex (before the post pass).
 function frame(sceneTex,dt){dt=Math.min(.1,Math.max(0,dt))*(window.__rdAdaptBoost||1);const vp=gl.getParameter(gl.VIEWPORT),fb=gl.getParameter(gl.FRAMEBUFFER_BINDING),dep=gl.isEnabled(gl.DEPTH_TEST),bl=gl.isEnabled(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(vao);
  gl.bindFramebuffer(gl.FRAMEBUFFER,lumT.f);gl.viewport(0,0,16,16);gl.useProgram(mp);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sceneTex);gl.uniform1i(u(mp,'image'),0);gl.uniform1f(u(mp,'srgb'),o.srgb?1:0);gl.uniform1f(u(mp,'gam'),o.gamma);gl.drawArrays(gl.TRIANGLES,0,3);
  const nx=1-cur;gl.bindFramebuffer(gl.FRAMEBUFFER,ex[nx].f);gl.viewport(0,0,1,1);gl.useProgram(ap);gl.bindTexture(gl.TEXTURE_2D,lumT.t);gl.uniform1i(u(ap,'lum'),0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ex[cur].t);gl.uniform1i(u(ap,'prev'),1);gl.uniform1f(u(ap,'dt'),dt);gl.uniform1f(u(ap,'gam'),o.gamma);
  gl.uniform4f(u(ap,'P'),o.target,o.darkLo,o.darkHi,st.enabled?o.maxGain:1);gl.uniform1f(u(ap,'speed'),o.speed);gl.drawArrays(gl.TRIANGLES,0,3);cur=nx;
  if(window.__rdDebug){const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);window.__rdExposure={gain:(px[0]+px[1]/255)/255*4,dark:(px[2]+px[3]/255)/255};}
  gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(vp[0],vp[1],vp[2],vp[3]);if(dep)gl.enable(gl.DEPTH_TEST);if(bl)gl.enable(gl.BLEND);
  const k=1-Math.exp(-dt*2.2);st.fade+=(1-st.fade)*k;st.snow+=((st.scene?st.scene.snow||0:0)-st.snow)*(1-Math.exp(-dt*1.4));}
 // Per scene: cfg={side:-1|1, power:.7..1.3, snow:0|1}. subject = world point of the main object, size = its size in world units.
 function setScene(cfg,subject,size,cam,viewProj,subjectDepth,ms=performance.now()){
  if(cfg!==st.scene){st.scene=cfg;st.fade=0;}
  const R=Math.max(3.4,Math.min(9.5,size*.42)),side=cfg.side||1;
  const f=[subject[0]-cam[0],0,subject[2]-cam[2]],fl=Math.hypot(f[0],f[2])||1,toCam=[-f[0]/fl,0,-f[2]/fl],right=[-toCam[2],0,toCam[0]];
  const lp=[subject[0]+toCam[0]*R*.55+right[0]*R*.8*side,subject[1]+R*.95+1.2,subject[2]+toCam[2]*R*.55+right[2]*R*.8*side];
  const d=[subject[0]-lp[0],subject[1]-.15-lp[1],subject[2]-lp[2]],dl=Math.hypot(...d);st.keyPos=lp;st.keyDir=d.map(x=>x/dl);
  const half=Math.atan(Math.max(1.4,Math.min(7.5,size*.26))/dl),on=st.enabled?1:0;
  st.keyCone=[Math.cos(half*1.55),Math.cos(half*.55),(cfg.power||1)*1.35*st.fade*on*(.95+.05*Math.sin(ms*.00067)),dl*dl];
  const m=viewProj,[x,y,z]=subject,w=m[3]*x+m[7]*y+m[11]*z+m[15];
  st.focus=[((m[0]*x+m[4]*y+m[8]*z+m[12])/w)*.5+.5,((m[1]*x+m[5]*y+m[9]*z+m[13])/w)*.5+.5,subjectDepth,Math.max(1.6,size*.16)];st.focusPos=subject;}
 function bindScene(p){gl.uniform3fv(u(p,'rdKeyPos'),st.keyPos);gl.uniform3fv(u(p,'rdKeyDir'),st.keyDir);gl.uniform4fv(u(p,'rdKeyCone'),st.keyCone);gl.uniform1f(u(p,'rdSnow'),st.enabled?st.snow:0);}
 function bindPost(p,unit=7){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,ex[cur].t);gl.uniform1i(u(p,'rdExpo'),unit);gl.activeTexture(gl.TEXTURE0);
  gl.uniform4fv(u(p,'rdFocus'),st.focus);gl.uniform4f(u(p,'rdHaze'),o.hazeFalloff,st.enabled?Math.pow(o.hazeStrength,o.gamma):0,performance.now()/1000,st.enabled?1:0);bindScene(p);}
 return{frame,setScene,bindScene,bindPost,state:st,options:o,set enabled(v){st.enabled=!!v},get enabled(){return st.enabled}};};
if(typeof module!=='undefined')module.exports=ReadableDark;
