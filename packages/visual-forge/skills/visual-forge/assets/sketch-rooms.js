/* Кузница визуала · ЭСКИЗНЫЕ ПРОЕЗДЫ (VF.sketch) v1.2 — четыре зала по эскизам автора и бесконечная генерация их вариантов.
   tunnel (высокие порталы, трубы вдоль стены, галерея, красный свет вдали), greenhouse (стеклянные стены и кровля, лозы, фонари, маки на выходе),
   reservoir (мост над тёмной водой, огромные витражи, шторы, тонущая машина), extractor (кирпичный свод, огромный вентилятор, лучи, тварь, провал).
   ПРАВИЛА АРХИТЕКТУРЫ (проверяются кодом при каждой сборке, см. RULES и audit):
   1. В зале только то, что есть на эскизе: список SPEC[kind].allow. Чужой элемент = ошибка сборки.
   2. Над дорогой ничего не перекрывает проезд ниже RULES.clear метров: никаких перекладин, балок, низких арок, поперечных труб.
   3. Арки огромные: пята не ниже RULES.spring, замок не ниже RULES.crown — с камеры игры верх арки уходит за кадр.
   4. Лучи света (god rays) только из видимого источника: вентилятор, огромный витраж, стекло оранжереи. Луч без источника — ошибка;
      в кадре луч гаснет, когда его источник уходит за край экрана (проверка в вершинном шейдере).
   5. Пол — неровные мокрые плиты (ряды разной высоты, разная ширина, срезанные углы, фаски, щели, трещины, лужи); отражения ломаются по плитам.
      Цветных квадратиков-плиток на полу нет.
   6. Эталон не подменяется примитивом: форма собирается из частей (клинья арки, переплёт витража, лопасти), не из голых кубов и шаров.
   Всё запечено в вершины: 2 шейдера на все залы, 3–6 отрисовок на зал, ни одной лампы Three.
   Координаты зала: x поперёк, y вверх, вход z=0, выход z=-length. Дорога по центру, полуширина lane. */
(function(G){
'use strict';
const TYPES={floor:0,wtile:1,brick:2,iron:3,copper:4,lamp:5,plaster:6,leaf:7,cloth:8,water:9,glass:10,asphalt:11,paint:12,olive:13,poppy:14,dark:15,track:16,wood:17,stone:18};
const RULES={clear:12,spring:14.5,crown:20.5,raySources:['fan','window','glass','car'],version:'1.2'};
// what each sketch actually shows; nothing else may be built in that room
const SPEC={
 tunnel:{allow:['vault','floor','tire-track','gallery','railing','wall','pipe-along','downpipe','arch','lamp','vent','rag','red-door','end-wall','mist']},
 greenhouse:{allow:['floor','planter','plant','glass','frame','roof','vine','lamp','cable','valve','poppy-field','end-sky','ray','mist']},
 reservoir:{allow:['vault','floor','bridge','railing','water','walkway','wall','window','curtain','ray','lamp','car','plank','end-wall','fan','arch','mist']},
 extractor:{allow:['vault','floor','asphalt','dash','wall','arch','lamp','downpipe','fan','ray','ledge','creature','pothole','rubble','mist']}};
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
// floor: irregular wet slate plates (rule 5). Returns distance to the plate edge in metres.
const PLATES=`float plate(vec2 m,float sd,out float id,out vec2 tl,out float rw){
 float rh=1.18;float r=floor(m.y/rh);float fy=m.y/rh-r;
 float w=.85+.95*h1(r*3.71+sd);rw=w;float x=m.x/w+h1(r*1.93+sd)*7.;float c=floor(x);
 float b0=c+(h2(vec2(c,r)+sd)-.5)*.42,b1=c+1.+(h2(vec2(c+1.,r)+sd)-.5)*.42;
 if(x<b0){c-=1.;b1=b0;b0=c+(h2(vec2(c,r)+sd)-.5)*.42;}else if(x>b1){c+=1.;b0=b1;b1=c+1.+(h2(vec2(c+1.,r)+sd)-.5)*.42;}
 float ex=min(x-b0,b1-x)*w;float lo=.03*h2(vec2(c,r)+3.3),hi=.03*h2(vec2(c,r)+7.7);float ey=min(fy-lo,1.-hi-fy)*rh;
 float cut=.04+.09*h2(vec2(c,r)+5.1);float ec=(ex+ey-cut)*.7071;
 id=h2(vec2(c,r)+sd*3.1);tl=vec2(h2(vec2(c,r)+1.7),h2(vec2(r,c)+2.3))-.5;return min(min(ex,ey),ec);}
`;
const OPAQUE_F=`uniform float uFogK;uniform float uFogTint;uniform float uTime;uniform float uCut;uniform float uCutZ;uniform vec4 uRef[8];uniform vec3 uRefC[8];
varying vec3 vC;varying vec4 vS;varying vec3 vL;varying vec3 vW;
#include <fog_pars_fragment>
${NOISE}${PLATES}
vec3 tiles(vec2 uv,float sz,float sd,out float gr,out float id){vec2 g=uv/sz;vec2 c=floor(g);vec2 f=fract(g);id=h2(c+sd);gr=smoothstep(.0,.07,f.x)*smoothstep(1.,.93,f.x)*smoothstep(.0,.07,f.y)*smoothstep(1.,.93,f.y);return vec3(c,0.);}
void main(){
 if(uCut>.5&&vW.y>3.3&&vW.z>uCutZ)discard;
 float ty=floor(vS.x+.5);vec2 uv=vS.yz;float sd=vS.w;vec3 a=vec3(.2);vec3 em=vec3(0.);float gl=0.;float wet=0.;float gr,id;vec2 tl=vec2(0.);float gloss=1.;
 float grain=(h2(floor(uv*90.))-.5)*.07; // micro scale
 if(ty==0.){float rw;float e=plate(uv,sd,id,tl,rw);
  float gap=.009+.012*fb(uv*.7+sd);float m=smoothstep(gap,gap+.008,e),bev=smoothstep(gap,gap+.035,e);
  vec3 slate=mix(vec3(.05,.06,.058),vec3(.06,.058,.052),step(.72,id));slate=mix(slate,vec3(.045,.056,.062),step(.85,h1(id*13.)));
  a=slate*(.85+.3*id)*(.82+.3*fb(uv*1.3+id*9.))*(1.+grain);
  float ck=smoothstep(.02,0.,abs(vn(uv*vec2(1.6,1.2)+id*31.)-.5))*step(.66,h1(id*7.));a*=1.-ck*.55;
  a*=mix(.7,1.,bev);a=mix(vec3(.01,.013,.013),a,m);
  float pud=smoothstep(.52,.68,fb(uv*.19+sd+3.));
  gloss=mix(.45+.7*h1(id*5.3),1.7,pud)*mix(.35,1.,bev)*m;tl*=(1.-pud)*m;
  vec3 vd=normalize(vW-cameraPosition);float fres=pow(1.-abs(vd.y),2.5);
  float gpat=smoothstep(.42,.75,fb(uv*vec2(.9,.55)+tl*3.+sd*2.));                       // broken wet glints, not whole plates
  em+=vec3(.06,.15,.15)*fres*gloss*(.3+gpat*1.6)*(.6+.8*fb(uv*3.1+id));
  wet=.6+1.1*pud;gl=pud*.05;}
 else if(ty==1.){tiles(uv,.27,sd,gr,id);a=mix(vec3(.1,.19,.18),vec3(.15,.25,.23),h2(vec2(id,2.)));float ch=step(.62,fb(uv*1.3+sd));a=mix(a,vec3(.16,.15,.13)*(.8+.4*fb(uv*5.)),ch*.85);a*=mix(.45,1.,gr)*(1.+grain);
  float rs=smoothstep(.55,.9,vn(vec2(uv.x*3.,uv.y*.25)+sd))*(1.-ch);a=mix(a,vec3(.3,.13,.05),rs*.6);a*=.75+.25*smoothstep(0.,1.6,vL.y);wet=.3;}
 else if(ty==2.||ty==18.){vec2 b=uv/vec2(.25,.085);b.x+=step(1.,mod(b.y,2.))*.5;vec2 c=floor(b),f=fract(b);float m=smoothstep(0.,.08,f.x)*smoothstep(1.,.92,f.x)*smoothstep(0.,.14,f.y)*smoothstep(1.,.86,f.y);
  float r=h2(c+sd);a=ty==2.?mix(vec3(.24,.1,.065),vec3(.36,.17,.09),r):mix(vec3(.15,.15,.14),vec3(.22,.21,.19),r);
  float chip=step(.8,h2(c*1.7+sd))*smoothstep(.3,.0,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  a*=mix(.3,1.,m)*(1.-chip*.4)*(1.+grain);a*=.7+.45*fb(uv*.9);
  a=mix(a,vec3(.1,.16,.09),smoothstep(.65,.85,fb(uv*.6+3.))*.55);              // moss
  a=mix(a,vec3(.35,.34,.3),smoothstep(.72,.9,fb(uv*1.1+7.))*smoothstep(3.,.5,vL.y)*.45); // salt bloom low on the wall
  a*=.62+.38*smoothstep(0.,2.2,vL.y);wet=.25;}                                   // rising damp
 else if(ty==3.){float n=fb(uv*2.+sd);a=mix(vec3(.1,.09,.085),vec3(.36,.16,.06),smoothstep(.45,.8,n))*(1.+grain);a=mix(a,vec3(.2,.08,.03),smoothstep(.6,.9,vn(vec2(uv.x*7.,uv.y*.4)+sd))*.5);wet=.35;}
 else if(ty==4.){a=vec3(.42,.24,.13)*(.7+.4*fb(uv*4.));a=mix(a,vec3(.12,.28,.22),smoothstep(.6,.8,vn(uv*3.+sd))*.6);wet=.6;}
 else if(ty==5.){float k=floor(sd+.5);vec3 c=k<.5?vec3(1.,.66,.32):k<1.5?vec3(1.,.09,.05):k<2.5?vec3(.55,.95,.9):k<3.5?vec3(.5,.78,.78):vec3(.16,.34,.33)*(.7+.5*fb(vL.yz*.6+vL.x));
  if(k>2.5&&k<3.5){vec2 q=vec2(vL.z+vL.x,vL.y);vec2 cell=floor(q/vec2(.62,.78));vec2 f=fract(q/vec2(.62,.78));
   float lead=step(.07,f.x)*step(f.x,.93)*step(.06,f.y)*step(f.y,.94);float lost=step(.8,h2(cell+sd*5.));
   vec3 tint=mix(vec3(.5,.8,.78),mix(vec3(.75,.7,.45),vec3(.45,.55,.8),h2(cell+1.)),step(.72,h2(cell+9.))*.6);
   c=tint*lead*(.55+.6*fb(q*.7+sd))*(1.-lost*.82)+vec3(.02)*(1.-lead);}
  em=c*(k>3.5?1.:k>2.5?1.3:2.4);a=vec3(0.);}
 else if(ty==6.){float n=fb(uv*.8+sd);a=mix(vec3(.14,.16,.15),vec3(.22,.24,.22),n)*(1.+grain);float pe=smoothstep(.62,.68,fb(uv*1.6+sd*3.));a=mix(a,vec3(.1,.11,.105)*(.8+.4*fb(uv*6.)),pe*.75); // flaking layer
  a=mix(a,vec3(.2,.11,.05),smoothstep(.6,.95,vn(vec2(uv.x*5.,uv.y*.2)+sd))*.5);                 // rust run from above
  a*=1.-.35*smoothstep(.4,.9,vn(vec2(uv.x*4.,uv.y*.3)+sd));a*=.68+.32*smoothstep(0.,2.4,vL.y);}
 else if(ty==7.){float n=fb(vec2(uv.x*18.,uv.y*11.)+sd*7.);if(n<.5)discard;a=mix(vec3(.05,.11,.04),vec3(.2,.24,.08),fb(uv*23.+sd))*(.6+.6*n);}
 else if(ty==8.){float n=fb(vec2(uv.x*3.,uv.y*2.2)+sd*5.);float edge=uv.y+.35*vn(vec2(uv.x*6.,sd));if(n<.36||edge>.95)discard;a=mix(vec3(.5,.48,.42),vec3(.33,.22,.13),smoothstep(.5,.85,fb(uv*4.+sd)));}
 else if(ty==9.){vec2 w=uv;float rip=vn(w*vec2(1.6,.8)+vec2(uTime*.12,uTime*.05))*vn(w*3.1-uTime*.1);a=vec3(.008,.02,.024);wet=1.4;tl=vec2(rip-.25)*.3;
  float win=pow(max(0.,sin(vL.z*.95+1.)),18.)*smoothstep(4.,-2.,vL.x+9.)*(.6+rip);em=vec3(.25,.5,.5)*win*.4;}
 else if(ty==10.){vec2 g=fract(uv/vec2(1.2,1.5));float fr=step(.045,g.x)*step(g.x,.955)*step(.04,g.y)*step(g.y,.96);float gr2=fb(uv*1.3+sd);float lost=step(.88,h2(floor(uv/vec2(1.2,1.5))+sd));
  a=mix(vec3(.07,.06,.05),vec3(.09,.2,.21)*(.7+.6*gr2),fr);em=vec3(.06,.16,.16)*fr*(.5+gr2)*(1.-lost*.8);float cr=step(.985,vn(uv*7.+sd))*fr;em+=vec3(.4,.6,.6)*cr;wet=.8*fr;}
 else if(ty==11.){float n=fb(uv*1.4+sd);a=vec3(.075,.075,.072)*(.7+.6*n)*(1.+grain);float ck=smoothstep(.02,0.,abs(vn(uv*1.7+sd)-.5))*.6;a*=1.-ck;float pud=smoothstep(.52,.66,fb(uv*.25+sd));gloss=.6+pud;wet=.55+pud*.8;}
 else if(ty==12.){a=vec3(.5,.49,.44)*(.55+.5*fb(uv*6.+sd));}
 else if(ty==13.){float n=fb(uv*3.+sd);a=mix(vec3(.27,.25,.15),vec3(.4,.19,.07),smoothstep(.55,.8,n));}
 else if(ty==14.){vec2 q=uv-.5;float r=length(q);if(r>.5-.1*sin(atan(q.y,q.x)*5.+sd*6.))discard;a=mix(vec3(.05,.01,.01),vec3(.62,.05,.04),smoothstep(.06,.15,r));em=vec3(.12,.01,.01);}
 else if(ty==15.){a=vec3(.018,.02,.02);}
 else if(ty==16.){float s=fb(vec2(uv.x*6.,uv.y*.3)+sd);a=vec3(.018)*(.8+.4*s);gloss=1.4;wet=.9;}
 else if(ty==17.){a=vec3(.17,.12,.08)*(.6+.5*fb(vec2(uv.x*1.,uv.y*9.)+sd));}
 vec3 col=a*vC+em;
 if(wet>0.){vec3 r=vec3(0.);for(int i=0;i<8;i++){vec4 L=uRef[i];if(L.w<=0.)continue;vec2 d=vL.xz-L.xz;d.x+=tl.x*2.2;
   r+=uRefC[i]*L.w*exp(-d.x*d.x*1.1)*exp(-max(0.,d.y)*.07-max(0.,-d.y)*.8);}
  float sheen=gloss*(.5+.9*fb(vL.xz*vec2(2.3,.9)+tl*4.));
  col+=r*wet*.45*sheen+gl*vec3(.1,.45,.43)*(.25+length(vC)*.8);}
 col*=1.-.92*smoothstep(13.,19.5,vL.y); // rule 3: the vault rises into darkness, its top is never seen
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
// additive: glows, mist, rays. Rule 4: a ray (src.y>-900) fades out when its source leaves the screen.
const ADD_V=`attribute vec4 sk;attribute vec3 tint;attribute vec2 q;attribute vec3 src;varying vec3 vC;varying vec4 vS;varying vec3 vL;varying float vVis;
#include <fog_pars_vertex>
void main(){vec4 w0=modelMatrix*vec4(position,1.);vec4 wp=modelMatrix*vec4(position,1.);vL=position;vC=tint;vS=sk;
 vVis=1.;if(src.y>-900.){vec4 ws=modelMatrix*vec4(src,1.);ws.xy+=wp.xy-w0.xy;vec4 c=projectionMatrix*viewMatrix*ws;vec2 nd=c.xy/max(abs(c.w),.001);
  vVis=c.w>0.?smoothstep(1.08,.8,max(abs(nd.x),abs(nd.y))):0.;}
 vec4 mvPosition=viewMatrix*wp;float ty=floor(sk.x+.5);if(ty==0.||ty==4.)mvPosition.xy+=(sk.yz-.5)*q.x;
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const ADD_F=`uniform float uTime;uniform float uCut;uniform float uCutZ;varying vec3 vC;varying vec4 vS;varying vec3 vL;varying float vVis;
#include <fog_pars_fragment>
${NOISE}
void main(){float ty=floor(vS.x+.5);vec2 uv=vS.yz;float sd=vS.w;float k=0.;if(vVis<=.003)discard;
 if(ty==0.){float r=length(uv-.5)*2.;k=pow(max(0.,1.-r),2.2);}
 else if(ty==1.){k=sin(clamp(uv.x,0.,1.)*3.1416);k=k*k*smoothstep(0.,.12,uv.y)*pow(max(0.,1.-uv.y),1.3)*(.65+.5*fb(vec2(uv.x*3.,uv.y*2.-uTime*.05)+sd));}
 else if(ty==2.){k=fb(vec2(uv.x*2.,uv.y*2.)+vec2(uTime*.04,uTime*.015)+sd)-.35;k=max(0.,k)*sin(clamp(uv.x,0.,1.)*3.1416)*sin(clamp(uv.y,0.,1.)*3.1416);}
 else if(ty==3.){float ang=uv.x*6.2832;float bl=.5+.5*sin(ang*3.+uTime*5.5);k=smoothstep(.3,.75,bl)*pow(max(0.,1.-uv.y),1.2)*smoothstep(0.,.08,uv.y);
  k*=.75+.4*fb(vec2(uv.x*20.,uv.y*3.-uTime*.1));}
 else if(ty==4.){float r=length(uv-.5)*2.;float on=step(.55,h1(floor(uTime*18.+sd*40.)));k=pow(max(0.,1.-r),3.)*on;}
 else if(ty==5.){k=sin(clamp(uv.x,0.,1.)*3.1416);k=k*k*pow(max(0.,1.-uv.y),1.6)*smoothstep(0.,.05,uv.y);}
 else if(ty==6.){float r=length(uv-.5)*2.;float w=fract(r*2.5-uTime*.35);k=smoothstep(.0,.15,w)*smoothstep(.35,.15,w)*max(0.,1.-r);}
 k*=vVis;if(k<=0.002)discard;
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
// every triangle carries the element tag it was built for (rule 1 and 2 are checked on these tags)
function Builder(){this.p=[];this.b=[];this.s=[];this.n=[];this.g=[];this.tag='floor';this.tags=['floor'];}
Builder.prototype.el=function(name){let i=this.tags.indexOf(name);if(i<0){i=this.tags.length;this.tags.push(name);}this.tag=name;this.ti=i;return this;};
Builder.prototype.tri=function(a,b,c,ty,ua,ub,uc,sd){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
 for(const [v,u] of [[a,ua],[b,ub],[c,uc]]){this.p.push(v[0],v[1],v[2]);this.s.push(ty,u[0],u[1],sd);this.n.push(nx,ny,nz);}this.g.push(this.ti||0);};
// grid quad: origin o, axis U (len), axis V (len); uv in metres starting at uv0
Builder.prototype.quad=function(o,U,V,ty,sd=0,cell=1.6,uv0=[0,0]){
 const lu=Math.hypot(...U),lv=Math.hypot(...V),nu=Math.max(1,Math.ceil(lu/cell)),nv=Math.max(1,Math.ceil(lv/cell));
 const P=(i,j)=>[o[0]+U[0]*i/nu+V[0]*j/nv,o[1]+U[1]*i/nu+V[1]*j/nv,o[2]+U[2]*i/nu+V[2]*j/nv],W=(i,j)=>[uv0[0]+lu*i/nu,uv0[1]+lv*j/nv];
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){this.tri(P(i,j),P(i+1,j),P(i+1,j+1),ty,W(i,j),W(i+1,j),W(i+1,j+1),sd);this.tri(P(i,j),P(i+1,j+1),P(i,j+1),ty,W(i,j),W(i+1,j+1),W(i,j+1),sd);}};
Builder.prototype.box=function(x0,y0,z0,x1,y1,z1,ty,sd=0,cell=1.6,noBottom=true){
 const q=(o,U,V,u0)=>this.quad(o,U,V,ty,sd,cell,u0);
 q([x0,y1,z1],[x1-x0,0,0],[0,0,z0-z1],[x0,z1]);
 q([x0,y0,z1],[x1-x0,0,0],[0,y1-y0,0],[x0,y0]);
 q([x1,y0,z0],[x0-x1,0,0],[0,y1-y0,0],[x0,y0]);
 q([x0,y0,z0],[0,0,z1-z0],[0,y1-y0,0],[z0,y0]);
 q([x1,y0,z1],[0,0,z0-z1],[0,y1-y0,0],[z1,y0]);
 if(!noBottom)q([x0,y0,z0],[x1-x0,0,0],[0,0,z1-z0],[x0,z0]);};
Builder.prototype.cyl=function(a,b,r,ty,sd=0,seg=8){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);const w=d.map(x=>x/L);
 const up=Math.abs(w[1])<.9?[0,1,0]:[1,0,0];let u=[up[1]*w[2]-up[2]*w[1],up[2]*w[0]-up[0]*w[2],up[0]*w[1]-up[1]*w[0]];const lu=Math.hypot(...u);u=u.map(x=>x/lu);
 const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];const n=Math.max(1,Math.ceil(L/2));
 const P=(k,t)=>{const c=Math.cos(k/seg*6.2832)*r,s=Math.sin(k/seg*6.2832)*r;return[a[0]+d[0]*t+u[0]*c+v[0]*s,a[1]+d[1]*t+u[1]*c+v[1]*s,a[2]+d[2]*t+u[2]*c+v[2]*s];};
 for(let k=0;k<seg;k++)for(let j=0;j<n;j++){const t0=j/n,t1=(j+1)/n,U0=[k/seg*6.28*r,L*t0],U1=[(k+1)/seg*6.28*r,L*t0],U2=[(k+1)/seg*6.28*r,L*t1],U3=[k/seg*6.28*r,L*t1];
  this.tri(P(k,t0),P(k+1,t0),P(k+1,t1),ty,U0,U1,U2,sd);this.tri(P(k,t0),P(k+1,t1),P(k,t1),ty,U0,U2,U3,sd);}};
// ring in plane z=cz (axis 'z') or x=cx (axis 'x'); round frames (fan, valve wheel). Arches over the road use B.arch.
Builder.prototype.ring=function(cx,cy,cz,r0,r1,dz,ty,sd=0,a0=0,a1=Math.PI,seg=18,axis='z'){
 const pt=(r,a,d)=>axis==='z'?[cx+Math.cos(a)*r,cy+Math.sin(a)*r,d]:[d,cy+Math.sin(a)*r,cz+Math.cos(a)*r];
 const base=axis==='z'?cz:cx,zA=base+dz*.5,zB=base-dz*.5;
 for(let i=0;i<seg;i++){const a=a0+(a1-a0)*i/seg,b=a0+(a1-a0)*(i+1)/seg,ua=r1*a,ub=r1*b;
  for(const z of [zA,zB])this.tri(pt(r0,a,z),pt(r1,a,z),pt(r1,b,z),ty,[ua,r0],[ua,r1],[ub,r1],sd),this.tri(pt(r0,a,z),pt(r1,b,z),pt(r0,b,z),ty,[ua,r0],[ub,r1],[ub,r0],sd);
  for(const r of [r0,r1])this.tri(pt(r,a,zA),pt(r,b,zA),pt(r,b,zB),ty,[r*a,0],[r*b,0],[r*b,dz],sd),this.tri(pt(r,a,zA),pt(r,b,zB),pt(r,a,zB),ty,[r*a,0],[r*b,dz],[r*a,dz],sd);}};
// prism from a 2D outline in the x-y plane (at z) extruded by depth along -z
Builder.prototype.prism=function(pts,z,depth,ty,sd){const n=pts.length,zA=z+depth*.5,zB=z-depth*.5;
 for(const zz of [zA,zB])for(let i=1;i<n-1;i++)this.tri([pts[0][0],pts[0][1],zz],[pts[i][0],pts[i][1],zz],[pts[i+1][0],pts[i+1][1],zz],ty,pts[0],pts[i],pts[i+1],sd);
 for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n],L=Math.hypot(q[0]-p[0],q[1]-p[1]);this.tri([p[0],p[1],zA],[q[0],q[1],zA],[q[0],q[1],zB],ty,[0,0],[L,0],[L,depth],sd);this.tri([p[0],p[1],zA],[q[0],q[1],zB],[p[0],p[1],zB],ty,[0,0],[L,depth],[0,depth],sd);}};
// RULE 3: a real arch of separate voussoirs (wedges with joints), on two piers. x0..x1 inner span, spring height, pointed>=1 lifts the crown.
Builder.prototype.arch=function(x0,x1,spring,z,o={}){const prev=this.tag,thick=o.thick||1.1,depth=o.depth||1.4,pier=o.pier||.9,pointed=o.pointed||1,ty=o.ty??TYPES.brick,sd=o.sd||0;
 const span=(x1-x0)/2,cx=(x0+x1)/2,rad=span*pointed,rise=Math.sqrt(rad*rad-(rad-span)*(rad-span));
 if(spring+rise<RULES.crown)spring=RULES.crown-rise;const crown=spring+rise; // narrow hall: lift the springing, never lower the crown
 if(spring<RULES.spring-1e-6||crown<RULES.crown-1e-6)throw Error('VF.sketch rule 3: arch too low (spring '+spring.toFixed(1)+', crown '+crown.toFixed(1)+')');
 this.el('arch');const half=[];const n=o.n||17;
 for(let s=-1;s<=1;s+=2){const ox=cx-s*(rad-span);for(let i=0;i<=n;i++){const t=i/n;const ac=Math.acos(Math.min(1,(rad-span)/rad)),ang=ac*t; // from spring (t=0) to crown (t=1)
   half.push([s,ox+s*Math.cos(ang)*rad,spring+Math.sin(ang)*rad,ang,ox]);}}
 const seg=(s)=>half.filter(h=>h[0]===s);
 for(const s of [-1,1]){const H=seg(s);for(let i=0;i<H.length-1;i++){const p=H[i],q=H[i+1],gap=.035;
   const out=(h,k)=>{const dx=h[1]-h[4],dy=h[2]-spring,l=Math.hypot(dx,dy)||1;return[h[1]+dx/l*k,h[2]+dy/l*k];};
   const lerp=(A,B,t)=>[A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];const pa=[0,...lerp(p,q,gap)],qa=[0,...lerp(p,q,1-gap)];pa[4]=qa[4]=p[4];
   const A=[pa[1],pa[2]],Bp=[qa[1],qa[2]];const C=out([0,qa[1],qa[2],0,p[4]],thick*(i%3===1?1.12:1)),D=out([0,pa[1],pa[2],0,p[4]],thick*(i%3===1?1.12:1));
   this.prism(s<0?[A,Bp,C,D]:[A,D,C,Bp],z,depth,i%6===4?TYPES.stone:ty,sd+i*.37+s);}}
 this.el('arch');for(const s of [-1,1]){const px=s<0?x0-pier:x1;this.box(px,0,z-depth*.5-.05,px+pier,spring,z+depth*.5+.05,o.pierTy??ty,sd+7+s,1.4);}
 this.el(prev);return {crown,spring,cx};};
Builder.prototype.bake=function(lights,amb,sky){const P=this.p,N=this.n;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],nx=N[i],ny=N[i+1],nz=N[i+2];
 const h=Math.max(0,Math.min(1,y/9));let r=amb[0]*(1-.35*h)+sky[0]*h*Math.max(.2,ny+.6),g=amb[1]*(1-.35*h)+sky[1]*h*Math.max(.2,ny+.6),b=amb[2]*(1-.35*h)+sky[2]*h*Math.max(.2,ny+.6);
 for(const L of lights){const dx=L.p[0]-x,dy=L.p[1]-y,dz=L.p[2]-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1;const lam=Math.abs(nx*dx+ny*dy+nz*dz)/d;
  const f=L.i*(.25+.75*lam)/(1+d2/(L.r*L.r));r+=L.c[0]*f;g+=L.c[1]*f;b+=L.c[2]*f;}
 this.b.push(r,g,b);}};
Builder.prototype.mesh=function(T,mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('bake',new T.Float32BufferAttribute(this.b,3));g.setAttribute('sk',new T.Float32BufferAttribute(this.s,4));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.frustumCulled=false;return m;};
// additive builder
const NOSRC=[0,-999,0];
function Glow(){this.p=[];this.t=[];this.s=[];this.q=[];this.r=[];this.sources=[];this.rays=0;}
Glow.prototype.vtx=function(v,c,ty,u,w,sd,size=0,src=NOSRC){this.p.push(...v);this.t.push(...c);this.s.push(ty,u,w,sd);this.q.push(size,0);this.r.push(...src);};
Glow.prototype.card=function(o,U,V,c,ty,sd=0,src=NOSRC){const P=(i,j)=>[o[0]+U[0]*i+V[0]*j,o[1]+U[1]*i+V[1]*j,o[2]+U[2]*i+V[2]*j];
 for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])this.vtx(P(i,j),c,ty,i,j,sd,0,src);};
Glow.prototype.sprite=function(p,size,c,ty=0,sd=0){for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])this.vtx(p,c,ty,i,j,sd,size);};
// RULE 4: a light source opening (fan, window, glass) must be registered, then rays may start from it
Glow.prototype.source=function(kind,p){if(!RULES.raySources.includes(kind))throw Error('VF.sketch rule 4: "'+kind+'" cannot cast rays');const s={kind,p};this.sources.push(s);return s;};
Glow.prototype.beam=function(S,a,b,w,c,ty=1,sd=0){if(!S||!this.sources.includes(S))throw Error('VF.sketch rule 4: ray without a visible source');this.rays++;
 const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const L=Math.hypot(...d);
 for(const s of [[1,0,0],[0,1,0],[0,0,1]]){let u=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]];const l=Math.hypot(...u);if(l<.2*L)continue;u=u.map(x=>x/l*w);
  this.card([a[0]-u[0]*.5,a[1]-u[1]*.5,a[2]-u[2]*.5],u,d,c,ty,sd,S.p);}};
Glow.prototype.mesh=function(T,mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('tint',new T.Float32BufferAttribute(this.t,3));g.setAttribute('sk',new T.Float32BufferAttribute(this.s,4));g.setAttribute('q',new T.Float32BufferAttribute(this.q,2));g.setAttribute('src',new T.Float32BufferAttribute(this.r,3));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.frustumCulled=false;m.renderOrder=3;return m;};
// ---------- shared pieces ----------
const WARM=[1,.6,.28],RED=[1,.12,.06],TEAL=[.35,.85,.8],DAY=[.55,.85,.82];
function railing(B,x,z0,z1,y,sd,R,gap){B.el('railing');for(let z=z0;z>z1;z-=1.5){if(gap&&gap(z))continue;B.box(x-.05,y,z-.05,x+.05,y+1.05,z+.05,TYPES.copper,sd,2);
 for(const h of [.5,1.02])B.cyl([x,y+h,z],[x,y+h,Math.max(z-1.5,z1)],.045,TYPES.copper,sd,6);}}
function lampOn(B,Gl,L,x,y,z,face,sd){B.el('lamp');B.box(x-.22,y-.32,z-.22,x+.22,y+.32,z+.22,TYPES.iron,sd,1);B.box(x-.16,y-.24,z-.16+0,x+.16,y+.24,z+.16,TYPES.lamp,0,1);
 Gl.sprite([x+face*.25,y,z],2.4,[1,.55,.22].map(v=>v*.9),0,sd);Gl.sprite([x+face*.25,y,z],.9,[1,.8,.5],0,sd);L.push({p:[x+face*.6,y,z],c:WARM,i:2.2,r:3.2});}
function mist(Gl,x0,x1,z0,z1,y,c,R){c=c.map(v=>v*.3);for(let z=z0;z>z1;z-=6+R()*3){const w=(x1-x0)*(.5+R()*.5),x=x0+(x1-x0-w)*R();Gl.card([x,y,z],[w,0,0],[0,.0,-5-R()*3],c,2,R());Gl.card([x,y,z-1],[w,0,0],[0,1.4,-.6],c.map(v=>v*.6),2,R());}}
function hangRag(B,x,yTop,z,w,h,sd,R,alongZ){const n=3;for(let i=0;i<n;i++){const ww=w/n,hh=h*(.7+.3*R());
 if(alongZ)B.quad([x+(R()-.5)*.3,yTop-hh,z+i*ww-w*.5],[(R()-.5)*.3,0,ww],[0,hh,0],TYPES.cloth,sd+i*.13,1.2);
 else B.quad([x+i*ww-w*.5,yTop-hh,z+(R()-.5)*.3],[ww,0,(R()-.5)*.4],[0,hh,0],TYPES.cloth,sd+i*.13,1.2);}}
function pickup(B,Gl,L,x,y,z,yaw,tilt,R,lights=true){ // compact rusty pickup, local frame then rotated
 const parts=[];const b=(x0,y0,z0,x1,y1,z1,ty)=>parts.push([x0,y0,z0,x1,y1,z1,ty]);
 b(-1,.45,-2.6,1,1.15,2.4,TYPES.olive);b(-.95,1.15,-1.6,.95,1.95,.1,TYPES.olive);b(-.95,1.15,.1,-.82,1.6,2.4,TYPES.olive);b(.82,1.15,.1,.95,1.6,2.4,TYPES.olive);b(-1.05,.05,-2.2,-.75,.75,-1.4,TYPES.dark);b(.75,.05,-2.2,1.05,.75,-1.4,TYPES.dark);b(-1.05,.05,1.3,-.75,.75,2.1,TYPES.dark);b(.75,.05,1.3,1.05,.75,2.1,TYPES.dark);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);const tr=(px,py,pz)=>{const yy=py*ct-pz*st,zz=py*st+pz*ct;return[x+px*cy+zz*sy,y+yy,z-px*sy+zz*cy];};
 for(const [x0,y0,z0,x1,y1,z1,ty] of parts){const tmp=new Builder();tmp.box(x0,y0,z0,x1,y1,z1,ty,R(),1);for(let i=0;i<tmp.p.length;i+=9){const A=tr(tmp.p[i],tmp.p[i+1],tmp.p[i+2]),Bv=tr(tmp.p[i+3],tmp.p[i+4],tmp.p[i+5]),C=tr(tmp.p[i+6],tmp.p[i+7],tmp.p[i+8]);const s=tmp.s;B.tri(A,Bv,C,ty,[s[i/9*12+1],s[i/9*12+2]],[s[i/9*12+5],s[i/9*12+6]],[s[i/9*12+9],s[i/9*12+10]],s[i/9*12+3]);}}
 if(lights)for(const hx of [-.65,.65]){const p=tr(hx,.85,-2.65),f=tr(hx*2.2,.15,-11);Gl.sprite(p,.9,[1,.8,.45],0,R());Gl.beam(Gl.source('car',p),p,f,1.9,[.9,.55,.22],5,R());}
 return tr;}
// a big round fan in a wall (axis 'x' = in a side wall at x, axis 'z' = in an end wall at z): frame + glowing opening behind the blades
function fanFrame(B,Gl,L,x,y,z,r,axis,sd,P){B.el('fan');B.ring(x,y,z,r,r+.6,.8,TYPES.iron,sd,0,6.2832,28,axis);B.ring(x,y,z,r*.18,r*.24,.5,TYPES.iron,sd+1,0,6.2832,14,axis);
 for(let i=0;i<4;i++){const a=i/4*6.2832+.4;const e=axis==='x'?[x,y+Math.sin(a)*r,z+Math.cos(a)*r]:[x+Math.cos(a)*r,y+Math.sin(a)*r,z];B.cyl(axis==='x'?[x,y,z]:[x,y,z],e,.07,TYPES.iron,sd+2,5);}
 B.ring(axis==='x'?x+(x<0?-.25:.25):x,y,axis==='z'?z-.3:z,0,r,.01,TYPES.lamp,4,0,6.2832,22,axis);
 (P.fans=P.fans||[]).push({x,y,z,r,axis});return Gl.source('fan',[x,y,z]);}
// doorway in a wall: dark opening, stone jambs and an arched head (rule 6: no flat glowing rectangles)
function doorway(B,x,y,z,hw,h,axis,sd){const P=(u,v)=>axis==='x'?[x,y+v,z+u]:[x+u,y+v,z];const th=h-hw;
 for(let i=0;i<10;i++){const a=i/10*Math.PI,b=(i+1)/10*Math.PI;B.tri(P(-hw,0),P(hw,0),P(hw,th),TYPES.dark,[0,0],[0,0],[0,0],0);B.tri(P(-hw,0),P(hw,th),P(-hw,th),TYPES.dark,[0,0],[0,0],[0,0],0);
  B.tri(P(0,th),P(Math.cos(a)*hw,th+Math.sin(a)*hw),P(Math.cos(b)*hw,th+Math.sin(b)*hw),TYPES.dark,[0,0],[0,0],[0,0],0);}
 const o=axis==='x'?[.3,0]:[0,.3];for(const s of [-1,1]){const c=P(s*(hw+.2),0);B.box(c[0]-.22-o[1]*0,c[1],c[2]-.22,c[0]+.22,c[1]+th,c[2]+.22,TYPES.stone,sd+s,1.2);}
 const c=P(0,th);B.ring(c[0],c[1],c[2],hw,hw+.4,.5,TYPES.stone,sd+2,0,Math.PI,12,axis);}
// ---------- variants: every seed gives another hall of the same sketch (no repeats) ----------
function variant(kind,R){return {archStep:24+R()*10,archFirst:12+R()*8,pierTile:R()<.5,lampEvery:2+(R()*2|0),winStep:6.2+R()*1.6,winTall:10.5+R()*2.5,curtain:.45+R()*.4,
 frameStep:3.8+R()*.9,vineDensity:.6+R()*.6,planterGap:.85+R()*.1,fanGap:58+R()*30,fanR:3.9+R()*.8,pots:7+(R()*5|0),redDoorAt:.45+R()*.35,ventEvery:2+(R()*2|0),pipeRows:1+(R()*2|0),hue:R()};}
// ---------- the four rooms ----------
const ROOMS={
 tunnel(B,F,Gl,L,P,R,S){const ln=P.lane,xl=-(ln+.5),gx=ln+.25,xr=ln+3.3,gy=2.2,len=P.length,z1=-len-4,top=RULES.spring+.6;
  B.ambient=[.045,.085,.09];B.sky=[.04,.07,.075];
  F.el('floor').quad([xl,0,2],[gx-xl,0,0],[0,0,z1-2],TYPES.floor,1,2,[xl,0]);
  F.el('tire-track');for(const s of [-1,1])for(let z=1;z>z1;z-=7){const w=Math.sin(z*.07+s)*.25;F.quad([s*.9-.11+w,.004,z],[.22,0,0],[Math.sin(z*.07+.5+s)*.25-w,0,-7],TYPES.track,2,1.5);}
  B.el('gallery').box(gx,0,z1,xr,gy,2,TYPES.wtile,3,1.6);F.el('floor').quad([gx,gy+.01,2],[xr-gx,0,0],[0,0,z1-2],TYPES.floor,4,2);railing(B,gx+.12,2,z1,gy,5,R);
  B.el('wall');B.quad([xl,0,2],[0,0,z1-2],[0,2.1,0],TYPES.wtile,6,1.6,[0,0]);B.quad([xl,2.1,2],[0,0,z1-2],[0,top+8-2.1,0],TYPES.plaster,7,2.4,[0,2.1]);B.quad([xr,gy,2],[0,0,z1-2],[0,top+8-gy,0],TYPES.plaster,8,2.4,[0,gy]);
  B.el('pipe-along');for(let i=0;i<S.pipeRows+1;i++)B.cyl([xl+.45,5.4+i*.75,2],[xl+.45,5.4+i*.75,z1],.24,TYPES.iron,10+i,8);
  B.cyl([xr-.4,8.6,2],[xr-.4,8.6,z1],.2,TYPES.iron,12,8);
  let k=0;for(let z=-S.archFirst;z>z1+6;z-=S.archStep+R()*4,k++){
   B.arch(xl+.95,xr-.95,RULES.spring+.2+R()*.6,z,{ty:TYPES.brick,pierTy:S.pierTile?TYPES.wtile:TYPES.stone,sd:13+k,pier:.95});}
  k=0;for(let z=-4;z>z1+2;z-=4.4+R()*2.2,k++){
   if(k%S.ventEvery===1){B.el('vent').box(xl,3.1,z-1.6,xl+.14,4.3,z-.3,TYPES.iron,14+k,.6);}
   if(k%2===0){B.el('downpipe').cyl([xl+.45,5.4,z-1.6],[xl+.45,.9,z-1.6],.2,TYPES.iron,15+k,8);}
   if(k%S.lampEvery===1)lampOn(B,Gl,L,xr-.2,gy+2.3,z-.95,-1,16+k);
   if(k%7===2){B.el('rag');hangRag(B,xr-.12,9+R()*2,z-.2,2.6,3.2,40+k,R,true);}}
  {const rz=z1*S.redDoorAt;B.el('red-door');doorway(B,xr-.02,gy,rz,1.4,2.6,'x',3);Gl.sprite([xr-.4,gy+1.2,rz],6,[.7,.05,.03],0,3);L.push({p:[xr-1.2,gy+1,rz],c:RED,i:2.4,r:6});}
  B.el('end-wall');B.quad([xl,0,z1-1],[xr-xl,0,0],[0,top+8,0],TYPES.plaster,9,3);B.el('red-door');doorway(B,1.2,0,z1-.95,1.8,4.2,'z',4);Gl.sprite([1.2,1.6,z1+.5],11,[.75,.05,.03],0,1);L.push({p:[1.2,.6,z1+2],c:RED,i:2.6,r:9});
  B.el('vault').quad([xl,RULES.crown+1.5,2],[xr-xl,0,0],[0,0,z1-2],TYPES.dark,5,4);
  mist(Gl,xl,gx,0,z1,.05,[.07,.13,.14],R);},
 reservoir(B,F,Gl,L,P,R,S){const ln=P.lane,len=P.length,dw=ln+.25,wy=-1.25,z1=-len-3,H=ln+6.8,gx=H-2.6,top=RULES.crown+2;
  B.ambient=[.03,.06,.07];B.sky=[.05,.09,.1];
  F.el('floor').quad([-dw,0,2],[2*dw,0,0],[0,0,z1-2],TYPES.floor,1,2,[-dw,0]);
  B.el('bridge');for(const s of [-1,1])B.quad([s*dw,wy-.6,2],[0,0,z1-2],[0,.6-wy,0],TYPES.stone,2+s,1.6);
  B.el('water');B.quad([-H,wy,2],[H-dw,0,0],[0,0,z1-2],TYPES.water,3,3,[-H,0]);B.quad([dw,wy,2],[gx-dw,0,0],[0,0,z1-2],TYPES.water,4,3,[dw,0]);
  const brk=z=>(z%57+57)%57>43&&(z%57+57)%57<48;railing(B,-dw+.08,2,z1,0,5,R,brk);railing(B,dw-.08,2,z1,0,6,R);
  B.el('walkway').box(gx,wy-.6,z1,H,.35,2,TYPES.wtile,7,1.6);F.el('floor').quad([gx,.36,2],[H-gx,0,0],[0,0,z1-2],TYPES.floor,8,2);railing(B,gx+.1,2,z1,.35,9,R);
  B.el('wall');B.quad([H,.35,2],[0,0,z1-2],[0,top,0],TYPES.plaster,10,2.4,[0,0]);
  let k=0,z=-3;const wins=[];for(;z>z1+4;z-=S.winStep,k++){const wz=z-S.winStep*.5,hw=Math.min(1.9,S.winStep*.32),y0=1.2,ys=y0+S.winTall-hw;wins.push(wz);
   B.el('wall');B.quad([-H,wy,z],[0,0,-S.winStep],[0,y0-wy,0],TYPES.wtile,11,2.2,[0,0]);                                 // sill band
   B.quad([-H,y0,z],[0,0,wz+hw-z],[0,top-y0,0],TYPES.plaster,12+k,2.4,[0,y0]);B.quad([-H,y0,wz-hw],[0,0,z-S.winStep-(wz-hw)],[0,top-y0,0],TYPES.plaster,13+k,2.4,[0,y0]);
   B.quad([-H,ys+hw,wz+hw],[0,0,-2*hw],[0,top-ys-hw,0],TYPES.plaster,14+k,2.4,[0,ys]);
   B.el('window');B.quad([-H+.05,y0,wz+hw],[0,0,-2*hw],[0,ys-y0,0],TYPES.lamp,3,1);
   for(let i=0;i<10;i++){const a=i/10*Math.PI,b=(i+1)/10*Math.PI;B.tri([-H+.05,ys,wz],[-H+.05,ys+Math.sin(a)*hw,wz+Math.cos(a)*hw],[-H+.05,ys+Math.sin(b)*hw,wz+Math.cos(b)*hw],TYPES.lamp,[0,0],[0,0],[0,0],3);}
   for(const s of [-1,1])B.box(-H,y0-.2,wz+s*(hw+.2)-.22,-H+.45,ys,wz+s*(hw+.2)+.22,TYPES.stone,20+k,1.2);       // jambs
   B.ring(-H+.22,ys,wz,hw,hw+.35,.45,TYPES.stone,21+k,0,Math.PI,12,'x');                                             // arched head
   if(R()<S.curtain){B.el('curtain');hangRag(B,-H+.5,ys+hw*.6,wz+hw*.45,hw*.9,S.winTall*(.55+R()*.3),30+k,R,true);}
   if(R()<S.curtain*.7){B.el('curtain');hangRag(B,-H+.55,ys+hw*.5,wz-hw*.5,hw*.8,S.winTall*(.4+R()*.3),50+k,R,true);}
   const src=Gl.source('window',[-H+.1,y0+(ys-y0)*.6,wz]);Gl.beam(src,[-H+.3,y0+(ys-y0)*.7,wz],[-dw+.5,wy,wz-3.2],2.4,[.15,.32,.32],1,k);Gl.beam(src,[-H+.3,y0+(ys-y0)*.35,wz+.6],[-dw-2.5,wy,wz-1.6],1.5,[.09,.2,.2],1,k+.5);
   L.push({p:[-H+2.4,5,wz],c:DAY,i:1.6,r:4.5});
   if(k%2===0)lampOn(B,Gl,L,H-.2,2.6,z-1.2,-1,60+k);
   if(k%11===5){B.el('car');pickup(B,Gl,L,-dw-3.3,wy-.55,z-2,.35+R()*.3,.16,R);Gl.card([-dw-6,wy+.03,z+.5],[5.4,0,0],[0,0,-5.4],[.22,.18,.1],6,3);L.push({p:[-dw-3.4,wy+.6,z-5.5],c:WARM,i:1.2,r:3.5});}
   if(k%9===3){B.el('plank');for(let i=0;i<5;i++){const zz=z-1-R()*3;B.box(-dw-2.6-R()*1.2,wy-.1,zz,-dw+.2,wy+.18,zz+.22,TYPES.wood,R(),1.4);}}}
  B.el('wall');B.quad([-H,wy,z],[0,0,z1-z],[0,top-wy,0],TYPES.plaster,15,2.4,[0,0]);
  // far end wall: big fan high in the middle (its light makes the far rays), two tall doorways
  B.el('end-wall');B.quad([-H,wy,z1],[2*H,0,0],[0,top-wy,0],TYPES.plaster,70,2.4);
  const fs=fanFrame(B,Gl,L,0,9.5,z1+.5,S.fanR,'z',71,P);L.push({p:[0,9.5,z1+3],c:TEAL,i:2,r:7});
  for(let i=0;i<5;i++){const a=-.8+i*.4;Gl.beam(fs,[Math.sin(a)*1.5,9.5+Math.cos(a)*1.2,z1+.8],[Math.sin(a)*7,0,z1+16],1.8,[.06,.16,.15],3,i*.2);}
  B.el('end-wall');for(const s of [-1,1])doorway(B,s*(H*.55),wy,z1+.05,1.7,5.5,'z',5+s);Gl.sprite([0,2,z1+.8],7,[.12,.26,.26],0,2);
  B.el('vault').quad([-H,top,2],[2*H,0,0],[0,0,z1-2],TYPES.dark,5,4);
  mist(Gl,-H,H,0,z1,wy+.1,[.06,.12,.13],R);},
 greenhouse(B,F,Gl,L,P,R,S){const ln=P.lane,H=ln+1.7,len=P.length,z1=-len-1,wy=RULES.spring,ry=RULES.crown+1;
  B.ambient=[.05,.085,.085];B.sky=[.08,.13,.12];
  F.el('floor').quad([-H,0,2],[2*H,0,0],[0,0,z1-2],TYPES.floor,1,2,[-H,0]);
  for(const s of [-1,1]){B.el('glass').quad([s*H,.7,2],[0,0,z1-2],[0,wy-.7,0],TYPES.glass,2+s,2.4,[0,.7]);B.el('planter');B.quad([s*H,0,2],[0,0,z1-2],[0,.7,0],TYPES.brick,5+s,2,[0,0]);
   for(let z=1;z>z1+2;){const ln2=2.6+R()*1.4;if(R()<S.planterGap){B.el('planter').box(s>0?H-1.2:-H,0,z-ln2,s>0?H:-H+1.2,.72,z,TYPES.brick,7+s+z,1.2);
    B.el('plant');for(let f=0;f<3;f++){const fz=z-.4-R()*(ln2-.8),fx=s*(H-.6),h=.5+R()*.9;B.quad([fx-.55,.7,fz],[1.1,0,(R()-.5)*.5],[0,h,0],TYPES.leaf,R(),1,[0,0]);B.quad([fx,.7,fz-.55],[(R()-.5)*.5,0,1.1],[0,h,0],TYPES.leaf,R(),1,[0,0]);}}z-=ln2+.4+R()*1.2;}}
  // iron frames: posts on the walls, pointed roof ribs high above (rule 3), glass panes between ribs; no tie beams across
  const rib=(z,k)=>{B.el('frame');for(const s of [-1,1]){B.box(s*H-.14,0,z-.14,s*H+.14,wy,z+.14,TYPES.iron,20+k,2);
    const n=7;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,f=t=>[s*H*(1-t)+(s*.0)*t,wy+(ry-wy)*Math.sin(t*1.5708)*1.,z];B.el('roof').cyl(f(t0),f(t1),.09,TYPES.iron,21+k,6);}}};
  let k=0;for(let z=0;z>z1;z-=S.frameStep,k++){rib(z,k);
   B.el('frame');for(const s of [-1,1])for(const y of [wy*.45,wy*.78])B.cyl([s*H,y,z],[s*H,y,Math.max(z1,z-S.frameStep)],.05,TYPES.iron,22+k,5);
   B.el('roof');for(const s of [-1,1]){const n=4;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,y0=wy+(ry-wy)*Math.sin(t0*1.5708),y1=wy+(ry-wy)*Math.sin(t1*1.5708);
     B.quad([s*H*(1-t0),y0,z],[s*H*(t0-t1),y1-y0,0],[0,0,-S.frameStep],TYPES.glass,30+k+s,2.4,[0,0]);}}
   B.el('vine');for(let v=0;v<Math.round(3*S.vineDensity);v++){const s=R()<.5?-1:1,x=s*(H-.3-R()*1.1),h=2+R()*4.5;B.quad([x-.25,wy-h,z+(R()-.5)],[.5,0,0],[0,h,0],TYPES.leaf,R(),.8,[0,0]);}
   if(k%2===0)lampOn(B,Gl,L,(k%4===0?-1:1)*(H-.25),2.3,z-2,k%4===0?1:-1,30+k);
   if(k%6===3){B.el('cable');const sx=H-.9,sy=5.2,sz=z-1;B.cyl([H-.2,wy-.4,sz+2.5],[sx,sy,sz],.04,TYPES.dark,43,4);for(let i=0;i<6;i++)Gl.sprite([sx+(R()-.5)*.4,sy-R()*.5,sz+(R()-.5)*.4],.25+R()*.4,[1,.7,.3],4,R());Gl.sprite([sx,sy,sz],1.6,[.6,.35,.12],4,9+k);L.push({p:[sx,sy,sz],c:WARM,i:.8,r:2.5});}
   if(k%8===5){B.el('valve');B.cyl([H-.4,0,z],[H-.4,4.2,z],.18,TYPES.iron,40+k,8);B.ring(H-.8,2.6,z-.3,.32,.42,.08,TYPES.iron,42,0,6.283,16,'x');}
   if(k%3===1){const gs=Gl.source('glass',[-H,wy*.7,z-1.5]);Gl.beam(gs,[-H+.4,wy*.72,z-1.5],[R()*2,0,z-6],2.4,[.1,.2,.19],1,z);}}
  B.el('poppy-field');for(let i=0;i<520;i++){const z=z1-.5-Math.pow(R(),.8)*34,x=(R()*2-1)*(5+(z1-z)*.4),s=.28+R()*.35,y=.3+R()*.5;B.quad([x-s*.5,y,z],[s,0,0],[0,s,0],TYPES.poppy,R(),9,[0,0]);if(i%3===0)B.quad([x,0,z],[0,0,.02],[0,y,0],TYPES.leaf,R(),9,[0,0]);}
  B.el('end-sky');B.quad([-40,0,z1-36],[80,0,0],[0,24,0],TYPES.plaster,60,8);Gl.card([-30,-.5,z1-35],[60,0,0],[0,16,0],[.12,.14,.15],1,3);
  L.push({p:[0,4,z1-8],c:[.5,.6,.6],i:1.4,r:14});L.push({p:[0,3,z1+2],c:DAY,i:.9,r:6});
  mist(Gl,-H,H,0,z1,.05,[.06,.11,.11],R);},
 extractor(B,F,Gl,L,P,R,S){const ln=P.lane,H=ln+1.3,len=P.length,z1=-len-3,mk=Math.max(1.4,ln-2.6),sp=RULES.spring+.8,top=sp;
  B.ambient=[.05,.08,.085];B.sky=[.04,.06,.06];
  F.el('floor').quad([-H,0,2],[H+mk,0,0],[0,0,z1-2],TYPES.floor,1,2,[-H,0]);F.el('asphalt').quad([mk,0,2],[H-mk,0,0],[0,0,z1-2],TYPES.asphalt,2,2,[mk,0]);
  F.el('dash');for(let z=0;z>z1;z-=3.2)F.quad([mk+1.6,.006,z],[.16,0,0],[0,0,-1.6],TYPES.paint,R(),2);
  B.el('wall');for(const s of [-1,1]){B.quad([s*H,0,2],[0,0,z1-2],[0,1.9,0],TYPES.wtile,3+s,1.6,[0,0]);B.quad([s*H,1.9,2],[0,0,z1-2],[0,top+8-1.9,0],TYPES.brick,4+s,2.2,[0,1.9]);}
  let k=0;for(let z=-S.archFirst;z>z1+4;z-=S.archStep*.85+R()*4,k++)B.arch(-H+.85,H-.85,sp+R()*.5,z,{ty:TYPES.brick,pierTy:TYPES.brick,sd:9+k,pier:.85});
  for(let z=-1,j=0;z>z1;z-=5.5,j++){if(j%2===0)lampOn(B,Gl,L,H-.25,4.4,z-2.7,-1,30+j);if(j%3===1){B.el('downpipe');for(const dx of [.35,.8])B.cyl([H-dx,0,z-1],[H-dx,top,z-1],.17,TYPES.iron,31+j,8);}}
  const fy=Math.max(5.2,S.fanR+1.4),fr=S.fanR;const fans=[-(P.landmark||len*.42)];for(let z=fans[0]-S.fanGap;z>z1+10;z-=S.fanGap+R()*25)fans.push(z);
  fans.forEach((fz,n)=>{const src=fanFrame(B,Gl,L,-H+.3,fy,fz,fr,'x',20+n,P);
   B.el('wall');for(const s of [-1,1])B.box(-H-.2,0,fz+s*(fr+.5)-.6,-H+.7,top,fz+s*(fr+.5)+.6,TYPES.brick,21+n,1.6);
   B.el('ledge');B.box(-H,1.15,fz-fr-1,-H+1.3,1.45,fz+fr+1,TYPES.stone,22+n,1.2);B.box(-H,0,fz-fr-1,-H+1.15,1.15,fz+fr+1,TYPES.plaster,23+n,1.2);
   for(let i=0;i<7;i++){const a=-.55+i*.18;Gl.beam(src,[-H+.4,fy+Math.cos(a)*fr*.4,fz+Math.sin(a)*fr*.55],[-H+8.5,0,fz+Math.sin(a)*6.5-1],1.1+R()*.9,[.07,.21,.2],3,i/7+n);}
   Gl.card([-H+.3,.02,fz+fr+1],[8,0,0],[0,0,-2*fr-4],[.08,.25,.24],3,.3+n,src.p);L.push({p:[-H+1.5,fy,fz],c:TEAL,i:2.6,r:fr+2.3});L.push({p:[-H+5,.6,fz-1],c:TEAL,i:1,r:4});
   if(n===0){B.el('creature');const cx=-H+.7,cz=fz+1.4;B.box(cx-.25,1.45,cz-.5,cx+.25,1.95,cz+.4,TYPES.dark,1,1);B.box(cx-.18,1.75,cz-.85,cx+.18,2.05,cz-.45,TYPES.dark,2,1);
    for(const s of [-1,1]){B.cyl([cx+s*.2,1.85,cz-.3],[cx+s*.5,1.45,cz-.75],.06,TYPES.dark,3,5);B.cyl([cx+s*.22,1.7,cz+.3],[cx+s*.55,1.45,cz+.55],.07,TYPES.dark,4,5);}
    Gl.sprite([cx+.05,1.92,cz-.88],.16,[.9,.1,.05],0,5);}
   F.el('pothole');const pz=fz-3.6-R()*2,px=-.6+R()*.8,n2=14;for(let i=0;i<n2;i++){const a=i/n2*6.2832,b=(i+1)/n2*6.2832,ra=1.2+R()*.6,rb=1.2+R()*.6;F.tri([px,.01,pz],[px+Math.cos(a)*ra*1.3,.01,pz+Math.sin(a)*ra],[px+Math.cos(b)*rb*1.3,.01,pz+Math.sin(b)*rb],TYPES.dark,[0,0],[0,0],[0,0],0);}
   B.el('rubble');for(let i=0;i<9;i++){const a=R()*6.28,r=1.9+R()*1.1,x=px+Math.cos(a)*r*1.3,z=pz+Math.sin(a)*r,s=.25+R()*.35;B.prism([[x-s,0],[x-s*.4,.08+R()*.1],[x+s*.6,.05+R()*.12],[x+s,0]],z,s*1.4,TYPES.asphalt,R());}});
  B.el('vault').quad([-H,RULES.crown+1.5,2],[2*H,0,0],[0,0,z1-2],TYPES.dark,5,4);
  mist(Gl,-H,H,0,z1,.05,[.07,.13,.13],R);}
};
// RULE 1 + 2 audit: only sketch elements; nothing across the road below RULES.clear except arches and the floor
function audit(kind,B,F,Gl,P){const sp=SPEC[kind],bad=[],seen={};const ln=P.lane;
 for(const X of [B,F]){for(let t=0;t<X.g.length;t++){const tag=X.tags[X.g[t]];seen[tag]=(seen[tag]||0)+1;
  if(tag==='arch'||X===F||tag==='car'||tag==='creature'||tag==='poppy-field'||tag==='end-sky'||tag==='end-wall'||tag==='plank'||tag==='rubble'||tag==='bridge'||tag==='water')continue;
  const i=t*9,xs=[X.p[i],X.p[i+3],X.p[i+6]],ys=[X.p[i+1],X.p[i+4],X.p[i+7]];if(Math.max(X.p[i+2],X.p[i+5],X.p[i+8])<-P.length-.5)continue; // the end wall closes the hall, it does not cross the road
  if(Math.min(...xs)<-ln*.6&&Math.max(...xs)>ln*.6&&Math.min(...ys)<RULES.clear&&Math.max(...ys)>2.4)bad.push('rule 2: "'+tag+'" crosses the road at '+Math.min(...ys).toFixed(1)+' m');}}
 for(const tag in seen)if(!sp.allow.includes(tag))bad.push('rule 1: "'+tag+'" is not in the '+kind+' sketch');
 return {ok:bad.length===0,errors:[...new Set(bad)].slice(0,12),elements:seen,rays:Gl.rays,sources:Gl.sources.map(s=>s.kind)};}
function build(T,kind,opt={}){const P=Object.assign({lane:4.2,length:60,seed:1},opt);const R=rng(P.seed*7919+kind.length*131);
 const M=materials(T);const B=new Builder(),F=new Builder(),Gl=new Glow(),L=[];B.ambient=[.05,.09,.1];B.sky=[.04,.08,.09];
 if(!ROOMS[kind])throw Error('VF.sketch: unknown room '+kind);const S=variant(kind,rng(P.seed*31+7));P.fans=[];ROOMS[kind](B,F,Gl,L,P,R,S);
 const rep=audit(kind,B,F,Gl,P);if(!rep.ok){if(opt.strict!==false)throw Error('VF.sketch '+kind+': '+rep.errors.join('; '));console.warn('VF.sketch',kind,rep.errors);}
 B.bake(L,B.ambient,B.sky);F.bake(L,B.ambient,B.sky);
 const group=new T.Group();group.name='VF.sketch/'+kind;group.add(B.mesh(T,M.opaque,'sketch-'+kind+'-shell'),F.mesh(T,M.floor,'sketch-'+kind+'-floor'),Gl.mesh(T,M.additive,'sketch-'+kind+'-air'));
 const ref=L.slice().sort((a,b)=>b.i-a.i).slice(0,8);
 const before=()=>{M.uniforms.uTime.value=performance.now()/1000;for(let i=0;i<8;i++){const l=ref[i];M.uniforms.uRef.value[i].set(l?l.p[0]:0,l?l.p[1]:0,l?l.p[2]:0,l?Math.min(1.5,l.i*.4):0);if(l)M.uniforms.uRefC.value[i].set(l.c[0],l.c[1],l.c[2]);}};
 group.children[1].onBeforeRender=before;group.children[0].onBeforeRender=before;
 if(P.fans.length){/* spinning blades: one small mesh per fan, turned in onBeforeRender */
  const mk=(r)=>{const fb=new Builder();fb.el('fan');for(let i=0;i<6;i++){const a=i/6*6.2832;const tip=[0,Math.cos(a)*r,Math.sin(a)*r],side=[0,Math.cos(a+.45)*r*.82,Math.sin(a+.45)*r*.82],root=[0,Math.cos(a+.2)*r*.2,Math.sin(a+.2)*r*.2];
    fb.tri([0,0,0],tip,side,TYPES.iron,[0,0],[3,0],[2,1],i);fb.tri([-.06,0,0],side,tip,TYPES.iron,[0,0],[2,1],[3,0],i);fb.tri(root,tip,[0,0,0],TYPES.iron,[0,0],[3,0],[0,1],i);}
   fb.bake([{p:[1,0,0],c:[.2,.4,.4],i:.6,r:r}],[.03,.04,.04],[0,0,0]);return fb;};
  for(const f of P.fans){const bl=mk(f.r).mesh(T,M.opaque,'sketch-fan-blades');bl.position.set(f.axis==='x'?f.x+(f.x<0?.15:-.15):f.x,f.y,f.axis==='z'?f.z+.15:f.z);if(f.axis==='z')bl.rotation.y=Math.PI/2;group.add(bl);
   const ax=f.axis;bl.onBeforeRender=()=>{const a=performance.now()/1000*1.15;if(ax==='x')bl.rotation.x=a;else bl.rotation.set(a,Math.PI/2,0,'YXZ');bl.updateMatrixWorld();};}}
 return {group,kind,plan:P,variant:S,audit:rep,lights:L,triangles:(B.p.length+F.p.length)/9+Gl.p.length/9,dispose(){group.traverse(o=>o.geometry&&o.geometry.dispose());}};}
// ENDLESS: an infinite sequence of halls from the four sketches; neighbours never share a kind, no plan repeats
function endless(seed,opt={}){const R=rng(seed||1),kinds=opt.kinds||Object.keys(ROOMS),seen=new Set();let last=null,n=0;
 return {next(){let kind;do kind=kinds[(R()*kinds.length)|0];while(kinds.length>1&&kind===last);last=kind;let s;do s=(R()*1e9)>>>0;while(seen.has(kind+s));seen.add(kind+s);
  const lane={tunnel:4.26,greenhouse:3.99,reservoir:2.64,extractor:4.0}[kind]*(.9+R()*.2);return {kind,seed:s,length:(170+R()*80)|0,lane,index:n++};}};}
// stand-in pickup with a gunner, for previews (games use their own truck)
function truck(T){const M=materials(T),B=new Builder(),Gl=new Glow(),R=rng(5);pickup(B,Gl,[],0,0,0,0,0,R,true);
 B.box(-.22,1.2,.7,.22,2.05,1.1,TYPES.olive,3,1);B.box(-.07,1.9,.3,.07,2.0,.95,TYPES.iron,4,1);
 B.bake([{p:[0,6,2],c:[.5,.6,.6],i:1.2,r:6},{p:[0,1.2,-4],c:WARM,i:.8,r:3}],[.08,.09,.09],[.05,.06,.06]);
 const g=new T.Group();g.name='VF.sketch/truck';g.add(B.mesh(T,M.opaque,'sketch-truck'),Gl.mesh(T,M.additive,'sketch-truck-lights'));return g;}
const API={build,materials,truck,endless,audit,RULES,SPEC,kinds:Object.keys(ROOMS),types:TYPES,version:RULES.version};
if(G.VF)G.VF.sketch=API;G.VFSketch=API;
})(typeof globalThis!=='undefined'?globalThis:window);
