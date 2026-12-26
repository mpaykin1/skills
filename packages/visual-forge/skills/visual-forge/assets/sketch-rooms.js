/* Кузница визуала · ЭСКИЗНЫЕ ПРОЕЗДЫ (VF.sketch) — четыре зала по эскизам автора:
   tunnel (арки, трубы, галерея, красный свет вдали), greenhouse (стекло, лозы, фонари, маки на выходе),
   reservoir (мост над тёмной водой, окна, шторы, тонущая машина), extractor (кирпичный свод, огромный вентилятор, лучи, тварь, провал).
   Всё запечено в вершины: 2 шейдера на все залы, 3–5 отрисовок на зал, ни одной лампы Three.
   Координаты зала: x поперёк, y вверх, вход z=0, выход z=-length. Дорога по центру, полуширина halfRoad. */
(function(G){
'use strict';
const TYPES={floor:0,wtile:1,brick:2,iron:3,copper:4,lamp:5,plaster:6,leaf:7,cloth:8,water:9,glass:10,asphalt:11,paint:12,olive:13,poppy:14,dark:15,track:16,wood:17};
let shared=null;
function rng(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s^(s>>>15),0x2c1b3c6d)+0x6d2b79f5)>>>0;s^=s>>>13;return (s>>>0)/4294967296;};}
// ---------- shaders ----------
const NOISE=`float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.03)*.28+vn(p*4.1)*.17;}
`;
const OPAQUE_V=`attribute vec4 sk;attribute vec3 bake;uniform float uTime;
varying vec3 vC;varying vec4 vS;varying vec3 vL;varying vec3 vW;
#include <fog_pars_vertex>
void main(){vec3 p=position;float ty=sk.x;
 if(ty>6.5&&ty<8.5){float k=max(0.,sk.z)*.06;p.x+=sin(uTime*1.1+sk.w*6.3+p.z*.2)*k;p.z+=cos(uTime*.8+sk.w*4.1)*k*.6;}
 if(ty>14.5&&ty<15.5){p.y+=sin(uTime*1.7+sk.w*9.)*.025*max(0.,p.y-1.);}
 vec4 wp=modelMatrix*vec4(p,1.);
 vL=p;vC=bake;vS=sk;vW=wp.xyz;
 vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const OPAQUE_F=`uniform float uFogK;uniform float uFogTint;uniform float uTime;uniform float uCut;uniform float uCutZ;uniform vec4 uRef[8];uniform vec3 uRefC[8];
varying vec3 vC;varying vec4 vS;varying vec3 vL;varying vec3 vW;
#include <fog_pars_fragment>
${NOISE}
vec3 tiles(vec2 uv,float sz,float sd,out float gr,out float id){vec2 g=uv/sz;vec2 c=floor(g);vec2 f=fract(g);id=h2(c+sd);gr=smoothstep(.0,.07,f.x)*smoothstep(1.,.93,f.x)*smoothstep(.0,.07,f.y)*smoothstep(1.,.93,f.y);return vec3(c,0.);}
void main(){
 if(uCut>.5&&vW.y>3.3&&vW.z>uCutZ)discard;
 float ty=floor(vS.x+.5);vec2 uv=vS.yz;float sd=vS.w;vec3 a=vec3(.2);vec3 em=vec3(0.);float gl=0.;float wet=0.;float gr,id;
 if(ty==0.){tiles(uv,.44,sd,gr,id);float tea=step(.86,id);a=mix(vec3(.055,.058,.056),vec3(.045,.11,.11),tea)*(.7+.6*h2(vec2(id,3.)));a*=mix(.3,1.,gr);
  float d=fb(uv*.5);float pud=smoothstep(.48,.62,fb(uv*.23+sd));a*=.7+.5*d;a=mix(a,a*.45,pud);wet=.55+1.1*pud;gl=tea*step(.75,h2(vec2(id,9.)))*.75+pud*.05;}
 else if(ty==1.){tiles(uv,.27,sd,gr,id);a=mix(vec3(.1,.19,.18),vec3(.17,.28,.26),h2(vec2(id,2.)));float ch=step(.62,fb(uv*1.3+sd));a=mix(a,vec3(.17,.16,.14),ch*.85);a*=mix(.45,1.,gr);
  float rs=smoothstep(.55,.9,vn(vec2(uv.x*3.,uv.y*.25)+sd))*(1.-ch);a=mix(a,vec3(.3,.13,.05),rs*.6);wet=.3;}
 else if(ty==2.){vec2 b=uv/vec2(.25,.085);b.x+=step(1.,mod(b.y,2.))*.5;vec2 c=floor(b),f=fract(b);float m=smoothstep(0.,.08,f.x)*smoothstep(1.,.92,f.x)*smoothstep(0.,.14,f.y)*smoothstep(1.,.86,f.y);
  float r=h2(c+sd);a=mix(vec3(.26,.11,.07),vec3(.38,.18,.1),r)*mix(.35,1.,m);a*=.7+.45*fb(uv*.9);a=mix(a,vec3(.1,.16,.09),smoothstep(.65,.85,fb(uv*.6+3.))*.6);wet=.2;}
 else if(ty==3.){float n=fb(uv*2.+sd);a=mix(vec3(.11,.1,.09),vec3(.38,.17,.06),smoothstep(.45,.8,n));wet=.35;}
 else if(ty==4.){a=vec3(.42,.24,.13)*(.7+.4*fb(uv*4.));a=mix(a,vec3(.12,.28,.22),smoothstep(.6,.8,vn(uv*3.+sd))*.6);wet=.6;}
 else if(ty==5.){float k=floor(sd+.5);vec3 c=k<.5?vec3(1.,.66,.32):k<1.5?vec3(1.,.09,.05):k<2.5?vec3(.55,.95,.9):vec3(.5,.78,.78);
  if(k>2.5){vec2 w=fract(vec2(uv.y*1.6,vS.w*0.)+vec2(0.));float mull=step(.08,fract(vL.y*.7))*step(.1,fract(vL.z*.9+vL.x*.9));c*=.45+.75*mull*(.6+.4*fb(vL.yz*.8));}
  em=c*(k>2.5?1.25:2.4);a=vec3(0.);}
 else if(ty==6.){float n=fb(uv*.8+sd);a=mix(vec3(.15,.17,.16),vec3(.23,.25,.23),n);float pe=smoothstep(.66,.7,fb(uv*1.6+sd*3.));a=mix(a,vec3(.11,.12,.115),pe*.7);a=mix(a,vec3(.2,.11,.05),smoothstep(.6,.95,vn(vec2(uv.x*5.,uv.y*.2)+sd))*.5);
  a*=1.-.35*smoothstep(.4,.9,vn(vec2(uv.x*4.,uv.y*.3)+sd));}
 else if(ty==7.){float n=fb(vec2(uv.x*18.,uv.y*11.)+sd*7.);if(n<.5)discard;a=mix(vec3(.05,.11,.04),vec3(.2,.24,.08),fb(uv*23.+sd))*(.6+.6*n);}
 else if(ty==8.){float n=fb(vec2(uv.x*3.,uv.y*2.2)+sd*5.);float edge=uv.y+.35*vn(vec2(uv.x*6.,sd));if(n<.36||edge>.95)discard;a=mix(vec3(.5,.48,.42),vec3(.33,.22,.13),smoothstep(.5,.85,fb(uv*4.+sd)));}
 else if(ty==9.){vec2 w=uv;float rip=vn(w*vec2(1.6,.8)+vec2(uTime*.12,uTime*.05))*vn(w*3.1-uTime*.1);a=vec3(.008,.02,.024);wet=1.4;
  float win=pow(max(0.,sin(vL.z*.95+1.)),18.)*smoothstep(4.,-2.,vL.x+9.)*(.6+rip);em=vec3(.25,.5,.5)*win*.55;}
 else if(ty==10.){vec2 g=fract(uv/vec2(1.2,1.5));float fr=step(.045,g.x)*step(g.x,.955)*step(.04,g.y)*step(g.y,.96);float gr2=fb(uv*1.3+sd);
  a=mix(vec3(.07,.06,.05),vec3(.09,.2,.21)*(.7+.6*gr2),fr);em=vec3(.06,.16,.16)*fr*(.5+gr2);float cr=step(.985,vn(uv*7.+sd))*fr;em+=vec3(.4,.6,.6)*cr;wet=.8*fr;}
 else if(ty==11.){float n=fb(uv*1.4+sd);a=vec3(.075,.075,.072)*(.7+.6*n);float ck=smoothstep(.02,0.,abs(vn(uv*1.7+sd)-.5))*.6;a*=1.-ck;wet=.55;}
 else if(ty==12.){a=vec3(.5,.49,.44)*(.55+.5*fb(uv*6.+sd));}
 else if(ty==13.){float n=fb(uv*3.+sd);a=mix(vec3(.27,.25,.15),vec3(.4,.19,.07),smoothstep(.55,.8,n));}
 else if(ty==14.){vec2 q=uv-.5;float r=length(q);if(r>.5-.1*sin(atan(q.y,q.x)*5.+sd*6.))discard;a=mix(vec3(.05,.01,.01),vec3(.62,.05,.04),smoothstep(.06,.15,r));em=vec3(.12,.01,.01);}
 else if(ty==15.){a=vec3(.018,.02,.02);}
 else if(ty==16.){float s=step(.5,fract(uv.y*3.3));a=vec3(.02)*(.8+.4*s);wet=.2;}
 else if(ty==17.){a=vec3(.17,.12,.08)*(.6+.5*fb(vec2(uv.x*1.,uv.y*9.)+sd));}
 vec3 col=a*vC+em;
 if(wet>0.){vec3 r=vec3(0.);for(int i=0;i<8;i++){vec4 L=uRef[i];if(L.w<=0.)continue;vec2 d=vL.xz-L.xz;
   r+=uRefC[i]*L.w*exp(-d.x*d.x*1.1)*exp(-max(0.,d.y)*.07-max(0.,-d.y)*.8);}
  col+=r*wet*.45*(.55+.9*fb(vL.xz*2.3))+gl*vec3(.1,.45,.43)*(.25+length(vC)*.8);}
 gl_FragColor=vec4(col,1.);
 #ifdef USE_FOG
 #ifdef FOG_EXP2
 float fogFactor=1.-exp(-fogDensity*fogDensity*FOGD*FOGD);
 #else
 float fogFactor=smoothstep(fogNear,fogFar,FOGD);
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*uFogTint,fogFactor*uFogK);
 #endif
}`;
const ADD_V=`attribute vec4 sk;attribute vec3 tint;attribute vec2 q;varying vec3 vC;varying vec4 vS;varying vec3 vL;
#include <fog_pars_vertex>
void main(){vec4 wp=modelMatrix*vec4(position,1.);vL=position;vC=tint;vS=sk;
 vec4 mvPosition=viewMatrix*wp;float ty=floor(sk.x+.5);if(ty==0.||ty==4.)mvPosition.xy+=(sk.yz-.5)*q.x;
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const ADD_F=`uniform float uTime;uniform float uCut;uniform float uCutZ;varying vec3 vC;varying vec4 vS;varying vec3 vL;
#include <fog_pars_fragment>
${NOISE}
void main(){float ty=floor(vS.x+.5);vec2 uv=vS.yz;float sd=vS.w;float k=0.;
 if(ty==0.){float r=length(uv-.5)*2.;k=pow(max(0.,1.-r),2.2);}
 else if(ty==1.){k=sin(clamp(uv.x,0.,1.)*3.1416);k=k*k*smoothstep(0.,.12,uv.y)*pow(max(0.,1.-uv.y),1.3)*(.65+.5*fb(vec2(uv.x*3.,uv.y*2.-uTime*.05)+sd));}
 else if(ty==2.){k=fb(vec2(uv.x*2.,uv.y*2.)+vec2(uTime*.04,uTime*.015)+sd)-.35;k=max(0.,k)*sin(clamp(uv.x,0.,1.)*3.1416)*sin(clamp(uv.y,0.,1.)*3.1416);}
 else if(ty==3.){float ang=uv.x*6.2832;float bl=.5+.5*sin(ang*3.+uTime*5.5);k=smoothstep(.3,.75,bl)*sin(clamp(uv.y,0.,1.)*3.1416*.5+1.5708*0.)*pow(max(0.,1.-uv.y),1.2)*smoothstep(0.,.08,uv.y);
  k*=.75+.4*fb(vec2(uv.x*20.,uv.y*3.-uTime*.1));}
 else if(ty==4.){float r=length(uv-.5)*2.;float on=step(.55,h1(floor(uTime*18.+sd*40.)));k=pow(max(0.,1.-r),3.)*on;}
 else if(ty==5.){k=sin(clamp(uv.x,0.,1.)*3.1416);k=k*k*pow(max(0.,1.-uv.y),1.6)*smoothstep(0.,.05,uv.y);}
 else if(ty==6.){float r=length(uv-.5)*2.;float w=fract(r*2.5-uTime*.35);k=smoothstep(.0,.15,w)*smoothstep(.35,.15,w)*max(0.,1.-r);}
 if(k<=0.002)discard;
 gl_FragColor=vec4(vC*k,1.);
 #ifdef USE_FOG
 #ifdef FOG_EXP2
 float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepthSK*vFogDepthSK);
 #else
 float fogFactor=smoothstep(fogNear,fogFar,vFogDepthSK);
 #endif
 gl_FragColor.rgb*=1.-fogFactor;
 #endif
}`;
function fixFogDepth(src){return src;}
function materials(T){
 if(shared&&shared.T===T)return shared;
 const U=T.UniformsUtils.merge([T.UniformsLib.fog,{uFogK:{value:1},uFogTint:{value:1},uTime:{value:0},uCut:{value:0},uCutZ:{value:-.8},uRef:{value:Array.from({length:8},()=>new T.Vector4())},uRefC:{value:Array.from({length:8},()=>new T.Vector3())}}]);
 // fog depth varying name differs between Three versions: read it back from the chunk.
 const fv=T.ShaderChunk.fog_pars_vertex||'',fdName=/varying float (\w+)/.exec(fv)?.[1]||'vFogDepth';
 const opaque=new T.ShaderMaterial({uniforms:U,vertexShader:OPAQUE_V,fragmentShader:OPAQUE_F.replace(/FOGD/g,fdName),fog:true,side:T.DoubleSide});
 const floor=opaque.clone();floor.uniforms=U;floor.polygonOffset=true;floor.polygonOffsetFactor=-1;floor.polygonOffsetUnits=-4;
 const AU=T.UniformsUtils.merge([T.UniformsLib.fog,{uTime:{value:0},uCut:{value:0},uCutZ:{value:-.8}}]);AU.uTime=U.uTime;AU.uCut=U.uCut;AU.uCutZ=U.uCutZ;
 const additive=new T.ShaderMaterial({uniforms:AU,vertexShader:ADD_V,fragmentShader:ADD_F.replace(/vFogDepthSK/g,fdName),fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 floor.uniforms=U;opaque.uniforms=U;
 opaque.name='VF.sketch/opaque';floor.name='VF.sketch/floor';additive.name='VF.sketch/additive';
 shared={T,opaque,floor,additive,uniforms:U,time:U.uTime};return shared;
}
// ---------- geometry builder ----------
function Builder(){this.p=[];this.b=[];this.s=[];this.n=[];}
Builder.prototype.tri=function(a,b,c,ty,ua,ub,uc,sd){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
 for(const [v,u] of [[a,ua],[b,ub],[c,uc]]){this.p.push(v[0],v[1],v[2]);this.s.push(ty,u[0],u[1],sd);this.n.push(nx,ny,nz);}};
// grid quad: origin o, axis U (len), axis V (len); uv in metres starting at uv0
Builder.prototype.quad=function(o,U,V,ty,sd=0,cell=1.6,uv0=[0,0]){
 const lu=Math.hypot(...U),lv=Math.hypot(...V),nu=Math.max(1,Math.ceil(lu/cell)),nv=Math.max(1,Math.ceil(lv/cell));
 const P=(i,j)=>[o[0]+U[0]*i/nu+V[0]*j/nv,o[1]+U[1]*i/nu+V[1]*j/nv,o[2]+U[2]*i/nu+V[2]*j/nv],W=(i,j)=>[uv0[0]+lu*i/nu,uv0[1]+lv*j/nv];
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){this.tri(P(i,j),P(i+1,j),P(i+1,j+1),ty,W(i,j),W(i+1,j),W(i+1,j+1),sd);this.tri(P(i,j),P(i+1,j+1),P(i,j+1),ty,W(i,j),W(i+1,j+1),W(i,j+1),sd);}};
Builder.prototype.box=function(x0,y0,z0,x1,y1,z1,ty,sd=0,cell=1.6,noBottom=true){
 const q=(o,U,V,u0)=>this.quad(o,U,V,ty,sd,cell,u0);
 q([x0,y1,z1],[x1-x0,0,0],[0,0,z0-z1],[x0,z1]);                // top
 q([x0,y0,z1],[x1-x0,0,0],[0,y1-y0,0],[x0,y0]);                // front (+z)
 q([x1,y0,z0],[x0-x1,0,0],[0,y1-y0,0],[x0,y0]);                // back
 q([x0,y0,z0],[0,0,z1-z0],[0,y1-y0,0],[z0,y0]);                // left
 q([x1,y0,z1],[0,0,z0-z1],[0,y1-y0,0],[z1,y0]);                // right
 if(!noBottom)q([x0,y0,z0],[x1-x0,0,0],[0,0,z1-z0],[x0,z0]);};
// cylinder between points a,b radius r
Builder.prototype.cyl=function(a,b,r,ty,sd=0,seg=8){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);const w=d.map(x=>x/L);
 const up=Math.abs(w[1])<.9?[0,1,0]:[1,0,0];let u=[up[1]*w[2]-up[2]*w[1],up[2]*w[0]-up[0]*w[2],up[0]*w[1]-up[1]*w[0]];const lu=Math.hypot(...u);u=u.map(x=>x/lu);
 const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];const n=Math.max(1,Math.ceil(L/2));
 const P=(k,t)=>{const c=Math.cos(k/seg*6.2832)*r,s=Math.sin(k/seg*6.2832)*r;return[a[0]+d[0]*t+u[0]*c+v[0]*s,a[1]+d[1]*t+u[1]*c+v[1]*s,a[2]+d[2]*t+u[2]*c+v[2]*s];};
 for(let k=0;k<seg;k++)for(let j=0;j<n;j++){const t0=j/n,t1=(j+1)/n,U0=[k/seg*6.28*r,L*t0],U1=[(k+1)/seg*6.28*r,L*t0],U2=[(k+1)/seg*6.28*r,L*t1],U3=[k/seg*6.28*r,L*t1];
  this.tri(P(k,t0),P(k+1,t0),P(k+1,t1),ty,U0,U1,U2,sd);this.tri(P(k,t0),P(k+1,t1),P(k,t1),ty,U0,U2,U3,sd);}};
// semicircular arch ring in plane z=zc, centre (cx,cy), radii r0<r1, depth dz, angles a0..a1
// axis 'z': circle in the x-y plane round (cx,cy) at z=cz; axis 'x': circle in the z-y plane round (cz,cy) at x=cx. ky flattens the arch.
Builder.prototype.ring=function(cx,cy,cz,r0,r1,dz,ty,sd=0,a0=0,a1=Math.PI,seg=18,axis='z',ky=1){
 const pt=(r,a,d)=>axis==='z'?[cx+Math.cos(a)*r,cy+Math.sin(a)*r*ky,d]:[d,cy+Math.sin(a)*r*ky,cz+Math.cos(a)*r];
 const base=axis==='z'?cz:cx,zA=base+dz*.5,zB=base-dz*.5;
 for(let i=0;i<seg;i++){const a=a0+(a1-a0)*i/seg,b=a0+(a1-a0)*(i+1)/seg,ua=r1*a,ub=r1*b;
  for(const z of [zA,zB])this.tri(pt(r0,a,z),pt(r1,a,z),pt(r1,b,z),ty,[ua,r0],[ua,r1],[ub,r1],sd),this.tri(pt(r0,a,z),pt(r1,b,z),pt(r0,b,z),ty,[ua,r0],[ub,r1],[ub,r0],sd);
  for(const r of [r0,r1])this.tri(pt(r,a,zA),pt(r,b,zA),pt(r,b,zB),ty,[r*a,0],[r*b,0],[r*b,dz],sd),this.tri(pt(r,a,zA),pt(r,b,zB),pt(r,a,zB),ty,[r*a,0],[r*b,dz],[r*a,dz],sd);}};
Builder.prototype.bake=function(lights,amb,sky){const P=this.p,N=this.n;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],nx=N[i],ny=N[i+1],nz=N[i+2];
 const h=Math.max(0,Math.min(1,y/7));let r=amb[0]*(1-.35*h)+sky[0]*h*Math.max(.2,ny+.6),g=amb[1]*(1-.35*h)+sky[1]*h*Math.max(.2,ny+.6),b=amb[2]*(1-.35*h)+sky[2]*h*Math.max(.2,ny+.6);
 for(const L of lights){const dx=L.p[0]-x,dy=L.p[1]-y,dz=L.p[2]-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1;const lam=Math.abs(nx*dx+ny*dy+nz*dz)/d;
  const f=L.i*(.25+.75*lam)/(1+d2/(L.r*L.r));r+=L.c[0]*f;g+=L.c[1]*f;b+=L.c[2]*f;}
 this.b.push(r,g,b);}};
Builder.prototype.mesh=function(T,mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('bake',new T.Float32BufferAttribute(this.b,3));g.setAttribute('sk',new T.Float32BufferAttribute(this.s,4));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.frustumCulled=false;return m;};
// additive builder
function Glow(){this.p=[];this.t=[];this.s=[];this.q=[];}
Glow.prototype.vtx=function(v,c,ty,u,w,sd,size=0){this.p.push(...v);this.t.push(...c);this.s.push(ty,u,w,sd);this.q.push(size,0);};
Glow.prototype.card=function(o,U,V,c,ty,sd=0){const P=(i,j)=>[o[0]+U[0]*i+V[0]*j,o[1]+U[1]*i+V[1]*j,o[2]+U[2]*i+V[2]*j];
 for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])this.vtx(P(i,j),c,ty,i,j,sd);};
Glow.prototype.sprite=function(p,size,c,ty=0,sd=0){for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])this.vtx(p,c,ty,i,j,sd,size);};
// volumetric beam from a to b with width w: two crossed cards
Glow.prototype.beam=function(a,b,w,c,ty=1,sd=0){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const L=Math.hypot(...d);
 for(const s of [[1,0,0],[0,1,0],[0,0,1]]){let u=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]];const l=Math.hypot(...u);if(l<.2*L)continue;u=u.map(x=>x/l*w);
  this.card([a[0]-u[0]*.5,a[1]-u[1]*.5,a[2]-u[2]*.5],u,d,c,ty,sd);}};
Glow.prototype.mesh=function(T,mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('tint',new T.Float32BufferAttribute(this.t,3));g.setAttribute('sk',new T.Float32BufferAttribute(this.s,4));g.setAttribute('q',new T.Float32BufferAttribute(this.q,2));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.frustumCulled=false;m.renderOrder=3;return m;};
// ---------- shared pieces ----------
const WARM=[1,.6,.28],RED=[1,.12,.06],TEAL=[.35,.85,.8],DAY=[.55,.85,.82];
function railing(B,x,z0,z1,y,sd,R,gap){for(let z=z0;z>z1;z-=1.5){if(gap&&gap(z))continue;B.box(x-.05,y,z-.05,x+.05,y+1.05,z+.05,TYPES.copper,sd,2);
 for(const h of [.5,1.02])B.cyl([x,y+h,z],[x,y+h,Math.max(z-1.5,z1)],.045,TYPES.copper,sd,6);}}
function lampOn(B,Gl,L,x,y,z,face,sd){B.box(x-.22,y-.32,z-.22,x+.22,y+.32,z+.22,TYPES.iron,sd,1);B.box(x-.16,y-.24,z-.16+0,x+.16,y+.24,z+.16,TYPES.lamp,0,1);
 Gl.sprite([x+face*.25,y,z],2.4,[1,.55,.22].map(v=>v*.9),0,sd);Gl.sprite([x+face*.25,y,z],.9,[1,.8,.5],0,sd);L.push({p:[x+face*.6,y,z],c:WARM,i:2.2,r:3.2});}
function mist(Gl,x0,x1,z0,z1,y,c,R){c=c.map(v=>v*.3);for(let z=z0;z>z1;z-=6+R()*3){const w=(x1-x0)*(.5+R()*.5),x=x0+(x1-x0-w)*R();Gl.card([x,y,z],[w,0,0],[0,.0,-5-R()*3],c,2,R());Gl.card([x,y,z-1],[w,0,0],[0,1.4,-.6],c.map(v=>v*.6),2,R());}}
function hangRag(B,x,yTop,z,w,h,sd,R){const n=3;for(let i=0;i<n;i++){const ww=w/n;B.quad([x+i*ww-w*.5,yTop-h*(.7+.3*R()),z+(R()-.5)*.3],[ww,0,(R()-.5)*.4],[0,h*(.7+.3*R()),0],TYPES.cloth,sd+i*.13,1.2);}}
function pickup(B,Gl,L,x,y,z,yaw,tilt,R,lights=true){ // compact rusty pickup, local frame then rotated
 const parts=[];const b=(x0,y0,z0,x1,y1,z1,ty)=>parts.push([x0,y0,z0,x1,y1,z1,ty]);
 b(-1,.45,-2.6,1,1.15,2.4,TYPES.olive);b(-.95,1.15,-1.6,.95,1.95,.1,TYPES.olive);b(-.95,1.15,.1,-.82,1.6,2.4,TYPES.olive);b(.82,1.15,.1,.95,1.6,2.4,TYPES.olive);b(-1.05,.05,-2.2,-.75,.75,-1.4,TYPES.dark);b(.75,.05,-2.2,1.05,.75,-1.4,TYPES.dark);b(-1.05,.05,1.3,-.75,.75,2.1,TYPES.dark);b(.75,.05,1.3,1.05,.75,2.1,TYPES.dark);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);const tr=(px,py,pz)=>{const yy=py*ct-pz*st,zz=py*st+pz*ct;return[x+px*cy+zz*sy,y+yy,z-px*sy+zz*cy];};
 for(const [x0,y0,z0,x1,y1,z1,ty] of parts){const tmp=new Builder();tmp.box(x0,y0,z0,x1,y1,z1,ty,R(),1);for(let i=0;i<tmp.p.length;i+=9){const A=tr(tmp.p[i],tmp.p[i+1],tmp.p[i+2]),Bv=tr(tmp.p[i+3],tmp.p[i+4],tmp.p[i+5]),C=tr(tmp.p[i+6],tmp.p[i+7],tmp.p[i+8]);const s=tmp.s;B.tri(A,Bv,C,ty,[s[i/9*12+1],s[i/9*12+2]],[s[i/9*12+5],s[i/9*12+6]],[s[i/9*12+9],s[i/9*12+10]],s[i/9*12+3]);}}
 if(lights)for(const hx of [-.65,.65]){const p=tr(hx,.85,-2.65),f=tr(hx*2.2,.15,-11);Gl.sprite(p,.9,[1,.8,.45],0,R());Gl.beam(p,f,1.9,[.9,.55,.22],5,R());}
 return tr;}
// ---------- the four rooms ----------
const ROOMS={
 tunnel(B,F,Gl,L,P,R){const ln=P.lane,xl=-(ln+.5),gx=ln+.25,xr=ln+3.3,gy=2.2,sp=4.4,len=P.length,z1=-len-4,cx=(xl+xr)/2,ar=(xr-xl)/2;
  B.ambient=[.045,.085,.09];B.sky=[.04,.07,.075];
  F.quad([xl,0,2],[gx-xl,0,0],[0,0,z1-2],TYPES.floor,1,2,[xl,0]);
  for(const s of [-1,1])F.quad([s*.9-.13,.004,2],[.26,0,0],[0,0,z1-2],TYPES.track,2,1.5);
  B.box(gx,0,z1,xr,gy,2,TYPES.wtile,3,1.6);F.quad([gx,gy+.01,2],[xr-gx,0,0],[0,0,z1-2],TYPES.floor,4,2);railing(B,gx+.12,2,z1,gy,5,R);
  B.quad([xl,0,2],[0,0,z1-2],[0,2.1,0],TYPES.wtile,6,1.6,[0,0]);B.quad([xl,2.1,2],[0,0,z1-2],[0,6.6,0],TYPES.plaster,7,2,[0,2.1]);B.quad([xr,gy,2],[0,0,z1-2],[0,6.5,0],TYPES.plaster,8,2,[0,gy]);
  for(const y of [5.9,6.6])B.cyl([xl+.45,y,2],[xl+.45,y,z1],.26,TYPES.iron,10,8);
  let k=0;for(let z=-2;z>z1+2;z-=sp+R()*2.2,k++){
   B.box(xl,0,z-.5,xl+.9,4.3,z+.5,TYPES.wtile,11+k,1.2);B.box(xr-.9,gy,z-.5,xr,4.3,z+.5,TYPES.wtile,12+k,1.2);
   B.ring(cx,4.3,z,ar-.9,ar+.05,1.0,TYPES.wtile,13+k,0,Math.PI,16,'z',.66);
   if(k%3===1)B.box(xl,3.1,z-2.4,xl+.12,4.2,z-1.1,TYPES.iron,14+k,.6);
   if(k%2===0)B.cyl([xl+.45,5.9,z-1.6],[xl+.45,.9,z-1.6],.2,TYPES.iron,15+k,8);
   if(k%2===1)lampOn(B,Gl,L,xr-.2,gy+2.3,z-.95,-1,16+k);
   if(k%5===3)B.cyl([xl,7.4,z-2],[xr,7.4,z-2],.18,TYPES.iron,17+k,6);
   if(k%9===4){const rz=z-2.2;B.quad([xr-.02,gy,rz+1.6],[0,0,-3.2],[0,2.4,0],TYPES.lamp,1,2);Gl.sprite([xr-.6,gy+1.2,rz],7,[.7,.05,.03],0,k);L.push({p:[xr-1.2,gy+1,rz],c:RED,i:2.4,r:6});}
   if(k%7===2)hangRag(B,xr-1.6,4.3+ar*.6,z-.2,2.4,2.4,40+k,R);
   for(let i=0;i<3;i++){const x=xl+.6+R()*1.3,zz=z-R()*sp;B.box(x,0,zz-.3,x+.35+R()*.3,.22+R()*.3,zz,TYPES.plaster,R(),1);}
  }
  B.quad([xl,0,z1-1],[xr-xl,0,0],[0,1.8,0],TYPES.lamp,1,4);Gl.sprite([1.6,.9,z1+1],14,[.75,.05,.03],0,1);L.push({p:[1.5,.6,z1+2],c:RED,i:2.6,r:9});
  mist(Gl,xl,gx,0,z1,.05,[.07,.13,.14],R);},
 reservoir(B,F,Gl,L,P,R){const ln=P.lane,len=P.length,dw=ln+.25,wy=-1.25,z1=-len-3,H=ln+6.8,gx=H-2.6;
  B.ambient=[.03,.06,.07];B.sky=[.05,.09,.1];
  F.quad([-dw,0,2],[2*dw,0,0],[0,0,z1-2],TYPES.floor,1,2,[-dw,0]);
  for(const s of [-1,1])B.quad([s*dw,wy-.6,2],[0,0,z1-2],[0,.6-wy,0],TYPES.wtile,2+s,1.6);
  B.quad([-H,wy,2],[H-dw,0,0],[0,0,z1-2],TYPES.water,3,3,[-H,0]);B.quad([dw,wy,2],[gx-dw,0,0],[0,0,z1-2],TYPES.water,4,3,[dw,0]);
  const brk=z=>(z%57+57)%57>43&&(z%57+57)%57<48;railing(B,-dw+.08,2,z1,0,5,R,brk);railing(B,dw-.08,2,z1,0,6,R);
  B.box(gx,wy-.6,z1,H,.35,2,TYPES.wtile,7,1.6);F.quad([gx,.36,2],[H-gx,0,0],[0,0,z1-2],TYPES.floor,8,2);railing(B,gx+.1,2,z1,.35,9,R);
  B.quad([H,.35,2],[0,0,z1-2],[0,9,0],TYPES.plaster,10,2.2,[0,0]);B.quad([-H,wy,2],[0,0,z1-2],[0,11,0],TYPES.wtile,11,2.2,[0,0]);
  let k=0;for(let z=-2;z>z1+3;z-=6.4,k++){const wz=z-3.2;
   B.quad([-H+.05,2.4,wz+1.4],[0,0,-2.8],[0,5.4,0],TYPES.lamp,3,1);
   for(let i=0;i<8;i++){const a=i/8*Math.PI,b=(i+1)/8*Math.PI;B.tri([-H+.05,7.8,wz],[-H+.05,7.8+Math.sin(a)*1.4,wz+Math.cos(a)*1.4],[-H+.05,7.8+Math.sin(b)*1.4,wz+Math.cos(b)*1.4],TYPES.lamp,[0,0],[0,0],[0,0],3);}
   for(const s of [-1,1])B.box(-H,2.2,wz+s*1.5-.18,-H+.4,9.4,wz+s*1.5+.18,TYPES.wtile,20+k,1.2);
   hangRag(B,-H+.45,9.2,wz+.9,1.2,5.8+R()*1.4,30+k,R);if(R()<.7)hangRag(B,-H+.5,9.2,wz-.9,1.1,4.6+R()*2,50+k,R);
   Gl.beam([-H+.3,7.2,wz],[-dw+.5,wy,wz-2.6],2.2,[.15,.32,.32],1,k);Gl.beam([-H+.3,5.2,wz+.6],[-dw-2.5,wy,wz-1.2],1.4,[.09,.2,.2],1,k+.5);
   L.push({p:[-H+2.4,5,wz],c:DAY,i:1.6,r:4.5});
   if(k%2===0)lampOn(B,Gl,L,H-.2,2.6,z-1.2,-1,60+k);
   if(k%11===5){pickup(B,Gl,L,-dw-3.3,wy-.55,z-2,.35+R()*.3,.16,R);Gl.card([-dw-6,wy+.03,z+.5],[5.4,0,0],[0,0,-5.4],[.22,.18,.1],6,3);L.push({p:[-dw-3.4,wy+.6,z-5.5],c:WARM,i:1.2,r:3.5});}
   if(k%9===3)for(let i=0;i<5;i++){const zz=z-1-R()*3;B.box(-dw-2.6-R()*1.2,wy-.1,zz,-dw+.2,wy+.18,zz+.22,TYPES.wood,R(),1.4);}
   if(k%15===8){B.ring(0,6.5,wz-1,2,2.5,.5,TYPES.iron,80+k,0,6.283,20);Gl.sprite([0,6.5,wz-1.2],5,[.12,.26,.26],0,k);}}
  B.quad([-H,wy,z1],[2*H,0,0],[0,11,0],TYPES.plaster,70,2.2);B.quad([-1.6,0,z1+.02],[3.2,0,0],[0,3.4,0],TYPES.lamp,2,2);Gl.sprite([0,1.8,z1+.6],5,[.2,.42,.42],0,2);
  mist(Gl,-H,H,0,z1,wy+.1,[.06,.12,.13],R);},
 greenhouse(B,F,Gl,L,P,R){const ln=P.lane,H=ln+1.7,len=P.length,z1=-len-1,wy=6.2,ry=9.2;
  B.ambient=[.05,.085,.085];B.sky=[.08,.13,.12];
  F.quad([-H,0,2],[2*H,0,0],[0,0,z1-2],TYPES.floor,1,2,[-H,0]);
  for(const s of [-1,1]){B.quad([s*H,0,2],[0,0,z1-2],[0,wy,0],TYPES.glass,2+s,2.2,[0,0]);
   for(let z=1;z>z1+2;){const ln2=2.6+R()*1.4;if(R()<.85){B.box(s>0?H-1.2:-H,0,z-ln2,s>0?H:-H+1.2,.72,z,TYPES.brick,7+s+z,1.2);
    for(let f=0;f<3;f++){const fz=z-.4-R()*(ln2-.8),fx=s*(H-.6),h=.5+R()*.7;B.quad([fx-.55,.7,fz],[1.1,0,(R()-.5)*.5],[0,h,0],TYPES.leaf,R(),1,[0,0]);B.quad([fx,.7,fz-.55],[(R()-.5)*.5,0,1.1],[0,h,0],TYPES.leaf,R(),1,[0,0]);}}z-=ln2+.4+R()*1.2;}}
  for(let z=0,k=0;z>z1;z-=4.2,k++){for(const s of [-1,1]){B.box(s*H-.14,0,z-.14,s*H+.14,wy,z+.14,TYPES.iron,20+k,1.5);B.cyl([s*H,wy,z],[0,ry,z],.1,TYPES.iron,21+k,6);}
   B.cyl([-H,wy,z],[H,wy,z],.07,TYPES.iron,22+k,6);
   for(let v=0;v<4;v++){const x=(R()*2-1)*(H-.5),y=wy+(ry-wy)*(1-Math.abs(x)/H)-.1,h=1.2+R()*3.4;B.quad([x-.22,y-h,z+(R()-.5)],[.44,0,0],[0,h,0],TYPES.leaf,R(),.8,[0,0]);}
   if(k%2===0)lampOn(B,Gl,L,(k%4===0?-1:1)*(H-.25),2.3,z-2,k%4===0?1:-1,30+k);
   if(k%6===3){const sx=H-1.6,sy=5,sz=z-1;B.cyl([H-.3,wy-.2,sz+2.5],[sx,sy,sz],.04,TYPES.dark,43,4);for(let i=0;i<6;i++)Gl.sprite([sx+(R()-.5)*.4,sy-R()*.5,sz+(R()-.5)*.4],.25+R()*.4,[1,.7,.3],4,R());Gl.sprite([sx,sy,sz],1.6,[.6,.35,.12],4,9+k);L.push({p:[sx,sy,sz],c:WARM,i:.8,r:2.5});}
   if(k%8===5){B.cyl([H-.4,0,z],[H-.4,wy,z],.18,TYPES.iron,40+k,8);B.ring(H-.8,2.6,z-.3,.32,.42,.08,TYPES.iron,42,0,6.283,16);}
   if(k%3===1)Gl.beam([-H+.6,ry-.4,z],[R()*2,0,z-3],2.3,[.1,.2,.19],1,z);}
  for(let i=0;i<520;i++){const z=z1-.5-Math.pow(R(),.8)*34,x=(R()*2-1)*(5+(z1-z)*.4),s=.28+R()*.35,y=.3+R()*.5;B.quad([x-s*.5,y,z],[s,0,0],[0,s,0],TYPES.poppy,R(),9,[0,0]);if(i%3===0)B.quad([x,0,z],[0,0,.02],[0,y,0],TYPES.leaf,R(),9,[0,0]);}
  B.quad([-40,0,z1-36],[80,0,0],[0,14,0],TYPES.plaster,60,8);Gl.card([-30,-.5,z1-35],[60,0,0],[0,12,0],[.12,.14,.15],1,3);
  L.push({p:[0,4,z1-8],c:[.5,.6,.6],i:1.4,r:14});L.push({p:[0,3,z1+2],c:DAY,i:.9,r:6});
  mist(Gl,-H,H,0,z1,.05,[.06,.11,.11],R);},
 extractor(B,F,Gl,L,P,R){const ln=P.lane,H=ln+1.3,len=P.length,z1=-len-3,wy=3.0,fy=3.7,fr=3.2,mk=Math.max(1.4,ln-2.6);
  B.ambient=[.05,.08,.085];B.sky=[.04,.06,.06];
  F.quad([-H,0,2],[H+mk,0,0],[0,0,z1-2],TYPES.floor,1,2,[-H,0]);F.quad([mk,0,2],[H-mk,0,0],[0,0,z1-2],TYPES.asphalt,2,2,[mk,0]);
  for(let z=0;z>z1;z-=3.2)F.quad([mk+1.6,.006,z],[.16,0,0],[0,0,-1.6],TYPES.paint,R(),2);
  for(const s of [-1,1]){B.quad([s*H,0,2],[0,0,z1-2],[0,1.9,0],TYPES.wtile,3+s,1.6,[0,0]);B.quad([s*H,1.9,2],[0,0,z1-2],[0,wy-1.9,0],TYPES.brick,4+s,1.6,[0,1.9]);B.quad([s*H,wy,2],[0,0,z1-2],[-s*1.3,2.2,0],TYPES.brick,8+s,1.8,[0,wy]);}
  for(let z=-1,k=0;z>z1;z-=5.5,k++){B.ring(0,wy,z,H-.35,H+.02,.7,TYPES.brick,9+k,0,Math.PI,14,'z',.75);if(k%2===0)lampOn(B,Gl,L,H-.25,4.4,z-2.7,-1,30+k);if(k%3===1)for(const dx of [.35,.8])B.cyl([H-dx,0,z-1],[H-dx,wy+1.8,z-1],.17,TYPES.iron,31+k,8);}
  const fans=[-(P.landmark||len*.42)];for(let z=fans[0]-55-R()*25;z>z1+10;z-=55+R()*30)fans.push(z);
  fans.forEach((fz,n)=>{B.ring(-H+.3,fy,fz,fr,fr+.55,.7,TYPES.iron,20+n,0,6.2832,24,'x');B.ring(-H+.05,fy,fz,0,fr,0.01,TYPES.lamp,2,0,6.2832,20,'x');
   for(const s of [-1,1])B.box(-H-.2,0,fz+s*(fr+.4)-.6,-H+.7,fy+fr+.8,fz+s*(fr+.4)+.6,TYPES.brick,21+n,1.2);
   B.box(-H,1.15,fz-fr-1,-H+1.3,1.45,fz+fr+1,TYPES.wtile,22+n,1.2);B.box(-H,0,fz-fr-1,-H+1.15,1.15,fz+fr+1,TYPES.plaster,23+n,1.2);
   for(let i=0;i<7;i++){const a=-.55+i*.18;Gl.beam([-H+.4,fy+Math.cos(a)*1.2,fz+Math.sin(a)*1.8],[-H+8.5,0,fz+Math.sin(a)*6.5-1],1.6,[.12,.36,.34],3,i/7+n);}
   Gl.card([-H+.3,.02,fz+fr+1],[8,0,0],[0,0,-2*fr-4],[.08,.25,.24],3,.3+n);L.push({p:[-H+1.5,fy,fz],c:TEAL,i:2.6,r:5.5});L.push({p:[-H+5,.6,fz-1],c:TEAL,i:1,r:4});
   if(n===0){const cx=-H+.7,cz=fz+1.4;B.box(cx-.25,1.45,cz-.5,cx+.25,1.95,cz+.4,TYPES.dark,1,1);B.box(cx-.18,1.75,cz-.85,cx+.18,2.05,cz-.45,TYPES.dark,2,1);
    for(const s of [-1,1]){B.cyl([cx+s*.2,1.85,cz-.3],[cx+s*.5,1.45,cz-.75],.06,TYPES.dark,3,5);B.cyl([cx+s*.22,1.7,cz+.3],[cx+s*.55,1.45,cz+.55],.07,TYPES.dark,4,5);}
    Gl.sprite([cx+.05,1.92,cz-.88],.16,[.9,.1,.05],0,5);}
   const pz=fz-3.6-R()*2,px=-.6+R()*.8,n2=14;for(let i=0;i<n2;i++){const a=i/n2*6.2832,b=(i+1)/n2*6.2832,ra=1.2+R()*.6,rb=1.2+R()*.6;F.tri([px,.01,pz],[px+Math.cos(a)*ra*1.3,.01,pz+Math.sin(a)*ra],[px+Math.cos(b)*rb*1.3,.01,pz+Math.sin(b)*rb],TYPES.dark,[0,0],[0,0],[0,0],0);}
   for(let i=0;i<9;i++){const a=R()*6.28,r=1.9+R()*1.1,x=px+Math.cos(a)*r*1.3,z=pz+Math.sin(a)*r,s=.35+R()*.45;B.box(x-s,0,z-s*.8,x+s,.06+R()*.12,z+s*.8,TYPES.asphalt,R(),1);}});
  P.fans=fans;mist(Gl,-H,H,0,z1,.05,[.07,.13,.13],R);}
};
function build(T,kind,opt={}){const P=Object.assign({lane:4.2,length:60,seed:1},opt);const R=rng(P.seed*7919+kind.length*131);
 const M=materials(T);const B=new Builder(),F=new Builder(),Gl=new Glow(),L=[];B.ambient=[.05,.09,.1];B.sky=[.04,.08,.09];
 if(!ROOMS[kind])throw Error('VF.sketch: unknown room '+kind);ROOMS[kind](B,F,Gl,L,P,R);
 B.bake(L,B.ambient,B.sky);F.bake(L,B.ambient,B.sky);
 const group=new T.Group();group.name='VF.sketch/'+kind;group.add(B.mesh(T,M.opaque,'sketch-'+kind+'-shell'),F.mesh(T,M.floor,'sketch-'+kind+'-floor'),Gl.mesh(T,M.additive,'sketch-'+kind+'-air'));
 // wet-floor reflections: the 8 brightest lights of this room (room space)
 const ref=L.slice().sort((a,b)=>b.i-a.i).slice(0,8);
 const before=()=>{M.uniforms.uTime.value=performance.now()/1000;for(let i=0;i<8;i++){const l=ref[i];M.uniforms.uRef.value[i].set(l?l.p[0]:0,l?l.p[1]:0,l?l.p[2]:0,l?Math.min(1.5,l.i*.4):0);if(l)M.uniforms.uRefC.value[i].set(l.c[0],l.c[1],l.c[2]);}};
 group.children[1].onBeforeRender=before;group.children[0].onBeforeRender=before;
 if(kind==='extractor'){/* spinning fan blades: one small mesh per fan, turned in onBeforeRender */
  const fb=new Builder();for(let i=0;i<6;i++){const a=i/6*6.2832;const tip=[0,Math.cos(a)*3,Math.sin(a)*3],side=[0,Math.cos(a+.45)*2.5,Math.sin(a+.45)*2.5];fb.tri([0,0,0],tip,side,TYPES.iron,[0,0],[3,0],[2,1],i);fb.tri([-.06,0,0],side,tip,TYPES.iron,[0,0],[2,1],[3,0],i);}
  fb.bake([{p:[1,0,0],c:[.2,.4,.4],i:.6,r:3}],[.03,.04,.04],[0,0,0]);
  for(const fz of P.fans){const bl=fb.mesh(T,M.opaque,'sketch-fan-blades');bl.position.set(-(P.lane+1.3)+.45,3.7,fz);group.add(bl);bl.onBeforeRender=()=>{bl.rotation.x=performance.now()/1000*1.15;bl.updateMatrixWorld();};}}
 return {group,kind,plan:P,lights:L,triangles:(B.p.length+F.p.length)/9+Gl.p.length/9,dispose(){group.traverse(o=>o.geometry&&o.geometry.dispose());}};}
// stand-in pickup with a gunner, for previews (games use their own truck)
function truck(T){const M=materials(T),B=new Builder(),Gl=new Glow(),R=rng(5);pickup(B,Gl,[],0,0,0,0,0,R,true);
 B.box(-.22,1.2,.7,.22,2.05,1.1,TYPES.olive,3,1);B.box(-.07,1.9,.3,.07,2.0,.95,TYPES.iron,4,1);
 B.bake([{p:[0,6,2],c:[.5,.6,.6],i:1.2,r:6},{p:[0,1.2,-4],c:WARM,i:.8,r:3}],[.08,.09,.09],[.05,.06,.06]);
 const g=new T.Group();g.name='VF.sketch/truck';g.add(B.mesh(T,M.opaque,'sketch-truck'),Gl.mesh(T,M.additive,'sketch-truck-lights'));return g;}
const API={build,materials,truck,kinds:Object.keys(ROOMS),types:TYPES,version:'1.0'};
if(G.VF)G.VF.sketch=API;G.VFSketch=API;
})(typeof globalThis!=='undefined'?globalThis:window);
