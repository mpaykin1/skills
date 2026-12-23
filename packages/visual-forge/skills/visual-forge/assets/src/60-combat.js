// ОРУЖИЕ, ВЫСТРЕЛЫ, СТЕКЛО. Формы и полёт — из сцен Lightning и Tentacles, направление и длина любые.
(()=>{'use strict';const VF=globalThis.VF,C=VF.combat={};
const clamp=VF.clamp,mix=VF.mix,rng=VF.rng,add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const shots={
  electric:{core:[.30,.83,1],halo:[.015,.28,1]},
  pulse:{core:[.28,1,.72],halo:[.018,.55,.28]},
  beam:{core:[.95,.29,.51],halo:[.8,.025,.16]},
  scatter:{core:[1,.72,.25],halo:[.8,.20,.025]},
  tracer:{core:[1,.84,.55],halo:[.65,.30,.09]},
  frost:{core:[.62,.92,1],halo:[.05,.30,.72]}
 };
 // A muzzle-relative fictional effect, depth-tested by the original render pass.
 // Return polyline ribbons in world space, not overlay sprites.
 function shotPaths(kind,muzzle,t,age,fire,seed){
  if(fire<.025||age<0)return [];
  const r=rng((seed^Math.floor(t*22)*2654435761)>>>0),o=[],p=(x,y,z)=>add(muzzle,[x,y,z]);
  const line=(points,width,power)=>o.push({points,width,power:power*fire});
  const head=(a,b,w,power)=>line([a,b],w,power);
  if(kind==='electric'){const ps=[muzzle];for(let i=1;i<=17;i++){let f=i/17;ps.push(p(f*3.4,(r()-.5)*.34*f,(r()-.5)*.44*f-.22*f))}
   line(ps,.14,1);for(let j=0;j<6;j++){let b=ps[2+j*2];line([b,add(b,[.21,(r()-.5)*.5,(r()-.5)*.4]),add(b,[.55,(r()-.5)*.8,(r()-.5)*.65])],.052,.45)}
  }else if(kind==='beam'){line([muzzle,p(4.5,0,0)],.09,1.15);line([muzzle,p(4.5,0,0)],.24,.16)}
  else if(kind==='pulse'){const x=Math.min(4.6,age*6.3+.12);if(x>0.05){head(p(Math.max(0,x-.65),0,0),p(x,0,0),.15,1.3);const ring=[];for(let i=0;i<=20;i++){let a=i*Math.PI/10;ring.push(p(x,.12*Math.cos(a),.12*Math.sin(a)))}line(ring,.055,.85)}}
  else if(kind==='scatter'){const q=clamp(age*5.1,0,4.8);for(let i=0;i<9;i++){const a=(i/8-.5)*.34,b=Math.sin(i*2.4)*.13;head(p(Math.max(0,q-.42),a*Math.max(0,q-.42),b*Math.max(0,q-.42)),p(q,a*q,b*q),.055,.7)}}
  else if(kind==='tracer'){for(let i=0;i<3;i++){let q=age*8-i*.75;if(q>=0&&q<5.5)head(p(Math.max(0,q-.50),.014*i,.026*i),p(q,.014*i,.026*i),.042,.9)}}
  else if(kind==='frost'){for(let j=0;j<7;j++){let ps=[muzzle];for(let i=1;i<=9;i++){let f=i/9,rad=f*.13;ps.push(p(f*Math.min(4.3,.45+age*5.6),Math.cos(j+f*5+t*6)*rad,Math.sin(j+f*5+t*6)*rad))}line(ps,.065,.32)}}
  else throw Error('Unknown shot '+kind);
  // brief muzzle bloom in original HDR buffer
  line([muzzle,p(.15,0,0)],.21,.85);return o;
 }
 function ribbons(paths,eye){const out=[];for(const {points,width,power} of paths){if(points.length<2)continue;
  const side=points.map((p,i)=>{const d=norm(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));let v=cross(d,sub(eye,p));if(Math.hypot(...v)<1e-5)v=cross(d,[0,1,0]);if(Math.hypot(...v)<1e-5)v=[0,0,1];return norm(v)});
  const q=(i,k)=>[...add(points[i],mul(side[i],width*k)),k,power*(1-.38*i/(points.length-1))];
  for(let i=0;i<points.length-1;i++){const a=q(i,-1),b=q(i,1),c=q(i+1,1),d=q(i+1,-1);out.push(...a,...b,...c,...a,...c,...d)}
 }return new Float32Array(out)}

const glass={
  'jagged':{count:24,kick:1.4,spread:.7,size:.045,life:2.6,delay:0},
  'tempered':{count:63,kick:1.0,spread:1.25,size:.018,life:2.5,delay:0},
  'laminated':{count:15,kick:.58,spread:.45,size:.070,life:3.2,delay:.20},
  'frost-crack':{count:42,kick:.78,spread:.9,size:.028,life:2.9,delay:.13},
  'inward':{count:27,kick:-.65,spread:.70,size:.033,life:2.3,delay:.05}
 };
 // Triangular glass flakes with metre-space gravity, irregular rotation and persistent settle.
 // The scene's native pane shader controls the attached jagged edge / opening.
 function fracture(kind,center,age,seed){
  const cfg=glass[kind];if(!cfg)throw Error('Unknown glass '+kind);if(age<0)return new Float32Array(0);
  const r=rng(seed^0xBEE8),out=[];
  for(let i=0;i<cfg.count;i++){let theta=r()*Math.PI*2,delay=r()*cfg.delay,dt=age-delay;if(dt<0){r();r();r();r();r();r();continue}
   let size=cfg.size*(.55+.75*r()),speed=cfg.kick*(.65+.7*r()),vy=.65+1.2*r(),vz=Math.sin(theta)*cfg.spread*(.4+.8*r()),spin=(r()-.5)*10,phase=r()*6.28;
   const hit=(vy+Math.sqrt(vy*vy+19.62*Math.max(0,center[1]-.012)))/9.81,tt=Math.min(dt,hit),fall=Math.max(.012,center[1]+vy*tt-4.905*tt*tt),inward=cfg.kick<0;
   // Inward fragments remain in cabin rather than falling through the car floor.
   const y=inward?Math.max(.82,fall):fall,px=center[0]+speed*tt,pz=center[2]+vz*tt*.55;
   const a=phase+spin*tt,axis=norm([.4+Math.cos(theta),.5,.65+Math.sin(theta)]),u=norm(cross(axis,[0,1,0])),v=cross(axis,u),cen=[px,y+size*.22,pz];
   const alpha=clamp(1-dt/cfg.life,.12,1)*(.45+.45*Math.abs(Math.cos(a)));
   for(let j=0;j<3;j++){const k=a+j*2.094;let pt=add(cen,add(mul(u,Math.cos(k)*size),mul(v,Math.sin(k)*size*(j===1?.58:1))));pt[1]=Math.max(inward?.80:.008,pt[1]);out.push(...pt,alpha)}
  }return new Float32Array(out);
 }

C.weaponKinds=['original','lance','coil','prism','scatter','pulse'];C.shotKinds=Object.keys(shots);C.glassKinds=Object.keys(glass);
// Ствол смотрит в +X, срез ствола в нуле. original — авторская модель из 84 слоёв (sprite stacking).
C.weapon=async(T,light,o={})=>{const kind=o.kind||'original';if(!C.weaponKinds.includes(kind))throw Error('Оружие: '+C.weaponKinds.join(', '));const root=new T.Group(),S={k:0,kV:0,f:0};root.name='Оружие '+kind;let mat;const color=o.color||shots[o.shot||{lance:'beam',coil:'electric',prism:'frost',scatter:'scatter',pulse:'pulse'}[kind]||'electric'].core;
 if(kind==='original'){const url=VF.files['weapon-stack.webp']?'data:image/webp;base64,'+VF.files['weapon-stack.webp']:VF.base+'weapon-stack.webp',tex=await new T.TextureLoader().loadAsync(url);tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.NearestFilter;tex.colorSpace=T.NoColorSpace;const P=[],U=[];for(let i=0;i<84;i++){const y=.67*i/83-.475,u=((i%7)*258+1.5)/1806,v=(Math.floor(i/7)*122+1.5)/1464,X=u+255/1806,Y=v+119/1464,q=[[-2.47,y,-.57,u,v],[.08,y,-.57,X,v],[.08,y,.62,X,Y],[-2.47,y,.62,u,Y]];for(const j of [0,1,2,0,2,3]){P.push(...q[j].slice(0,3));U.push(q[j][3],q[j][4]);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...light.shared,atlas:{value:tex},fire:{value:0},tint:{value:new T.Vector3(.018,.70,2.8)}},vertexShader:'varying vec2 vU;varying vec3 vW,vL;void main(){vU=uv;vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:VF.light.glsl+'uniform sampler2D atlas;uniform float fire;uniform vec3 tint;varying vec2 vU;varying vec3 vW,vL;void main(){vec4 s=texture2D(atlas,vU);if(s.a<.5)discard;vec3 c=pow(max(s.rgb,0.),vec3(1.65));float g=smoothstep(.21,.55,s.b)*smoothstep(.12,.38,s.g)*(1.-smoothstep(.15,.45,s.r)),d=length(vL);c=c*(.40+.5*vfLights(vW,vec3(0.,1.,0.))+fire*.65/(1.+d*d))+vec3(.012,.09,.26)*fire/(1.+d*d)*max(.15,s.b)+tint*g*(.40+fire*1.25);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});const m=new T.Mesh(g,mat);root.add(m);root.userData.tex=tex;}
 else{const mesh=VF.kit.build(T,light,(k,M)=>{const B=M.steelOxide,R=M.castRim,G=M.glow,ring=(x,r,w,m)=>k.lathe([[r*.82,-w],[r,-w*.7],[r*1.03,0],[r,w*.7],[r*.82,w],[r*.82,-w]],m,[x,0,0],28,'x');
   const grip=()=>{k.organicLine([[-1.02,-.08,0],[-1.07,-.21,0],[-1.13,-.33,0]],[.050,.046,.052],M.trim,12);k.organicLine([[-.92,-.09,0],[-.90,-.18,0],[-.98,-.20,0]],[.010,.010,.010],R,8);k.rivets([-1.24,.05,.107],[-.6,.05,.107],7,.011,M.bolt);k.rivets([-1.24,.05,-.107],[-.6,.05,-.107],7,.011,M.bolt);k.cable([-1.2,.09,.05],[-.45,.10,.05],.05,.012,M.rubber);};
   if(kind==='lance'){k.tube([-1.34,0,0],[-.1,0,0],.09,.045,B,20);k.box(-1.18,-.13,-.105,-.56,.13,.105,B,.02);for(let j=0;j<3;j++){ring(-.72+j*.22,.112,.03,R);k.ell([-.72+j*.22,0,0],[.040,.094,.094],G,16,8);}for(const s of [-1,0,1])k.organicLine([[-.24,.05*Math.cos(s*2.1),.05*Math.sin(s*2.1)],[-.10,.075*Math.cos(s*2.1),.075*Math.sin(s*2.1)],[0,.02*Math.cos(s*2.1),.02*Math.sin(s*2.1)]],[.012,.010,.002],R,8);}
   if(kind==='coil'){k.ell([-.68,0,0],[.55,.17,.14],B,28,14);k.tube([-1.12,0,0],[-.06,0,0],.07,.05,R,18);for(let j=0;j<5;j++){ring(-.91+j*.165,.19,.018,M.brass);ring(-.91+j*.165+.045,.165,.010,G);}}
   if(kind==='prism'){k.ell([-.73,0,0],[.36,.20,.16],B,5,6);k.tube([-.50,0,0],[-.04,0,0],.15,.06,G,5);for(let j=0;j<5;j++){const a=j*Math.PI*.4+.2;k.organicLine([[-.62,.17*Math.cos(a),.17*Math.sin(a)],[-.3,.135*Math.cos(a),.135*Math.sin(a)],[-.02,.08*Math.cos(a),.08*Math.sin(a)]],[.016,.013,.008],R,8);}k.box(-1.27,-.12,-.105,-.8,.10,.105,R,.02);}
   if(kind==='scatter'){k.box(-1.25,-.12,-.16,-.55,.12,.16,B,.025);for(const z of [-.105,0,.105]){k.tube([-.68,0,z],[-.02,0,z],.048,.040,R,14);k.lathe([[.030,0],[.046,.004],[.050,.03],[.046,.05]],M.brass,[-.04,0,z],16,'x');}k.ell([-.30,.0,0],[.035,.08,.175],G,18,8);}
   if(kind==='pulse'){k.ell([-.71,0,0],[.44,.22,.20],R,24,14);k.ell([-.49,0,0],[.17,.235,.215],G,24,14);for(let j=0;j<6;j++){const a=j*Math.PI/3;k.organicLine([[-.68,.24*Math.cos(a),.22*Math.sin(a)],[-.49,.262*Math.cos(a),.242*Math.sin(a)],[-.30,.19*Math.cos(a),.17*Math.sin(a)]],[.014,.016,.012],B,8);}k.tube([-.42,0,0],[-.02,0,0],.10,.065,B,20);}
   grip();},{seed:o.seed||5,tint:color,glow:.35,...o,position:undefined});mat=mesh.material;root.add(mesh);}
 return{root,kind,color,fire(){S.f=1;S.kV-=2.6;},update(dt){VF.spring(S,'k',0,16,.42,dt);S.f=VF.damp(S.f,0,7,dt);const m=root.children[0];m.position.x=S.k;m.rotation.z=-S.k*.55;if(kind==='original')mat.uniforms.fire.value=S.f;else mat.userData.u.uGlow.value=.30+.06*Math.sin(light.time*2.3)+S.f*1.5;},dispose(){root.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});root.userData.tex?.dispose();root.removeFromParent();}};};
// Пул выстрелов: один буфер, одна отрисовка на выстрел, одна общая лампа отсвета.
C.shots=(T,light,scene,o={})=>{const max=o.max||4,flash=light.lamps.length<8?light.lamp({type:'point',power:0,range:9,air:3}):null,mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{},vertexShader:'attribute vec2 side;attribute vec3 tone,halo;varying vec2 S;varying vec3 A,B;void main(){S=side;A=tone;B=halo;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 S;varying vec3 A,B;void main(){float a=abs(S.x);gl_FragColor=vec4((A*exp(-a*a*150.)*3.+B*exp(-a*a*9.)*.7)*S.y,1.);}'}),pool=[],eye=new T.Vector3(),X=new T.Vector3(1,0,0);let n=0;
 for(let i=0;i<max;i++){const g=new T.BufferGeometry(),N=1200;for(const [k,s] of [['position',3],['side',2],['tone',3],['halo',3]]){const a=new T.BufferAttribute(new Float32Array(N*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);}g.setDrawRange(0,0);const m=new T.Mesh(g,mat);m.frustumCulled=false;m.visible=false;m.renderOrder=6;scene.add(m);pool.push({m,age:9,N});}
 return{fire(kind,from,dir,{length=8,seed=++n,life=kind==='electric'||kind==='beam'?.62:.95,color}={}){if(!shots[kind])throw Error('Выстрелы: '+C.shotKinds.join(', '));const s=pool.reduce((a,b)=>b.age/b.life>a.age/a.life||!(b.life)?b:a,pool[0]);Object.assign(s,{kind,age:0,life,seed,color:color||shots[kind],k:length/4.4});s.m.position.copy(from);s.m.quaternion.setFromUnitVectors(X,dir.clone().normalize());s.m.scale.set(s.k,1,1);s.m.visible=true;s.m.updateMatrixWorld(true);s.from=from.clone();s.dir=dir.clone().normalize();s.length=length;return s;},
  update(dt,camera){let best=0;for(const s of pool){if(!s.m.visible)continue;s.age+=dt;if(s.age>s.life){s.m.visible=false;continue;}const f=VF.smooth(0,.05,s.age)*(1-VF.smooth(s.life*.6,s.life,s.age));eye.setFromMatrixPosition(camera.matrixWorld);s.m.worldToLocal(eye);const a=ribbons(shotPaths(s.kind,[0,0,0],s.age,s.age,f,s.seed),[eye.x,eye.y,eye.z]),c=Math.min(s.N,a.length/5),g=s.m.geometry.attributes,A=s.color.core||s.color,B=s.color.halo||s.color.map(x=>x*.4);for(let i=0;i<c;i++){for(let k=0;k<3;k++){g.position.array[i*3+k]=a[i*5+k];g.tone.array[i*3+k]=A[k];g.halo.array[i*3+k]=B[k];}g.side.array[i*2]=a[i*5+3];g.side.array[i*2+1]=a[i*5+4];}for(const k in g){const q=g[k];q.clearUpdateRanges?.();q.addUpdateRange?.(0,c*q.itemSize);q.needsUpdate=true;}s.m.geometry.setDrawRange(0,c);if(flash&&f>best){best=f;flash.color.setRGB(...A);const run=['pulse','scatter','tracer'].includes(s.kind)?Math.min(1,s.age*6.3/4.4):.12;flash.position.copy(s.from).addScaledVector(s.dir,s.length*run+.15);}}if(flash)flash.power=best*7;},
  dispose(){for(const s of pool){s.m.geometry.dispose();s.m.removeFromParent();}mat.dispose();flash?.remove();}};};
// Стекло любого окна: капли и запотевание, трещины, дыра с рваным краем, осколки с падением на пол.
C.glass=(T,light,o={})=>{const w=o.width||1.2,h=o.height||.9,kind=o.kind||'jagged',cfg=glass[kind];if(!cfg)throw Error('Стекло: '+C.glassKinds.join(', '));const root=new T.Group(),u={...light.shared,uB:{value:0},uC:{value:0},uSz:{value:new T.Vector2(w,h)},uK:{value:C.glassKinds.indexOf(kind)},uFog:{value:o.fog??.5},uFrost:{value:o.frost??(kind==='frost-crack'?.7:0)},uAt:{value:new T.Vector2(.5,.5)}};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,vertexShader:'varying vec2 q;varying vec3 W,N;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:VF.light.glsl+`uniform float uB,uC,uK,uFog,uFrost,vfTime;uniform vec2 uSz,uAt;uniform vec4 vfFlash;varying vec2 q;varying vec3 W,N;
 void main(){vec3 v=normalize(cameraPosition-W),n=normalize(N);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float f=pow(abs(1.-clamp(dot(n,v),0.,1.)),4.);vec2 p=q*uSz;float dr=pow(max(vfNoise(p*vec2(105.,57.)),0.),19.),run=pow(max(vfNoise(vec2(p.x*114.,p.y*4.+vfTime*.12)),0.),12.)*uFog,hz=vfFb(p*vec2(19.,14.));vec3 L=vfLights(W,n)+vfLights(W,-n);vec3 c=vfEnv(r)*(.5+f*2.)+L*(.03+.05*hz*uFog)+vfSpec(W,r,.08)*.8+L*.10*(dr*1.5+run*.5);float a=clamp(.07+.25*f+.22*hz*uFog+.19*run+dr*.3,0.,.92);
 float fr=uFrost*smoothstep(.35,.75,vfFb(p*7.)+.5*pow(abs(q.x-.5)+abs(q.y-.5),1.5));c=mix(c,vec3(.33,.38,.43)*(L*.6+.10),fr);a=max(a,fr*.75);
 vec2 e=(q-uAt)*vec2(1.,uSz.y/uSz.x);float an=atan(e.y,e.x),R=length(e),ed=min(min(q.x,1.-q.x),min(q.y,1.-q.y)*uSz.y/uSz.x),saw=fract(an*1.9+.25*sin(an*5.)+.5),jag;
 if(uK<.5||uK>3.5)jag=.02+.10*pow(max(saw,0.),1.7)+.03*vfNoise(vec2(an*9.,3.));else if(uK<1.5)jag=.006+.012*vfNoise(vec2(an*40.,1.));else if(uK<2.5)jag=.19+.05*saw;else jag=.05+.09*vfNoise(vec2(an*5.,2.));
 float hole=uB*smoothstep(jag-.003,jag+.003,ed),rim=uB*exp(-pow(abs((ed-jag)/.006),2.)),rad=pow(abs(sin(an*6.5+1.3*vfNoise(vec2(R*9.,an))+R*3.)),mix(120.,60.,R)),con=pow(abs(sin(R*34.+2.5*vfNoise(vec2(an*3.,R*3.)))),70.)*step(vfNoise(vec2(an*6.,floor(R*11.))),.62),cr=uC*(rad+con)*smoothstep(uC*1.1,uC*.75,R);
 if(uK>.5&&uK<1.5){vec2 g=p*46.;vec2 i=floor(g),x=fract(g);float m=9.;for(int yy=-1;yy<2;yy++)for(int xx=-1;xx<2;xx++){vec2 o=vec2(xx,yy);vec2 d=o+vec2(vfHash(i+o),vfHash(i+o+9.))-x;m=min(m,abs(dot(d,d)-.35));}cr=uC*(1.-smoothstep(.0,.09,m));}
 vec3 k=(vec3(.35,.40,.44)+L*.8);c+=k*(cr*.75+rim*1.6);a=max(a,cr*.6);a*=1.-hole;a=max(a,rim*.85);if(a<.02)discard;gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
 const pane=new T.Mesh(new T.PlaneGeometry(w,h),mat);pane.renderOrder=3;root.add(pane);const g=new T.BufferGeometry(),cap=cfg.count*3,pos=new T.BufferAttribute(new Float32Array(cap*3),3),al=new T.BufferAttribute(new Float32Array(cap),1);g.setAttribute('position',pos);g.setAttribute('al',al);g.setDrawRange(0,0);const sm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,vertexShader:'attribute float al;varying float A;varying vec3 W;void main(){A=al;vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:VF.light.glsl+'varying float A;varying vec3 W;void main(){vec3 n=normalize(cross(dFdx(W),dFdy(W)));vec3 v=normalize(cameraPosition-W);if(dot(n,v)<0.)n=-n;vec3 c=vec3(.10,.12,.14)+vfLights(W,n)*.35+vfSpec(W,reflect(-v,n),.1)*1.5;gl_FragColor=vec4(c,A*.72);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),sh=new T.Mesh(g,sm);sh.frustumCulled=false;sh.renderOrder=4;root.add(sh);
 let age=-1,crack=0;return{root,kind,get broken(){return age>=0;},crack(x=.5,y=.5,k=.6){u.uAt.value.set(x,y);crack=Math.max(crack,k);},smash(x=.5,y=.5){if(age>=0)return;u.uAt.value.set(x,y);crack=1.4;age=0;},repair(){age=-1;crack=0;u.uB.value=0;u.uC.value=0;g.setDrawRange(0,0);},
  update(dt){u.uC.value=VF.damp(u.uC.value,crack,14,dt);if(age<0)return;age+=dt;u.uB.value=VF.smooth(cfg.delay*.6,cfg.delay*.6+.10,age);if(age>cfg.life+.6)return;const floor=o.floor??-1,a=fracture(kind,[0,Math.max(.05,-floor),0],age,o.seed||7);for(let i=0;i<a.length/4;i++){const s=((i/3|0)*.618%1-.5)*w*.7,y=((i/3|0)*.382%1-.5)*h*.6;pos.array[i*3]=a[i*4+2]+s;pos.array[i*3+1]=Math.max(floor+.008,a[i*4+1]+floor+y*Math.max(0,1-age));pos.array[i*3+2]=a[i*4];al.array[i]=a[i*4+3];}pos.needsUpdate=al.needsUpdate=true;g.setDrawRange(0,a.length/4);},
  dispose(){pane.geometry.dispose();mat.dispose();g.dispose();sm.dispose();root.removeFromParent();}};};
})();
