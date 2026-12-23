// СВЕТ. Формулы эталона Winter Noir v0.6 (материальный свет, объёмное рассеяние, адаптация глаза,
// ночная плёнка, мягкая оптика), переведённые на Three.js. Лампы аналитические: это не THREE.Light,
// они не пересобирают шейдеры и не входят в лимит «4 лампы».
(()=>{'use strict';const VF=globalThis.VF,L=VF.light={};
const N=8,B=6,TYPE={pool:0,head:1,key:2,point:3,shaft:4};
L.glsl=VF.glslNoise+`
uniform int vfLampN,vfBoxN;uniform vec4 vfLampPos[${N}],vfLampCol[${N}],vfLampDir[${N}],vfLampX[${N}],vfBoxA[${B}],vfBoxB[${B}];
float vfBlock(vec3 a,vec3 b){float vis=1.;for(int i=0;i<${B};i++){if(i>=vfBoxN)break;vec4 A=vfBoxA[i],H=vfBoxB[i];float c=cos(A.w),s=sin(A.w);mat2 R=mat2(c,s,-s,c);
 vec3 p=a-A.xyz,q=b-A.xyz;p.xz=R*p.xz;q.xz=R*q.xz;vec3 d=q-p;d=vec3(abs(d.x)<1e-4?1e-4:d.x,abs(d.y)<1e-4?1e-4:d.y,abs(d.z)<1e-4?1e-4:d.z);
 vec3 t0=(-H.xyz-p)/d,t1=(H.xyz-p)/d,mn=min(t0,t1),mx=max(t0,t1);vis*=1.-step(max(max(max(mn.x,mn.y),mn.z),.008),min(min(min(mx.x,mx.y),mx.z),.992));}return vis;}
float vfHead(vec3 v,vec3 dir,float range,float w0){float z=dot(v,dir);if(z<=0.||z>range)return 0.;vec3 side=v-dir*z;float w=.17+z*w0;float q=length(vec2(length(side.xz),side.y*1.5))/w;
 return (1.-smoothstep(.36,1.13,q))*exp(-z*2.76/range)*smoothstep(0.,.17,z);}
float vfShaft(vec3 p,int i){vec3 d=p-vfLampPos[i].xyz;float z=dot(d,vfLampDir[i].xyz);if(z<0.||z>vfLampX[i].x)return 0.;vec3 s=d-vfLampDir[i].xyz*z;vec3 u=normalize(cross(vec3(0.,1.,0.),vfLampDir[i].xyz)+vec3(1e-4,0.,0.)),w=cross(vfLampDir[i].xyz,u);
 vec2 q=abs(vec2(dot(s,u),dot(s,w)))/vec2(vfLampX[i].y,vfLampX[i].z);float soft=.10+.35*z/vfLampX[i].x;return (1.-smoothstep(1.-soft,1.+soft,max(q.x,q.y)))*exp(-z*1.1/vfLampX[i].x);}
float vfKey(vec3 p,int i){vec3 d=p-vfLampPos[i].xyz;float r2=max(dot(d,d),.05),cs=dot(d*inversesqrt(r2),vfLampDir[i].xyz),R2=vfLampX[i].x*vfLampX[i].x;return smoothstep(vfLampX[i].y,vfLampX[i].z,cs)*R2*1.15/(r2+R2*.15);}
// Свет на поверхности: облучённость каждой лампы без деления на пи, как в эталоне.
vec3 vfLights(vec3 p,vec3 n){vec3 sum=vec3(0.);for(int i=0;i<${N};i++){if(i>=vfLampN)break;vec3 lp=vfLampPos[i].xyz,c=vfLampCol[i].rgb*vfLampCol[i].a;int t=int(vfLampPos[i].w+.5);vec3 ll=lp-p;float d=length(ll);vec3 l=ll/max(d,.01);
 if(t==0)sum+=c*exp(-dot(ll.xz,ll.xz)*vfLampX[i].x)*max(.025,dot(n,l))*step(-.4,ll.y);
 else if(t==1){float b=vfHead(-ll,vfLampDir[i].xyz,vfLampX[i].x,vfLampX[i].y);if(b>.0005)sum+=c*b*max(.08,dot(n,normalize(l+vec3(0.,.55,0.))))*vfBlock(lp+vfLampDir[i].xyz*.35,p);}
 else if(t==2){float b=vfKey(p,i);if(b>.0005)sum+=c*b*(.18+.82*max(dot(n,l),0.))*vfBlock(lp,p);}
 else if(t==3)sum+=c*max(.04,dot(n,l))/(1.+d*d)*(1.-smoothstep(vfLampX[i].x*.6,vfLampX[i].x,d));
 else sum+=c*vfShaft(p,i)*max(.06,dot(n,-vfLampDir[i].xyz));}return sum;}
vec3 vfSpec(vec3 p,vec3 r,float rough){vec3 s=vec3(0.);float e=mix(60.,5.,rough);for(int i=0;i<${N};i++){if(i>=vfLampN)break;vec3 ll=vfLampPos[i].xyz-p;float d=length(ll);int t=int(vfLampPos[i].w+.5);float a=t==1?0.:t==4?vfShaft(p,i):1./(1.+d*d*.06);s+=vfLampCol[i].rgb*min(vfLampCol[i].a,3.)*a*pow(max(max(0.,dot(r,ll/max(d,.01))),0.),e);}return s;}
float vfPhase(float c,float g){float d=max(1.+g*g-2.*g*clamp(c,-1.,1.),1e-4);return (1.-g*g)/(d*sqrt(d));}
vec3 vfAir(vec3 p,vec3 ray){vec3 sum=vec3(0.);for(int i=0;i<${N};i++){if(i>=vfLampN)break;vec3 lp=vfLampPos[i].xyz,c=vfLampCol[i].rgb*vfLampCol[i].a*vfLampCol[i].a/max(vfLampCol[i].a,1e-3)*vfLampX[i].w,q=p-lp;int t=int(vfLampPos[i].w+.5);
 if(t==0){q*=vec3(1.,.72,1.);sum+=c*exp(-dot(q,q)*.23)*.235;}
 else if(t==1){float b=vfHead(q,vfLampDir[i].xyz,vfLampX[i].x,vfLampX[i].y);if(b>.0005)sum+=c*b*1.75*vfPhase(dot(ray,vfLampDir[i].xyz),.22)*vfBlock(lp+vfLampDir[i].xyz*.35,p);}
 else if(t==2){float b=min(vfKey(p,i),4.);if(b>.0005)sum+=c*b*.13*vfPhase(dot(ray,vfLampDir[i].xyz),.30)*vfBlock(lp,p);}
 else if(t==3)sum+=c*.055/(1.+dot(q,q)*2.4);
 else sum+=c*vfShaft(p,i)*.42*vfPhase(dot(ray,vfLampDir[i].xyz),.28);}return sum;}
vec3 vfEnv(vec3 r){float y=max(0.,r.y),sky=pow(max(y,0.),.65),st=exp(-pow(abs((r.x+.33*r.z-.4)*3.),2.))*smoothstep(-.1,.7,r.y);return mix(vec3(.006,.007,.009),vec3(.043,.051,.064),sky)*.62+vec3(.027,.033,.041)*st;}
`;
// Настроения: reference — коэффициенты эталона v0.6 без изменений (очень тёмный); noir — он же, но читаемый на телефоне;
// остальные — та же плёнка с другими числами. gamma около .5 нужна играм с обычными материалами Three.js.
L.moods={
 reference:{desat:.75,shadow:[.90,.93,1.08],light:[1,1,1],lift:.065,gamma:1,exposure:1,bloom:.036,bloomAt:.30,vignette:.28,grain:.018,soft:1,sharpness:1.48,density:.047,base:.006,height:3.3,air:[.004,.005,.008],adapt:2.6,haze:.0},
 noir:{desat:.68,shadow:[.90,.93,1.08],light:[1,1,1],lift:.026,gamma:.80,exposure:2.7,bloom:.036,bloomAt:.30,vignette:.28,grain:.018,soft:.6,sharpness:1.48,density:.047,base:.006,height:3.3,air:[.003,.004,.0065],adapt:2.6,haze:.0},
 amber:{desat:.22,shadow:[.86,.94,1.10],light:[1.10,1,.86],lift:.008,gamma:.72,exposure:3.3,bloom:.06,bloomAt:.45,vignette:.40,grain:.010,soft:.42,sharpness:1.10,density:.034,base:.012,height:2.6,air:[.0045,.005,.007],adapt:1.6,haze:0},
 horror:{desat:.22,shadow:[.72,1.0,.98],light:[1.05,1,.90],lift:.012,gamma:0.5,exposure:1.35,bloom:.05,bloomAt:.42,vignette:.55,grain:.014,soft:.38,sharpness:.8,density:.030,base:.010,height:5.5,air:[.0015,.0038,.0038],adapt:1.5,haze:0},
 moon:{desat:.25,shadow:[.70,.86,1.22],light:[.94,1,1.10],lift:.008,gamma:.66,exposure:2.7,bloom:.04,bloomAt:.38,vignette:.36,grain:.012,soft:.45,sharpness:.9,density:.030,base:.006,height:6,air:[.002,.0035,.007],adapt:1.8,haze:0},
 dawn:{desat:.12,shadow:[.92,.90,1.10],light:[1.10,1,.88],lift:.008,gamma:.66,exposure:2.2,bloom:.06,bloomAt:.55,vignette:.26,grain:.010,soft:.35,sharpness:.9,density:.026,base:.006,height:4,air:[.012,.009,.008],adapt:1.2,haze:0},
 neon:{desat:0,shadow:[.90,.86,1.20],light:[1,1,1.02],lift:.006,gamma:.66,exposure:2.7,bloom:.10,bloomAt:.30,vignette:.42,grain:.012,soft:.30,sharpness:1,density:.045,base:.008,height:7,air:[.0035,.0015,.006],adapt:1.2,haze:0},
 storm:{desat:.42,shadow:[.80,.90,1.14],light:[.98,1,1.04],lift:.012,gamma:.70,exposure:3.0,bloom:.04,bloomAt:.40,vignette:.40,grain:.016,soft:.42,sharpness:1.1,density:.058,base:.014,height:8,air:[.003,.004,.0055],adapt:1.8,haze:0},
 clean:{desat:0,shadow:[1,1,1],light:[1,1,1],lift:0,gamma:0.47,exposure:1.3,bloom:.03,bloomAt:.75,vignette:.10,grain:0,soft:0,sharpness:.8,density:.010,base:.002,height:4,air:[.001,.0012,.0015],adapt:1,haze:0}
};
L.create=(T,renderer,opt={})=>{
 const v4=()=>Array.from({length:N},()=>new T.Vector4()),shared={vfLampN:{value:0},vfLampPos:{value:v4()},vfLampCol:{value:v4()},vfLampDir:{value:v4()},vfLampX:{value:v4()},vfBoxN:{value:0},vfBoxA:{value:Array.from({length:B},()=>new T.Vector4())},vfBoxB:{value:Array.from({length:B},()=>new T.Vector4())},vfTime:{value:0},vfAmbient:{value:new T.Vector3(.085,.095,.115)},vfFlash:{value:new T.Vector4(0,0,0,0)}};
 const lamps=[],boxes=[],adopted=new WeakSet();let time=0,mood={...L.moods[opt.mood||'noir']},goal={...mood},moodName=opt.mood||'noir';
 // type: pool — фонарь над землёй, head — фара/прожектор, key — направленный главный свет, point — лампа, shaft — луч из окна
 function lamp(o={}){if(lamps.length>=N)throw Error('Не больше '+N+' ламп: уберите ненужную через remove()');
  const type=o.type||'pool';if(!(type in TYPE))throw Error('Тип лампы: '+Object.keys(TYPE).join(', '));
  const h={type,on:o.on??1,position:new T.Vector3(...(o.position||[0,3.6,0])),direction:new T.Vector3(...(o.direction||[0,-.13,1])).normalize(),color:new T.Color().setRGB(...(o.color||({pool:[.79,.81,.80],head:[1,.96,.85],key:[.97,.94,.87],point:[1,.72,.40],shaft:[.62,.86,.90]})[type])),
   power:o.power??({pool:2.3,head:1.65,key:1.35,point:3.4,shaft:1.6})[type],range:o.range??({pool:.24,head:23,key:7,point:9,shaft:9})[type],spread:o.spread??({head:.23,key:.42})[type]??0,width:o.width??1,height:o.height??1.6,air:o.air??1,flicker:o.flicker||0,phase:o.phase??lamps.length*2.17,flash:0,remove(){const i=lamps.indexOf(h);if(i>=0)lamps.splice(i,1);}};lamps.push(h);return h;}
 function box(o={}){if(boxes.length>=B)throw Error('Не больше '+B+' заслонов');const h={position:new T.Vector3(...(o.position||[0,.7,0])),half:new T.Vector3(...(o.half||[.9,.65,2.05])),yaw:o.yaw||0,remove(){const i=boxes.indexOf(h);if(i>=0)boxes.splice(i,1);}};boxes.push(h);return h;}
 // Плавное дыхание лампы и редкий провал неисправной, без случайного мигания каждого кадра.
 const breathe=(h,t)=>{if(!h.flicker)return 1;const a=Math.sin(t*2.1+h.phase)*.5+Math.sin(t*3.7+h.phase*2.3)*.3+Math.sin(t*.61+h.phase*.7)*.2;const dip=Math.pow(Math.max(0,Math.sin(t*.43+h.phase*1.9)),60)*Math.pow(Math.max(0,Math.sin(t*13.+h.phase)),2);return Math.max(.05,1+h.flicker*(.12*a-.85*dip));};
 function sync(dt){time+=dt;shared.vfTime.value=time;const n=lamps.length;shared.vfLampN.value=n;
  for(let i=0;i<n;i++){const h=lamps[i];h.flash=VF.damp(h.flash,0,9,dt);shared.vfLampPos.value[i].set(h.position.x,h.position.y,h.position.z,TYPE[h.type]);shared.vfLampCol.value[i].set(h.color.r,h.color.g,h.color.b,h.power*(Number(h.on)*breathe(h,time)+h.flash));shared.vfLampDir.value[i].set(h.direction.x,h.direction.y,h.direction.z,0);
   if(h.type==='key')shared.vfLampX.value[i].set(h.range,Math.cos(h.spread*1.55),Math.cos(h.spread*.55),h.air);else if(h.type==='shaft')shared.vfLampX.value[i].set(h.range,h.width,h.height,h.air);else shared.vfLampX.value[i].set(h.range,h.spread,0,h.air);}
  shared.vfBoxN.value=boxes.length;boxes.forEach((b,i)=>{shared.vfBoxA.value[i].set(b.position.x,b.position.y,b.position.z,b.yaw);shared.vfBoxB.value[i].set(b.half.x,b.half.y,b.half.z,0);});
  const k=1-Math.exp(-dt*1.6);for(const q in goal){if(Array.isArray(goal[q]))mood[q]=mood[q].map((x,i)=>x+(goal[q][i]-x)*k);else mood[q]+=(goal[q]-mood[q])*k;}}
 // Любой Standard/Physical/Lambert/Phong/Toon материал игры начинает видеть лампы кузницы.
 function adoptMaterial(m){if(!m||adopted.has(m)||m.userData?.vfNative||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial))return;adopted.add(m);const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m),baseKey=key();
  m.onBeforeCompile=function(s,r){before.call(this,s,r);if(s.fragmentShader.includes('vfLights('))return;Object.assign(s.uniforms,shared);
   s.vertexShader='varying vec3 vfW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvfW=(modelMatrix*q).xyz;}');
   const rough=m.isMeshStandardMaterial?'roughnessFactor':'.75';
   s.fragmentShader='varying vec3 vfW;\n'+L.glsl+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 vv=normalize(cameraPosition-vfW);totalEmissiveRadiance+=diffuseColor.rgb*vfLights(vfW,wn)+vfSpec(vfW,reflect(-vv,wn),${rough})*.16*(1.-${rough}*.8);}`);};
  m.customProgramCacheKey=()=>baseKey+'|vf-light';m.needsUpdate=true;}
 const adopt=o=>{if(o?.isMaterial)adoptMaterial(o);else o?.traverse?.(x=>{if(x.material)[].concat(x.material).forEach(adoptMaterial);});};
 // ---- экран ----
 const quad=new T.Mesh(new T.BufferGeometry(),null),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),scr=new T.Scene();quad.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));quad.frustumCulled=false;scr.add(quad);
 const PV='out vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
 // Защита экрана: одна точка «не число» (на видеокарте iPhone они появляются легче) через автояркость гасила бы весь кадр.
 // Проверяем биты, а не сравнения: сравнения с «не числом» быстрая математика Metal выбрасывает.
 const SAFE='vec4 vfSafe(vec4 c){uvec4 b=floatBitsToUint(c)&uvec4(0x7f800000u);return any(equal(b,uvec4(0x7f800000u)))?vec4(0.,0.,0.,1.):clamp(c,-6e4,6e4);}\n#define TX(s,q) vfSafe(texture(s,q))\n';
 const pass=(f,u)=>new T.ShaderMaterial({glslVersion:'300 es',vertexShader:PV,fragmentShader:'precision highp float;precision highp int;precision highp sampler2D;in vec2 uv0;out vec4 col;\n'+SAFE+f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
 const inv={value:new T.Matrix4()},eye={value:new T.Vector3()},res={value:new T.Vector2()},vres={value:new T.Vector2()},U=x=>({value:x});
 const world='uniform mat4 inv;uniform vec3 eye;vec3 unproj(vec2 q,float d){vec4 p=inv*vec4(q*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}\n';
 const STEPS=opt.steps||(matchMedia?.('(pointer:coarse)').matches?18:30);
 const uv={depth:U(null),image:U(null),volume:U(null)};
 const pVol=pass(`uniform sampler2D depth;uniform float dens,dbase,hs,vfTime,far;uniform vec3 air;uniform vec4 vfFlash;${L.glsl}${world}
 void main(){vec3 hit=unproj(uv0,texture(depth,uv0).r),ray=normalize(hit-eye);float len=min(length(hit-eye),far);vec3 sc=vec3(0.);float T=1.;for(int i=0;i<${STEPS};i++){float u0=float(i)/${STEPS}.,u1=float(i+1)/${STEPS}.;float d0=len*(1.-pow(max(1.-u0,0.),1.65)),d1=len*(1.-pow(max(1.-u1,0.),1.65)),ds=d1-d0;vec3 p=eye+ray*((d0+d1)*.5);
 float cloud=.65*vfNoise(p.xz*.44+vec2(vfTime*.018,0.))+.35*vfNoise(p.xz*1.12+vec2(0.,vfTime*.012));float st=dbase+dens*exp(-max(p.y,0.)/hs)*mix(1.,cloud*2.,.29),ss=st*.82;vec3 Li=air+vfAir(p,ray)+vfFlash.rgb*vfFlash.a*.12;float e=exp(-st*ds);sc+=T*Li*ss*(st>1e-5?(1.-e)/st:ds);T*=e;}col=vfSafe(vec4(sc,T));}`,{...shared,depth:uv.depth,inv,eye,dens:U(0),dbase:U(0),hs:U(3),air:U(new T.Vector3()),far:U(opt.fogDistance||55)});
 const pMeter=pass(`uniform sampler2D image,volume;void main(){vec2 b=floor(gl_FragCoord.xy);float s=0.;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 q=(b+(vec2(i,j)+.5)/4.)/16.;vec4 v=TX(volume,q);vec3 c=max(TX(image,q).rgb*v.a+v.rgb,0.);float l=dot(c,vec3(.2126,.7152,.0722));s+=l/(1.+l);}col=vec4(s/16.,0.,0.,1.);}`,{image:uv.image,volume:uv.volume});
 const pAdapt=pass(`uniform sampler2D lum,prev;uniform float k,gmax;void main(){float m=0.,lo=0.;for(int y=0;y<16;y++)for(int x=0;x<16;x++){float t=vfSafe(texelFetch(lum,ivec2(x,y),0)).r;m+=t;lo+=step(t,.025);}m/=256.;lo/=256.;vec2 p=vfSafe(texelFetch(prev,ivec2(0),0)).rg;float dark=(1.-smoothstep(.016,.031,m))*mix(.8,1.,smoothstep(.35,.8,lo));float g=mix(1.,clamp(.030/max(m,.003),1.,gmax),dark);col=vec4(mix(p.r<.5?1.:p.r,g,k),mix(p.g,dark,k),0.,1.);}`,{lum:U(null),prev:U(null),k:U(1),gmax:U(2.6)});
 const pFilm=pass(`uniform sampler2D image,depth,volume,expo,glow;uniform vec2 res,vres;uniform float uAlpha,desat,lift,gam,expos,bloomW,bloomAt,vig,grain,soft;uniform vec3 shadowT,lightT;uniform vec4 vfFlash;${world}
 float dist(vec2 p){return length(unproj(p,texture(depth,p).r)-eye);}
 vec4 fogAt(vec2 p){float d=dist(p);vec2 a=p*vres-.5,b0=floor(a),f=fract(a);vec4 s=vec4(0.);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 i=vec2(x,y),q=(b0+i+.5)/vres;float b=mix(1.-f.x,f.x,i.x)*mix(1.-f.y,f.y,i.y),dd=abs(dist(q)-d);b*=exp(-dd*dd*.72);s+=TX(volume,q)*b;w+=b;}return w>.0001?s/w:TX(volume,p);}
 void main(){vec2 px=1./res;vec4 f=fogAt(uv0);vec3 c=TX(image,uv0).rgb;vec3 s=TX(image,uv0+vec2(1.35,0.)*px).rgb+TX(image,uv0-vec2(1.35,0.)*px).rgb+TX(image,uv0+vec2(0.,1.35)*px).rgb+TX(image,uv0-vec2(0.,1.35)*px).rgb;
 c=mix(c,s*.25,.55*soft)*f.a+f.rgb;vec3 bl=TX(glow,uv0).rgb;c+=bl*bloomW*9.*f.a;
 vec2 q=uv0-.5;c*=1.-vig*dot(q,q);vec2 E=vfSafe(texelFetch(expo,ivec2(0),0)).rg;c*=max(E.r,1.)*expos;c+=vfFlash.rgb*vfFlash.a*.05;
 c=max(c,0.);c=c/(1.+c);float l=dot(c,vec3(.2126,.7152,.0722));vec3 m=mix(c,vec3(l),desat);m*=mix(shadowT,lightT,smoothstep(.05,.35,l));float ch=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));m+=desat*smoothstep(.10,.25,ch)*smoothstep(.10,.25,l)*(c-vec3(l));
 m=pow(max(m,0.),vec3(gam));m=lift+m*(1.-lift);m+=vec3(.004,.007,.015)*(1.-smoothstep(0.,.16,l))*(.35+.65*E.g)*min(1.,lift*15.);
 float g=fract(sin(dot(floor(uv0*res),vec2(12.9,78.2)))*43758.5)-.5;float A=1.;if(uAlpha>.5){A=clamp(texture(image,uv0).a+min(.85,dot(bl,vec3(.6))*bloomW*9.),0.,1.);m=max(m-lift,0.);}col=vec4(clamp(m+g*grain,0.,1.),A);}`,{image:uv.image,depth:uv.depth,volume:uv.volume,expo:U(null),glow:U(null),inv,eye,res,vres,vfFlash:shared.vfFlash,uAlpha:U(opt.alpha?1:0),desat:U(0),lift:U(0),gam:U(1),expos:U(1),bloomW:U(0),bloomAt:U(1),vig:U(0),grain:U(0),soft:U(1),shadowT:U(new T.Vector3()),lightT:U(new T.Vector3())});
 // Свечение: четверть экрана, два прохода Гаусса — ровный ореол без призрачных копий.
 const pGlow=pass(`uniform sampler2D image;uniform vec2 st;uniform float first,at;vec3 S(vec2 q){vec3 c=TX(image,q).rgb;return first>.5?min(max(c-vec3(at),0.),vec3(3.)):c;}void main(){vec3 c=S(uv0)*.16;float w=.16;for(int i=1;i<9;i++){float x=float(i),g=.16*exp(-x*x*.055);c+=(S(uv0+st*x)+S(uv0-st*x))*g;w+=2.*g;}col=vec4(c/w,1.);}`,{image:U(null),st:U(new T.Vector2()),first:U(0),at:U(1)});
 const pOpt=pass(`uniform sampler2D image,original;uniform vec2 stepUV;uniform float last,soft;vec4 S(vec2 q){return texture(image,q);}void main(){vec4 c=S(uv0)*.2041637+(S(uv0+stepUV)+S(uv0-stepUV))*.1801738+(S(uv0+stepUV*2.)+S(uv0-stepUV*2.))*.1238315+(S(uv0+stepUV*3.)+S(uv0-stepUV*3.))*.0662822+(S(uv0+stepUV*4.)+S(uv0-stepUV*4.))*.0276306;
 if(last>.5){vec4 o=texture(original,uv0);float l=dot(o.rgb,vec3(.2126,.7152,.0722));c=mix(o,c,mix(.97,.78,smoothstep(.26,.75,l))*soft);c.rgb=min(c.rgb,vec3(c.a));}col=c;}`,{image:U(null),original:U(null),stepUV:U(new T.Vector2()),last:U(0),soft:U(1)});
 const half=T.HalfFloatType,rt=(w,h,o)=>new T.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:half,...o});
 const near={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
 let snap=2,R=null,exA=rt(1,1,near),exB=rt(1,1,near),lumT=rt(16,16,near),W=0,H=0;
 function resize(w,h){if(w===W&&h===H)return;W=w;H=h;if(R)for(const x of Object.values(R))x.dispose();const main=rt(w,h,{depthBuffer:true,samples:opt.samples??0});main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);const vw=Math.max(1,w>>1),vh=Math.max(1,h>>1);R={main,vol:rt(vw,vh),g1:rt(Math.max(1,w>>2),Math.max(1,h>>2)),g2:rt(Math.max(1,w>>2),Math.max(1,h>>2)),film:rt(w,h,{type:T.UnsignedByteType}),blur:rt(w,h,{type:T.UnsignedByteType})};res.value.set(w,h);vres.value.set(vw,vh);}
 const draw=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(scr,cam);};const sz=new T.Vector2();
 // Вместо renderer.render(scene,camera). Мир рисуется один раз, остальное — прямоугольники экрана.
 function render(scene,camera,dt=1/60,target=null){dt=VF.clamp(dt,0,.1);sync(dt);if(api.plain){const o=renderer.getRenderTarget();renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(o);shared.vfFlash.value.w=VF.damp(shared.vfFlash.value.w,0,7,dt);return;}renderer.getDrawingBufferSize(sz);const q=opt.scale??(sz.x*sz.y>1.3e6?Math.sqrt(1.3e6/(sz.x*sz.y)):1);resize(Math.max(2,Math.round(sz.x*q)),Math.max(2,Math.round(sz.y*q)));
  const old=renderer.getRenderTarget(),auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate;renderer.autoClear=true;renderer.setRenderTarget(R.main);renderer.render(scene,camera);renderer.shadowMap.autoUpdate=false;
  camera.updateMatrixWorld();inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);eye.value.setFromMatrixPosition(camera.matrixWorld);uv.image.value=R.main.texture;uv.depth.value=R.main.depthTexture;uv.volume.value=R.vol.texture;
  let u=pVol.uniforms;u.dens.value=mood.density;u.dbase.value=mood.base;u.hs.value=mood.height;u.air.value.set(...mood.air);draw(pVol,R.vol);
  draw(pMeter,lumT);u=pAdapt.uniforms;u.lum.value=lumT.texture;u.prev.value=exA.texture;u.k.value=snap>0?1:1-Math.exp(-dt*1.6);if(snap>0)snap--;u.gmax.value=Math.max(1,mood.adapt);draw(pAdapt,exB);[exA,exB]=[exB,exA];
  u=pGlow.uniforms;u.at.value=mood.bloomAt;u.image.value=R.main.texture;u.first.value=1;u.st.value.set(3.2/R.main.width,0);draw(pGlow,R.g1);u.image.value=R.g1.texture;u.first.value=0;u.st.value.set(0,3.2/R.main.height);draw(pGlow,R.g2);
  u=pFilm.uniforms;u.glow.value=R.g2.texture;u.expo.value=exA.texture;u.desat.value=mood.desat;u.lift.value=mood.lift;u.gam.value=mood.gamma;u.expos.value=mood.exposure;u.bloomW.value=mood.bloom;u.bloomAt.value=mood.bloomAt;u.vig.value=mood.vignette;u.grain.value=mood.grain;u.soft.value=mood.soft;u.shadowT.value.set(...mood.shadow);u.lightT.value.set(...mood.light);draw(pFilm,R.film);
  const css=renderer.getPixelRatio()||1,cw=sz.x/css,ch=sz.y/css;u=pOpt.uniforms;u.soft.value=mood.soft;u.original.value=R.film.texture;u.image.value=R.film.texture;u.last.value=0;u.stepUV.value.set(mood.sharpness/cw,0);draw(pOpt,R.blur);u.image.value=R.blur.texture;u.last.value=1;u.stepUV.value.set(0,mood.sharpness/ch);draw(pOpt,target);
  renderer.shadowMap.autoUpdate=shadow;renderer.autoClear=auto;renderer.setRenderTarget(old);shared.vfFlash.value.w=VF.damp(shared.vfFlash.value.w,0,7,dt);}
 // Главный свет на героя сбоку-сверху, с той же постановкой, что в эталоне.
 function aimKey(h,target,camera,size=1.8,side=1){const c=new T.Vector3().setFromMatrixPosition(camera.matrixWorld).sub(target);c.y=0;c.normalize();const r=new T.Vector3(c.z,0,-c.x),R0=Math.max(2.2,size*2.2);h.position.copy(target).addScaledVector(c,R0*.55).addScaledVector(r,R0*.8*side);h.position.y=target.y+R0*.95+1.2;const d=target.clone().sub(h.position);h.range=d.length();h.spread=Math.atan(VF.clamp(size*.62,1.1,7.5)/h.range);h.direction.copy(d.normalize());}
 // Средняя яркость готового кадра 0–255 (маленькая копия 24×24): так игра сама замечает чёрный экран.
 let probeT=null;function probe(){if(!R)return -1;probeT=probeT||rt(24,24,{type:T.UnsignedByteType});const u=pOpt.uniforms,old=renderer.getRenderTarget();u.original.value=u.image.value=R.film.texture;u.last.value=0;u.stepUV.value.set(.004,.004);draw(pOpt,probeT);renderer.setRenderTarget(old);const b=new Uint8Array(24*24*4);renderer.readRenderTargetPixels(probeT,0,0,24,24,b);let s=0;for(let i=0;i<b.length;i+=4)s+=(b[i]+b[i+1]+b[i+2])/3;return s/576;}
 // Сколько точек кадра испорчено («не число» или бесконечность). Для бота-проверки.
 function badPixels(){if(!R)return 0;let bad=0;for(const x of [R.main,R.vol]){const b=new Uint16Array(x.width*x.height*4);renderer.readRenderTargetPixels(x,0,0,x.width,x.height,b);for(let i=0;i<b.length;i+=4)if((b[i]&31744)===31744||(b[i+1]&31744)===31744||(b[i+2]&31744)===31744)bad++;}return bad;}
 const api={T,shared,badPixels,probe,plain:false,lamps,boxes,lamp,box,adopt,render,sync,aimKey,settle(){snap=2;Object.assign(mood,JSON.parse(JSON.stringify(goal)));},get time(){return time;},get mood(){return moodName;},params:goal,
  setMood(m,fast){const p=typeof m==='string'?L.moods[m]:m;if(!p)throw Error('Нет настроения '+m);if(typeof m==='string')moodName=m;Object.assign(goal,JSON.parse(JSON.stringify(p)));if(fast)Object.assign(mood,JSON.parse(JSON.stringify(goal)));},
  flash(color=[.7,.85,1],power=1){shared.vfFlash.value.set(...color,power);},
  setAmbient(r,g,b){shared.vfAmbient.value.set(r,g,b);},
  dispose(){if(R)for(const x of Object.values(R))x.dispose();probeT?.dispose();for(const x of [exA,exB,lumT,pVol,pMeter,pAdapt,pFilm,pGlow,pOpt,quad.geometry])x.dispose();}};
 return api;};
})();
