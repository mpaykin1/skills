// ===== FINE: объёмные модели в полном разрешении поверх ASCII-мира =====
// Как в Saltlamp Row: герой, существо, компас и глыбы — настоящие 3D-сетки со скелетом. Кости живут в маленькой
// текстуре (3 пикселя на кость, до 512 костей, ~24 КБ за кадр), сетки отдаются видеокарте один раз.
// Вид аниме: два тона света с жёсткой границей, контур тушью (обратная оболочка), дымка как у мира.
// Перед моделями в экран пишется глубина мира — герой прячется за колонной, как положено.
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nor=a=>mul(a,1/(len(a)||1)),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// кватернионы [x,y,z,w]
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return[v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]};
const qax=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const qarc=(a,b)=>{a=nor(a);b=nor(b);const c=cross(a,b),d=dot(a,b);if(d<-.9999)return qax(0,0,1,Math.PI);const q=[c[0],c[1],c[2],1+d],l=Math.hypot(...q);return q.map(v=>v/l)};
const qnl=(a,b,k)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-k:k,j=1-k,x=a[0]*j+b[0]*s,y=a[1]*j+b[1]*s,z=a[2]*j+b[2]*s,w=a[3]*j+b[3]*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);return[x*l,y*l,z*l,w*l]};
const qmat=(X,Y,Z)=>{const t=X[0]+Y[1]+Z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(Y[2]-Z[1])/s,(Z[0]-X[2])/s,(X[1]-Y[0])/s,s/4]}else if(X[0]>Y[1]&&X[0]>Z[2]){const s=Math.sqrt(1+X[0]-Y[1]-Z[2])*2;q=[s/4,(Y[0]+X[1])/s,(Z[0]+X[2])/s,(Y[2]-Z[1])/s]}else if(Y[1]>Z[2]){const s=Math.sqrt(1+Y[1]-X[0]-Z[2])*2;q=[(Y[0]+X[1])/s,s/4,(Z[1]+Y[2])/s,(Z[0]-X[2])/s]}else{const s=Math.sqrt(1+Z[2]-X[0]-Y[1])*2;q=[(Z[0]+X[2])/s,(Z[1]+Y[2])/s,s/4,(X[1]-Y[0])/s]}const l=Math.hypot(...q);return q.map(v=>v/l)};
// ---- кости: строка = матрица 3×4 [R·s | t]; вершина кладётся в своё «место покоя» b ----
const MAXB=512,BONES=new Float32Array(MAXB*12);let BUSED=0;
function boneQ(k,q,p,b=[0,0,0],s=1){const[x,y,z,w]=q,o=k*12,R=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
 for(let r=0;r<3;r++){BONES[o+r*4]=R[r*3]*s;BONES[o+r*4+1]=R[r*3+1]*s;BONES[o+r*4+2]=R[r*3+2]*s;BONES[o+r*4+3]=p[r]-(R[r*3]*b[0]+R[r*3+1]*b[1]+R[r*3+2]*b[2])*s}if(k+1>BUSED)BUSED=k+1}
function boneHide(k){const o=k*12;for(let i=0;i<12;i++)BONES[o+i]=0;BONES[o+3]=0;BONES[o+7]=-999;if(k+1>BUSED)BUSED=k+1}
// поворот, который смотрит осью Y вдоль d (для трубок и сегментов); up — подсказка для «вбок»
function qAlongY(d,side){const Y=nor(d);let X=nor(cross(side||[0,0,1],Y));if(len(X)<.01)X=nor(cross([1,0,0],Y));const Z=cross(X,Y);return qmat(X,Y,Z)}
// ---- сборщик сеток: вершина = позиция, нормаль, цвет, вид, 4 кости, 4 веса (18 чисел) ----
class FGeo{constructor(){this.a=[]}
 v(p,n,c,k,j,w){this.a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],k,j[0],j[1]||0,j[2]||0,j[3]||0,w[0],w[1]||0,w[2]||0,w[3]||0)}
 tri(a,b,c,col,k,j,w=[1],na,nb,nc){const n=nor(cross(sub(b,a),sub(c,a)));this.v(a,na||n,col,k,j,w);this.v(b,nb||n,col,k,j,w);this.v(c,nc||n,col,k,j,w)}
 // трубка вдоль цепочки костей: кольцо i в своей кости, длина seg, радиус r(i)
 tube(bone0,n,seg,rad,col,k,sides=7,colF=null){const ring=(i)=>{const r=rad(i/(n-1)),o=[];for(let s=0;s<sides;s++){const a=s/sides*TAU;o.push([Math.cos(a)*r,0,Math.sin(a)*r])}return o};
  for(let i=0;i<n-1;i++){const A=ring(i),Bq=ring(i+1),c=colF?colF(i/(n-1)):col;for(let s=0;s<sides;s++){const t=(s+1)%sides;
   const nA=nor(A[s]),nA2=nor(A[t]),nB=nor(Bq[s]),nB2=nor(Bq[t]);
   this.v(A[s],nA,c,k,[bone0+i],[1]);this.v(A[t],nA2,c,k,[bone0+i],[1]);this.v([Bq[t][0],0,Bq[t][2]],nB2,c,k,[bone0+i+1],[1]);
   this.v(A[s],nA,c,k,[bone0+i],[1]);this.v([Bq[t][0],0,Bq[t][2]],nB2,c,k,[bone0+i+1],[1]);this.v([Bq[s][0],0,Bq[s][2]],nB,c,k,[bone0+i+1],[1])}}
  const last=bone0+n-1,tip=[0,seg*.6,0];const L=ring(n-1);for(let s=0;s<sides;s++){const t=(s+1)%sides;this.v(L[s],nor(L[s]),col,k,[last],[1]);this.v(L[t],nor(L[t]),col,k,[last],[1]);this.v(tip,[0,1,0],col,k,[last],[1])}}
 // эллипсоид / капсула в одной кости: центр c, радиусы r, деформация f(p)
 blob(bone,c,r,col,k,nu=10,nv=7,f=null){const P=(i,j)=>{const t=j/nv*Math.PI-Math.PI/2,a=i/nu*TAU;let n=[Math.cos(t)*Math.cos(a),Math.sin(t),Math.cos(t)*Math.sin(a)];let p=[c[0]+n[0]*r[0],c[1]+n[1]*r[1],c[2]+n[2]*r[2]];if(f)p=f(p,n);return[p,nor([n[0]/r[0],n[1]/r[1],n[2]/r[2]])]};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=P(i,j),b=P(i+1,j),cc=P(i+1,j+1),d=P(i,j+1);this.v(a[0],a[1],col,k,[bone],[1]);this.v(b[0],b[1],col,k,[bone],[1]);this.v(cc[0],cc[1],col,k,[bone],[1]);this.v(a[0],a[1],col,k,[bone],[1]);this.v(cc[0],cc[1],col,k,[bone],[1]);this.v(d[0],d[1],col,k,[bone],[1])}}
 // сегмент-конус между точками (в одной кости), плоские боковые нормали
 cone(bone,a,b,ra,rb,col,k,sides=7){const d=sub(b,a),Y=nor(d),X=nor(cross(Math.abs(Y[1])>.9?[1,0,0]:[0,1,0],Y)),Z=cross(X,Y);const pt=(c,r,an)=>add(c,add(mul(X,Math.cos(an)*r),mul(Z,Math.sin(an)*r)));
  for(let s=0;s<sides;s++){const a0=s/sides*TAU,a1=(s+1)/sides*TAU,n0=add(mul(X,Math.cos(a0)),mul(Z,Math.sin(a0))),n1=add(mul(X,Math.cos(a1)),mul(Z,Math.sin(a1)));
   this.v(pt(a,ra,a0),n0,col,k,[bone],[1]);this.v(pt(a,ra,a1),n1,col,k,[bone],[1]);this.v(pt(b,rb,a1),n1,col,k,[bone],[1]);this.v(pt(a,ra,a0),n0,col,k,[bone],[1]);this.v(pt(b,rb,a1),n1,col,k,[bone],[1]);this.v(pt(b,rb,a0),n0,col,k,[bone],[1]);
   this.v(a,mul(Y,-1),col,k,[bone],[1]);this.v(pt(a,ra,a1),mul(Y,-1),col,k,[bone],[1]);this.v(pt(a,ra,a0),mul(Y,-1),col,k,[bone],[1]);if(rb>0){this.v(b,Y,col,k,[bone],[1]);this.v(pt(b,rb,a0),Y,col,k,[bone],[1]);this.v(pt(b,rb,a1),Y,col,k,[bone],[1])}}}
 // тор (кольцо компаса) в плоскости XZ
 torus(bone,R,r,col,k,nu=40,nv=6,sc=[1,1]){const P=(i,j)=>{const a=i/nu*TAU,b=j/nv*TAU;const n=[Math.cos(a)*Math.cos(b),Math.sin(b)*sc[1],Math.sin(a)*Math.cos(b)];return[[Math.cos(a)*(R+r*Math.cos(b)*sc[0]),r*Math.sin(b)*sc[1],Math.sin(a)*(R+r*Math.cos(b)*sc[0])],nor(n)]};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);this.v(a[0],a[1],col,k,[bone],[1]);this.v(b[0],b[1],col,k,[bone],[1]);this.v(c[0],c[1],col,k,[bone],[1]);this.v(a[0],a[1],col,k,[bone],[1]);this.v(c[0],c[1],col,k,[bone],[1]);this.v(d[0],d[1],col,k,[bone],[1])}}
 // коробка в одной кости (центр c, полуразмеры h)
 box(bone,c,h,col,k,rot=null){const P=[];for(let i=0;i<8;i++){let p=[(i&1?1:-1)*h[0],(i&2?1:-1)*h[1],(i&4?1:-1)*h[2]];if(rot)p=qrot(rot,p);P.push(add(c,p))}
  for(const f of[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]){const n=nor(cross(sub(P[f[1]],P[f[0]]),sub(P[f[2]],P[f[0]])));this.v(P[f[0]],n,col,k,[bone],[1]);this.v(P[f[1]],n,col,k,[bone],[1]);this.v(P[f[2]],n,col,k,[bone],[1]);this.v(P[f[0]],n,col,k,[bone],[1]);this.v(P[f[2]],n,col,k,[bone],[1]);this.v(P[f[3]],n,col,k,[bone],[1])}}
 // глыба: искажённая сфера, у каждой своя форма по seed, грани плоские (как вырезанный камень)
 rock(bone,c,r,col,k,seed,sub_=1){const N=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],M=new Map;
  const pt=v=>{const key=v.map(q=>q.toFixed(3)).join();if(!M.has(key)){const l=len(v),n=mul(v,1/l);const h=hash(seed+n[0]*7.1+n[2]*3.3,n[1]*5.7+seed*.13);const d=.7+h*.42;let py=n[1]*r[1]*d;if(py>r[1]*.62)py=r[1]*.62+(py-r[1]*.62)*.25;M.set(key,[c[0]+n[0]*r[0]*d,c[1]+py,c[2]+n[2]*r[2]*d])}return M.get(key)};
  const F=[[0,2,4],[0,4,3],[0,3,5],[0,5,2],[1,4,2],[1,3,4],[1,5,3],[1,2,5]];
  const rec=(a,b,cc,l)=>{if(!l){const A=pt(a),B=pt(b),C=pt(cc);const sh=.94+hash(seed,A[0]*9+B[1]*7)*.1;this.tri(A,B,C,col.map(q=>q*sh),k,[bone]);return}const m=(p,q)=>nor([(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2]);const ab=m(a,b),bc=m(b,cc),ca=m(cc,a);rec(a,ab,ca,l-1);rec(ab,b,bc,l-1);rec(ca,bc,cc,l-1);rec(ab,bc,ca,l-1)};
  for(const f of F)rec(N[f[0]],N[f[1]],N[f[2]],sub_)}
 build(){return new Float32Array(this.a)}}
// ---- шейдеры ----
const VS_FINE=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in float aK;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;
uniform highp sampler2D uBone;uniform mat4 uVP;uniform float uOut;uniform vec2 uRes;
out vec3 vW,vN,vC,vO;flat out float vK;
void main(){vec4 h=vec4(aP,1.);vec4 r0=vec4(0),r1=r0,r2=r0;
 for(int i=0;i<4;i++){float k=aW[i];if(k<=0.)continue;int j=int(aJ[i]+.5);r0+=k*texelFetch(uBone,ivec2(0,j),0);r1+=k*texelFetch(uBone,ivec2(1,j),0);r2+=k*texelFetch(uBone,ivec2(2,j),0);}
 vec3 w=vec3(dot(r0,h),dot(r1,h),dot(r2,h));vec3 n=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));n=n/(length(n)+1e-6);
 vW=w;vN=n;vC=aC;vK=aK;vO=aP;vec4 c=uVP*vec4(w,1.);
 if(uOut>0.){vec4 c2=uVP*vec4(w+n*.04,1.);vec2 d=c2.xy/c2.w-c.xy/c.w;float l=length(d*uRes);if(l>1e-4)c.xy+=d*uRes/l*uOut/uRes*2.*c.w;c.z+=.002*c.w;}
 gl_Position=c;}`;
const FS_FINE=`#version 300 es
precision highp float;
in vec3 vW,vN,vC,vO;flat in float vK;uniform vec3 uL,uEye,uHaze,uPaper,uInkC;uniform float uFog,uInk,uT,uFlash,uHull,uQ;uniform vec2 uRes;
out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){float dist=length(uEye-vW);float fog=clamp(1.-exp(-dist*uFog),0.,.9);
 vec2 vu=gl_FragCoord.xy/uRes-.5;float vig=1.-dot(vu,vu)*.55;
 if(uHull>.5){vec3 c=mix(uInkC,uHaze,fog*.75);c=mix(c,uInkC,uInk);o=vec4(c*vig,1.);return;}
 vec3 n=normalize(vN),V=normalize(uEye-vW);if(dot(n,V)<0.)n=-n;
 float K=vK;float d=dot(n,uL);
 float lit=smoothstep(-.02,.06,d);                                          // жёсткая граница света, как в аниме
 vec3 base=vC;vec3 sh=vec3(.72,.6,.64);
 vec3 col=base*mix(sh,vec3(1.03),lit);
 float rim=pow(1.-max(dot(n,V),0.),3.);
 vec3 R=reflect(-uL,n);float sp=pow(max(dot(R,V),0.),24.);
 if(K>2.5&&K<3.5){col+=vec3(.16,.12,.11)*step(.45,sp)*lit;}                 // волосы: блик-полоса
 if(K>3.5&&K<4.5){float b=.5+.5*sin((n.y*2.6+n.x*1.7+vO.y*9.)*3.1+uT*.6);  // золото: полосы отражений, яркий блик
  col=mix(vec3(.45,.28,.09),vec3(1.,.78,.36),clamp(lit*.6+b*.5,0.,1.))+vec3(1.,.9,.6)*step(.3,sp)*.6;col+=vec3(.25,.16,.05)*rim;}
 if(K>4.5&&K<5.5){col=base*1.3+vec3(.2,.15,.05);}                           // свечение (глаз, сердцевина)
 if(K>5.5&&K<6.5){float c=h2(floor(vO.xz*11.+vO.y*7.));col*=.93+c*.1;                     // камень: тушью трещины
  if(lit<.5&&fract((gl_FragCoord.x-gl_FragCoord.y)*.17)<.28)col*=.9;col+=uPaper*rim*.1;}
 if(K>6.5&&K<7.5){if(lit<.5&&fract((gl_FragCoord.x+gl_FragCoord.y)*.2)<.3)col*=.9;col+=uPaper*rim*.12;}  // белый панцирь: штрих в тени
 if(K>7.5&&K<8.5){col+=vec3(.12,.14,.22)*step(.35,sp)*.8;col+=vec3(.2,.22,.32)*rim*.5;}                  // тёмные конечности: холодный блеск
 if(K<2.5)col+=uPaper*rim*lit*.1;
 col=mix(col,uHaze,fog*.7);
 col=mix(col,uInkC,uInk);col=mix(col,vec3(1.,.97,.93),uFlash*.6);
 if(uQ>.5)col+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*.035;
 o=vec4(col*vig,1.);}`;
const VS_DEPTH=`#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*(uM*vec4(aP,1.));}`;
const FS_DEPTH=`#version 300 es
precision lowp float;out vec4 o;void main(){o=vec4(0);}`;
// ---- регистр сеток FINE: копия на процессоре, чтобы после потери видеокарты всё вернуть ----
const FINE={geos:new Map(),gpu:new Map(),
 set(k,arr,dyn=false){this.geos.set(k,{arr,dyn});if(R.ok)this.up(k)},
 up(k){const gl=R.gl,g=this.geos.get(k),o=this.gpu.get(k);let m=o;
  if(!m||m.cap<g.arr.length){if(m){gl.deleteBuffer(m.b);gl.deleteVertexArray(m.v)}const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
   gl.bufferData(gl.ARRAY_BUFFER,g.dyn?g.arr.length*4*1.5|0:g.arr.byteLength,g.dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);const S=72;
   [[0,3,0],[1,3,12],[2,3,24],[3,1,36],[4,4,40],[5,4,56]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,S,o)});gl.bindVertexArray(null);
   m={v,b,cap:g.dyn?g.arr.length*1.5|0:g.arr.length};this.gpu.set(k,m)}
  gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.arr);m.n=g.arr.length/18},
 init(gl,pr){this.gpu.clear();this.P=pr(VS_FINE,FS_FINE);this.D=pr(VS_DEPTH,FS_DEPTH);
  this.bt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.bt);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,MAXB,0,gl.RGBA,gl.FLOAT,null);
  for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  for(const k of this.geos.keys())this.up(k)},
 // кадр: глубина мира, потом каждая модель — контур (обратная оболочка) и заливка
 frame(S,t){const gl=R.gl;if(!S.fine||!S.fine.length)return;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,R.canvas.width,R.canvas.height);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);
  if(S.draw&&S.draw.length){gl.colorMask(false,false,false,false);const D=this.D;gl.useProgram(D.p);gl.uniformMatrix4fv(D.U.uVP,false,S.vp);
   for(const o of S.draw){const m=R.meshes.get(o.g);if(!m)continue;gl.uniformMatrix4fv(D.U.uM,false,o.m);gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n)}gl.colorMask(true,true,true,true)}
  for(const[k,g]of this.geos)if(g.dyn&&g.dirty){this.up(k);g.dirty=false}
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,this.bt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,Math.max(1,BUSED),gl.RGBA,gl.FLOAT,BONES);
  const P=this.P,U=P.U;gl.useProgram(P.p);gl.uniform1i(U.uBone,5);gl.uniformMatrix4fv(U.uVP,false,S.vp);gl.uniform2f(U.uRes,R.canvas.width,R.canvas.height);
  gl.uniform3fv(U.uL,S.light);gl.uniform3fv(U.uEye,S.eye);gl.uniform3fv(U.uHaze,S.haze);gl.uniform3fv(U.uPaper,S.paper);gl.uniform3fv(U.uInkC,S.inkC||[.17,.1,.09]);
  gl.uniform1f(U.uFog,S.fog*.8);gl.uniform1f(U.uInk,S.ink||0);gl.uniform1f(U.uT,t);gl.uniform1f(U.uFlash,S.flash||0);gl.uniform1f(U.uQ,R.q);
  gl.enable(gl.CULL_FACE);
  for(const f of S.fine){const m=this.gpu.get(f.k);if(!m||!m.n)continue;gl.bindVertexArray(m.v);
   if(f.out!==0){gl.cullFace(gl.FRONT);gl.uniform1f(U.uHull,1);gl.uniform1f(U.uOut,(f.out||1.5)*R.dpr);gl.drawArrays(gl.TRIANGLES,0,m.n)}
   gl.disable(gl.CULL_FACE);gl.uniform1f(U.uHull,0);gl.uniform1f(U.uOut,0);gl.drawArrays(gl.TRIANGLES,0,m.n);gl.enable(gl.CULL_FACE)}
  gl.disable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0)}};
