// Слой C. МЕХ, МОХ, ТЕНТ И ПРОВОДА (hybrid-foliage-engine: surface strands).
// Каждый монстр — одна отрисовка: волоски сидят на его деталях (до 12 «костей»), всё движение считает видеокарта.
// 6: от попадания по меху бежит волна, под дождём мех мокнет и слипается; 7: мох и лианы на рогах качаются;
// 8: скорость прижимает мех вцепившегося монстра; 9: рваный тент и провода треплет ветер.
(function(){
  'use strict';
  const COARSE=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|Android/i.test(navigator.userAgent);
  const U=BC3.U;const rng=s=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  const MAXB=12;
  // общий шейдер прядей: P(s)=R+L*(N*s+(вниз*droop+ветер+поток)*stiff*s²)+волна; лента повёрнута к камере, не тоньше пикселя
  const STRAND_VS=`
uniform mat4 uB[${MAXB}];uniform float uBv[${MAXB}];uniform vec4 uHit;uniform vec3 uFlow;uniform float uPxW,uKind;
attribute vec4 aRoot;attribute vec4 aDir;attribute vec4 aS;attribute vec3 aC;varying vec3 vC;
void main(){
 int bi=int(aRoot.w+.5);mat4 B=uB[0];float bv=uBv[0];
 for(int i=1;i<${MAXB};i++){if(i==bi){B=uB[i];bv=uBv[i];}}
 vec3 R=(B*vec4(aRoot.xyz,1.)).xyz;vec3 N=normalize(mat3(B)*aDir.xyz);
 float s=position.y;float fur=step(uKind,.5);float wet=uWet*fur;
 float L=aDir.w*(1.-.3*wet)*bv;float stiff=aS.y;float droop=aS.z+wet*.9;
 vec3 g=gustAt(R.xz,s,aS.w)*(.5+.5*uKind);
 vec3 bend=vec3(0.,-droop,0.)+(g*.7+uFlow)*stiff;
 // волна от попадания бежит по шкуре
 float hw=uHit.x*sin(dot(aRoot.xyz,vec3(1.3,3.,2.))*5.-uT*34.)*(.35+.65*s);
 // флаттер: ткань и провода хлопают на ветру
 float fl=uKind>.5?sin(uT*(9.+aS.w)-s*7.+aS.w*3.)*(.25+uWind*.25+length(uFlow)*.35)*s:0.;
 vec3 side0=normalize(cross(N,vec3(0.,1.,.001)));
 vec3 P=R+L*(N*s+bend*s*s)+N*hw*L+side0*fl*L*.4;
 vec3 T=normalize(N+2.*bend*s+.0001);vec3 V=normalize(cameraPosition-P);vec3 sd=normalize(cross(T,V)+.0001);
 float dist=length(cameraPosition-P);float w=max(aS.x*(1.-.6*wet),uPxW*dist*1.3)*(uKind>1.5?1.:(1.-s*(uKind>.5?.15:.9)));
 P+=sd*position.x*w;
 vec3 c=aC*(.55+.6*s)*(1.-.45*wet);
 vC=c*(uAmb+uFlash*1.6+beamAt(vec2(P.x,P.z))*1.6)+uHit.x*vec3(.25,.05,.02)*s;
 vC*=bv;
 vec4 mvPosition=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
  const STRAND_FS=`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);
 #include <fog_fragment>
}`;
  // база пряди: мех — один треугольник (PS1), ткань и провода — полоска из 6 звеньев
  const triBase=new THREE.BufferGeometry();triBase.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,0,1,0],3));
  const stripBase=(n)=>{const p=[],ix=[];for(let i=0;i<=n;i++)p.push(-1,i/n,0,1,i/n,0);for(let i=0;i<n;i++){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g;};
  const strip6=stripBase(6);
  function strandMesh(base,list,kind){
    const n=list.length,g=new THREE.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);
    const A=new Float32Array(n*4),D=new Float32Array(n*4),S=new Float32Array(n*4),C=new Float32Array(n*3);
    list.forEach((q,i)=>{A.set(q.r,i*4);D.set(q.d,i*4);S.set(q.s,i*4);C.set(q.c,i*3);});
    g.setAttribute('aRoot',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('aDir',new THREE.InstancedBufferAttribute(D,4));
    g.setAttribute('aS',new THREE.InstancedBufferAttribute(S,4));g.setAttribute('aC',new THREE.InstancedBufferAttribute(C,3));g.instanceCount=n;
    const m=BC3.shaderMat(STRAND_VS,STRAND_FS,{side:THREE.DoubleSide});
    Object.assign(m.uniforms,{uB:{value:Array.from({length:MAXB},()=>new THREE.Matrix4())},uBv:{value:new Array(MAXB).fill(0)},
      uHit:{value:new THREE.Vector4()},uFlow:{value:new THREE.Vector3()},uPxW:{value:.002},uKind:{value:kind}});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.userData.tbtNoBatch=true;mesh.userData.bc3=true;scene.add(mesh);return mesh;
  }
  // точки на поверхности детали — по площади треугольников (CDF), seeded
  const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_n=new THREE.Vector3(),_e1=new THREE.Vector3(),_e2=new THREE.Vector3();
  function triList(geo){const pos=geo.attributes.position,idx=geo.index;const T=[];let tot=0;const cnt=idx?idx.count:pos.count;
    for(let i=0;i<cnt;i+=3){const ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;
      _a.fromBufferAttribute(pos,ia);_b.fromBufferAttribute(pos,ib);_c.fromBufferAttribute(pos,ic);
      const ar=_e1.subVectors(_b,_a).cross(_e2.subVectors(_c,_a)).length()*.5;tot+=ar;T.push([ia,ib,ic,tot]);}return {T,tot,pos};}
  function samplePart(geo,scale,n,r,cb){const L=triList(geo);if(!L.tot)return;
    for(let k=0;k<n;k++){const x=r()*L.tot;let lo=0,hi=L.T.length-1;while(lo<hi){const m=(lo+hi)>>1;if(L.T[m][3]<x)lo=m+1;else hi=m;}
      const t=L.T[lo];_a.fromBufferAttribute(L.pos,t[0]);_b.fromBufferAttribute(L.pos,t[1]);_c.fromBufferAttribute(L.pos,t[2]);
      let u=r(),v=r();if(u+v>1){u=1-u;v=1-v;}const p=_a.clone().multiplyScalar(1-u-v).add(_b.clone().multiplyScalar(u)).add(_c.clone().multiplyScalar(v));
      _n.subVectors(_b,_a).cross(_e2.subVectors(_c,_a)).normalize();cb(p,_n.clone());}}
  const areaOf=(o)=>{o.updateMatrixWorld(true);const s=new THREE.Vector3();o.getWorldScale(s);return triList(o.geometry).tot*Math.abs(s.x*s.y+s.y*s.z+s.x*s.z)/3;};
  const boneMat=typeof bone3!=='undefined'?bone3:null;
  // ---------- мех на монстре ----------
  const PROF={spider:{n:520,L:.13,c:[.16,.13,.1]},crawler:{n:420,L:.09,c:[.22,.17,.14]},runner:{n:520,L:.11,c:[.2,.16,.13]},giant:{n:820,L:.16,c:[.18,.14,.11]},
    horned:{n:760,L:.14,c:[.2,.15,.1]},clinger:{n:560,L:.12,c:[.17,.13,.1]},def:{n:520,L:.11,c:[.19,.15,.12]}};
  function buildFur(rec){
    const root=rec.root;const parts=[];root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry&&o.geometry.attributes.position&&!o.material.isMeshBasicMaterial&&!o.userData.bc3)parts.push(o);});
    if(!parts.length)return null;
    const horns=parts.filter(o=>(boneMat&&o.material===boneMat)||(o.geometry.type==='ConeGeometry'&&rec.type==='horned'));
    const skin=parts.filter(o=>!horns.includes(o)).map(o=>({o,a:areaOf(o)})).sort((a,b)=>b.a-a.a).slice(0,MAXB-(horns.length?Math.min(4,horns.length):0));
    const hornP=horns.map(o=>({o,a:areaOf(o)})).sort((a,b)=>b.a-a.a).slice(0,MAXB-skin.length);
    const bones=skin.concat(hornP);const prof=PROF[rec.type]||PROF.def;const N=Math.round(prof.n*(COARSE?.75:1));
    const tot=skin.reduce((s,x)=>s+x.a,0)||1;const r=rng(1234+rec.seed);const list=[];
    const tint=(c,k)=>[c[0]*(.7+k*.6),c[1]*(.7+k*.6),c[2]*(.7+k*.6)];
    skin.forEach((b,bi)=>{const n=Math.max(8,Math.round(N*b.a/tot));const sc=new THREE.Vector3();b.o.getWorldScale(sc);const s=(sc.x+sc.y+sc.z)/3||1;
      samplePart(b.o.geometry,1,n,r,(p,nr)=>list.push({r:[p.x,p.y,p.z,bi],d:[nr.x,nr.y,nr.z,prof.L*(.6+r()*.8)/Math.max(.2,s)*s],s:[.012+r()*.01,.22,.25,r()*6.28],c:tint(prof.c,r())}));});
    // 7: мох и лианы свисают с рогов
    hornP.forEach((b,k)=>{const bi=skin.length+k;samplePart(b.o.geometry,1,COARSE?26:36,r,(p,nr)=>{const vine=r()<.3;
      list.push({r:[p.x,p.y,p.z,bi],d:[nr.x*.25,-1,nr.z*.25,vine?.55+r()*.5:.18+r()*.25],s:[vine?.012:.03,.55,vine?1.1:.8,r()*6.28],c:vine?[.12,.16,.06]:[.18+r()*.1,.24+r()*.1,.08]});});});
    const mesh=strandMesh(triBase,list,0);
    return {mesh,bones:bones.map(b=>b.o),root};
  }
  const fur=new Map();BC3.fur=fur;
  const camFwd=new THREE.Vector3();
  function rigsNow(){const L=[];for(const m of monsters)if(m.rig&&m.rig.root)L.push({root:m.rig.root,type:m.type,m,flash:m.flash||0,dying:m.state==='dying',x:m.x||0,z:m.z||0});
    if(typeof horned!=='undefined'&&horned&&horned.rig)L.push({root:horned.rig.root,type:'horned',m:horned,flash:horned.flash||0,x:0,z:horned.z||0});
    if(typeof clinger!=='undefined'&&clinger&&clinger.rig&&clinger.rig.root)L.push({root:clinger.rig.root,type:'clinger',m:clinger,flash:clinger.flash||0,x:0,z:0,cling:true});
    return L;}
  const inScene=o=>{let x=o;while(x.parent)x=x.parent;return x===scene;};
  const worldVis=o=>{for(let x=o;x;x=x.parent)if(!x.visible)return false;return true;};
  let seed=1;
  BC3.furTick=function(dt){
    const L=rigsNow().filter(r=>inScene(r.root)&&worldVis(r.root));
    L.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
    const max=mode==='drive'?2:4;const keep=new Set(L.slice(0,max).map(r=>r.root));
    for(const [root,F] of fur)if(!keep.has(root)){scene.remove(F.mesh);F.mesh.geometry.dispose();F.mesh.material.dispose();fur.delete(root);}
    const H=(typeof rt!=='undefined'&&rt?rt.height:innerHeight);const pxw=1.4/Math.max(200,H);
    const flowBase=-U.uBack.value*clamp(Math.abs(speed)/30,0,1.4);
    for(const r of L){if(!keep.has(r.root))continue;let F=fur.get(r.root);
      if(!F){F=buildFur({root:r.root,type:r.type,seed:seed++});if(!F)continue;fur.set(r.root,F);}
      F.hit=Math.max((F.hit||0)-dt*1.8,r.flash);
      if(r.flash>.9&&!F.lastFlash){F.hit=1;}F.lastFlash=r.flash>.9;
      r.root.updateMatrixWorld(true);
      const u=F.mesh.material.uniforms;F.bones.forEach((b,i)=>{u.uB.value[i].copy(b.matrixWorld);u.uBv.value[i]=worldVis(b)&&b.parent?1:0;});
      // 8: скорость прижимает мех вцепившегося; бегущие тоже против потока
      u.uFlow.value.set(0,r.cling?-.15:0,flowBase*(r.cling?1.4:.45));u.uHit.value.set(F.hit*.9,0,0,0);u.uPxW.value=pxw;
      F.mesh.visible=!r.dying||F.hit>.05;}
  };
  BC3.furInfo=()=>({monsters:fur.size,strands:[...fur.values()].reduce((s,F)=>s+F.mesh.geometry.instanceCount,0)});

  // ---------- 9: рваный тент на бортах кузова и провода; тряпки на стойках кабины ----------
  const T=[];const r=rng(77);
  for(const sd of [-1,1])for(let i=0;i<9;i++){if(r()<.25)continue;const z=-2.05+i*.42+r()*.15;const w=.07+r()*.09;
    T.push({r:[sd*1.2,1.38,z,0],d:[sd*.55,-.2,0,.35+r()*.45],s:[w,1.,.55,r()*6.28],c:[.32+r()*.08,.3+r()*.06,.2]});}
  // провода свисают с фонаря на кузове
  for(let i=0;i<4;i++)T.push({r:[.95+(r()-.5)*.1,1.85,-2.1+(r()-.5)*.1,0],d:[(r()-.5)*.6,-.6,(r()-.5)*.3,.7+r()*.5],s:[.012,.9,.9,r()*6.28],c:i%2?[.05,.05,.05]:[.35,.1,.07]});
  // тряпки на стойках лобового (их видно водителю в углах стекла)
  for(const sd of [-1,1])for(let i=0;i<2;i++)T.push({r:[sd*(1.12+i*.03),2.28-i*.1,-1.72,1],d:[sd*.4,-.3,.3,.42+r()*.25],s:[.06+r()*.04,1.2,.4,r()*6.28],c:[.3,.28,.19]});
  const truckStr=strandMesh(strip6,T,1);truckStr.name='bc3-tarp';
  BC3.tarpTick=function(){const u=truckStr.material.uniforms;rig.updateMatrixWorld(true);u.uB.value[0].copy(rig.matrixWorld);u.uBv.value[0]=worldVis(rig)?1:0;
    interior.updateMatrixWorld(true);u.uB.value[1].copy(interior.matrixWorld);u.uBv.value[1]=worldVis(interior)?1:0;
    u.uFlow.value.set(0,.1,-U.uBack.value*clamp(Math.abs(speed)/18,0,1.6));u.uPxW.value=1.4/Math.max(200,(typeof rt!=='undefined'&&rt?rt.height:innerHeight));};
  const prevAfter=BC3.after;BC3.after=function(dt){if(prevAfter)prevAfter(dt);try{BC3.furTick(dt);BC3.tarpTick();}catch(e){if(!BC3.errC){BC3.errC=String(e&&e.stack||e);console.error('BC3 fur',e);}}};
})();
