// СУЩЕСТВА. Монстр из проёма (голова, пасть, когти) и щупальца — утверждённая анатомия «Щупальца v2».
(()=>{'use strict';const VF=globalThis.VF,C=VF.creatures={};
const clamp=VF.clamp,mix=VF.mix,rng=VF.rng,add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const monster={
  original:{sx:1,sy:1,hand:1,twist:0,extra:'none'},
  'long-jaw':{sx:.76,sy:1.14,hand:.96,twist:.025,extra:'fangs'},
  'split-mask':{sx:1.08,sy:.86,hand:1.09,twist:.035,extra:'ridges'},
  'many-eyes':{sx:1.02,sy:.93,hand:1.05,twist:.012,extra:'eyes'},
  'pale-claws':{sx:.87,sy:1.04,hand:1.12,twist:.02,extra:'claws'}
 };
 // The complete original jaw, teeth, eyelids and hands deform together.
 // For contact scenes sample the new location on the actual glass, preserving depth gap.
 function morphCreature(a,kind,seed,pane=null){
  const p=monster[kind];if(!p)throw Error('Unknown monster '+kind);if(kind==='original')return a;
  const out=a.slice(),r=rng(seed),phase=r()*6.283,cy=1.20;
  for(let i=0;i<out.length;i+=7){let [x,y,z,nx,ny,nz,m]=out.slice(i,i+7);const hand=m>=210;
   const sx=hand?p.hand:p.sx,sy=hand?1.0:p.sy,xc=hand?Math.sign(x)*.45:.025;
   const X=clamp(xc+(x-xc)*sx+(hand?0:p.twist*Math.sin((y-cy)*16+phase)),-.72,.72);
   const Y=clamp(cy+(y-cy)*sy, .955,1.47);
   let Z=z;if(pane){const gap=Math.max(.007,z-pane(x,y)[0]);Z=pane(X,Y)[0]+gap;}
   const N=norm([nx/sx,ny/sy,nz]);out.splice(i,6,X,Y,Z,...N);
  }return out;
 }

C.kinds=Object.keys(monster);
// Монстр выглядывает из любого проёма: окна, шкафа, люка, двери. Смотрит в +Z группы, 0 по высоте — низ ладоней.
C.peeker=(T,light,o={})=>{const kind=o.kind||C.kinds[Math.floor(rng(o.seed||1)()*C.kinds.length)],r=rng((o.seed||1)*31+7);if(!monster[kind])throw Error('Монстры: '+C.kinds.join(', '));
 let src=VF.kit.monsterVerts();for(let i=6;i<src.length;i+=7)src[i]-=300;src=morphCreature(src,kind,o.seed||1);const k=VF.kit.pen(o.seed||1),extra=monster[kind].extra,cx=.025,cy=1.214;
 // новые детали — объёмные, из того же набора мастера
 const add2=(o.extra?[].concat(o.extra):[extra]);for(const e of add2){
  if(e==='fangs')for(const s of [-1,1])for(const y of [-1,1])k.organicLine([[cx+s*.075,cy+y*.13,-1.00],[cx+s*.086,cy+y*.07,-1.06],[cx+s*.07,cy-y*.02,-1.10]],[.017,.012,.001],205,9);
  if(e==='ridges')for(let j=0;j<7;j++){const x=(j-3)*.055;k.organicLine([[cx+x,1.42-.012*Math.abs(j-3),-.93],[cx+x*1.2,1.50+.03*r(),-.88],[cx+x*1.35,1.57+.05*r()-.018*Math.abs(j-3),-.80]],[.024,.015,.001],203,8);}
  if(e==='eyes')for(let j=0;j<9;j++){const a=j*2.4+r(),q=.05+.115*Math.sqrt(j/9),x=cx+Math.cos(a)*q*1.25,y=1.40+Math.sin(a)*q*.42,z=-1.00+.10*q;k.ell([x,y,z],[.022,.018,.014],202,12,8);k.ell([x,y,z-.011],[.013+.006*r(),.009+.004*r(),.006],204,10,7);}
  if(e==='horns')for(const s of [-1,1])k.organicLine([[cx+s*.13,1.42,-.86],[cx+s*.24,1.54,-.80],[cx+s*.25,1.70,-.84],[cx+s*.17,1.81,-.93]],[.040,.031,.019,.002],206,11);
  if(e==='antlers')for(const s of [-1,1])k.branch([cx+s*.10,1.42,-.84],k.norm([s*.55,.9,.05]),.20,.024,3,206,0);
  if(e==='spines')for(let j=0;j<13;j++){const a=j/12*Math.PI;k.organicLine([[cx+Math.cos(a)*.20,1.24+Math.sin(a)*.18,-.78],[cx+Math.cos(a)*(.32+.07*r()),1.24+Math.sin(a)*(.30+.07*r()),-.66]],[.014,.001],206,7);}}
 for(const x of k.verts)src.push(x);for(let i=0;i<src.length;i+=7){src[i]*=-1;src[i+1]-=.98;src[i+2]=-(src[i+2]+.75);src[i+3]*=-1;src[i+5]*=-1;src[i+6]+=300;}
 const u={uAppr:{value:1},uPress:{value:0},uSeed:{value:(o.seed||1)*1.7}};
 const mat=VF.materials.make(T,light,{...o,key:'peeker',uniforms:u,glow:o.glow??1,vertexHead:'uniform float uAppr,uPress,uSeed;\n',vertex:`{float t=vfTime+uSeed,br=sin(t*2.5);bool hand=vfM>=510;float a=hand?min(1.,uAppr*1.24):uAppr;vec3 P=transformed;
  P.z-=(1.-a)*.62;P.y-=(1.-a)*.30;P.x+=(1.-a)*.10*sin(t*1.1);if(vfM==500){P.x*=1.+.025*br;P.y+=.009*br;}
  else if(!hand){P.x+=.012*sin(t*1.7)*(1.-uPress*.6);P.y+=.006*br;float low=1.-smoothstep(.13,.22,position.y);P.y-=low*(.012+.055*uPress*(.6+.4*sin(t*3.4)));P.z+=.015*uPress;P.x+=.02*sin(t*.63)*position.y;}
  else{float sd=sign(P.x),f=smoothstep(.16,.36,position.y);P.x+=sd*f*.012*sin(t*3.2+abs(position.x)*33.);P.z-=f*.026*(.5+.5*sin(t*3.+abs(position.x)*27.))*(1.-uPress*.7);P.y+=.008*sin(t*2.5+sd);}transformed=P;}`});
 const g=VF.kit.geometry(T,src),mesh=new T.Mesh(g,mat);mesh.name='Монстр '+kind;mesh.scale.setScalar(o.scale||1);const S={a:o.approach??1,p:0};
 return{mesh,kind,update(dt,{approach=1,press=0}={}){VF.spring(S,'a',approach,approach>S.a?6.5:3.2,.72,dt);S.p=VF.damp(S.p,press,5,dt);u.uAppr.value=S.a;u.uPress.value=S.p;mesh.visible=S.a>.02;},dispose(){g.dispose();mat.dispose();mesh.removeFromParent();}};};
const TENT=[
 {b:[.70,1.34,.50],th:.50,ph:.10,L:2.15,r:.105,D:.85,Da:.06,Db:.45,C:-4.6,Ca:.60,F:.45,w:1.55,k:.9,A:.12,pz:.3,dl:.30,sw:.30},
 {b:[.70,1.22,.62],th:.30,ph:.80,L:3.00,r:.135,D:-1.75,Da:.22,Db:.70,C:-3.6,Ca:.70,F:.25,w:1.90,k:1.2,A:.14,pz:1.7,dl:.0,sw:.38},
 {b:[.70,1.14,.42],th:.24,ph:.38,L:3.20,r:.155,D:-1.85,Da:.25,Db:.72,C:-3.8,Ca:.68,F:.20,w:1.45,k:1.0,A:.13,pz:3.1,dl:.12,sw:.34},
 {b:[.70,1.06,.26],th:.10,ph:-.05,L:2.80,r:.130,D:-1.70,Da:.22,Db:.70,C:-3.5,Ca:.68,F:.35,w:1.75,k:1.1,A:.14,pz:4.4,dl:.22,sw:.40},
 {b:[.70,1.02,.58],th:.02,ph:.55,L:2.55,r:.120,D:-1.60,Da:.18,Db:.65,C:-4.0,Ca:.64,F:-.18,w:2.10,k:1.3,A:.15,pz:5.6,dl:.45,sw:.30},
 {b:[.70,1.28,.28],th:.44,ph:-.35,L:2.10,r:.092,D:-1.30,Da:.25,Db:.70,C:-3.4,Ca:.64,F:-.22,w:2.30,k:1.2,A:.16,pz:2.4,dl:.55,sw:.36}];
const tSS=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*t*(t*(t*6-15)+10)};
const tDir=(th,ph)=>{let c=Math.cos(th);return [c*Math.cos(ph),Math.sin(th),c*Math.sin(ph)]};
const tNor=(th,ph)=>{let s=Math.sin(th);return [-s*Math.cos(ph),Math.cos(th),-s*Math.sin(ph)]};
const tRad=(P,s)=>1.32*P.r*(.045+.955*Math.pow(1-s,1.15))*(1+.22*(1-tSS(0,.16,s)));
function tAngles(P,S,q,t,e,tAmp){let wv=tAmp*(1+(1-e)*.7),lu=S.lu,gr=S.gr;
 let th=P.th+P.D*(1-.55*lu)*(1+.13*Math.sin(t*.37+P.pz*2))*tSS(P.Da,P.Db,q)
  +P.C*(1-.45*lu+.55*gr)*(1+.2*Math.sin(t*.83+P.pz*3.1))*tSS(P.Ca-.08*gr,1,q)
  +P.A*wv*(.2+q*1.1)*Math.sin(t*P.w-6.2832*P.k*q+P.pz)+.05*Math.sin(t*.29+P.pz)*q+.18*lu*(1-q)+P.sw*Math.sin(6.2832*1.25*q+P.pz+.25*Math.sin(t*.31+P.pz))*Math.sin(3.1416*Math.min(q/.75,1.));
 let ph=P.ph+P.F*tSS(.15,.9,q)+P.A*.75*wv*(.15+q)*Math.sin(t*P.w*.73-6.2832*P.k*.8*q+P.pz*1.7)+.06*Math.sin(t*.21+P.pz*2.3)+P.sw*.8*Math.sin(6.2832*.9*q+P.pz*1.3+.3*Math.sin(t*.27+P.pz))*Math.sin(3.1416*Math.min(q/.8,1.));
 return [th,ph]}

C.tentacleKinds=['original','whips','constrictors','feelers','hooked-roots'];
const presets={original:[1,1,1,1,1,1],whips:[1.28,.52,1.45,.75,1.45,.7],constrictors:[.88,1.26,.78,1.32,.72,1.17],feelers:[1.05,.66,.9,.74,1.2,1.08],'hooked-roots':[.91,1.12,.7,1.44,.80,.8]};
// Меняются только параметры утверждённой системы. Тянутся в +X группы; точка выхода — в нуле, пол — floor.
C.tentacles=(T,light,o={})=>{const kind=o.kind||'original',k=presets[kind];if(!k)throw Error('Щупальца: '+C.tentacleKinds.join(', '));const count=Math.min(12,o.count||6),r=rng(o.seed||33),spread=o.spread??1,TN=48,TR=14,W=(TN+1)*3;
 const Ps=Array.from({length:count},(_,i)=>{const p=TENT[i%6],j=i>=6||kind!=='original'||o.seed?1:0;return{...p,b:[(p.b[0]-.70)*spread,(p.b[1]-1.18)*spread,(p.b[2]-.44)*spread*(i>=6?1.6:1)],L:p.L*k[0]*(j?.94+.12*r():1),r:p.r*k[1]*(j?.91+.18*r():1),w:p.w*k[2],C:p.C*k[3],A:p.A*k[4],D:p.D*k[5]*(o.droop??1),ph:p.ph+j*((r()-.5)*.22+(i>=6?(r()-.5)*1.2:0)),pz:p.pz+j*r()*.75+(i>=6?i:0),dl:p.dl+j*r()*.18}});
 const suck=Ps.map(P=>{const a=[0];let c=0;for(let j=1;j<=TN;j++){const s=(j-.5)/TN;c+=P.L/TN/(1.9*tRad(P,s));a.push(c);}return a;});const st=Ps.map((P,i)=>({g:0,gV:0,lu:0,luV:0,gr:0,grV:0,next:1.4+i*.9,end:-1})),A={a:.5,aV:0};
 const data=new Float32Array(W*4*count),tex=new T.DataTexture(data,W,count,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;let t=0,floor=o.floor??-1.18,avoid=o.avoid||null;
 function build(i){const P=Ps[i],S=st[i],g=clamp(S.g),s0=1-g,off=i*W*4,[th0,ph0]=tAngles(P,S,0,t,g,A.a),d0=tDir(th0,ph0),n0=tNor(th0,ph0),cur=P.b.slice();let prev=s0;
  for(let j=0;j<=TN;j++){const s=j/TN;let rr=tRad(P,s)*(1+.11*Math.sin(t*2.4-s*13+P.pz)*Math.min(1,s*6))*(1+.18*S.lu*Math.exp(-Math.pow((s-.35)/.2,2))),p,X=d0,N=n0;
   if(s<=s0||g<.002){const dp=(s0-s)*P.L;p=P.b.map((v,q)=>v-d0[q]*Math.min(dp,.5));if(dp>.5)rr=0;}
   else{const qm=((s+prev)/2-s0)/g,[th,ph]=tAngles(P,S,qm,t,g,A.a),d=tDir(th,ph);for(let q=0;q<3;q++)cur[q]+=d[q]*(s-prev)*P.L;prev=s;const fl=floor+.012+rr*.9;if(cur[1]<fl)cur[1]=fl+(cur[1]-fl)*.12;if(avoid)avoid(cur,rr);const q=(s-s0)/g,[a,b]=tAngles(P,S,q,t,g,A.a);p=cur.slice();X=tDir(a,b);N=tNor(a,b);}
   data.set([p[0],p[1],p[2],rr,X[0],X[1],X[2],suck[i][j],N[0],N[1],N[2],s],off+j*12);}}
 const uni={...light.shared,spine:{value:tex},uGlow:{value:o.glow??1},uSkin:{value:new T.Color().setRGB(...(o.skin||[.018,.016,.019]))},uG:{value:new Float32Array(12)},uPx:{value:500},uFloor:{value:floor}};
 const vs=`uniform sampler2D spine;varying vec3 vP,vN,vT;varying float vS,vA,vPh,vId;void main(){int j=int(position.x+.5),id=int(position.z+.5);vec4 p=texelFetch(spine,ivec2(j*3,id),0),t=texelFetch(spine,ivec2(j*3+1,id),0),n=texelFetch(spine,ivec2(j*3+2,id),0);float a=position.y*6.2831853/14.;vec3 T=normalize(t.xyz),N=normalize(n.xyz-T*dot(n.xyz,T)),B=cross(T,N),d=cos(a)*N+sin(a)*B;float rr=p.w*(1.-.14*max(0.,-cos(a)))*(1.+.035*sin(a*3.+n.w*20.));vec4 w=modelMatrix*vec4(p.xyz+d*rr,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*d);vT=normalize(mat3(modelMatrix)*T);vS=n.w;vA=a;vPh=t.w;vId=position.z;gl_Position=projectionMatrix*viewMatrix*w;}`;
 const fs=VF.light.glsl+`uniform float vfTime,uGlow;uniform vec3 uSkin,vfAmbient;uniform vec4 vfFlash;varying vec3 vP,vN,vT;varying float vS,vA,vPh,vId;
 float hgt(float s,float a){float vein=pow(abs(sin(a*3.+.45*sin(s*7.+vId*2.)+vId)),26.)*.9+pow(abs(sin(a*5.+1.3+.3*sin(s*11.))),40.)*.5;return vein+vfNoise(vec2(s*60.,a*4.+vId*9.))*.55+vfNoise(vec2(s*150.,a*9.))*.25;}
 vec3 lit(vec3 n,vec3 v,vec3 lp,vec3 c,float sh,float sp){vec3 l=lp-vP;float d=length(l);l/=max(d,.01);float nh=max(dot(n,normalize(l+v)),0.),nl=max(dot(n,l),0.);return c/(1.+d*d*.45)*(nl*.03+(pow(max(nh,0.),sh)*2.6*sp+pow(max(nh,0.),sh*.1)*.10)*smoothstep(0.,.2,nl));}
 void main(){vec3 v=normalize(cameraPosition-vP),n=normalize(vN),T=normalize(vT);float far=smoothstep(5.,14.,distance(cameraPosition,vP)),e=.006,h0=hgt(vS,vA),hs=hgt(vS+e,vA),ha=hgt(vS,vA+e*8.);n=normalize(n-(T*(hs-h0)/e*.0016+cross(T,n)*(ha-h0)/(e*8.)*.022)*(1.-far));
 float suck=0.,cup=0.;for(int k=0;k<2;k++){float ra=3.14159+(k==0?-.44:.44);vec2 q=vec2(fract(vPh+float(k)*.5)-.5,(vA-ra)/1.9);float d=length(q);suck+=(1.-smoothstep(.22,.30,d))*smoothstep(.10,.19,d);cup+=1.-smoothstep(.0,.15,d);}float sf=smoothstep(.06,.16,vS)*(1.-smoothstep(.88,.97,vS));suck*=sf;cup*=sf;
 float run=pow(max(vfNoise(vec2(vA*2.6+vId*5.,vS*38.-vfTime*1.1)),0.),5.)*(.4+.6*vfNoise(vec2(vA*7.,vS*9.))),f=pow(max(1.-max(dot(n,v),0.),0.),3.);vec3 base=uSkin+uSkin*1.95*suck-uSkin*.33*cup;float sp=.75+1.1*run+.5*suck;
 vec3 c=base*(vfAmbient*3.+vfLights(vP,n)*1.6+vfFlash.rgb*vfFlash.a*2.);for(int i=0;i<8;i++){if(i>=vfLampN)break;vec3 lp=vfLampPos[i].xyz,lc=vfLampCol[i].rgb*min(vfLampCol[i].a,5.);c+=lit(n,v,lp,lc*1.5,150.,sp);vec3 hl=lp-vP;c+=lc*pow(max(f,0.),2.4)*pow(max(max(0.,dot(normalize(hl),-v)),0.),1.5)*1.0/(1.+dot(hl,hl)*.10);}
 vec3 r=reflect(-v,n);c+=vfEnv(r)*(.30+1.4*f)*(1.+run)*1.6+vec3(.25,.28,.32)*f*.07;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
 const group=new T.Group();group.name='Щупальца '+kind;const vv=[],ix=[];for(let id=0;id<count;id++){const q=vv.length/3;for(let j=0;j<=TN;j++)for(let m=0;m<=TR;m++)vv.push(j,m,id);for(let j=0;j<TN;j++)for(let m=0;m<TR;m++){const a=q+j*(TR+1)+m,b=a+TR+1;ix.push(a,a+1,b,a+1,b+1,b);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv,3));g.setIndex(ix);const mat=new T.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,side:T.DoubleSide}),body=new T.Mesh(g,mat);body.frustumCulled=false;group.add(body);
 // Слизь: висит, вытягивается, падает и растекается кружком — всё считает видеокарта.
 const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending};let slime=null;if(o.slime!==0){const dd=[],ll=[],lv=[];for(let id=0;id<count;id++){for(let q=0;q<24;q++)dd.push(id,q<6?TN-1-Math.floor(r()*5):12+Math.floor(r()*(TN-14)),r(),r());for(let q=0;q<7;q++){const a=[id,14+Math.floor(r()*(TN-18)),r(),r()];ll.push(...a,...a);lv.push(0,1);}}
  const pre='attribute vec4 d;uniform sampler2D spine;uniform float vfTime,uPx,uFloor;uniform float uG[12];varying float K,Al,Pr;';const dg=new T.BufferGeometry();dg.setAttribute('d',new T.Float32BufferAttribute(dd,4));dg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(dd.length/4*3),3));
  const dm=new T.ShaderMaterial({...add,uniforms:uni,vertexShader:pre+`void main(){int id=int(d.x+.5),j=int(d.y+.5);vec4 p=texelFetch(spine,ivec2(j*3,id),0),n=texelFetch(spine,ivec2(j*3+2,id),0);float vis=step(1.-uG[id]+.05,n.w)*step(.004,p.w);vec3 st=p.xyz-vec3(0.,p.w*.92,0.);float per=1.2+d.w*1.6,tau=fract(vfTime/per+d.z)*per,hang=.45+d.w*.6;vec3 q=st;float sz=.030+.016*d.w;K=0.;Al=1.;Pr=0.;if(tau<hang){float f=tau/hang;sz*=.3+.7*f;q.y-=.03*f*f;Al=.3+.7*f;}else{float tt=tau-hang,tf=sqrt(2.*max(st.y-uFloor,0.)/9.8);if(tt<tf){q.y=st.y-4.9*tt*tt;K=1.;Pr=min(1.,tt*1.6);sz*=1.+Pr*3.;}else{float ps=(tt-tf)/.30;q.y=uFloor+.012;K=2.;Pr=ps;Al=1.-ps;sz=.16*(.35+ps);vis*=step(ps,1.);}}gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=vis*clamp(sz*uPx/gl_Position.w,0.,56.);Al*=vis;}`,
   fragmentShader:'uniform float uGlow;varying float K,Al,Pr;void main(){vec2 p=gl_PointCoord-.5;float f;if(K<.5)f=exp(-dot(p*vec2(5.5,4.),p*vec2(5.5,4.))*2.2);else if(K<1.5){float s=1.+Pr*3.;f=exp(-(p.x*p.x*s*s*60.+p.y*p.y*14.));}else{float r=length(p*vec2(1.,3.4));f=exp(-pow(abs((r-.08-.32*Pr)/.035),2.))*step(abs(p.y),.16)+exp(-dot(p,p)*90.)*(1.-Pr);}gl_FragColor=vec4(vec3(1.,.80,.56)*f*Al*uGlow,1.);}'});
  const lg=new T.BufferGeometry();lg.setAttribute('d',new T.Float32BufferAttribute(ll,4));lg.setAttribute('e',new T.Float32BufferAttribute(lv,1));lg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(lv.length*3),3));
  const lm=new T.ShaderMaterial({...add,uniforms:uni,vertexShader:pre+'attribute float e;void main(){int id=int(d.x+.5),j=int(d.y+.5);vec4 p=texelFetch(spine,ivec2(j*3,id),0),n=texelFetch(spine,ivec2(j*3+2,id),0);float vis=step(1.-uG[id]+.08,n.w)*step(.004,p.w);float per=2.4+d.w*2.,f=fract(vfTime/per+d.z),len=(.08+.55*d.w)*smoothstep(0.,.75,f)*(1.-smoothstep(.86,1.,f));vec3 q=p.xyz-vec3(0.,p.w*.85,0.);if(e>.5){q.y=max(q.y-len,uFloor+.01);q.x+=.025*sin(vfTime*2.3+d.w*9.)*len;q.z+=.02*cos(vfTime*1.9+d.w*7.)*len;}K=0.;Pr=0.;Al=vis*(e>.5?.25:.75)*smoothstep(.01,.06,len);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',fragmentShader:'uniform float uGlow;varying float K,Al,Pr;void main(){gl_FragColor=vec4(vec3(1.,.82,.6)*Al*.4*uGlow,1.);}'});
  slime=[new T.Points(dg,dm),new T.LineSegments(lg,lm)];for(const q of slime){q.frustumCulled=false;q.renderOrder=4;group.add(q);}}
 return{group,kind,get emerged(){return st.map(s=>clamp(s.g));},tip(i=2,out=new T.Vector3()){const x=(i*W+Math.round(TN*.95)*3)*4;return group.localToWorld(out.set(data[x],data[x+1],data[x+2]));},strike(i){const S=st[i??Math.floor(Math.random()*count)];if(S.g>.6)S.end=t+.42;},
  // extend 0..1 — выползли или спрятались; выпады идут сами, strike() — по событию игры.
  update(dt,{extend=1,grab=.3,camera=null,height=720}={}){dt=clamp(dt,0,.1);t+=dt;VF.spring(A,'a',.55+.6*grab,3.2,1,dt);let any=false;for(let i=0;i<count;i++){const S=st[i];VF.spring(S,'g',extend>.01?clamp(extend*1.6-Ps[i].dl*.6):0,extend>S.g?2.6:4.5,1,dt);if(S.end<0&&t>S.next&&S.g>.85&&o.lunge!==0)S.end=t+.42;if(S.end>0&&t>S.end+1.3){S.end=-1;S.next=t+3.2+3.4*r();}VF.spring(S,'lu',S.end>0&&t<S.end?1:0,13,.45,dt);VF.spring(S,'gr',S.end>0&&t>S.end-.1?.9:0,7,.7,dt);uni.uG.value[i]=clamp(S.g);if(S.g>.004){any=true;build(i);}}group.visible=any;if(any)tex.needsUpdate=true;if(camera)uni.uPx.value=height/(2*Math.tan(camera.fov*Math.PI/360));},
  dispose(){group.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});tex.dispose();group.removeFromParent();}};};
})();
