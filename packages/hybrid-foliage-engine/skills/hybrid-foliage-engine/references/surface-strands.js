/* HybridSurface — раскладка мелких экземпляров (волосы, мех, перья, нити, листья, кристаллы)
   по поверхности ЛЮБОЙ треугольной модели. Дополнение к hybrid-foliage-engine (approved-v08).
   Свой скоуп (IIFE), без зависимостей, только WebGL2. Экспорт: window.HybridSurface.
   Модель: {P:[x,y,z * 3 на треугольник], N:[нормали по вершинам], B:[номер кости по вершинам]}.
   Экземпляр: те же 11 float (pos3, scale3=w/l/d, color3, angle, kind) + поток bind (location 5):
   vec4(normal.xyz, bone). Нет потока -> нормаль 0 -> "вверх", кость 0 (совместимо с v08). */
(function(){"use strict";
const TAU=Math.PI*2;
const rng=s=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
function sampleSurface(m,count,seed,weight){const P=m.P,N=m.N,Bo=m.B,T=P.length/9,cdf=new Float64Array(T);let acc=0;
for(let t=0;t<T;t++){const o=t*9,ax=P[o+3]-P[o],ay=P[o+4]-P[o+1],az=P[o+5]-P[o+2],bx=P[o+6]-P[o],by=P[o+7]-P[o+1],bz=P[o+8]-P[o+2];
let A=.5*Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);
if(weight&&A>0){const nx=N[o]+N[o+3]+N[o+6],ny=N[o+1]+N[o+4]+N[o+7],nz=N[o+2]+N[o+5]+N[o+8],l=Math.hypot(nx,ny,nz)||1;
A*=Math.max(0,weight((P[o]+P[o+3]+P[o+6])/3,(P[o+1]+P[o+4]+P[o+7])/3,(P[o+2]+P[o+5]+P[o+8])/3,nx/l,ny/l,nz/l,Bo[t*3]))}
acc+=A;cdf[t]=acc}
const r=rng(seed),S={n:count,p:new Float32Array(count*3),nr:new Float32Array(count*3),b:new Float32Array(count)};if(acc<=0){S.n=0;return S}
for(let k=0;k<count;k++){const x=r()*acc;let lo=0,hi=T-1;while(lo<hi){const md=(lo+hi)>>1;if(cdf[md]<x)lo=md+1;else hi=md}
const o=lo*9,r1=Math.sqrt(r()),r2=r(),wa=1-r1,wb=r1*(1-r2),wc=r1*r2;let nl=0;
for(let i=0;i<3;i++){S.p[k*3+i]=wa*P[o+i]+wb*P[o+3+i]+wc*P[o+6+i];const v=wa*N[o+i]+wb*N[o+3+i]+wc*N[o+6+i];S.nr[k*3+i]=v;nl+=v*v}
nl=Math.sqrt(nl)||1;for(let i=0;i<3;i++)S.nr[k*3+i]/=nl;S.b[k]=Bo[lo*3]}return S}
function pack(S,seed,f){const r=rng(seed),I=new Float32Array(S.n*11),Bd=new Float32Array(S.n*4);
for(let i=0;i<S.n;i++){const p=[S.p[i*3],S.p[i*3+1],S.p[i*3+2]],n=[S.nr[i*3],S.nr[i*3+1],S.nr[i*3+2]],b=S.b[i]%20,o=f(p,n,b,r),nn=o.n||n;
I.set([p[0],p[1],p[2],o.w,o.l,o.d,o.c[0],o.c[1],o.c[2],o.a!==undefined?o.a:r()*TAU,o.k],i*11);Bd.set([nn[0],nn[1],nn[2],o.b!==undefined?o.b:b],i*4)}return{I,Bd,n:S.n}}
function explicit(list){const S={n:list.length,p:new Float32Array(list.length*3),nr:new Float32Array(list.length*3),b:new Float32Array(list.length)};list.forEach((e,i)=>{S.p.set(e[0],i*3);S.nr.set(e[1],i*3);S.b[i]=e[2]});return S}

/* ---------- GPU: базы и VAO. gl передаётся снаружи ---------- */
function createBatcher(gl){
function buf(d){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b}
const bases={},feather=new Float32Array([0,0,0,-.33,.42,.05,0,1,0,0,0,0,0,1,0,.33,.42,.05]);
function strandBase(S){if(!bases[S]){const a=[];for(let i=0;i<=S;i++)a.push(-1,i/S,0,1,i/S,0);bases[S]={b:buf(new Float32Array(a)),n:2*(S+1)}}return bases[S]}
function batch(pk,segs,additive){const ib=buf(pk.I),bb=buf(pk.Bd);
const mk=(base,n)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,base);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
gl.bindBuffer(gl.ARRAY_BUFFER,ib);let off=0;[3,3,3,2].forEach((c,i)=>{gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,c,gl.FLOAT,false,44,off*4);gl.vertexAttribDivisor(i+1,1);off+=c});
gl.bindBuffer(gl.ARRAY_BUFFER,bb);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(5,1);gl.bindVertexArray(null);return{vao,n}};
if(segs){const h=strandBase(segs),l=strandBase(Math.max(2,Math.ceil(segs/2)));return{hi:mk(h.b,h.n),lo:mk(l.b,l.n),count:pk.n,strip:true,add:!!additive}}
const fb=bases.f||(bases.f=buf(feather)),q=mk(fb,6);return{hi:q,lo:q,count:pk.n,strip:false,add:false}}

return{batch,strandBase};}
/* GLSL: вставить в вершинный шейдер экземпляров после своего заголовка.
   Нужны uniform: mat4 uVP; vec3 uCam; float uT,uWind,uGust,uPx,uWMul; vec2 uWindDir; mat4 uB[12]; vec4 uColl[2];
   Входы: location0 v (база), 1 p, 2 s, 3 col, 4 info(angle,kind), 5 bind(normal,bone). */
const GLSL_VS=`vec3 gustAt(vec3 w,float sp,float ph){vec3 d=vec3(uWindDir.x,0.,uWindDir.y);float q=dot(w.xz,uWindDir);
float g=uWind*(.6+.4*sin(uT*1.6+q*.9-sp*2.6+ph))+uGust*(.75+.25*sin(uT*6.3+ph-sp*4.));
vec3 sd=vec3(-d.z,.25,d.x);return d*g+sd*sin(uT*2.1+ph*1.7-sp*4.5)*(.18*uWind+.35*uGust);}
vec3 coll(vec3 q){for(int i=0;i<2;i++){vec3 dv=q-uColl[i].xyz;float l=length(dv);if(l<uColl[i].w&&l>1e-4)q=uColl[i].xyz+dv/l*uColl[i].w;}return q;}
vec3 strandAt(vec3 R,vec3 n,float L,float dr,float sp,float ph,float st){vec3 dir=n+vec3(0.,-dr*sp,0.)+gustAt(R,sp,ph)*sp*st;return coll(R+normalize(dir)*L*sp);}
void main(){int bi=int(bind.w+.5);mat4 B=uB[bi];vec3 R=(B*vec4(p,1.)).xyz;
vec3 n=dot(bind.xyz,bind.xyz)>1e-6?normalize(mat3(B)*bind.xyz):vec3(0.,1.,0.);
float k=info.y;vK=k;vCol=col;vUV=v.xy;vS=v.y;vCov=1.;vec3 w;
if(k<7.5){float st=k==6.?.22:(k==5.?1.:.55),sp=v.y,ph=info.x;
vec3 a=strandAt(R,n,s.y,s.z,sp,ph,st),b=strandAt(R,n,s.y,s.z,min(sp+.05,1.),ph,st),c=strandAt(R,n,s.y,s.z,max(sp-.05,0.),ph,st);
vec3 T=normalize(b-c+vec3(1e-5)),V=normalize(uCam-a),sd=cross(T,V);sd/=max(length(sd),1e-4);
float wd=s.x*uWMul*(1.-sp*.8);vec4 ca=uVP*vec4(a,1.);float pw=2.*wd*uPx/max(ca.w,.01);
if(pw<1.){vCov=max(pw,.08);wd/=max(pw,.08);}
w=a+sd*v.x*wd;vT=T;vN=normalize(cross(sd,T));}
else{vec3 bk=mat3(B)*vec3(0.,0.,-1.);vec3 c0=bk-n*dot(bk,n);if(dot(c0,c0)<1e-4)c0=cross(n,vec3(1.,0.,0.));c0=normalize(c0);
vec3 c1=cross(n,c0),T=c0*cos(info.x)+c1*sin(info.x),Bt=cross(n,T);float ph=fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5)*6.28;
float fl=dot(gustAt(R,v.y,ph),n)*.2*v.y+sin(uT*3.1+ph)*.04*v.y*(uWind+uGust);
w=R+T*v.y*s.y+Bt*v.x*s.x+n*(v.z*s.y+.1*s.y*v.y+fl*s.y);vN=n;vT=T;}
vW=w;gl_Position=uVP*vec4(w,1.);}`;
window.HybridSurface={sampleSurface,pack,explicit,createBatcher,GLSL_VS,rng};
})();
