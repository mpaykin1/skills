// ===== Кузница изгибов (bend-sketch-forge): движок + экран демо =====
// Идеи из открытого кода: Monster Mash (Apache-2.0, Google) — надувание контура Δf=-c, f=0 на краю, z=sign·sqrt|f|, две половины;
// SketchCNN (MIT, Microsoft) — направление штрихов как поле, по которому восстанавливается поверхность;
// BendSketch (статья SIGGRAPH 2017) — редкие штрихи изгиба внутри контура задают выпуклости, впадины и складки, патчи с разных ракурсов.
// Код написан заново: всё тяжёлое — шейдеры, процессор только собирает точки штрихов и один раз обводит контур рисунка.
const RES=192, GRID=161, LEVELS=[24,48,96,RES], ITERS=[160,60,30,24], BUDGET=28;
const PAL=[[.92,.86,.78],[.95,.72,.62],[.66,.86,.84],[.80,.74,.92],[.90,.82,.55],[.70,.82,.95]];
const TOOL={contour:0,ridge:1,valley:2,fold:3,bend:5,orbit:9};
const S={patches:[],undo:[],tool:'contour',foldSign:-1,sheet:false,images:[],nextId:1,t:0,frames:0,
  cam:{yaw:.42,pitch:.2,dist:4.6,tgt:[0,.35,0],vy:0,vp:0},view:{yaw:.42,pitch:.2,dist:4.6,tgt:[0,.35,0]},
  idle:0,live:null,demo:null,glitch:0,flash:0,floorY:-1.05,fin:null};
let R=null, stage, canvas, gen=0;

// ---------- рендерер (пересоздаётся целиком при потере видеокарты) ----------
function createRenderer(cv){
  const G=makeGL(cv); if(!G) return null; const gl=G.gl; gen++;
  const P={}, mk=(n,vs,fs,a)=>{P[n]=G.prog(vs||G.VS_FS,fs,a)};
  mk('sdf',0,SH.SDF);mk('brush',SH.VS_BRUSH,SH.FS_BRUSH,['corner','seg']);mk('jac',0,SH.JACOBI);mk('copy',0,SH.COPY);
  mk('comb',0,SH.COMBINE);mk('morph',0,SH.MORPH);mk('patch',SH.VS_PATCH,SH.FS_PATCH,['g']);mk('rib',SH.VS_RIB,SH.FS_RIB,['corner','seg','meta']);
  mk('bg',0,SH.BG);mk('dust',SH.VS_DUST,SH.FS_DUST,['s']);mk('img',SH.VS_IMG,SH.FS_IMG);mk('ink',0,SH.INK);mk('blur',0,SH.BLUR);
  mk('morpho',0,SH.MORPHO);mk('feat',0,SH.FEAT);mk('slope',0,SH.SLOPE);mk('gfield',0,SH.GFIELD);mk('res',0,SH.RESAMPLE);mk('gres',0,SH.GRES);mk('down',0,SH.DOWN8);
  mk('fin',0,SH.FINISH);mk('bake',0,SH.BAKE);mk('bright',0,SH.BRIGHT);mk('post',0,SH.POST);
  const r={G,gl,P,gen,lvl:LEVELS.map(n=>[G.rt(n,n,G.FMT.rgba16),G.rt(n,n,G.FMT.rgba16)]),zero:G.tex(1,1,G.FMT.rgba16),frames:0};
  // сетка поверхности
  const gv=new Float32Array(GRID*GRID*2);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){gv[(j*GRID+i)*2]=i/(GRID-1);gv[(j*GRID+i)*2+1]=j/(GRID-1);}
  const gi=new Uint16Array((GRID-1)*(GRID-1)*6);let k=0;for(let j=0;j<GRID-1;j++)for(let i=0;i<GRID-1;i++){const a=j*GRID+i,b=a+1,c=a+GRID,d=c+1;gi.set([a,b,d,a,d,c],k);k+=6;}
  r.gridVao=gl.createVertexArray();gl.bindVertexArray(r.gridVao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,gv,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,gi,gl.STATIC_DRAW);r.gridN=gi.length;
  // ленты и кисти: угол квадрата + отрезок на экземпляр
  r.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,r.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,0,1,1,-1,1,1]),gl.STATIC_DRAW);
  r.segVao=gl.createVertexArray();r.segBuf=gl.createBuffer();gl.bindVertexArray(r.segVao);gl.bindBuffer(gl.ARRAY_BUFFER,r.quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,r.segBuf);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,0);gl.vertexAttribDivisor(1,1);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,24,16);gl.vertexAttribDivisor(2,1);
  // пыль: 600 точек, движет видеокарта
  const ds=new Float32Array(600*3);for(let i=0;i<ds.length;i++)ds[i]=Math.random();r.dustVao=gl.createVertexArray();gl.bindVertexArray(r.dustVao);const db=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferData(gl.ARRAY_BUFFER,ds,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);
  r.segTex=null;
  return r;
}
function sizeTargets(){
  const gl=R.gl,G=R.G,dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(innerWidth*dpr)),h=Math.max(1,Math.round(innerHeight*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const sc=(innerWidth<700?.7:.8)/(R.lowQ||1),sw=Math.max(2,Math.round(w*sc)),sh=Math.max(2,Math.round(h*sc));
  if(!R.scene||R.scene.w!==sw||R.scene.h!==sh){['scene','br','b1','b2'].forEach(n=>R[n]&&R[n].free());
    R.scene=G.rt(sw,sh,G.FMT.rgba8,true,false,true);const bw=Math.max(2,sw>>2),bh=Math.max(2,sh>>2);R.br=G.rt(bw,bh,G.FMT.rgba8);R.b1=G.rt(bw,bh,G.FMT.rgba8);R.b2=G.rt(bw,bh,G.FMT.rgba8);}
}

// ---------- камера: инерция, запаздывание, мягкое блуждание ----------
function camFrame(){const v=S.view,cp=Math.cos(v.pitch),eye=V3.add(v.tgt,[v.dist*cp*Math.sin(v.yaw),v.dist*Math.sin(v.pitch),v.dist*cp*Math.cos(v.yaw)]);
  const fwd=V3.norm(V3.sub(v.tgt,eye)),right=V3.norm(V3.cross(fwd,[0,1,0])),up=V3.cross(right,fwd);
  const asp=innerWidth/innerHeight,fov=.85,P=M4.persp(fov,asp,.05,60),Vw=M4.look(eye,v.tgt,[0,1,0]),VP=M4.mul(P,Vw);return{eye,fwd,right,up,VP,IVP:M4.inv(VP),fov,asp};}
function updCam(dt){const c=S.cam,v=S.view;c.yaw+=c.vy*dt;c.pitch+=c.vp*dt;const dmp=Math.exp(-dt*3.2);c.vy*=dmp;c.vp*=dmp;
  if(S.idle>7&&!S.live){c.yaw+=Math.sin(S.t*.11)*dt*.05;c.pitch+=Math.sin(S.t*.07)*dt*.01;}
  c.pitch=Math.max(-.6,Math.min(1.2,c.pitch));c.dist=Math.max(1.6,Math.min(12,c.dist));
  const k=1-Math.exp(-dt*5.5),kt=1-Math.exp(-dt*2.2);v.yaw+=(c.yaw-v.yaw)*k;v.pitch+=(c.pitch-v.pitch)*k;v.dist+=(c.dist-v.dist)*k;v.tgt=V3.lerp(v.tgt,c.tgt,kt);}
function rayAt(cf,x,y){const nx=x/innerWidth*2-1,ny=1-y/innerHeight*2,t=Math.tan(cf.fov/2);return V3.norm(V3.add(cf.fwd,V3.add(V3.mul(cf.right,nx*t*cf.asp),V3.mul(cf.up,ny*t))));}
function hitPlane(o,d,P,N){const den=V3.dot(d,N);if(Math.abs(den)<1e-5)return null;const t=V3.dot(V3.sub(P,o),N)/den;return t>0?V3.add(o,V3.mul(d,t)):null;}

// ---------- патч ----------
function newPatch(o){const p=Object.assign({id:S.nextId++,kind:S.sheet?'sheet':'vol',loops:[],strokes:[],infl:.82,back:1,partK:0,color:PAL[(S.nextId)%PAL.length],born:S.t,img:null,front:0,gpu:null,
  d:{sdf:1,src:1,img:1,part:1,comb:1},solving:0,pend:0,morphT:0,seed:Math.random()*6.28},o);return p;}
function gpu(p){const G=R.G;if(p.gpu&&p.gpu.gen===R.gen)return p.gpu;
  p.gpu={gen:R.gen,sdf:G.rt(RES,RES,G.FMT.r16),src:G.rt(RES,RES,G.FMT.rgba16,true,true),sol:G.rt(RES,RES,G.FMT.rgba16),tgt:G.rt(RES,RES,G.FMT.rgba16),
    dA:G.rt(RES,RES,G.FMT.rgba16),dB:G.rt(RES,RES,G.FMT.rgba16),img:null,part:null,seg:null,nseg:0,rib:null,ribN:0};
  Object.keys(p.d).forEach(k=>p.d[k]=1);p.solving=0;p.pend=0;p.fresh=1;return p.gpu;}
function freeGpu(p){if(!p.gpu||p.gpu.gen!==R.gen)return;const g=p.gpu;['sdf','src','sol','tgt','dA','dB','img','part'].forEach(k=>g[k]&&g[k].free());if(g.seg)R.gl.deleteTexture(g.seg);if(g.rib)R.gl.deleteBuffer(g.rib);p.gpu=null;}
function patchSDF(p){const gl=R.gl,g=gpu(p);let segs=[];for(const L of p.loops)for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];segs.push(a[0],a[1],b[0],b[1]);}
  const n=Math.min(2048,segs.length/4),h=Math.max(1,Math.ceil(n/512)),data=new Float32Array(512*h*4);data.set(segs.slice(0,n*4));
  if(g.seg)gl.deleteTexture(g.seg);g.seg=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,g.seg);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,512,h,0,gl.RGBA,gl.FLOAT,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  R.G.target(g.sdf);R.P.sdf.use().t('uSeg',g.seg).i('uN',n);R.G.full();}
const KCH={1:[1,0,0,0],2:[0,1,0,0],3:[0,0,1,0],4:[0,0,0,1]};
function patchSrc(p){const gl=R.gl,g=gpu(p);R.G.target(g.src);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);
  const pr=R.P.brush.use();gl.bindVertexArray(R.segVao);
  for(const s of p.strokes){if(!KCH[s.k]||s.pts.length<2)continue;if(!s.arr||s.arrN!==s.pts.length){s.arr=segArr(s.pts,0,0);s.arrN=s.pts.length;}const a=s.arr;gl.bindBuffer(gl.ARRAY_BUFFER,R.segBuf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);
    pr.f('uW',s.k>=3?.022:.035).f('uSharp',s.k>=3?1:0).f('uCh',...KCH[s.k]);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,a.length/6);R.G.draws++;}
  gl.disable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.bindTexture(gl.TEXTURE_2D,g.src.t);gl.generateMipmap(gl.TEXTURE_2D);}
function segArr(pts,kind,age,closed){const n=pts.length-(closed?0:1),a=new Float32Array(Math.max(0,n)*6);for(let i=0;i<n;i++){const A=pts[i],B=pts[(i+1)%pts.length];a.set([A[0],A[1],B[0],B[1],kind,age],i*6);}return a;}
function ribbons(p){const gl=R.gl,g=gpu(p);if(!p.loopArr)p.loopArr=p.loops.map(L=>segArr(L,0,p.born,true));let parts=p.loopArr.slice();for(const s of p.strokes){if(!s.rib||s.ribN!==s.pts.length){s.rib=segArr(s.pts,s.k,s.t);s.ribN=s.pts.length;}parts.push(s.rib);}
  let n=0;parts.forEach(a=>n+=a.length);const all=new Float32Array(n);let o=0;parts.forEach(a=>{all.set(a,o);o+=a.length});
  if(!g.rib)g.rib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.rib);gl.bufferData(gl.ARRAY_BUFFER,all,gl.DYNAMIC_DRAW);g.ribN=n/6;g.ribDirty=0;}
function patchImg(p){const g=gpu(p),im=p.img&&p.img.ref;if(!im||!im.gpu||im.gpu.gen!==R.gen)return;const G=R.G;
  if(!g.img)g.img=G.rt(RES,RES,G.FMT.rgba16,true,true);G.target(g.img);R.P.gres.use().t('uT',im.gpu.gf.t).t('uSdf',g.sdf.t).f('uAff',...p.img.aff).f('uFade',.09);G.full();R.gl.bindTexture(R.gl.TEXTURE_2D,g.img.t);R.gl.generateMipmap(R.gl.TEXTURE_2D);
  if(im.gpu.part){if(!g.part)g.part=G.rt(RES,RES,G.FMT.rgba8,false);G.target(g.part);R.P.res.use().t('uT',im.gpu.part).f('uAff',...p.img.aff);G.full();}}
// многосетка Якоби: задание из ~270 шагов, на кадр не больше BUDGET шагов на все патчи
const jobs=[];
function requestSolve(p){if(p.solving)p.pend=1;else{p.solving=1;jobs.push({p,L:0,k:0,cur:null});}}
function runJobs(){// быстрый цикл: программа, текстуры и постоянные задаются один раз на уровень, в шаге меняется только «предыдущий»
  const gl=R.gl,P=R.P.jac,U=P.U;let budget=BUDGET,bound=null,lvl=-1;
  while(budget>0&&jobs.length){const j=jobs[0],p=j.p;if(!S.patches.includes(p)||!p.gpu||p.gpu.gen!==R.gen){jobs.shift();p.solving=0;bound=null;continue;}
    const g=p.gpu;if(bound!==p){gl.useProgram(P.p);const tx=[[U.uPrev,null],[U.uSdf,g.sdf.t],[U.uSrc,g.src.t],[U.uImg,g.img?g.img.t:R.zero],[U.uPart,g.part?g.part.t:R.zero]];
      tx.forEach(([l,t],i)=>{if(l!=null)gl.uniform1i(l,i);if(t){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);}});
      gl.uniform1f(U.uC,4);gl.uniform1f(U.uRidge,12);gl.uniform1f(U.uHasImg,g.img?1:0);gl.uniform1f(U.uHasPart,g.part?1:0);gl.bindVertexArray(R.G.fsVao);bound=p;lvl=-1;}
    if(lvl!==j.L){lvl=j.L;const n=LEVELS[lvl];gl.uniform2f(U.uTx,1/n,1/n);gl.uniform1f(U.uLod,Math.log2(RES/n));gl.uniform1f(U.uH2,1/(n*n));gl.viewport(0,0,n,n);}
    const lv=R.lvl[j.L],dst=lv[j.k&1],prev=j.k===0?(j.L===0?R.zero:j.cur.t):j.cur.t;
    gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fb);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,prev);gl.drawArrays(gl.TRIANGLES,0,3);R.G.draws++;
    j.cur=dst;j.k++;budget--;if(j.k>=ITERS[j.L]){j.L++;j.k=0;if(j.L>=LEVELS.length){R.G.target(g.sol);R.P.copy.use().t('uT',j.cur.t);R.G.full();jobs.shift();p.solving=0;p.d.comb=1;bound=null;if(p.pend){p.pend=0;requestSolve(p);}}}}}
function combine(p){const g=p.gpu,b=p.strokes.filter(s=>s.k===5&&s.pts.length>1).slice(-6),arr=new Float32Array(24),am=new Float32Array(6);
  b.forEach((s,i)=>{const a=s.pts[0],c=s.pts[s.pts.length-1];arr.set([a[0],a[1],c[0],c[1]],i*4);am[i]=.9;});
  R.G.target(g.tgt);R.P.comb.use().t('uSol',g.sol.t).t('uSdf',g.sdf.t).t('uSrc',g.src.t).f('uInfl',p.infl).f('uBack',p.back).f('uSheet',p.kind==='sheet'?1:0).f('uFold',.045).f('uImgK',p.img?(p.imgK??5):0).f('uPartK',p.partK).f('uFront',p.front)
    .fv('uBend',arr,4).fv('uBendA',am,1).i('uNB',b.length);R.G.full();
  if(p.fresh){for(const d of [g.dA,g.dB]){R.G.target(d);R.gl.clearColor(0,0,0,0);R.gl.clear(R.gl.COLOR_BUFFER_BIT);}p.fresh=0;}p.morphT=1.6;}
function morph(p,dt){const g=p.gpu;R.G.target(g.dB);R.P.morph.use().t('uA',g.dA.t).t('uB',g.tgt.t).f('uK',1-Math.exp(-dt*6));R.G.full();const t=g.dA;g.dA=g.dB;g.dB=t;p.morphT-=dt;}
function updatePatches(dt){for(const p of S.patches){gpu(p);if(p.d.sdf){patchSDF(p);p.d.sdf=0;p.d.solve=1;}if(p.d.src){patchSrc(p);p.d.src=0;p.d.solve=1;p.gpu.ribDirty=1;}
  if(p.d.img||p.d.part){patchImg(p);p.d.img=p.d.part=0;p.d.solve=1;}if(p.d.solve){requestSolve(p);p.d.solve=0;}}
  runJobs();for(const p of S.patches){if(p.d.comb&&!p.solving){combine(p);p.d.comb=0;}if(p.morphT>0)morph(p,dt);if(p.gpu.ribDirty||!p.gpu.rib)ribbons(p);}}

// ---------- кадр ----------
function frame(dt){
  const gl=R.gl,G=R.G;G.draws=0;sizeTargets();updCam(dt);S.t+=dt;S.idle+=dt;S.glitch=Math.max(0,S.glitch-dt*1.5);S.flash=Math.max(0,S.flash-dt*1.2);
  updatePatches(dt);animUpdate(dt);
  if(S.patches.length){let mn=1e9;for(const p of S.patches)mn=Math.min(mn,p.O[1]-p.S*.62);S.floorY+=(Math.min(-.4,mn-.08)-S.floorY)*(1-Math.exp(-dt*1.5));}
  const cf=camFrame();
  G.target(R.scene);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
  R.P.bg.use().m('uIVP',cf.IVP).f('uEye',...cf.eye).f('uT',S.t).f('uFloor',S.floorY).f('uCtr',...S.view.tgt);G.full();
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);drawPatches(cf,false);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);drawRibbons(cf);drawImages(cf);drawBones(cf);
  R.P.dust.use().m('uVP',cf.VP).f('uT',S.t).f('uPx',R.scene.h*.006).f('uCtr',...S.view.tgt);gl.bindVertexArray(R.dustVao);gl.drawArrays(gl.POINTS,0,600);G.draws++;
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  const bloom=R.frames>40;
  if(bloom){G.target(R.br);R.P.bright.use().t('uT',R.scene.t);G.full();G.target(R.b1);R.P.blur.use().t('uT',R.br.t).f('uD',1.5/R.br.w,0).f('uSig',4);G.full();G.target(R.b2);R.P.blur.use().t('uT',R.b1.t).f('uD',0,1.5/R.br.h).f('uSig',4);G.full();}
  G.target(null);R.P.post.use().t('uS',R.scene.t).t('uBl',bloom?R.b2.t:R.zero).f('uT',S.t).f('uAb',.018+.01*Math.sin(S.t*.4)+S.glitch*.05).f('uGrain',.045).f('uGl',S.glitch).f('uBloom',bloom?.85:0).f('uRes',canvas.width,canvas.height);G.full();
  R.frames++;S.frames++;
}
function drawPatches(cf,pick){const gl=R.gl,pr=R.P.patch.use();gl.bindVertexArray(R.gridVao);
  pr.m('uVP',cf.VP).f('uT',S.t).f('uCell',1/(GRID-1)).f('uEye',...cf.eye).f('uFog',.03,.05,.08).f('uFogD',.09).f('uPick',pick?1:0);
  S.patches.forEach((p,i)=>{if(!p.gpu)return;pr.use();rigBind(pr,p);pr.t('uDisp',p.gpu.dA.t).t('uSdf',p.gpu.sdf.t).f('uO',...p.O).f('uR',...p.R).f('uU',...p.U).f('uN',...p.N).f('uS',p.S).f('uSeed',p.seed).f('uCol',...p.color)
    .f('uSheet',p.kind==='sheet'?1:0).f('uId',i).f('uFlash',Math.max(0,1-(S.t-p.born)*.8)*.6);gl.drawElementsInstanced(gl.TRIANGLES,R.gridN,gl.UNSIGNED_SHORT,0,p.kind==='sheet'?1:2);R.G.draws++;});}
function drawRibbons(cf){const gl=R.gl,pr=R.P.rib.use();gl.bindVertexArray(R.segVao);pr.m('uVP',cf.VP).f('uView',R.scene.w*.5,R.scene.h*.5).f('uT',S.t);
  for(const p of S.patches){const g=p.gpu;if(!g||!g.ribN)continue;bindRib(g.rib);pr.use();rigBind(pr,p);pr.t('uDisp',g.dA.t).f('uO',...p.O).f('uR',...p.R).f('uU',...p.U).f('uN',...p.N).f('uS',p.S).f('uScreen',0).f('uW',R.scene.h*.0035).f('uA',.5);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,g.ribN);R.G.draws++;}
  const L=S.live;if(L&&L.kind===0&&L.pts.length>1){const nd=L.pts.map(q=>[q[0]/innerWidth*2-1,1-q[1]/innerHeight*2]);const a=segArr(nd,0,S.t);gl.bindBuffer(gl.ARRAY_BUFFER,R.segBuf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);bindRib(R.segBuf);
    pr.use().f('uSkin',0).t('uDisp',R.zero).f('uScreen',1).f('uW',R.scene.h*.006).f('uA',1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,a.length/6);R.G.draws++;}}
function bindRib(buf){const gl=R.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,0);gl.vertexAttribPointer(2,2,gl.FLOAT,false,24,16);}
function drawImages(cf){for(const im of S.images){const a=1-Math.min(1,(performance.now()-im.shownW)/3200);if(a<=0||!im.gpu||im.gpu.gen!==R.gen||!im.plane)continue;const pl=im.plane;
  R.P.img.use().m('uVP',cf.VP).f('uO',...pl.O).f('uR',...pl.R).f('uU',...pl.U).f('uWH',pl.w,pl.h).t('uImg',im.gpu.tex).f('uA',a*a).f('uPaper',.9);R.G.full();}}

// ---------- выбор точки на поверхности: без readPixels, по контуру патча (луч → плоскость на оценённой высоте) ----------
function segDist(L,u,v){let d=1e9,c=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length],abx=b[0]-a[0],aby=b[1]-a[1],t=Math.max(0,Math.min(1,((u-a[0])*abx+(v-a[1])*aby)/(abx*abx+aby*aby||1e-12))),x=a[0]+abx*t-u,y=a[1]+aby*t-v;d=Math.min(d,x*x+y*y);
  if((a[1]>v)!==(b[1]>v)&&u<a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]))c++;}return[Math.sqrt(d),c];}
function inside(p,u,v){let d=1e9,c=0;for(const L of p.loops){const r=segDist(L,u,v);d=Math.min(d,r[0]);c+=r[1];}return(c&1)?d:-d;}
function rin(p){if(p.rin)return p.rin;let m=.02;for(let j=1;j<24;j++)for(let i=1;i<24;i++){const d=inside(p,i/24,j/24);if(d>m)m=d;}return p.rin=m;}
function estZ(p,d){const R=rin(p),q=Math.min(d,R);return(p.kind==='sheet'?.3:1)*p.infl*Math.sqrt(Math.max(0,q*(2*R-q)));}
function pick(x,y,cf){const dir=rayAt(cf,x,y);let best=null;
  for(const p of S.patches){let z=0,uv=null,P=null;for(let k=0;k<3;k++){const P0=V3.add(p.O,V3.mul(p.N,z*p.S));P=hitPlane(cf.eye,dir,P0,p.N);if(!P)break;const q=V3.sub(P,P0);uv=[V3.dot(q,p.R)/p.S+.5,V3.dot(q,p.U)/p.S+.5];const d=inside(p,uv[0],uv[1]);if(d<=0){P=null;break;}z=estZ(p,d);}
    if(!P)continue;const t=V3.dot(V3.sub(P,cf.eye),dir);if(!best||t<best.t)best={t,pos:P,p,z};}
  return best;}

// ---------- штрихи ----------
function beginStroke(x,y){const cf=camFrame(),hit=pick(x,y,cf);S.idle=0;
  if(S.tool==='contour'){const O=hit?hit.pos:S.cam.tgt.slice();S.live={kind:0,pts:[[x,y]],cf,host:hit?hit.p:null,plane:{O,N:V3.mul(cf.fwd,-1),R:cf.right,U:cf.up}};return true;}
  if(!hit)return false;const k=S.tool==='ridge'?1:S.tool==='valley'?2:S.tool==='fold'?(S.foldSign>0?3:4):5;
  const p=hit.p,st={k,pts:[],t:S.t};p.strokes.push(st);S.live={kind:k,p,st,cf,off:hit.z};addPt(x,y);return true;}
function toUV(p,x,y,cf,off){const d=rayAt(cf,x,y),P0=V3.add(p.O,V3.mul(p.N,(off||0)*p.S)),h=hitPlane(cf.eye,d,P0,p.N);if(!h)return null;const q=V3.sub(h,P0);return[V3.dot(q,p.R)/p.S+.5,V3.dot(q,p.U)/p.S+.5];}
function addPt(x,y){const L=S.live;if(!L)return;S.idle=0;if(L.kind===0){const l=L.pts[L.pts.length-1];if(Math.hypot(x-l[0],y-l[1])>=3)L.pts.push([x,y]);return;}
  const uv=toUV(L.p,x,y,L.cf,L.off);if(!uv)return;const pts=L.st.pts,l=pts[pts.length-1];if(!l||Math.hypot(uv[0]-l[0],uv[1]-l[1])>.006){pts.push(uv);L.p.d.src=1;if(L.kind===5)L.p.d.comb=1;}}
function endStroke(cancel){const L=S.live;S.live=null;if(!L)return;
  if(L.kind===0){if(cancel)return;let len=0;for(let i=1;i<L.pts.length;i++)len+=Math.hypot(L.pts[i][0]-L.pts[i-1][0],L.pts[i][1]-L.pts[i-1][1]);if(L.pts.length<8||len<60)return;
    const pl=L.plane,pts=[];for(const q of L.pts){const h=hitPlane(L.cf.eye,rayAt(L.cf,q[0],q[1]),pl.O,pl.N);if(h){const r=V3.sub(h,pl.O);pts.push([V3.dot(r,pl.R),V3.dot(r,pl.U)]);}}
    if(pts.length<8)return;addPatchFromPlane([smoothLoop(resample(pts,140),2)],pl,{host:L.host});sound(70);return;}
  if(cancel||L.st.pts.length<2){L.p.strokes.splice(L.p.strokes.indexOf(L.st),1);L.p.d.src=1;L.p.d.comb=1;return;}
  S.undo.push({t:'stroke',p:L.p,s:L.st});L.p.d.src=1;L.p.d.comb=1;sound(L.kind===3||L.kind===4?55:85);}
function addPatchFromPlane(loops,pl,opt){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const L of loops)for(const q of L){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,Sz=Math.max(x1-x0,y1-y0)*1.22+1e-3,O=V3.add(pl.O,V3.add(V3.mul(pl.R,cx),V3.mul(pl.U,cy)));
  const uvl=loops.map(L=>L.map(q=>[(q[0]-cx)/Sz+.5,(q[1]-cy)/Sz+.5]));
  const p=newPatch(Object.assign({O,R:pl.R,U:pl.U,N:pl.N,S:Sz,loops:uvl,dom:{cx,cy,Sz}},opt));S.patches.push(p);S.undo.push({t:'patch',p});p.rin=0;
  S.cam.tgt=V3.lerp(S.cam.tgt,O,S.patches.length===1?1:.5);S.glitch=Math.max(S.glitch,.35);return p;}
function resample(pts,n){const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const T=L[L.length-1]||1,o=[];let j=0;
  for(let i=0;i<n;i++){const s=i/n*T;while(j<L.length-2&&L[j+1]<s)j++;const t=(s-L[j])/((L[j+1]-L[j])||1);o.push([pts[j][0]+(pts[j+1][0]-pts[j][0])*t,pts[j][1]+(pts[j+1][1]-pts[j][1])*t]);}return o;}
function smoothLoop(p,it){for(let k=0;k<it;k++){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}p=o;}
  return p.length>400?resample(p.concat([p[0]]),400):p;}
function undo(){const a=S.undo.pop();if(!a)return;if(a.t==='patch'){freeGpu(a.p);S.patches.splice(S.patches.indexOf(a.p),1);}else if(a.t==='stroke'){const i=a.p.strokes.indexOf(a.s);if(i>=0)a.p.strokes.splice(i,1);a.p.d.src=1;a.p.d.comb=1;}sound(50);S.glitch=.25;}
function clearAll(){S.patches.forEach(freeGpu);S.patches=[];S.undo=[];S.images=[];S.fin=null;S.cam.tgt=[0,.35,0];}
