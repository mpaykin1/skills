// ===== Мир: 3D-геометрия → клетки (цвет + нормаль/глубина/шов) → ASCII с двумя цветами на клетку =====
// Сетки живут на процессоре (Geo), видеокарте отдаются один раз. Потеряли видеокарту → новый canvas за ≤3 с, всё заново из Geo.
class Geo{constructor(){this.a=[]}
 // вершина: x y z | nx ny nz | r g b kind
 v(p,n,c,k){this.a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],k)}
 tri(a,b,c,col,k=0){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);this.v(a,n,col,k);this.v(b,n,col,k);this.v(c,n,col,k)}
 quad(a,b,c,d,col,k=0){this.tri(a,b,c,col,k);this.tri(a,c,d,col,k)}
 box(x,y,z,w,h,d,col,k=0,jit=0,r=null){const X=[x-w/2,x+w/2],Y=[y,y+h],Z=[z-d/2,z+d/2];const j=()=>r?(r()-.5)*jit:0;
  const P=[];for(let i=0;i<8;i++)P.push([X[i&1]+j(),Y[(i>>1)&1]+j()*.5,Z[i>>2]+j()]);
  const F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];const sh=[.97,1,.93,1.04,.95,.95];
  F.forEach((f,i)=>this.quad(P[f[0]],P[f[1]],P[f[2]],P[f[3]],col.map(c=>c*sh[i]),k))}
 cyl(a,b,r0,r1,col,seg=10,k=0,r=null,chip=0){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),D=d.map(x=>x/L);const u=Math.abs(D[1])>.9?[1,0,0]:[0,1,0];
  let U=[D[1]*u[2]-D[2]*u[1],D[2]*u[0]-D[0]*u[2],D[0]*u[1]-D[1]*u[0]];const lu=Math.hypot(...U);U=U.map(x=>x/lu);const W=[D[1]*U[2]-D[2]*U[1],D[2]*U[0]-D[0]*U[2],D[0]*U[1]-D[1]*U[0]];
  const ring=(c,R,s)=>{const o=[];for(let i=0;i<seg;i++){const t=i/seg*TAU,rr=R*(1-(r&&chip?r()*chip:0));o.push([c[0]+(U[0]*Math.cos(t)+W[0]*Math.sin(t))*rr,c[1]+(U[1]*Math.cos(t)+W[1]*Math.sin(t))*rr,c[2]+(U[2]*Math.cos(t)+W[2]*Math.sin(t))*rr])}return o};
  const A=ring(a,r0),B=ring(b,r1);for(let i=0;i<seg;i++){const j=(i+1)%seg;this.quad(A[i],A[j],B[j],B[i],col,k)}
  for(let i=1;i<seg-1;i++)this.tri(B[0],B[i],B[i+1],col.map(c=>c*1.05),k)}
 // каменная глыба/скала: искажённая сфера (сколы — по seed, у каждой копии свои)
 rock(x,y,z,sx,sy,sz,col,r,k=0,flat=.0){const N=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];const sub=2;const verts=new Map();
  const pt=(v)=>{const key=v.map(q=>q.toFixed(3)).join();if(!verts.has(key)){const l=Math.hypot(...v);const n=v.map(q=>q/l);const d=.78+r()*.36;let py=n[1]*sy*d;if(flat&&py>sy*(1-flat))py=sy*(1-flat)+(py-sy*(1-flat))*.2;verts.set(key,[x+n[0]*sx*d,y+py,z+n[2]*sz*d])}return verts.get(key)};
  const faces=[[0,2,4],[0,4,3],[0,3,5],[0,5,2],[1,4,2],[1,3,4],[1,5,3],[1,2,5]];
  const rec=(a,b,c,l)=>{if(!l){this.tri(pt(a),pt(b),pt(c),col,k);return}const m=(p,q)=>{const s=[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];const L=Math.hypot(...s);return s.map(v=>v/L)};const ab=m(a,b),bc=m(b,c),ca=m(c,a);rec(a,ab,ca,l-1);rec(ab,b,bc,l-1);rec(ca,bc,c,l-1);rec(ab,bc,ca,l-1)};
  for(const f of faces)rec(N[f[0]],N[f[1]],N[f[2]],sub)}
 // арка: два столба + полукруг из клиньев (римский акведук)
 arch(x,z,w,h,th,col,r,ruin=0){const pw=th;this.box(x-w/2,0,z,pw,h,th,col,0,.15,r);this.box(x+w/2,0,z,pw,h,th,col,0,.15,r);
  const n=9,R=w/2;for(let i=0;i<n;i++){if(ruin&&r()<ruin)continue;const a0=Math.PI*i/n,a1=Math.PI*(i+1)/n;const p=(a,rr)=>[x+Math.cos(a)*rr,h+Math.sin(a)*rr,z];
   for(const s of[-1,1]){const zz=z+s*th/2;const q=(a,rr)=>[x+Math.cos(a)*rr,h+Math.sin(a)*rr,zz];this.quad(q(a0,R-pw/2),q(a1,R-pw/2),q(a1,R+pw/2),q(a0,R+pw/2),col,0)}
   const A=p(a0,R+pw/2),B=p(a1,R+pw/2);this.quad([A[0],A[1],z-th/2],[B[0],B[1],z-th/2],[B[0],B[1],z+th/2],[A[0],A[1],z+th/2],col.map(c=>c*1.04),0)}}
 build(){return new Float32Array(this.a)}
}
const PAL={paper:[.93,.84,.78],haze:[.91,.80,.74],sand:[.80,.66,.58],stone:[.78,.66,.60],dark:[.36,.27,.26],ink:[.23,.15,.14],gold:[.85,.62,.25],cloud:[.94,.86,.81]};
const GLSL_NOISE=`
// webgl-noise: simplex 3D. (c) Ashima Arts, Stefan Gustavson. MIT License. https://github.com/stegu/webgl-noise
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+10.)*x);}vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
 i=m289(i);vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
 vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);vec4 norm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
 p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
 return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*snoise(p);p*=2.03;a*=.5;}return s;}
`;
// ---------- шейдеры ----------
const VS_SCENE=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;
uniform mat4 uVP,uM;uniform float uT;uniform vec4 uTint;
out vec3 vW;out vec3 vN;out vec4 vC;
void main(){vec3 p=aP;
 if(aC.w>4.5&&aC.w<5.5){p.y+=sin(uT*.9+aP.x*.4)*.15;}               // облачные лоскуты дышат
 vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(uM)*aN);vC=vec4(aC.rgb*uTint.rgb,aC.w);gl_Position=uVP*w;}`;
const FS_SCENE=`#version 300 es
precision highp float;
in vec3 vW;in vec3 vN;in vec4 vC;
uniform vec3 uEye,uL,uHaze,uSun;uniform float uT,uFog,uFogY,uKindOver,uHeroX;uniform vec4 uBlob[4];
layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
${GLSL_NOISE}
void main(){vec3 n=normalize(vN);float k=vC.w;vec3 c=vC.rgb;float mark=0.;
 if(k>2.5&&k<3.5){                                                     // пол арены: плиты, трещины в мировых координатах (не на экране)
  vec2 q=vW.xz*vec2(.55,.75);vec2 f=fract(q);vec2 id=floor(q);float off=mod(id.y,2.)*.5;f=fract(vec2(q.x+off,q.y));
  float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.);c*=.92+.14*h;
  if(e<.03){c*=.88;if(mod(id.x+id.y,3.)<1.)mark=(min(f.x,1.-f.x)<min(f.y,1.-f.y))?.5:.25;}
  float cr=abs(snoise(vec3(vW.xz*.22,7.)));if(cr<.02){c*=.8;mark=.75+.25*step(0.,snoise(vec3(vW.xz*.7,3.)));}
  c*=.94+.08*snoise(vec3(vW.xz*.12,1.));}
 if(k>3.5&&k<4.5){c*=.9+.12*snoise(vec3(vW.xz*.08,vW.y*.1));float r=snoise(vec3(vW.x*.18,vW.z*.6,0.));if(abs(r)<.05)mark=.25;}       // песок с рябью
 if(k>5.5&&k<6.5){                                                     // воронка в облаках
  vec2 d=vW.xz-vec2(uHeroX*.0,-60.);float rr=length(d);float a=atan(d.y,d.x);float s=sin(a*3.-rr*.22+uT*.6+snoise(vec3(d*.04,uT*.05))*2.);
  c=mix(uHaze*.86,vec3(.97,.9,.86),.5+.5*s);c*=1.-.35*exp(-rr*.03);if(abs(s)<.12)mark=.75;}
 if(k>6.5&&k<7.5){c=vC.rgb*(1.1+.2*sin(uT*3.));}                        // золото светится
 float bs=0.;if(n.y>.6)for(int i=0;i<4;i++){vec4 b=uBlob[i];if(b.z<=0.)continue;vec2 q=(vW.xz-b.xy)/vec2(b.z,b.z*.55);bs=max(bs,b.w*smoothstep(1.,.25,length(q))*smoothstep(1.6,.0,abs(vW.y-uHeroX)));}
 c*=1.-.38*bs;                                                          // мягкие тени под героями
 float d=dot(n,uL);float band=d>.55?1.:d>.12?.82:.64;                  // мультяшный свет: три тона
 vec3 col=k>6.5&&k<7.5?c:c*(band*uSun+vec3(.12,.09,.1));
 float dist=length(vW-uEye);float fog=1.-exp(-dist*uFog);fog=max(fog,(1.-smoothstep(uFogY,uFogY+3.,vW.y))*.35*smoothstep(8.,30.,dist)); // пыльная дымка, у земли гуще
 col=mix(col,uHaze,clamp(fog,0.,.94));
 o0=vec4(col,1.);o1=vec4(n.x*.5+.5,n.y*.5+.5,clamp(dist/160.,0.,1.),mark);}`;
const VS_FULL=`#version 300 es
out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
const FS_SKY=`#version 300 es
precision highp float;in vec2 vU;uniform mat4 uIVP;uniform vec3 uHaze,uSkyTop;uniform float uT,uSkyK;
layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
${GLSL_NOISE}
void main(){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-(uIVP*vec4(vU*2.-1.,-1.,1.)).xyz/(uIVP*vec4(vU*2.-1.,-1.,1.)).w);
 float h=d.y;vec3 c=mix(uHaze,uSkyTop,smoothstep(-.05,.6,h));
 vec2 q=d.xz/(max(h,.04)+.25);float cl=fbm(vec3(q*1.1+vec2(uT*.006,0.),uT*.01));
 float cl2=fbm(vec3(d.x*3.+uT*.004,d.y*7.,4.));
 c=mix(c,vec3(.97,.91,.87),smoothstep(.05,.55,cl)*.55*smoothstep(-.1,.25,h));
 c=mix(c,uHaze*.93,smoothstep(.2,.6,cl2)*.35*(1.-smoothstep(.05,.35,h)));
 if(uSkyK>.5){c=mix(vec3(.10,.08,.08),vec3(.16,.12,.11),vU.y);float st=fract(sin(dot(floor(vU*vec2(220.,140.)),vec2(12.9,78.2)))*43758.);if(st>.996)c+=vec3(.5,.4,.25);}
 if(uSkyK>1.5){c=vec3(.95,.92,.87)+.03*snoise(vec3(vU*40.,1.));}
 o0=vec4(c,1.);o1=vec4(.5,.5,1.,cl>.42&&cl<.45?.25:0.);}`;
// пыль: точки-частицы на видеокарте, положение от времени (процессор не считает)
const VS_DUST=`#version 300 es
layout(location=0)in vec2 aQ;uniform mat4 uVP;uniform float uT,uWind,uNA;uniform vec3 uC;uniform vec2 uSpan;uniform vec4 uPuff[12];
out float vA;out float vK;
float h(float n){return fract(sin(n*12.989)*43758.5453);}
void main(){float i=float(gl_InstanceID);vec3 p;float s;vA=.35+.65*h(i+5.);vK=0.;
 if(i<uNA){p=vec3(h(i)*2.-1.,h(i+3.1),h(i+7.7)*-12.+2.)*vec3(uSpan.x,uSpan.y,1.);
  p.x=mod(p.x+uT*uWind*(.6+h(i+1.)*.8)-uC.x+uSpan.x,uSpan.x*2.)-uSpan.x+uC.x;p.y+=uC.y-2.+sin(uT*.7+i)*.3;p.z+=sin(uT*.5+i*.3)*.4-1.;s=.05+.09*h(i+9.);}
 else{float j=i-uNA;int k=int(j/36.);vec4 P=uPuff[k];float a=h(j)*6.2832,e=h(j+2.);float age=P.z;
  vec3 d=vec3(cos(a)*(.4+e),abs(sin(a))*.6+.2,sin(a*1.7)*.4);p=vec3(P.xy,.2)+d*P.w*(1.-exp(-age*3.))*1.6;p.y+=age*.4;
  vK=1.;s=(.12+.2*h(j+5.))*P.w*(1.+age);vA=(1.-smoothstep(.2,1.4,age))*(P.w>0.?1.:0.);}
 vec4 c=uVP*vec4(p,1.);gl_Position=c+vec4(aQ*s*c.w*.12,0.,0.);}`;
const FS_DUST=`#version 300 es
precision mediump float;in float vA;in float vK;uniform vec3 uHaze;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){o0=vec4(mix(uHaze*.8,min(uHaze*1.06,vec3(1.)),vK),vA*mix(1.,.8,vK));o1=vec4(.5,.5,.05,vA>.7?.75:0.);}`;
// ASCII: клетка → знак. Два цвета на клетку (фон и чернила). Края по нормали/глубине — знаки | / \ -. Вблизи клетка = 4 мелких знака.
const FS_ASCII=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uC,uN,uG;uniform vec2 uGrid,uCell,uRes;uniform float uT,uQ,uGlitch,uCA,uNG,uFlash;uniform vec3 uPaper,uInk;
out vec4 o;
float lum(vec3 c){return dot(c,vec3(.3,.58,.12));}
float glyph(float idx,vec2 f){f=clamp(f,.04,.96);return texture(uG,vec2((idx+f.x)/uNG,1.-f.y)).r;}
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 fc=gl_FragCoord.xy;
 float row=floor(fc.y/uCell.y);
 if(uGlitch>0.){float r=hsh(vec2(row,floor(uT*14.)));if(r<uGlitch*.25)fc.x+=(hsh(vec2(row,3.))-.5)*uCell.x*14.*uGlitch;}   // глитч строк при опасности
 vec2 cell=floor(fc/uCell);vec2 f=fract(fc/uCell);vec2 uv=(cell+.5)/uGrid;
 vec4 N=texture(uN,uv);vec3 C=texture(uC,uv).rgb;
 vec2 dir=uv-.5;float ca=uCA*length(dir);
 if(uCA>0.){C.r=texture(uC,uv+dir*ca).r;C.b=texture(uC,uv-dir*ca).b;}           // хроматическая аберрация к краям
 // края: соседние клетки
 vec4 Nr=texture(uN,uv+vec2(1.,0.)/uGrid),Nu=texture(uN,uv+vec2(0.,1.)/uGrid);
 float dz=abs(Nr.z-N.z)+abs(Nu.z-N.z);vec2 dn=vec2(length(Nr.xy-N.xy),length(Nu.xy-N.xy));
 float L=lum(C);float idx;float ink=0.;
 float edge=max(dz*14.,(dn.x+dn.y)*1.6);
 if(edge>.55){vec2 g=vec2(abs(Nr.z-N.z)+dn.x,abs(Nu.z-N.z)+dn.y);float a=atan(g.y,g.x);
   idx= a>1.2?12.:a<.37?13.:(Nr.z-N.z)*(Nu.z-N.z)>0.?14.:15.;ink=1.;}   // 12 '-' 13 '|' 14 '/' 15 '\\'
 else if(N.w>.1){idx=N.w<.3?12.:N.w<.6?13.:N.w<.9?14.:15.;ink=.6;}         // швы плит выбирают знак по направлению
 else{float dk=clamp((1.-L/lum(uPaper))*2.6+.08,0.,1.);idx=floor(dk*11.99);}
 float near=step(N.z,.075)*step(1.5,uQ);
 float gv;
 if(near>.5&&ink<.5){vec2 s=floor(f*2.);vec2 uv2=(cell+.25+s*.5)/uGrid;vec3 C2=texture(uC,uv2).rgb;float d2=clamp((1.-lum(C2)/lum(uPaper))*2.6+.08,0.,1.);gv=glyph(floor(d2*11.99),fract(f*2.));C=mix(C,C2,.6);}
 else gv=glyph(idx,f);
 vec3 bg=mix(uPaper,C,.82)*1.03;vec3 fg=mix(C*.62,uInk,ink*.55+.15);
 fg=mix(fg,fg*fg*1.6,.25);                                                      // чернила насыщеннее
 vec3 col=mix(bg,fg,gv);
 if(uQ>.5){float gr=hsh(fc+fract(uT)*91.)-.5;col+=gr*.045;}                      // зерно плёнки
 vec2 vu=fc/uRes-.5;col*=1.-dot(vu,vu)*.55;                                      // виньетка
 col=mix(col,vec3(1.,.97,.93),uFlash);
 o=vec4(col,1.);}`;
// ---------- рендер ----------
const R={canvas:null,gl:null,ok:false,lostAt:0,meshes:new Map(),geos:new Map(),cellW:3.6,q:0,frames:0,slow:0,fast:0,dpr:1,
 init(){const old=$('c');let cv=old;if(this.needNew){cv=document.createElement('canvas');cv.id='c';cv.setAttribute('aria-label',old.getAttribute('aria-label'));old.replaceWith(cv);this.needNew=false}
  this.canvas=cv;const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl){this.ok=false;return false}this.gl=gl;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false;this.lostAt=performance.now();this.needNew=true;
   setTimeout(()=>{if(!this.ok)this.init()},600)},false);       // свой новый canvas, не ждём «restored»
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o)+s.slice(0,80));return o};
  const pr=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);const U={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);U[a.name]=gl.getUniformLocation(p,a.name)}return{p,U}};
  this.P={scene:pr(VS_SCENE,FS_SCENE),sky:pr(VS_FULL,FS_SKY),dust:pr(VS_DUST,FS_DUST),ascii:pr(VS_FULL,FS_ASCII)};FINE.init(gl,pr);
  this.vaoFull=gl.createVertexArray();
  // пыль: один квадрат, много копий
  this.dustVao=gl.createVertexArray();gl.bindVertexArray(this.dustVao);const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
  this.makeGlyphs();this.meshes.clear();for(const[k,g]of this.geos)this.upload(k,g);this.rt=null;this.resize(true);this.ok=true;this.frames=0;this.q=0;return true},
 makeGlyphs(){const gl=this.gl;const CH=" .,:;-=+*xo#|-/\\@%".split('');                         // 0..11 плотность, 12..15 края
  const ramp=[' ','.','\'',':',';','~','=','+','x','%','#','@'];const ed=['-','|','/','\\'];const all=ramp.concat(ed);this.NG=all.length;
  const W=32,H=48,cv=document.createElement('canvas');cv.width=W*all.length;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,cv.width,H);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  all.forEach((c,i)=>{x.font=(i>=12?'700 ':'600 ')+(i>=12?44:40)+'px ui-monospace,Menlo,Consolas,monospace';x.fillText(c,i*W+W/2,H/2+2)});
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,cv.width,H,0,gl.RED,gl.UNSIGNED_BYTE,(()=>{const d=x.getImageData(0,0,cv.width,H).data,o=new Uint8Array(cv.width*H);for(let i=0;i<o.length;i++)o[i]=d[i*4];
   // строки снизу вверх для WebGL
   const f=new Uint8Array(o.length);for(let y=0;y<H;y++)f.set(o.subarray(y*cv.width,(y+1)*cv.width),(H-1-y)*cv.width);return f})());
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);this.glyphT=t},
 setGeo(k,arr){this.geos.set(k,arr);if(this.ok)this.upload(k,arr)},
 upload(k,arr){const gl=this.gl;const old=this.meshes.get(k);if(old){gl.deleteBuffer(old.b);gl.deleteVertexArray(old.v)}
  const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24);
  gl.bindVertexArray(null);this.meshes.set(k,{v,b,n:arr.length/10})},
 resize(force){const dpr=Math.min(devicePixelRatio||1,2);const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);const cv=this.canvas;
  if(!force&&cv.width===w&&cv.height===h&&this.rt&&this.rtCell===this.cellW)return;cv.width=w;cv.height=h;this.dpr=dpr;
  const gl=this.gl;const cw=this.cellW*dpr,chh=cw*1.55;this.cell=[cw,chh];this.grid=[Math.ceil(w/cw),Math.ceil(h/chh)];this.rtCell=this.cellW;
  const RW=this.grid[0]*2,RH=this.grid[1]*2;                                   // 2×2 образца на клетку
  if(this.rt){gl.deleteFramebuffer(this.rt.f);gl.deleteTexture(this.rt.c);gl.deleteTexture(this.rt.n);gl.deleteRenderbuffer(this.rt.d)}
  const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,RW,RH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
  const f=gl.createFramebuffer(),c=tex(),n=tex(),d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,RW,RH);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,n,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.rt={f,c,n,d,w:RW,h:RH}},
 // кадр: S — состояние сцены (камера, объекты, цвета)
 frame(S,t){if(!this.ok)return;const gl=this.gl;if(gl.isContextLost())return;this.resize(false);this.frames++;
  const rt=this.rt;gl.bindFramebuffer(gl.FRAMEBUFFER,rt.f);gl.viewport(0,0,rt.w,rt.h);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
  // небо
  gl.disable(gl.DEPTH_TEST);let P=this.P.sky;gl.useProgram(P.p);gl.uniformMatrix4fv(P.U.uIVP,false,S.ivp);gl.uniform3fv(P.U.uHaze,S.haze);gl.uniform3fv(P.U.uSkyTop,S.skyTop);gl.uniform1f(P.U.uT,t);gl.uniform1f(P.U.uSkyK,S.skyK||0);
  gl.bindVertexArray(this.vaoFull);gl.drawArrays(gl.TRIANGLES,0,3);
  // геометрия
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE);
  P=this.P.scene;gl.useProgram(P.p);const U=P.U;gl.uniformMatrix4fv(U.uVP,false,S.vp);gl.uniform3fv(U.uEye,S.eye);gl.uniform3fv(U.uL,S.light);gl.uniform3fv(U.uHaze,S.haze);gl.uniform3fv(U.uSun,S.sun);
  gl.uniform1f(U.uT,t);gl.uniform1f(U.uFog,S.fog);gl.uniform1f(U.uFogY,S.fogY);gl.uniform1f(U.uHeroX,S.groundY||0);if(U['uBlob[0]'])gl.uniform4fv(U['uBlob[0]'],S.blob||new Float32Array(16));
  for(const o of S.draw){const m=this.meshes.get(o.g);if(!m)continue;gl.uniformMatrix4fv(U.uM,false,o.m);gl.uniform4fv(U.uTint,o.tint||[1,1,1,1]);gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n)}
  // пыль
  if(S.dust){P=this.P.dust;gl.useProgram(P.p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniformMatrix4fv(P.U.uVP,false,S.vp);gl.uniform1f(P.U.uT,t);gl.uniform1f(P.U.uWind,S.wind||1.5);gl.uniform3fv(P.U.uC,S.tgt);gl.uniform2f(P.U.uSpan,22,9);gl.uniform1f(P.U.uNA,S.dust);gl.uniform4fv(P.U['uPuff[0]'],S.puff);gl.uniform3fv(P.U.uHaze,S.haze);
   gl.bindVertexArray(this.dustVao);gl.drawArraysInstanced(gl.TRIANGLES,0,6,S.dust+12*36);gl.disable(gl.BLEND);gl.depthMask(true)}
  // ASCII на экран
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.disable(gl.DEPTH_TEST);
  P=this.P.ascii;gl.useProgram(P.p);const A=P.U;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rt.c);gl.uniform1i(A.uC,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rt.n);gl.uniform1i(A.uN,1);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.glyphT);gl.uniform1i(A.uG,2);
  gl.uniform2f(A.uGrid,this.grid[0],this.grid[1]);gl.uniform2f(A.uCell,this.cell[0],this.cell[1]);gl.uniform2f(A.uRes,this.canvas.width,this.canvas.height);gl.uniform1f(A.uT,t);gl.uniform1f(A.uQ,this.q);gl.uniform1f(A.uNG,this.NG);
  gl.uniform1f(A.uGlitch,S.glitch||0);gl.uniform1f(A.uCA,this.q>1?(S.ca||.012):0);gl.uniform1f(A.uFlash,S.flash||0);gl.uniform3fv(A.uPaper,S.paper);gl.uniform3fv(A.uInk,PAL.ink);
  gl.bindVertexArray(this.vaoFull);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);
  FINE.frame(S,t)},
 // качество: первый кадр лёгкий, тяжёлое включаем по шагам; тормозит — клетка крупнее (с запасом, без дёрганья)
 tune(dt){if(this.qLock!=null){this.q=this.qLock;return}if(dt>.0005&&dt<.25){const fps=1/dt;if(fps<42){this.slow+=dt;this.fast=0}else if(fps>56){this.fast+=dt;this.slow=0}}
  if(this.frames>20&&this.q<1&&this.fast>.5){this.q=1;this.fast=0}else if(this.frames>60&&this.q<2&&this.fast>1){this.q=2;this.fast=0}
  if(this.slow>1.5&&!this.lockCell){this.slow=0;if(this.q>1)this.q=1;else if(this.cellW<5.4){this.cellW+=.6;}}
  if(this.fast>6&&this.cellW>this.baseCell){this.fast=0;this.cellW=Math.max(this.baseCell,this.cellW-.3)}}
};
