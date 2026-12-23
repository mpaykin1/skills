// Слой B. ЖИВОЙ ЛЕС (Bullet Car 3, hybrid-foliage-engine × Atlas × Lithium).
// Один ветер на весь мир, всё движение считает видеокарта. Трава у дороги (волна к машине перед монстром,
// след колёс, расступается перед бампером), листья на кронах (сбиваются выстрелом), кусты шуршат перед прыжком,
// озеро с камышом, паутина и мох над дорогой рвутся, вороны срываются от выстрелов, светлячки/пепел/снег
// разлетаются от фар, листья на лобовом стекле — дворники их стирают. У каждой локации свой лес.
(function(){
  'use strict';
  const COARSE=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|Android/i.test(navigator.userAgent);
  const rng=s=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  // ---------- локации: у каждой свой лес ----------
  const BIOMES=[
    {id:'rain',name:'Дождливый лес',ga:[.10,.12,.05],gb:[.27,.29,.11],la:[.11,.16,.06],lb:[.22,.28,.09],dens:1,tint:null,fog:0x150f0b,air:0,rain:1},
    {id:'autumn',name:'Осенний лес',ga:[.16,.10,.04],gb:[.42,.27,.08],la:[.40,.07,.03],lb:[.72,.33,.06],dens:.9,tint:0xb4521f,fog:0x2a140a,air:1,rain:1},
    {id:'dead',name:'Мёртвый лес',ga:[.12,.12,.11],gb:[.30,.29,.26],la:[.20,.20,.19],lb:[.34,.33,.30],dens:.22,tint:0x6a6660,fog:0x1b1d1f,air:2,rain:.6},
    {id:'burnt',name:'Гарь',ga:[.04,.035,.03],gb:[.13,.09,.06],la:[.05,.04,.035],lb:[.12,.07,.05],dens:.14,tint:0x1c1714,fog:0x2e1207,air:3,rain:0},
    {id:'snow',name:'Снежный лес',ga:[.34,.37,.40],gb:[.66,.70,.74],la:[.42,.47,.48],lb:[.70,.75,.78],dens:.75,tint:0xd6dde3,fog:0x3a4049,air:4,rain:0}];
  BC3.BIOMES=BIOMES;
  const U={uT:{value:0},uWind:{value:.5},uGust:{value:0},uDir:{value:new THREE.Vector2(.8,.6)},uShift:{value:0},uCurve:{value:0},uHill:{value:0},
    uBack:{value:1},uCarX:{value:0},uSpeed:{value:0},uWet:{value:1},uLamp:{value:0},uAmb:{value:.45},uFlash:{value:0},
    uWave:{value:new THREE.Vector4(0,-40,0,0)},uMon:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,-999,0,0))},uBlast:{value:new THREE.Vector4(0,-999,9,0)},
    uGa:{value:new THREE.Color()},uGb:{value:new THREE.Color()},uLa:{value:new THREE.Color()},uLb:{value:new THREE.Color()},uDens:{value:1},uEmber:{value:0},uSnow:{value:0},
    uAir:{value:0},uRecover:{value:34}};
  BC3.U=U;
  const COMMON=`
uniform float uT,uWind,uGust,uShift,uCurve,uHill,uBack,uCarX,uSpeed,uWet,uLamp,uAmb,uFlash,uDens,uEmber,uSnow,uRecover;
uniform vec2 uDir;uniform vec4 uWave,uBlast;uniform vec4 uMon[4];uniform vec3 uGa,uGb,uLa,uLb;
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 gustAt(vec2 w,float s,float ph){float q=dot(w,uDir);
 float g=uWind*(.6+.4*sin(uT*1.6+q*.35-s*2.6+ph))+uGust*(.75+.25*sin(uT*6.3+ph-s*4.));
 vec3 d=vec3(uDir.x,0.,uDir.y),sd=vec3(-d.z,0.,d.x);return d*g+sd*sin(uT*2.1+ph*1.7-s*4.5)*(.18*uWind+.35*uGust);}
vec3 curveW(vec3 p){p.x+=uCurve*p.z*p.z*.003;p.y+=-uHill*p.z*exp(-abs(p.z)/140.);return p;}
float beamAt(vec2 w){float ah=w.y*uBack*-1.;ah=-ah;float a=-w.y*uBack;a=-a;float ahead=w.y*uBack;
 return uLamp*step(0.,ahead)*smoothstep(30.,3.,ahead)*smoothstep(1.6+ahead*.42,.5+ahead*.22,abs(w.x-uCarX));}
vec3 litC(vec3 c,vec2 w,float extra){return c*(uAmb+uFlash*1.6+beamAt(w)*1.9+extra);}
`;
  // «ahead» = куда едет машина. В этой игре камера всегда смотрит в −z, а мир едет то к ней, то от неё.
  // uBack=+1 (стрелок): позади машины −z; uBack=−1 (водитель): позади +z. ahead = z*uBack.
  function shaderMat(vs,fs,extra){
    const m=new THREE.ShaderMaterial(Object.assign({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),fog:true,
      vertexShader:'#include <fog_pars_vertex>\n'+COMMON+vs,fragmentShader:'#include <fog_pars_fragment>\n'+fs},extra||{}));
    Object.assign(m.uniforms,U);return m;
  }
  BC3.shaderMat=shaderMat;BC3.COMMON=COMMON;
  const noBatch=o=>{o.userData.tbtNoBatch=true;o.frustumCulled=false;return o;};

  // =================== ТРАВА (1 трава волной, 4 след колёс, расступается у бампера и в фарах) ===================
  const Z0=-74,LEN=82; // полоса травы от −74 до +8 м: камера всегда смотрит в −z
  const GN=COARSE?15000:22000; // одна травинка = один треугольник (PS1)
  function bladeGeo(n,seed,place){
    const g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0, 1,0,0, 0,1,0],3));
    const P=new Float32Array(n*4),V=new Float32Array(n*3),r=rng(seed);
    for(let i=0;i<n;i++)place(i,r,P,V);
    g.setAttribute('aP',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('aV',new THREE.InstancedBufferAttribute(V,3));
    g.instanceCount=n;return g;
  }
  const grassGeo=bladeGeo(GN,7,(i,r,P,V)=>{
    let x,h,w;const u=r();
    if(u<.07){x=(r()-.5)*.55;h=.18+r()*.22;w=.035;}                 // полоска травы между колеями
    else if(u<.16){x=(r()<.5?-1:1)*(2.2+r()*1.7);h=.22+r()*.3;w=.04;} // обочины на самой дороге, низкая
    else{x=(r()<.5?-1:1)*(3.9+Math.pow(r(),1.5)*19);h=.45+r()*.75;w=.05+r()*.04;}
    P.set([x,Z0+r()*LEN,h,w],i*4);V.set([r(),r()*6.283,0],i*3);});
  const GRASS_VS=`
attribute vec4 aP;attribute vec3 aV;varying vec3 vC;
void main(){
 float z=mod(aP.y-uShift-(${Z0.toFixed(1)}),${LEN.toFixed(1)})+(${Z0.toFixed(1)});
 vec2 w=vec2(aP.x,z);float s=position.y;float h=aP.z*(1.-.22*uWet)*(1.-.35*uSnow);
 float edge=smoothstep(${Z0.toFixed(1)},${(Z0+7).toFixed(1)},z)*(1.-smoothstep(${(Z0+LEN-3).toFixed(1)},${(Z0+LEN).toFixed(1)},z));
 vec3 B=gustAt(w,s,aV.y)*.32;
 float ahead=z*uBack,behind=-ahead;vec2 rel=w-vec2(uCarX,0.);
 // 4: колёса приминают траву, след медленно поднимается (стрелок видит его позади)
 float lane=min(abs(rel.x-.86),abs(rel.x+.86));
 float trail=exp(-lane*lane/.07)*smoothstep(-1.4,-.2,behind)*exp(-max(behind,0.)/uRecover);
 float under=smoothstep(1.05,.7,abs(rel.x))*smoothstep(-1.6,0.,behind)*exp(-max(behind,0.)/(uRecover*.5))*.55;
 float F=clamp(trail+under,0.,.92);
 // водитель: трава расступается перед бампером
 float bump=step(0.,ahead)*smoothstep(7.,0.,ahead)*smoothstep(1.9,.5,abs(rel.x))*clamp(uSpeed/5.,0.,1.);
 vec3 push=vec3(sign(rel.x+.001)*bump*1.5,0.,0.);
 // фары: трава дрожит и светлеет
 float bm=beamAt(w);push.x+=sin(uT*19.+aV.y*7.)*.06*bm;
 // монстры приминают и раздвигают траву
 for(int i=0;i<4;i++){vec2 d=w-uMon[i].xy;float l=length(d)+.001;float k=uMon[i].w*smoothstep(uMon[i].z,uMon[i].z*.2,l);push.xz+=d/l*k*1.3;F=max(F,k*.5);}
 // 1: волна травы бежит к машине раньше монстра
 vec2 O=uWave.xy,D=vec2(uCarX,0.)-O;float L2=max(dot(D,D),1.);float u=dot(w-O,D)/L2;vec2 lat=(w-O)-D*u;
 float wa=uWave.w*exp(-pow((u-uWave.z)*sqrt(L2)/2.4,2.))*exp(-dot(lat,lat)/7.)*step(-.05,u)*step(u,1.02);
 push.xz+=normalize(D)*wa*1.6;
 // ударная волна выстрела/вспышки
 vec2 bd=w-uBlast.xy;float bl=length(bd)+.001;float ring=uBlast.w*exp(-pow(bl-uBlast.z*16.,2.)/5.)*exp(-uBlast.z*2.2);push.xz+=bd/bl*ring*1.4;
 vec3 bend=(B+push)*(1.-F);
 float a=aV.x*6.283;vec3 side=vec3(cos(a),0.,sin(a));vec3 lay=vec3(.25*sign(rel.x+.001),0.,uBack);
 vec3 p=vec3(w.x,0.,w.y)+side*position.x*aP.w*1.6*edge
   +vec3(0.,h*s*(1.-.88*F)*edge,0.)+bend*h*s*s*edge+lay*h*s*F*.85*edge;
 p.y-=length(bend.xz)*h*s*s*.28*edge;
 p=curveW(p);
 vec3 c=mix(uGa,uGb,s*s)*(.72+.55*aV.x)*(1.-.35*uWet*s);
 c=mix(c,c*.55,F*.6);
 vC=litC(c,w,wa*.35+ring*.4)*1.25;
 vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
  const GRASS_FS=`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);
 #include <fog_fragment>
}`;
  const grassMat=shaderMat(GRASS_VS,GRASS_FS,{side:THREE.DoubleSide});
  const grass=noBatch(new THREE.Mesh(grassGeo,grassMat));grass.name='bc3-grass';scene.add(grass);
  BC3.grass=grass;

  // =================== ОЗЕРО И КАМЫШ (12: камыш качается и прячет монстров) ===================
  const lake={on:false,x:11,z:-60,r:6.5,presence:0};BC3.lake=lake;
  const uLake={value:new THREE.Vector4(11,-60,6.5,0)};
  const reedGeo=bladeGeo(COARSE?900:1400,21,(i,r,P,V)=>{const a=r()*6.283,rr=lake.r*(.72+r()*.55);
    P.set([Math.cos(a)*rr,Math.sin(a)*rr,1.3+r()*1.3,.03+r()*.02],i*4);V.set([r(),r()*6.283,1],i*3);});
  const REED_VS=GRASS_VS.replace('attribute vec4 aP;','attribute vec4 aP;uniform vec4 uLake;')
    .replace(/float z=mod\([^;]*;/,'float z=uLake.y+aP.y;')
    .replace('vec2 w=vec2(aP.x,z);','vec2 w=vec2(uLake.x+aP.x,z);')
    .replace(/float edge=[^;]*;/,'float edge=uLake.w;')
    .replace('vec3 B=gustAt(w,s,aV.y)*.32;','vec3 B=gustAt(w,s,aV.y)*.55;')
    .replace('vec3 c=mix(uGa,uGb,s*s)','vec3 c=mix(uGa*.8,vec3(.30,.25,.12)*(1.-uSnow*.3)+uSnow*.25,s)');
  const reedMat=shaderMat(REED_VS,GRASS_FS,{side:THREE.DoubleSide});reedMat.uniforms.uLake=uLake;
  const reeds=noBatch(new THREE.Mesh(reedGeo,reedMat));reeds.visible=false;scene.add(reeds);
  const waterMat=shaderMat(`uniform vec4 uLake;varying vec2 vW;varying float vB;
void main(){vec3 p=vec3(uLake.x+position.x*uLake.z*uLake.w,.03,uLake.y+position.y*uLake.z*uLake.w);vW=p.xz;vB=beamAt(p.xz);p=curveW(p);
 vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,`uniform vec4 uLake;uniform float uT,uFlash,uWet,uSnow,uAmb;varying vec2 vW;varying float vB;
void main(){vec2 q=(vW-uLake.xy)/uLake.z;float r=length(q);if(r>1.)discard;
 float rip=0.;for(int i=0;i<3;i++){vec2 c=vec2(fract(sin(float(i)*12.7+floor(uT*1.3+float(i)*.37)*3.1)*437.),fract(sin(float(i)*7.3+floor(uT*1.3+float(i)*.37)*5.7)*911.))*2.-1.;
  float t=fract(uT*1.3+float(i)*.37);rip+=uWet*(1.-t)*smoothstep(.05,0.,abs(length(q-c*.7)-t*.35));}
 vec3 c=mix(vec3(.035,.04,.045),vec3(.55,.6,.65),uSnow)*(uAmb*1.3+.15)+vec3(.5,.55,.6)*uFlash*.7+vec3(.7,.65,.5)*vB*.25+rip*.06;
 gl_FragColor=vec4(c,smoothstep(1.,.85,r));
 #include <fog_fragment>
}`,{transparent:true,depthWrite:false});
  waterMat.uniforms.uLake=uLake;
  const water=noBatch(new THREE.Mesh(new THREE.PlaneGeometry(2,2,1,1),waterMat));water.visible=false;water.renderOrder=-1;scene.add(water);

  // =================== ЛИСТЬЯ НА КРОНАХ (кусты — те же листья на «деревьях-кустах») ===================
  const NB=6; // мест для кустов, которые шуршат перед прыжком паука
  const NS=COARSE?60:84; // листва только на ближних деревьях: дальние и так тонут в тумане (Atlas: LOD)
  const TW=NS+NB;const tData=new Float32Array(TW*2*4);
  const tTex=new THREE.DataTexture(tData,TW,2,THREE.RGBAFormat,THREE.FloatType);tTex.minFilter=tTex.magFilter=THREE.NearestFilter;tTex.needsUpdate=true;
  const KIND={oak:0,birch:1,willow:2,pine:3,dead:4};
  const knock=new Float32Array(TREES);const bushes=[];for(let i=0;i<NB;i++)bushes.push({on:false,x:0,z:0,p:0,rustle:0,owner:null});
  BC3.knock=knock;BC3.bushSlots=bushes;
  const slotTree=new Int32Array(NS).fill(-1);const order=[];for(let i=0;i<TREES;i++)order.push(i);
  function pickSlots(){const sc=i=>{const t=tree[i];if(t.z<-96||t.z>9)return 1e9;return -t.z*.9+Math.max(0,t.z)*6+Math.abs(t.x)*.6;};
    order.sort((a,b)=>sc(a)-sc(b));const want=new Set(order.slice(0,NS).filter(i=>sc(i)<1e9));
    for(let k=0;k<NS;k++)if(slotTree[k]>=0&&!want.has(slotTree[k]))slotTree[k]=-1;  // слот держит своё дерево, пока оно рядом — без мигания
    for(let k=0;k<NS;k++)if(slotTree[k]>=0)want.delete(slotTree[k]);
    const it=want.values();for(let k=0;k<NS;k++)if(slotTree[k]<0){const n=it.next();if(n.done)break;slotTree[k]=n.value;}}
  const LPER=COARSE?44:56;const LN=NS*LPER+NB*60;
  const leafGeo=new THREE.InstancedBufferGeometry();
  leafGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));leafGeo.setIndex([0,1,2,0,2,3]);
  {const A=new Float32Array(LN*4),V=new Float32Array(LN*4),r=rng(99);let n=0;
    const put=(ti,cnt)=>{for(let k=0;k<cnt;k++){let x,y,z;do{x=r()*2-1;y=r()*2-1;z=r()*2-1;}while(x*x+y*y+z*z>1);
      const l=Math.hypot(x,y,z)||1,sh=.55+.45*Math.pow(r(),.4);A.set([ti,x/l*sh,y/l*sh,z/l*sh],n*4);V.set([.6+r()*.7,r()*6.283,r(),r()],n*4);n++;}};
    for(let i=0;i<NS;i++)put(i,LPER);for(let b=0;b<NB;b++)put(NS+b,60);
    leafGeo.setAttribute('aT',new THREE.InstancedBufferAttribute(A,4));leafGeo.setAttribute('aV',new THREE.InstancedBufferAttribute(V,4));leafGeo.instanceCount=n;}
  const LEAF_VS=`
uniform sampler2D uTrees;uniform float uTW;attribute vec4 aT;attribute vec4 aV;varying vec3 vC;varying vec2 vUv;varying float vE;
void main(){
 float u=(aT.x+.5)/uTW;vec4 T0=texture2D(uTrees,vec2(u,.25)),T1=texture2D(uTrees,vec2(u,.75));
 float kind=T1.x,kn=T1.y,vis=T1.z;
 float dens=kind>4.5?1.:(kind>3.5?.12:(kind>2.5?.55:1.))*uDens;
 float on=vis*step(aV.w,dens);
 float h=T0.z,s=T0.w;vec3 c0,rad;
 if(kind<.5){c0=vec3(0.,h*.6+.6*s,0.);rad=vec3(3.3,2.1,2.6)*s;}
 else if(kind<1.5){c0=vec3(0.,h*.74,0.);rad=vec3(1.5,2.8,1.5)*s;}
 else if(kind<2.5){c0=vec3(0.,h*.56,0.);rad=vec3(3.1,1.9,3.1)*s;}
 else if(kind<3.5){float yy=aT.z*.5+.5;c0=vec3(0.,h*(.38+.55*yy),0.);rad=vec3(2.1*(1.-yy*.8)+.3,1.3,2.1*(1.-yy*.8)+.3)*s;}
 else if(kind<4.5){c0=vec3(0.,h*.7,0.);rad=vec3(2.,1.6,2.)*s;}
 else{c0=vec3(0.,.55*s,0.);rad=vec3(1.25,.75,1.1)*s;}
 vec3 base=vec3(T0.x,0.,T0.y);vec3 p=base+c0+aT.yzw*rad;
 float hf=clamp(p.y/max(h,1.),0.,1.);
 // ветер раскачивает крону; выстрел дёргает ветку (kn), куст шуршит перед прыжком
 vec3 g=gustAt(p.xz,hf,aV.y)*(.22+.3*hf);
 vec3 jerk=vec3(sin(uT*31.+aV.y*5.),sin(uT*23.+aV.y*3.)*.6,cos(uT*27.+aV.y*4.))*kn*(.35+.25*aV.z);
 p+=g+jerk;
 p=curveW(p);
 vec4 mv=viewMatrix*vec4(p,1.);
 float sz=aV.x*(kind>4.5?.16:(kind>2.5&&kind<3.5?.17:.24))*on*(1.+uSnow*.25);
 float ang=aV.y+sin(uT*2.3+aV.y)*.4*(uWind+kn*3.);vec2 cs=vec2(cos(ang),sin(ang));
 vec2 q=position.xy*vec2(1.,.62);mv.xy+=vec2(q.x*cs.x-q.y*cs.y,q.x*cs.y+q.y*cs.x)*sz;
 vUv=position.xy;
 vec3 c=mix(uLa,uLb,aV.z)*(.75+.45*hf);
 vE=uEmber*step(.86,aV.z)*(.55+.45*sin(uT*2.7+aV.y*9.));
 vC=litC(c,p.xz,0.)*1.6;
 vec4 mvPosition=mv;gl_Position=projectionMatrix*mv;
 #include <fog_vertex>
}`;
  const LEAF_FS=`varying vec3 vC;varying vec2 vUv;varying float vE;
void main(){vec2 q=vUv;float d=abs(q.x)*1.05+q.y*q.y*.55;if(d>1.||(abs(q.x)<.06&&q.y<-.2))discard;
 vec3 c=vC*(.85+.15*q.y);gl_FragColor=vec4(c,1.);
 #include <fog_fragment>
 gl_FragColor.rgb+=vec3(1.,.32,.06)*vE*(1.-abs(q.x));
}`;
  const leafMat=shaderMat(LEAF_VS,LEAF_FS,{side:THREE.DoubleSide});
  leafMat.uniforms.uTrees={value:tTex};leafMat.uniforms.uTW={value:TW};
  // Lithium: старые кроны-шары проще (листья теперь дают детали) — минус ~30 тыс. треугольников
  {const low=new THREE.IcosahedronGeometry(1,0);const swap=(im,g)=>{if(!im||!im.geometry)return;const old=im.geometry;im.geometry=g;old.dispose();};
   for(const im of [oakCrowns,extraCanopies,bushes])swap(im,low);
   swap(birchMarks,new THREE.CylinderGeometry(1,1,1,5,1,true));swap(willowDome,new THREE.SphereGeometry(1,7,4,0,6.3,0,1.7));}
  const leaves=noBatch(new THREE.Mesh(leafGeo,leafMat));leaves.name='bc3-leaves';scene.add(leaves);

  // =================== ЧАСТИЦЫ ВОЗДУХА: светлячки/споры/пепел/снег (14: разлетаются от фар) ===================
  const AN=COARSE?560:800;
  const airGeo=new THREE.BufferGeometry();{const a=new Float32Array(AN*4),r=rng(5);for(let i=0;i<AN;i++)a.set([r(),r(),r(),r()],i*4);
    airGeo.setAttribute('aH',new THREE.BufferAttribute(a,4));airGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(AN*3),3));}
  const airMat=shaderMat(`attribute vec4 aH;uniform float uAir,uPx;varying vec4 vA;
void main(){vec4 H=aH;float k=uAir;
 vec3 box=vec3(30.,5.5,52.);
 float fall=k>3.5?.9:(k>2.5?.35:(k>.5&&k<1.5?.5:-.05));
 vec3 p=vec3(H.x*box.x-box.x*.5,H.y*box.y,H.z*box.z);
 p.y=mod(p.y-uT*fall*(0.6+H.w)+uT*(k<.5?.15:0.),box.y);
 p.z=mod(p.z-uShift*1.-46.,box.z)-46.;
 p.x+=sin(uT*(.4+H.w)+H.z*40.)*1.2*(k<.5?1.:.4)+uDir.x*uWind*uT*.0;
 vec3 g=gustAt(p.xz,.8,H.w*6.)*.9;p+=g;
 // фары разгоняют
 float ahead=p.z*uBack;float bw=1.5+max(ahead,0.)*.42;float dx=p.x-uCarX;
 float inB=uLamp*step(0.,ahead)*smoothstep(26.,2.,ahead)*smoothstep(bw,bw*.3,abs(dx));
 p.x+=sign(dx+.001)*inB*bw*.9;p.y+=inB*.6;
 vec3 wp=curveW(p);vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;
 float sz=k<.5?.07:(k>3.5?.05:(k>2.5?.045:.05));gl_PointSize=min(7.,sz*uPx/max(.5,-mvPosition.z));
 float tw=k<.5?pow(.5+.5*sin(uT*(1.5+H.w*2.)+H.x*60.),3.):1.;
 vA=vec4(k,tw,beamAt(wp.xz)+inB,H.w);
 #include <fog_vertex>
}`,`varying vec4 vA;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;float c=1.-r;
 float k=vA.x;vec3 col=k<.5?vec3(.75,1.,.35)*vA.y*1.4:(k<1.5?vec3(.6,.25,.05)*.6:(k<2.5?vec3(.35,.34,.3)*.5:(k<3.5?(vA.w>.8?vec3(1.,.4,.08)*(.6+.4*sin(vA.w*80.)):vec3(.3,.29,.27)*.45):vec3(.75,.78,.82)*.7)));
 col*=(1.+vA.z*1.5);gl_FragColor=vec4(col*c,1.);
 #include <fog_fragment>
}`,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  airMat.uniforms.uAir=U.uAir;airMat.uniforms.uPx={value:400};
  const air=noBatch(new THREE.Points(airGeo,airMat));scene.add(air);BC3.airMat=airMat;

  // =================== ПАДАЮЩИЕ ЛИСТЬЯ, ВОРОНЫ (CPU-пул, в видеокарту < 4 КБ за кадр) ===================
  function cardPool(n,vs,fs,extra){
    const g=new THREE.InstancedBufferGeometry();g.copy(extra.base);g.instanceCount=n;
    const A=new Float32Array(n*4),B=new Float32Array(n*4);
    const aA=new THREE.InstancedBufferAttribute(A,4).setUsage(THREE.DynamicDrawUsage),aB=new THREE.InstancedBufferAttribute(B,4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aA',aA);g.setAttribute('aB',aB);const m=noBatch(new THREE.Mesh(g,shaderMat(vs,fs,extra.mat)));scene.add(m);return {A,B,aA,aB,m,n};
  }
  const quad=new THREE.BufferGeometry();quad.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));quad.setIndex([0,1,2,0,2,3]);
  const FL=cardPool(COARSE?90:140,`attribute vec4 aA,aB;varying vec3 vC;varying vec2 vUv;
void main(){vec3 p=curveW(aA.xyz);vec4 mv=viewMatrix*vec4(p,1.);float sz=aA.w;float a=aB.x;vec2 cs=vec2(cos(a),sin(a));
 vec2 q=position.xy*vec2(1.,.6)*vec2(1.,abs(sin(aB.y))*.8+.2);mv.xy+=vec2(q.x*cs.x-q.y*cs.y,q.x*cs.y+q.y*cs.x)*sz;vUv=position.xy;
 vC=litC(mix(uLa,uLb,aB.z),p.xz,0.);vec4 mvPosition=mv;gl_Position=projectionMatrix*mv;
 #include <fog_vertex>
}`,`varying vec3 vC;varying vec2 vUv;void main(){float d=abs(vUv.x)*1.05+vUv.y*vUv.y*.55;if(d>1.)discard;gl_FragColor=vec4(vC,1.);
 #include <fog_fragment>
}`,{base:quad,mat:{side:THREE.DoubleSide}});
  const fall=[];for(let i=0;i<FL.n;i++)fall.push({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,s:.15,ph:0,c:0});
  let fallI=0;
  function dropLeaf(x,y,z,vx,vy,vz){const f=fall[fallI=(fallI+1)%fall.length];Object.assign(f,{life:3+rnd()*3,x,y,z,vx,vy,vz,a:rnd()*6,s:.12+rnd()*.12,ph:rnd()*6,c:rnd()});}
  BC3.dropLeaf=dropLeaf;
  // вороны: тело и два крыла, крылья машут в шейдере
  const crowBase=new THREE.BufferGeometry();
  crowBase.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.35, -.07,0,-.1, .07,0,-.1,  0,0,.12, 0,0,-.12, -1,0,0,  0,0,.12, 0,0,-.12, 1,0,0, 0,0,-.08, -.12,0,-.45, .12,0,-.45],3));
  crowBase.setAttribute('wing',new THREE.Float32BufferAttribute([0,0,0, 0,0,1, 0,0,1, 0,0,0, 0,0,0, 0,0,0],1));
  const CW=cardPool(28,`attribute vec4 aA,aB;attribute float wing;varying vec3 vC;
void main(){vec3 lp=position;float fl=aB.y;float ws=sin(uT*14.+aB.z*9.)*fl+(1.-fl)*.15;
 if(abs(lp.x)>.5){lp.y+=ws*.55*abs(lp.x);lp.x*=.9+.1*cos(ws);}
 lp*=aA.w;float a=aB.x;vec3 r=vec3(lp.x*cos(a)+lp.z*sin(a),lp.y,-lp.x*sin(a)+lp.z*cos(a));
 vec3 p=curveW(aA.xyz)+r;vC=litC(vec3(.035,.03,.035),p.xz,0.);vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);
 #include <fog_fragment>
}`,{base:crowBase,mat:{side:THREE.DoubleSide}});
  const crows=[];for(let i=0;i<CW.n;i++)crows.push({st:0,ti:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,t:0,dl:0,ph:rnd()*6});
  BC3.crows=crows;

  // =================== ПАУТИНА И МОХ НАД ДОРОГОЙ (15: рвутся при проезде) ===================
  const gates=[];BC3.gates=gates;
  const webGeo=(()=>{const p=[],h=[];const R=2.35,S=11;
    for(let i=0;i<S;i++){const a=i/S*6.283;p.push(0,0,0,Math.cos(a)*R,Math.sin(a)*R,0);h.push(i,i);}
    for(let ring=1;ring<=7;ring++){const rr=R*ring/7.6;for(let i=0;i<S;i++){const a0=i/S*6.283,a1=(i+1)/S*6.283,sag=.93;
      p.push(Math.cos(a0)*rr,Math.sin(a0)*rr,0,Math.cos(a1)*rr*sag+Math.cos(a0)*rr*(1-sag)*0,Math.sin(a1)*rr,0);h.push(100+ring*S+i,100+ring*S+i);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('seg',new THREE.Float32BufferAttribute(h,1));return g;})();
  const webMat=shaderMat(`attribute float seg;uniform vec4 uG;varying float vA;varying float vB;
void main(){float tr=uG.w;vec3 lp=position;float hs=h11(seg);float hs2=h11(seg+17.);
 vec3 fly=vec3((hs-.5)*3.,(hs2-.2)*1.8,0.)*tr*2.2+vec3(0.,-tr*tr*3.,-uBack*tr*7.*(.5+hs));
 vec3 p=vec3(uG.x,2.55,uG.y)+lp+fly+gustAt(vec2(uG.x,uG.y),.6,seg)*.08*(1.-tr);
 vA=(1.-smoothstep(.2,1.2,tr))*uG.z;vB=beamAt(p.xz);p=curveW(p);
 vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,`varying float vA;varying float vB;uniform float uAmb,uFlash;void main(){gl_FragColor=vec4(vec3(.62,.62,.58)*(uAmb*.8+uFlash+vB*1.6+.15),vA*.75);
 #include <fog_fragment>
}`,{transparent:true,depthWrite:false});
  // мох: ленты-пряди, свисают с ветки над дорогой
  const MOSS=90;
  const mossGeo=new THREE.InstancedBufferGeometry();{const a=[];for(let i=0;i<=4;i++)a.push(-1,i/4,0,1,i/4,0);mossGeo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
    const idx=[];for(let i=0;i<4;i++){const o=i*2;idx.push(o,o+1,o+2,o+1,o+3,o+2);}mossGeo.setIndex(idx);
    const A=new Float32Array(MOSS*4),r=rng(33);for(let i=0;i<MOSS;i++)A.set([(r()*2-1)*3.6,.8+r()*1.6,r()*6.283,r()],i*4);mossGeo.setAttribute('aM',new THREE.InstancedBufferAttribute(A,4));mossGeo.instanceCount=MOSS;}
  const mossMat=shaderMat(`attribute vec4 aM;uniform vec4 uG;varying vec3 vC;varying float vA;
void main(){float s=position.y,tr=uG.w;float L=aM.y*(1.-step(.001,tr)*step(aM.w,.8)*.6);
 vec3 root=vec3(uG.x+aM.x,3.35,uG.y);vec3 g=gustAt(root.xz,s,aM.z)*.5*s*s;
 vec3 fly=vec3((aM.w-.5)*2.,-tr*tr*2.5+tr,-uBack*tr*(5.+aM.w*5.))*step(aM.w,.8);
 vec3 p=root+vec3(0.,-L*s,0.)+g+fly*s;
 vec3 V=normalize(cameraPosition-p);vec3 sd=normalize(cross(vec3(0.,1.,0.),V));p+=sd*position.x*.035*(1.-s*.6);
 vC=litC(mix(vec3(.13,.16,.07),vec3(.30,.33,.16),s)*(1.-uSnow*.2)+uSnow*vec3(.2),p.xz,0.);vA=uG.z*(1.-smoothstep(.5,1.4,tr)*step(aM.w,.8));
 p=curveW(p);vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,`varying vec3 vC;varying float vA;void main(){if(vA<.02)discard;gl_FragColor=vec4(vC,1.);
 #include <fog_fragment>
}`,{side:THREE.DoubleSide});
  const branchMat=new THREE.MeshLambertMaterial({color:0x2c2219});
  function makeGate(type){const uG={value:new THREE.Vector4(0,-60,0,0)};const grp=new THREE.Group();
    let vis;if(type==='web'){const m=webMat.clone();m.uniforms=Object.assign({},webMat.uniforms,{uG});vis=noBatch(new THREE.LineSegments(webGeo,m));}
    else{const m=mossMat.clone();m.uniforms=Object.assign({},mossMat.uniforms,{uG});vis=noBatch(new THREE.Mesh(mossGeo,m));}
    const br=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,8.6,5),branchMat);br.rotation.z=Math.PI/2+.06;br.position.y=type==='web'?4.85:3.4;br.userData.tbtNoBatch=true;grp.add(br);
    scene.add(grp,vis);grp.visible=vis.visible=false;return {type,uG,grp,vis,on:false,z:-60,tear:0,torn:false,p:0};}
  gates.push(makeGate('web'),makeGate('moss'));

  // =================== ЛИСТЬЯ НА ЛОБОВОМ (10: дворники стирают) ===================
  const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=64;{const c=leafCanvas.getContext('2d');c.fillStyle='#fff';c.beginPath();c.moveTo(32,2);c.bezierCurveTo(58,18,56,46,32,62);c.bezierCurveTo(8,46,6,18,32,2);c.fill();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;c.beginPath();c.moveTo(32,6);c.lineTo(32,60);c.stroke();}
  const leafTex=new THREE.CanvasTexture(leafCanvas);
  const WSN=16;const wsMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(.1,.1),new THREE.MeshBasicMaterial({map:leafTex,transparent:true,alphaTest:.4,depthWrite:false,fog:false}),WSN);
  wsMesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(WSN*3),3);noBatch(wsMesh);wsMesh.count=0;wsMesh.renderOrder=3;interior.add(wsMesh);
  const ws=[];BC3.ws=ws;
  const glassZ=-1.612;
  function stickLeaf(kind){if(ws.length>=WSN)return;const b=BIOMES[BC3.biome|0];const c=kind==='moss'?[.25,.3,.12]:kind==='web'?[.7,.7,.66]:b.lb.map((v,i)=>v*(.6+rnd()*.6)+(i===0?.05:0));
    ws.push({x:R(-.95,.95),y:R(1.4,2.25),a:R(0,6.28),s:kind==='web'?R(1.4,2.6):R(.7,1.4),slide:0,c,kind,wipe:-1});}
  BC3.stickLeaf=stickLeaf;
  const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3();
  function updateWindshield(dt){
    for(let i=ws.length-1;i>=0;i--){const L=ws[i];
      if(weatherWet&&rainAmount>.2){L.slide+=dt*.012*rainAmount;L.y-=dt*.012*rainAmount;}
      if(wipersOn){for(let k=0;k<wipers.length;k++){const wp=wipers[k];const r=wp.rotation.z;const dx=L.x-wp.position.x,dy=L.y-wp.position.y;
        const la=Math.atan2(-dx,dy),d=Math.hypot(dx,dy);if(d<.95&&Math.abs(la-r)<.09){L.wipe=k;}}}
      if(L.wipe>=0){const wp=wipers[L.wipe],r=wp.rotation.z,d=Math.hypot(L.x-wp.position.x,L.y-wp.position.y);
        L.x=wp.position.x-Math.sin(r)*d;L.y=wp.position.y+Math.cos(r)*d;L.s-=dt*1.6;if(L.s<=.05||L.y<1.25){ws.splice(i,1);continue;}}
      if(L.y<1.2)ws.splice(i,1);}
    wsMesh.count=ws.length;
    for(let i=0;i<ws.length;i++){const L=ws[i];_e.set(0,0,L.a);_q.setFromEuler(_e);_s.set(L.s,L.s*(L.kind==='web'?.6:1),1);_v.set(L.x,L.y,glassZ);_m.compose(_v,_q,_s);wsMesh.setMatrixAt(i,_m);wsMesh.instanceColor.setXYZ(i,L.c[0],L.c[1],L.c[2]);}
    wsMesh.instanceMatrix.needsUpdate=true;wsMesh.instanceColor.needsUpdate=true;
  }

  // =================== ЗВУК: ветер и вороны (через общий master игры — работает и на iPhone) ===================
  let windG=null,windF=null;
  function ensureWind(){if(windG||!AC||!master)return;try{const len=AC.sampleRate*2,b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){last=last*.97+(Math.random()*2-1)*.03;d[i]=last*3.2;}
    const src=AC.createBufferSource();src.buffer=b;src.loop=true;windF=AC.createBiquadFilter();windF.type='bandpass';windF.frequency.value=380;windF.Q.value=.7;
    windG=AC.createGain();windG.gain.value=0;src.connect(windF);windF.connect(windG);windG.connect(master);src.start();}catch(e){windG=null;}}
  function caw(pan){if(!AC||!master||AC.state!=='running')return;try{const t0=AC.currentTime+rnd()*.15;
    for(let k=0;k<2;k++){const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';f.type='bandpass';f.frequency.value=1150+rnd()*300;f.Q.value=3;
      const s=t0+k*.2;o.frequency.setValueAtTime(560+rnd()*80,s);o.frequency.exponentialRampToValueAtTime(330,s+.17);
      g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.05,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.19);
      let out=g;if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);out=p;}
      o.connect(f);f.connect(g);out.connect(master);o.start(s);o.stop(s+.22);}}catch(e){}}
  function rustleSnd(level){if(!AC||!master||AC.state!=='running'||rnd()>.5)return;try{const n=AC.sampleRate*.12|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
    const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='highpass';f.frequency.value=1800;g.gain.value=.03*level;s.connect(f);f.connect(g);g.connect(master);s.start();}catch(e){}}

  // =================== локация: выбор и плавная смена ===================
  const fogOrig=FOGC.clone();const tintTargets=[];
  for(const im of [crowns,oakCrowns,birchLeaves,willowDome,willowStrands,extraCanopies,willowCurtains,bushes])if(im&&im.material&&im.material.color)tintTargets.push({m:im.material,c0:im.material.color.clone()});
  BC3.biome=0;BC3.biomeForce=null;let bMix=0,bFrom=0,bTo=0;const tmpC=new THREE.Color(),tmpC2=new THREE.Color();
  const setArr=(col,a,b,k)=>col.setRGB(lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k));
  function biomeNow(){const f=BC3.biomeForce;if(f!==null&&f!==undefined){if(typeof f==='string'){const k=BIOMES.findIndex(b=>b.id===f||b.name===f);if(k>=0)return k;}else if(f>=0)return (f|0)%BIOMES.length;}const seg=ROUTE/BIOMES.length;return (Math.floor(clamp(dist,0,ROUTE-1)/seg)+(circle-1))%BIOMES.length;}
  function applyBiome(dt){const want=biomeNow();if(want!==bTo){bFrom=bMix<.5?bFrom:bTo;bFrom=BC3.biome;bTo=want;bMix=0;}
    bMix=Math.min(1,bMix+dt/2.5);const k=bMix*bMix*(3-2*bMix);const A=BIOMES[bFrom],B=BIOMES[bTo];BC3.biome=k>.5?bTo:bFrom;
    setArr(U.uGa.value,A.ga,B.ga,k);setArr(U.uGb.value,A.gb,B.gb,k);setArr(U.uLa.value,A.la,B.la,k);setArr(U.uLb.value,A.lb,B.lb,k);
    U.uDens.value=lerp(A.dens,B.dens,k);U.uEmber.value=lerp(A.id==='burnt'?1:0,B.id==='burnt'?1:0,k);U.uSnow.value=lerp(A.id==='snow'?1:0,B.id==='snow'?1:0,k);
    U.uAir.value=k>.5?B.air:A.air;
    FOGC.copy(tmpC.setHex(A.fog)).lerp(tmpC2.setHex(B.fog),k);
    for(const t of tintTargets){tmpC.copy(t.c0);if(A.tint!==null)tmpC.lerp(tmpC2.setHex(A.tint),.9);const from=tmpC.clone();tmpC.copy(t.c0);if(B.tint!==null)tmpC.lerp(tmpC2.setHex(B.tint),.9);t.m.color.copy(from).lerp(tmpC,k);}
    const rk=lerp(A.rain,B.rain,k);if(rk<.3)rain.visible=false;BC3.rainK=rk;
  }
  BC3.resetBiomeTint=()=>{FOGC.copy(fogOrig);};

  // =================== главный кадр слоя ===================
  const camW=new THREE.Vector3();let last=performance.now(),mvSmooth=0,dangerS=0,gustT=0,waveT=0,waveA=0,blastAge=9;
  const TR=[tree[0],tree[1],tree[2]],prevZ=TR.map(t=>t.z);
  let nextGate=-1,nextLake=-1,crowSpawn=0,ambLeaf=0,wsT=0,distPrev=0;
  const monsterList=()=>{const L=[];for(const m of monsters)if(m.state!=='dying'&&m.rig)L.push(m);if(typeof horned!=='undefined'&&horned&&horned.rig)L.push({x:horned.x||0,z:horned.z||0,rig:horned.rig,type:'horned',state:'chase'});return L;};
  BC3.onShot=function(){
    // 5: попадание по дереву сбивает листья; 13: вороны срываются стаей
    camera.getWorldPosition(camW);const dir=new THREE.Vector3();camera.getWorldDirection(dir);
    let best=-1,bt=70;
    for(let i=0;i<TREES;i++){const t=tree[i];if(t.z<-110||t.z>12)continue;const kind=kindOf(i);if(kind==='dead'&&BC3.biome!==2)continue;
      const cy=roadHeight(t.z)+t.h*(kind==='birch'?.74:kind==='pine'?.62:.6),cx=t.x+roadCenter(t.z),cz=t.z,rad=(kind==='oak'||kind==='willow'?3:2)*t.s;
      const ox=cx-camW.x,oy=cy-camW.y,oz=cz-camW.z;const tt=ox*dir.x+oy*dir.y+oz*dir.z;if(tt<0||tt>bt)continue;const d2=ox*ox+oy*oy+oz*oz-tt*tt;if(d2<rad*rad){bt=tt;best=i;}}
    if(best>=0){knock[best]=1;const t=tree[best];const hx=camW.x+dir.x*bt,hy=camW.y+dir.y*bt,hz=camW.z+dir.z*bt;
      const n=Math.round(6+10*U.uDens.value);for(let k=0;k<n;k++)dropLeaf(hx-roadCenter(hz)+R(-1,1),hy+R(-.5,.8),hz+R(-1,1),R(-1.2,1.2),R(.2,1.6),R(-1.2,1.2));
      BC3.scareCrows(t.x,t.z,26);}
    else BC3.scareCrows(0,0,38*(.3+rnd()*.7));
    for(const b of bushes)if(b.on){const dx=b.x,dz=b.z;if(Math.abs(dz)<40)b.rustle=Math.max(b.rustle,.6);}
  };
  BC3.scareCrows=function(x,z,r){let n=0;for(const c of crows){if(c.st!==1)continue;if(Math.hypot(c.x-x,c.z-z)<r||rnd()<.25){c.st=2;c.dl=rnd()*.45;c.t=0;const away=Math.sign(c.x||1);
      c.vx=away*R(1.5,4);c.vy=R(3,5.5);c.vz=R(-3,3)-uBackVal()*R(1,4);n++;}}
    if(n)caw(clamp(x/15,-1,1));if(n>3)setTimeout(()=>caw(clamp(-x/15,-1,1)),220);};
  const uBackVal=()=>U.uBack.value;
  function perchCrows(){let perched=0;for(const c of crows)if(c.st===1)perched++;
    if(perched>=10)return;for(let tries=0;tries<12&&perched<14;tries++){const i=(rnd()*TREES)|0,t=tree[i];const ahead=t.z*U.uBack.value;
      if(t.z<-80||t.z>-14)continue;const c=crows.find(c=>c.st===0);if(!c)return;const kind=kindOf(i);
      Object.assign(c,{st:1,ti:i,ox:R(-1.2,1.2)*t.s,oy:t.h*(kind==='pine'?.97:kind==='birch'?.92:.78)+R(0,.8),a:rnd()*6.28,t:0});perched++;}}
  BC3.tick=function(){
    const now=performance.now();let dt=Math.min(.05,(now-last)/1000);last=now;if(paused)dt=0;BC3.dt=dt;BC3.t+=dt;BC3.frame++;
    const t=BC3.t;U.uT.value=t;
    if(BC3.atlasTick)try{BC3.atlasTick();}catch(e){if(!BC3.errA){BC3.errA=String(e&&e.stack||e);console.error('BC3 atlas',e);}}
    airMat.uniforms.uPx.value=((typeof rt!=='undefined'&&rt)?rt.height:innerHeight)*.714;
    // сдвиг мира: та же величина, на которую игра сдвигает деревья
    let mv=0,found=false;for(let k=0;k<TR.length;k++){const d=prevZ[k]-TR[k].z;if(Math.abs(d)<10){mv=d;found=true;break;}}
    for(let k=0;k<TR.length;k++)prevZ[k]=TR[k].z;if(!found)mv=mvSmooth;mvSmooth=mv;BC3.mv=mv;
    U.uShift.value+=mv;if(Math.abs(U.uShift.value)>1e5)U.uShift.value%=LEN;
    U.uCurve.value=roadCurve;U.uHill.value=hillGrade;U.uBack.value=mode==='drive'?-1:1;U.uCarX.value=carX;U.uSpeed.value=Math.abs(speed);
    applyBiome(dt);
    const wetT=(weatherWet?rainAmount:0)*(BC3.rainK===undefined?1:BC3.rainK);U.uWet.value=damp(U.uWet.value,wetT,1.5,dt);
    U.uLamp.value=damp(U.uLamp.value,mode==='drive'&&headlightsOn?1:0,6,dt);
    U.uAmb.value=.28+hemi.intensity*.22;U.uFlash.value=Math.max(0,hemi.intensity-.9)/2.6;
    // 3: ветер усиливается с опасностью и затихает, когда угроза уходит
    const ML=monsterList();let dmin=99,nearest=null;
    for(const m of ML){const d=Math.hypot(m.x||0,m.z||0);if(d<dmin){dmin=d;nearest=m;}}
    let dRaw=clamp((48-dmin)/36,0,1);if(typeof clinger!=='undefined'&&clinger)dRaw=1;
    dangerS=damp(dangerS,dRaw,dRaw>dangerS?2.2:.45,dt);BC3.danger=dangerS;
    gustT-=dt;if(gustT<=0){gustT=R(2.5,7)*(1.2-dangerS*.7);U.uGust.value=Math.max(U.uGust.value,R(.3,.9)*(.4+dangerS));}
    U.uGust.value=damp(U.uGust.value,0,1.4,dt);U.uWind.value=damp(U.uWind.value,.42+dangerS*1.35+(BIOMES[BC3.biome].id==='snow'?.25:0),1.1,dt);
    const da=t*.03+Math.sin(t*.07)*.6;U.uDir.value.set(Math.cos(da),Math.sin(da));
    if(windG){windG.gain.value=damp(windG.gain.value,(.006+.03*(U.uWind.value-.4)+.025*U.uGust.value)*(paused?0:1),2,dt);windF.frequency.value=320+U.uWind.value*180;}else ensureWind();
    // монстры приминают траву (до 4 ближайших)
    ML.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
    for(let i=0;i<4;i++){const v=U.uMon.value[i],m=ML[i];if(m&&m.state!=='lurk')v.set(m.x||0,m.z||0,1.6*(m.s||1)+(m.type==='giant'||m.type==='horned'?1.5:0),1);else v.set(0,-999,1,0);}
    // 1: волна травы к машине раньше монстра
    const chaser=ML.find(m=>m.state!=='lurk'&&Math.hypot(m.x,m.z)>9&&Math.hypot(m.x,m.z)<70);
    waveA=damp(waveA,chaser?.75+.5*dangerS:0,2,dt);if(chaser){U.uWave.value.x=chaser.x;U.uWave.value.y=chaser.z;}
    waveT+=dt*(.55+dangerS*.4);U.uWave.value.z=(waveT%1.15);U.uWave.value.w=waveA;
    blastAge+=dt;U.uBlast.value.z=blastAge;U.uBlast.value.w=blastAge<2?1:0;
    // ближние деревья -> текстура слотов (2 строки: x z h s | вид, удар, видно)
    if(BC3.frame%4===1)pickSlots();
    for(let i=0;i<TREES;i++)knock[i]=Math.max(0,knock[i]-dt*1.6);
    for(let k=0;k<NS;k++){const ti=slotTree[k],o=k*4,o2=(TW+k)*4;if(ti<0){tData[o2+2]=0;continue;}const tr=tree[ti];
      tData[o]=tr.x;tData[o+1]=tr.z;tData[o+2]=tr.h;tData[o+3]=tr.s;tData[o2]=KIND[kindOf(ti)];tData[o2+1]=knock[ti];tData[o2+2]=1;}
    // 2: кусты шуршат перед прыжком паука (и прячут его)
    for(const b of bushes){if(b.owner&&(b.owner.state!=='lurk'||!monsters.includes(b.owner))){b.owner=null;b.rustle=1.2;}
      if(!b.owner){b.p=Math.max(0,b.p-dt*.35);b.z-=mv;}if(b.p<=0)b.on=false;}
    for(const m of monsters){if(m.type!=='spider'||m.state!=='lurk')continue;if(bushes.some(b=>b.owner===m))continue;
      const nearLake=lake.on&&Math.abs(m.z-lake.z)<12;if(nearLake){m.x=lake.x+Math.sign(lake.x)*-.5;continue;}
      const b=bushes.find(b=>!b.on);if(b)Object.assign(b,{on:true,owner:m,x:m.x-Math.sign(m.x)*.3,z:m.z,p:0,rustle:0});}
    for(let k=0;k<NB;k++){const b=bushes[k],i=NS+k,o=i*4,o2=(TW+i)*4;
      if(b.owner){b.x=b.owner.x-Math.sign(b.owner.x)*.3;b.z=b.owner.z;b.p=Math.min(1,b.p+dt*1.5);const lr=b.owner.lurk;const nervous=lr!==undefined?clamp(1-lr/1.6,0,1):.5;
        b.rustle=Math.max(b.rustle*.9,nervous*(.5+.5*Math.sin(t*(9+nervous*14))));if(nervous>.4&&rnd()<dt*4)rustleSnd(nervous);if(nervous>.6&&rnd()<dt*5)dropLeaf(b.x+R(-.8,.8),R(.6,1.4),b.z+R(-.8,.8),R(-.4,.4),R(.2,.8),R(-.4,.4));}
      b.rustle=Math.max(0,b.rustle-dt*.8);
      tData[o]=b.x;tData[o+1]=b.z;tData[o+2]=1.4;tData[o+3]=1.15*b.p+.001;tData[o2]=5;tData[o2+1]=b.rustle;tData[o2+2]=b.on?1:0;}
    tTex.needsUpdate=true;
    // озеро с камышом
    if(nextLake<0)nextLake=dist+R(150,320);
    if(!lake.on&&(dist>nextLake||BC3.wantLake)&&BIOMES[BC3.biome].id!=='burnt'){BC3.wantLake=false;lake.on=true;lake.x=(rnd()<.5?-1:1)*R(9.5,13);lake.z=mode==='drive'?-74:7;lake.p=0;nextLake=dist+R(350,650);}
    if(lake.on){lake.z-=mv;lake.p=Math.min(1,lake.p+dt*.8);if(lake.z>14||lake.z<-80)lake.on=false;}
    uLake.value.set(lake.x,lake.z,lake.r,lake.on?lake.p:0);reeds.visible=water.visible=lake.on;
    // паутина и мох над дорогой
    if(nextGate<0)nextGate=dist+R(90,200);
    if((dist>nextGate||BC3.wantGate)&&started&&!over){BC3.wantGate=false;const g=gates.find(g=>!g.on)||gates[0];const forced=BC3.gateType;
      const type=forced||((BIOMES[BC3.biome].id==='dead'||rnd()<.5)?'web':'moss');BC3.gateType=null;let G=gates.find(x=>x.type===type&&!x.on)||g;
      Object.assign(G,{on:true,z:mode==='drive'?-72:6,tear:0,torn:false,p:0});nextGate=dist+R(160,330);}
    for(const g of gates){if(!g.on){g.vis.visible=g.grp.visible=false;continue;}
      const z0=g.z;g.z-=mv;g.p=Math.min(1,g.p+dt*1.5);
      if(!g.torn&&Math.sign(z0)!==Math.sign(g.z)&&Math.abs(z0)<6){g.torn=true;effect&&effect('wood');shake=Math.max(shake,.18);
        if(mode==='drive')for(let k=0;k<(g.type==='web'?3:5);k++)stickLeaf(g.type);rustleSnd(1);}
      if(g.torn)g.tear=Math.min(2,g.tear+dt*1.1);
      g.uG.value.set(roadCenter(0)*0,g.z,g.p,g.tear);
      g.grp.position.set(roadCenter(g.z),roadHeight(g.z),g.z);g.vis.visible=g.grp.visible=true;
      if(g.z>14||g.z<-82)g.on=false;}
    // падающие листья (сбитые, у кустов, осенние у дороги)
    ambLeaf-=dt;const bid=BIOMES[BC3.biome].id;
    if(ambLeaf<=0){ambLeaf=bid==='autumn'?.12:bid==='rain'?.6:bid==='dead'?.9:99;if(bid!=='snow'&&bid!=='burnt'){const z=R(-50,-6);dropLeaf((rnd()<.5?-1:1)*R(3,9),R(4,8),z,R(-.5,.5),0,R(-.5,.5));}}
    let n=0;const Aa=FL.A,Bb=FL.B;
    for(const f of fall){if(f.life<=0)continue;f.life-=dt;f.z-=mv;const g=U.uWind.value;
      f.vx=damp(f.vx,U.uDir.value.x*g*1.2+Math.sin(t*2+f.ph)*.7,1.5,dt);f.vz=damp(f.vz,U.uDir.value.y*g*1.2+Math.cos(t*1.7+f.ph)*.5,1.5,dt);f.vy=damp(f.vy,-.75,1.2,dt);
      f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;if(f.y<.03){f.y=.03;f.vx=f.vz=0;}
      if(n<FL.n){Aa.set([f.x,f.y,f.z,f.s*Math.min(1,f.life)],n*4);Bb.set([f.a+t*(1.5+f.ph*.3),t*3+f.ph,f.c,0],n*4);n++;}}
    FL.m.geometry.instanceCount=n;FL.aA.needsUpdate=FL.aB.needsUpdate=true;FL.m.visible=n>0;
    // вороны
    crowSpawn-=dt;if(crowSpawn<=0){crowSpawn=2.5;perchCrows();}
    let cn=0;
    for(const c of crows){if(c.st===0)continue;
      if(c.st===1){const tr=tree[c.ti];if(tr.z<-110||tr.z>12){c.st=0;continue;}c.x=tr.x+c.ox;c.z=tr.z;c.y=roadHeight(tr.z)+c.oy;c.a+=Math.sin(t*.7+c.ph)*.004;}
      else{c.dl-=dt;if(c.dl>0){c.z=tree[c.ti].z;}else{c.t+=dt;c.vy=damp(c.vy,1.2,1,dt);c.vx+=Math.sin(t*1.3+c.ph)*dt*2;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt-mv;c.a=damp(c.a,Math.atan2(c.vx,c.vz),4,dt);if(c.t>7||c.y>40)c.st=0;}}
      CW.A.set([c.x,c.y,c.z,c.st===1?.55:.75],cn*4);CW.B.set([c.a,c.st===1?0:(c.dl>0?.3:1),c.ph,0],cn*4);cn++;}
    CW.m.geometry.instanceCount=cn;CW.aA.needsUpdate=CW.aB.needsUpdate=true;CW.m.visible=cn>0;
    // 10: листья липнут к лобовому
    wsT-=dt;const leafy=bid==='autumn'?1:bid==='rain'?.35:bid==='dead'?.15:0;
    if(mode==='drive'&&Math.abs(speed)>6&&leafy>0&&wsT<=0){wsT=R(2.5,6)/leafy;stickLeaf('leaf');}
    updateWindshield(dt);
    // качество: если кадр тяжёлый — меньше травы (сначала дальней)
    const fps=dt>0?1/dt:60;BC3.quality=damp(BC3.quality,fps<28?.55:fps>45?1:BC3.quality,.5,dt);
    grassGeo.instanceCount=Math.round(GN*(.55+.45*BC3.quality));
    if(BC3.after)BC3.after(dt);
  };
  // выстрел (обёртка поверх последней версии)
  const shootPrev=shoot;shoot=function(){const before=ammo;const r=shootPrev.apply(this,arguments);if(ammo!==before){try{BC3.onShot();}catch(e){}}return r;};
  // вспышка молнии: порыв ветра
  const strikePrev=strikeLightning;strikeLightning=function(){U.uGust.value=Math.max(U.uGust.value,1.1);blastAge=0;U.uBlast.value.x=R(-20,20);U.uBlast.value.y=R(-50,-20);return strikePrev.apply(this,arguments);};
  // кадр слоя: один раз перед основной отрисовкой сцены
  const renderPrevBC3=renderer.render;
  renderer.render=function(s,c){if(s===scene&&c===camera&&BC3.lastF!==BC3.raf){BC3.lastF=BC3.raf;try{BC3.tick();}catch(e){if(!BC3.err){BC3.err=String(e&&e.stack||e);console.error('BC3',e);}}}return renderPrevBC3.call(this,s,c);};
  BC3.raf=0;(function rafc(){BC3.raf++;requestAnimationFrame(rafc);})();
  BC3.info=()=>({grass:grassGeo.instanceCount,leaves:leafGeo.instanceCount,air:AN,biome:BIOMES[BC3.biome].name,danger:+BC3.danger.toFixed(2),wind:+U.uWind.value.toFixed(2),
    atlas:BC3.stats,crows:crows.filter(c=>c.st).length,lake:lake.on,gates:gates.filter(g=>g.on).map(g=>g.type+':'+g.z.toFixed(0)),ws:ws.length,err:BC3.err||null,fur:BC3.furInfo?BC3.furInfo():null});
})();
