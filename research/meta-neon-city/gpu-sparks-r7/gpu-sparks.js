// META raw WebGL2 adapter, ping-pong state architecture from verified Three.js GPUComputationRenderer r185 (MIT).
// Original shader and emitter equations; no Three renderer, artwork or CPU particle update in steady-state.
function createBrokenSignSparks(gl,emitters,{forceUnsupported=false}={}){
 const width=32, per=8, count=emitters.length*per, height=Math.max(1,Math.ceil(count/width)), capacity=width*height, period=120, gravity=7.5;
 const unsupported=reason=>({supported:false,reason,emitters,update(){},draw(){return 0},audit(){return{supported:false,reason}},read(){return[]}});
 if(forceUnsupported||!count||!gl.getExtension('EXT_color_buffer_float'))return unsupported('RGBA32F render target unavailable');
 const buffers=[],textures=[],frames=[],programs=[],shaders=[];
 const vao=gl.createVertexArray();
 function compile(type,src){let s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 function link(v,f){let p=gl.createProgram();programs.push(p);gl.attachShader(p,compile(gl.VERTEX_SHADER,v));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
 function texture(data){let t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,height,0,gl.RGBA,gl.FLOAT,data);for(let [key,val] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val);return t}
 const origin=new Float32Array(capacity*4), velocity=new Float32Array(capacity*4), parameters=new Float32Array(capacity*4), initial=new Float32Array(capacity*4);
 for(let i=0;i<count;i++){
  const e=emitters[i/per|0], j=i%per, v=(e.id*131+i*17)%101, lateral=(v-50)*.032, forward=.7+((i*37)%67)*.024;
  const phase=(e.id*37+(i/per|0)*13+j*3)%period, life=22+(i*19)%15;
  origin.set([...e.position,phase],i*4);velocity.set([e.forward[0]*forward+e.right[0]*lateral,.85+((i*29)%79)*.016,e.forward[2]*forward+e.right[2]*lateral,life],i*4);
  parameters.set([e.group,e.id,j,1],i*4);
  let age=phase;if(age<life){let t=age/60;initial.set([velocity[i*4]*t,velocity[i*4+1]*t-gravity*t*t/2,velocity[i*4+2]*t,age],i*4)}else initial.set([0,0,0,age],i*4);
 }
 let fbo=[],state=[],originTex,velocityTex,paramTex,compute,render,cur=0,localTick=0,lastTick=null,passes=0,resets=0,draws=0;
 const full='precision highp float;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 const computational=`precision highp float;precision highp int;uniform sampler2D previous,origins,velocities;uniform int count,width,tick;out vec4 result;
 void main(){ivec2 uv=ivec2(gl_FragCoord.xy);int i=uv.y*width+uv.x;if(i>=count){result=vec4(0);return;}vec4 s=texelFetch(previous,uv,0),o=texelFetch(origins,uv,0),v=texelFetch(velocities,uv,0);float age=mod(float(tick)+o.w,120.);if(age==0.||age>=v.w){result=vec4(0,0,0,age);return;}vec3 p=s.xyz+v.xyz/60.+vec3(0.,-7.5*(s.w+.5)/3600.,0.);result=vec4(p,age);}`;
 const drawVS=`precision highp float;precision highp int;uniform sampler2D state,origins,velocities,parameters;uniform mat4 vp;uniform vec2 resolution;uniform int width;uniform float reflection,allowExtra;
 out float along,side,fade;out vec3 P;void main(){int i=gl_InstanceID;ivec2 uv=ivec2(i%width,i/width);vec4 s=texelFetch(state,uv,0),o=texelFetch(origins,uv,0),v=texelFetch(velocities,uv,0),m=texelFetch(parameters,uv,0);float a=s.w;fade=(1.-clamp(a/v.w,0.,1.))*(m.x<.5||allowExtra>.5?1.:0.);P=o.xyz+s.xyz;vec3 vel=v.xyz+vec3(0.,-7.5*a/60.,0.);vec4 h=vp*vec4(P,1.),b=vp*vec4(P-vel*min(.085,a/60.),1.);if(a>=v.w||fade<.001||h.w<=.12||b.w<=.12||(reflection>.5&&P.y<-.015)){gl_Position=vec4(2.,2.,2.,1.);along=side=0.;fade=0.;return;}vec2 hp=h.xy/h.w,bp=b.xy/b.w,d=(hp-bp)*resolution;float len=length(d);vec2 dir=len>.001?d/len:vec2(0,1);bp=hp-dir*max(len,2.1)/resolution;int j=gl_VertexID;along=(j==1||j==2||j==4)?1.:0.;side=(j==0||j==1||j==3)?-1.:1.;vec2 perp=vec2(-dir.y,dir.x);float thickness=clamp(12./h.w,.7,1.75)*(reflection>.5?.75:1.);vec2 q=mix(bp,hp,along)+perp*side*thickness*2./resolution;gl_Position=vec4(q*h.w,h.z,h.w);}`;
 const drawFS=`precision highp float;in float along,side,fade;in vec3 P;out vec4 color;void main(){float a=(1.-smoothstep(.15,1.,abs(side)))*smoothstep(0.,.3,along)*fade*.78;if(a<.012)discard;vec3 c=mix(vec3(.98,.25,.025),vec3(1.,.92,.62),pow(along,3.));color=vec4(c,a);}`;
 function cleanup(){for(let t of textures)gl.deleteTexture(t);for(let f of frames)gl.deleteFramebuffer(f);for(let p of programs)gl.deleteProgram(p);for(let s of shaders)gl.deleteShader(s);gl.deleteVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 try{
  gl.activeTexture(gl.TEXTURE0);originTex=texture(origin);velocityTex=texture(velocity);paramTex=texture(parameters);
  for(let j=0;j<2;j++){let t=texture(initial),f=gl.createFramebuffer();frames.push(f);state.push(t);fbo.push(f);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){cleanup();return unsupported('float FBO incomplete')}}
  compute=link(full,computational);render=link(drawVS,drawFS);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }catch(e){cleanup();throw e}
 const cu=Object.fromEntries(['previous','origins','velocities','count','width','tick'].map(n=>[n,gl.getUniformLocation(compute,n)])),du=Object.fromEntries(['state','origins','velocities','parameters','vp','resolution','width','reflection','allowExtra'].map(n=>[n,gl.getUniformLocation(render,n)]));
 const bind=(n,t,u)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,n)};
 function reset(){gl.activeTexture(gl.TEXTURE0);for(let t of state){gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.FLOAT,initial)}cur=0;localTick=0;resets++}
 function update(seconds){const target=Math.max(0,Math.floor(seconds*60+1e-6)),next=target%period;
  if(lastTick===target)return;
  if(lastTick===null||target<lastTick||Math.floor(target/period)!==Math.floor(lastTick/period)||next<localTick)reset();
  if(next>localTick){gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.viewport(0,0,width,height);gl.bindVertexArray(vao);gl.useProgram(compute);gl.uniform1i(cu.count,count);gl.uniform1i(cu.width,width);bind(1,originTex,cu.origins);bind(2,velocityTex,cu.velocities);
   while(localTick<next){gl.bindFramebuffer(gl.FRAMEBUFFER,fbo[1-cur]);bind(0,state[cur],cu.previous);gl.uniform1i(cu.tick,++localTick);gl.drawArrays(gl.TRIANGLES,0,3);cur=1-cur;passes++;}
  }
  lastTick=target;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.depthMask(true);
 }
 function draw(vp,w,h,ref,allowExtra){gl.useProgram(render);gl.bindVertexArray(vao);bind(0,state[cur],du.state);bind(1,originTex,du.origins);bind(2,velocityTex,du.velocities);bind(3,paramTex,du.parameters);gl.uniformMatrix4fv(du.vp,false,vp);gl.uniform2f(du.resolution,w,h);gl.uniform1i(du.width,width);gl.uniform1f(du.reflection,ref?1:0);gl.uniform1f(du.allowExtra,allowExtra?1:0);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);gl.disable(gl.BLEND);gl.depthMask(true);draws++;return count}
 function read(){const pixels=new Float32Array(capacity*4);const previous=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo[cur]);gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,pixels);gl.bindFramebuffer(gl.FRAMEBUFFER,previous);return Array.from(pixels)}
 return{supported:true,emitters,update,draw,read,reference:()=>({origin:Array.from(origin),velocity:Array.from(velocity),count,capacity,period}),audit:()=>({supported:true,count,capacity,width,height,bytes:capacity*16*5,localTick,lastTick,passes,resets,draws,index:cur}),dispose:cleanup};
}
