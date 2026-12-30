// ===== v1.1 слой «Оживить»: скелет из частей фигуры, веса, процедурные движения, анимированный GLB =====
// Идея из Monster Mash (Google, Apache-2.0): надутую по эскизу форму сразу анимируют, не строя модель заново.
// У них — ручные точки и ARAP; здесь — автоматический скелет по частям фигуры (толстое ядро = тело, голова; тонкие отростки = руки, ноги, хвост,
// splitByThickness из разбора рисунка) и линейное смешивание костей (LBS) в вершинном шейдере.
// Процессор работает один раз на патч (растр 96×96, геодезические полосы, диффузия весов); в кадре — до 16 матриц на патч, вся сетка — на видеокарте.
const RN=96,MAXB=16,TAU=Math.PI*2;
// режимы: период P (с), все синусы — целые гармоники 2π/P, поэтому клип для GLB замыкается без шва
const MODES={breathe:{P:8},walk:{P:1.2},wave:{P:1.6},dance:{P:2},look:{P:8}};
S.anim={mode:'still',w:{breathe:0,walk:0,wave:0,dance:0,look:0},hold:1,bones:0,boneT:0,on:0,open:0};

// ---------- 4×4 по столбцам ----------
const MX={id(){const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m;},
  tr(x,y,z){const m=MX.id();m[12]=x;m[13]=y;m[14]=z;return m;},
  rot(rx,ry,rz){const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz),m=MX.id();// Rz·Ry·Rx
    m[0]=cz*cy;m[1]=sz*cy;m[2]=-sy;m[4]=cz*sy*sx-sz*cx;m[5]=sz*sy*sx+cz*cx;m[6]=cy*sx;m[8]=cz*sy*cx+sz*sx;m[9]=sz*sy*cx-cz*sx;m[10]=cy*cx;return m;},
  about(h,A){const m=Float32Array.from(A);for(let r=0;r<3;r++)m[12+r]=A[12+r]+h[r]-(A[r]*h[0]+A[4+r]*h[1]+A[8+r]*h[2]);return m;},// T(h)·A·T(−h)
  sc(x,y,z){const m=MX.id();m[0]=x;m[5]=y;m[10]=z;return m;},
  ap(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];},
  quat(m){const t=m[0]+m[5]+m[10];let x,y,z,w;// матрица поворота → кватернион
    if(t>0){const s=Math.sqrt(t+1)*2;w=.25*s;x=(m[6]-m[9])/s;y=(m[8]-m[2])/s;z=(m[1]-m[4])/s;}
    else if(m[0]>m[5]&&m[0]>m[10]){const s=Math.sqrt(1+m[0]-m[5]-m[10])*2;w=(m[6]-m[9])/s;x=.25*s;y=(m[4]+m[1])/s;z=(m[8]+m[2])/s;}
    else if(m[5]>m[10]){const s=Math.sqrt(1+m[5]-m[0]-m[10])*2;w=(m[8]-m[2])/s;x=(m[4]+m[1])/s;y=.25*s;z=(m[9]+m[6])/s;}
    else{const s=Math.sqrt(1+m[10]-m[0]-m[5])*2;w=(m[1]-m[4])/s;x=(m[8]+m[2])/s;y=(m[9]+m[6])/s;z=.25*s;}const l=Math.hypot(x,y,z,w)||1;return[x/l,y/l,z/l,w/l];}};
// рамка патча: локальные единицы (u−.5, v−.5, z) → мир; обратная (R,U,N ортонормальны)
function frameOf(p){const F=MX.id(),S=p.S;F[0]=p.R[0]*S;F[1]=p.R[1]*S;F[2]=p.R[2]*S;F[4]=p.U[0]*S;F[5]=p.U[1]*S;F[6]=p.U[2]*S;F[8]=p.N[0]*S;F[9]=p.N[1]*S;F[10]=p.N[2]*S;F[12]=p.O[0];F[13]=p.O[1];F[14]=p.O[2];return F;}
function frameInv(p){const I=MX.id(),S=p.S,O=p.O;for(let c=0;c<3;c++){I[c*4]=p.R[c]/S;I[c*4+1]=p.U[c]/S;I[c*4+2]=p.N[c]/S;}
  I[12]=-V3.dot(O,p.R)/S;I[13]=-V3.dot(O,p.U)/S;I[14]=-V3.dot(O,p.N)/S;return I;}

// ---------- силуэт патча → маска 96×96 (строка j = v, вверх) ----------
function rigMask(p){const N=RN,m=new Uint8Array(N*N);
  for(let j=0;j<N;j++){const v=(j+.5)/N,xs=[];for(const L of p.loops)for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];if((a[1]>v)!==(b[1]>v))xs.push(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const i0=Math.max(0,Math.ceil(xs[k]*N-.5)),i1=Math.min(N-1,Math.floor(xs[k+1]*N-.5));for(let i=i0;i<=i1;i++)m[j*N+i]=1;}}
  return m;}
const PX=(i)=>[(i%RN+.5)/RN,((i/RN|0)+.5)/RN];
function centroid(list){let x=0,y=0;for(const i of list){x+=i%RN;y+=i/RN|0;}const n=list.length||1;return[(x/n+.5)/RN,(y/n+.5)/RN];}
// геодезическое расстояние внутри метки от затравок (4 соседа)
function geo(lab,k,seeds){const N=RN,d=new Int32Array(N*N).fill(-1),q=new Int32Array(N*N);let h=0,t=0;for(const s of seeds){if(d[s]<0){d[s]=0;q[t++]=s;}}
  while(h<t){const i=q[h++],x=i%N;for(const j of[i-1,i+1,i-N,i+N]){if(j<0||j>=N*N||Math.abs(j%N-x)>1||d[j]>=0||lab[j]!==k)continue;d[j]=d[i]+1;q[t++]=j;}}return d;}

// ---------- скелет ----------
// сборка скелета по шагам: в кадре не больше ~5 мс, картинка не замирает (генератор, следующий шаг — в следующем кадре)
function buildRig(p){const g=buildRigG(p);let r;do r=g.next();while(!r.done);return r.value;}
function* buildRigG(p){const N=RN,M=rigMask(p);let cnt=0;for(let i=0;i<N*N;i++)cnt+=M[i];if(cnt<30)return null;yield;
  const sp=splitByThickness(M,N,N,new Int32Array(N*N),1);yield;const bones=[],asg=new Int16Array(N*N).fill(-1);
  const B=(o)=>{bones.push(Object.assign({j:0,side:1,ph:0,depth:0,par:-1},o));return bones.length-1;};
  const rig={bones,asg,mask:M,side:0,headDir:1,blob:0,nArm:0,nLeg:0};
  if(sp.n<=1){// одна часть: длинная → позвоночник из двух цепочек (червь, змея, рыба), круглая → одна кость (желе: дыхание, прыжки, сплющивание)
    const ins=[];for(let i=0;i<N*N;i++)if(M[i])ins.push(i);const c=centroid(ins);let a=0,b=0,cc=0;for(const i of ins){const q=PX(i),x=q[0]-c[0],y=q[1]-c[1];a+=x*x;b+=y*y;cc+=x*y;}
    const ang=.5*Math.atan2(2*cc,a-b),e=[Math.cos(ang),Math.sin(ang)],tr=a+b,det=a*b-cc*cc,l1=tr/2+Math.sqrt(Math.max(0,tr*tr/4-det)),l2=Math.max(1e-9,tr/2-Math.sqrt(Math.max(0,tr*tr/4-det)));
    const root=B({h:c,t:[c[0],c[1]+.05],role:'root'});
    if(Math.sqrt(l1/l2)<2.3){rig.blob=1;for(const i of ins)asg[i]=root;}
    else{let s0=1e9,s1=-1e9;const s=new Float32Array(N*N);for(const i of ins){const q=PX(i);s[i]=(q[0]-c[0])*e[0]+(q[1]-c[1])*e[1];s0=Math.min(s0,s[i]);s1=Math.max(s1,s[i]);}
      const band=(v,w)=>{const L=ins.filter(i=>Math.abs(s[i]-v)<w);return L.length?centroid(L):[c[0]+e[0]*v,c[1]+e[1]*v];};
      for(const sg of[1,-1]){const end=sg>0?s1:s0,J=[c,band(end*.45,Math.abs(end)*.08),band(end*.85,Math.abs(end)*.1)];let par=root;
        for(let k=0;k<2;k++)par=B({h:J[k],t:J[k+1],par,role:'tail',j:k,side:sg,ph:sg>0?0:Math.PI});}
      for(const i of ins){const v=s[i],sg=v>=0?1:-1,f=v/(sg>0?s1:s0);asg[i]=f<.16?root:root+(sg>0?1:3)+(f<.6?0:1);}}
    return yield* finishRig(p,rig);}
  // части: метка → пиксели
  const P=new Map();for(let i=0;i<N*N;i++){const k=sp.id[i];if(!k)continue;if(!P.has(k))P.set(k,{k,px:[],core:0});P.get(k).px.push(i);}
  for(const q of sp.parts)if(P.has(q.k))P.get(q.k).core=q.core?1:0;
  const parts=[...P.values()].filter(q=>q.px.length>3);parts.forEach(q=>q.c=centroid(q.px));
  const root=parts.filter(q=>q.core).sort((a,b)=>b.px.length-a.px.length)[0]||parts.sort((a,b)=>b.px.length-a.px.length)[0];
  // соседство частей через шов (шов 2 пикселя → окно 7×7)
  const touch=new Map();const lab=sp.id;
  const seenM=new Uint8Array(64);
  for(let i=0;i<N*N;i++){const a=lab[i];if(!a)continue;const x=i%N,y=i/N|0,seen=[];
    for(let dy=-3;dy<=3;dy++){const Y=y+dy;if(Y<0||Y>=N)continue;for(let dx=-3;dx<=3;dx++){const X=x+dx;if(X<0||X>=N)continue;const b=lab[Y*N+X];if(b&&b!==a&&!seenM[b]){seenM[b]=1;seen.push(b);}}}
    for(const b of seen)seenM[b]=0;
    for(const b of seen){const key=a*64+b;if(!touch.has(key))touch.set(key,[]);touch.get(key).push(i);}}
  yield;
  // дерево от тела (обход в ширину по силе контакта)
  const par=new Map([[root.k,0]]),order=[root],qq=[root];
  while(qq.length){const a=qq.shift();const nb=parts.filter(q=>!par.has(q.k)&&touch.has(q.k*64+a.k)).sort((x,y)=>touch.get(y.k*64+a.k).length-touch.get(x.k*64+a.k).length);
    for(const q of nb){par.set(q.k,a.k);order.push(q);qq.push(q);}}
  for(const q of parts)if(!par.has(q.k)){par.set(q.k,root.k);order.push(q);}// островки — к телу
  // разрыв: части касаются, но не растут одна из другой (кисть прижата к бедру) — веса через такой шов не текут, перепонка не тянется
  const tear=new Uint8Array(N*N);for(const[key,L]of touch){const a=key>>6,b=key&63;if(par.get(a)===b||par.get(b)===a)continue;for(const i of L)tear[i]=1;}
  for(let it=0;it<2;it++){const t2=tear.slice();for(let i=0;i<N*N;i++)if(tear[i]&&M[i]){const x=i%N;for(const j of[i-1,i+1,i-N,i+N])if(j>=0&&j<N*N&&Math.abs(j%N-x)<=1&&M[j])t2[j]=1;}tear.set(t2);}
  rig.tear=tear;
  yield;
  // геометрия каждой части: точка крепления, геодезические полосы, длина, толщина
  for(const q of order){if(q===root)continue;yield;const pk=par.get(q.k);let seeds=touch.get(q.k*64+pk);
    if(!seeds||!seeds.length){let bi=q.px[0],bd=1e9;const rc=root.c;for(const i of q.px){const z=PX(i),d=Math.hypot(z[0]-rc[0],z[1]-rc[1]);if(d<bd){bd=d;bi=i;}}seeds=[bi];}
    q.d=geo(lab,q.k,seeds);let dm=1;for(const i of q.px)dm=Math.max(dm,q.d[i]);q.dmax=dm;q.att=centroid(seeds);
    const tipL=q.px.filter(i=>q.d[i]>=dm*.9);q.tip=centroid(tipL.length?tipL:q.px);q.ratio=dm/Math.max(1,q.px.length/dm);
    q.nb=q.core?1:q.ratio>5?3:q.ratio>2.2?2:1;}
  // не больше 16 костей: тело — 2, остальным урезаем звенья, потом самые мелкие части отдаём родителю
  const rest=order.filter(q=>q!==root);const sum=()=>3+rest.reduce((a,q)=>a+(q.drop?0:q.nb),0);
  while(sum()>MAXB){const c=rest.filter(q=>!q.drop&&q.nb>1).sort((a,b)=>a.px.length-b.px.length)[0];if(c)c.nb--;else{const d=rest.filter(q=>!q.drop).sort((a,b)=>a.px.length-b.px.length)[0];if(!d)break;d.drop=1;}}
  // тело: таз и грудь; «вверх» — к голове, если голова есть
  const rc=root.c;let ys=[1e9,-1e9],xs=[1e9,-1e9];for(const i of root.px){const z=PX(i);ys=[Math.min(ys[0],z[1]),Math.max(ys[1],z[1])];xs=[Math.min(xs[0],z[0]),Math.max(xs[1],z[0])];}
  const Ht=Math.max(.02,ys[1]-ys[0]),Wt=Math.max(.02,xs[1]-xs[0]);rig.side=Wt/Ht>1.35?1:0;
  const kids=rest.filter(q=>par.get(q.k)===root.k&&!q.drop);
  let head=kids.filter(q=>q.core).sort((a,b)=>b.px.length-a.px.length)[0];
  if(!head){const up=kids.filter(q=>q.att[1]>rc[1]+Ht*.12&&(q.tip[1]-q.att[1])>.5*Math.hypot(q.tip[0]-q.att[0],q.tip[1]-q.att[1])&&q.ratio<2.6).sort((a,b)=>b.px.length-a.px.length)[0];if(up){head=up;up.nb=1;}}
  // шея: тонкая часть, за которой идёт ядро-голова
  let neck=null;if(!head){const nk=kids.find(q=>rest.some(z=>z.core&&par.get(z.k)===q.k));if(nk){neck=nk;head=rest.find(z=>z.core&&par.get(z.k)===nk.k);}}
  const hp=head?head.att:[rc[0],rc[1]+1];let up=V3.norm([hp[0]-rc[0],hp[1]-rc[1],0]);if(!head)up=[0,1,0];
  rig.headDir=head&&rig.side?Math.sign(head.c[0]-rc[0])||1:1;
  const half=Math.max(Ht,Wt)*.5;
  const pelvis=B({h:rc,t:[rc[0]-up[0]*half,rc[1]-up[1]*half],role:'root'});
  const chest=B({h:rc,t:[rc[0]+up[0]*half,rc[1]+up[1]*half],role:'chest',par:pelvis,depth:1});
  let topP=0;for(const i of root.px){const z=PX(i);topP=Math.max(topP,(z[0]-rc[0])*up[0]+(z[1]-rc[1])*up[1]);}
  // голова слилась с телом (сгорбленное существо, груша): верх тела становится головой — ей можно кивать и оглядываться
  const vh=!head&&!rig.side&&topP>.04?B({h:[rc[0]+up[0]*topP*.62,rc[1]+up[1]*topP*.62],t:[rc[0]+up[0]*topP,rc[1]+up[1]*topP],role:'head',par:chest,depth:2}):-1;
  for(const i of root.px){const z=PX(i),pr=(z[0]-rc[0])*up[0]+(z[1]-rc[1])*up[1];asg[i]=vh>=0&&pr>topP*.62?vh:pr>0?chest:pelvis;}
  // роли: голова, руки, ноги, хвост/уши; у потомков роль и номер звена продолжаются
  const role=new Map(),side=new Map();
  for(const q of order){if(q===root||q.drop)continue;const pk=par.get(q.k),pq=P.get(pk),dx=q.tip[0]-q.att[0],dy=q.tip[1]-q.att[1],dl=Math.hypot(dx,dy)||1,rel=q.att[1]-rc[1];
    let r;if(q===head)r='head';else if(q===neck)r='neck';else if(pq!==root)r=pq===head?'ear':(role.get(pk)==='neck'?'head':role.get(pk)||'tail');
    else{const rr=(q.att[1]-ys[0])/Ht;// высота крепления на теле: 0 низ, 1 верх
      if(!rig.side&&rr>.28)r=dy/dl>.75&&Math.abs(q.att[0]-rc[0])<Wt*.22?'ear':'arm';else if(dy/dl<-.3&&rr<.62)r='leg';else r='tail';}
    role.set(q.k,r);let sd=Math.sign(q.att[0]-rc[0]);if(Math.abs(q.att[0]-rc[0])<.02)sd=Math.sign(q.tip[0]-rc[0]);side.set(q.k,sd||1);}
  const legs=order.filter(q=>role.get(q.k)==='leg'&&par.get(q.k)===root.k).sort((a,b)=>a.att[0]-b.att[0]);legs.forEach((q,i)=>q.ph=(i%2)*Math.PI);
  let ti=0;const lastBone=new Map([[root.k,null]]);
  for(const q of order){if(q===root)continue;const pk=par.get(q.k);
    if(q.drop){const pb=lastBone.get(pk);for(const i of q.px)asg[i]=pb!=null?pb:chest;lastBone.set(q.k,pb);continue;}
    let pb;if(pk===root.k)pb=(q.att[0]-rc[0])*up[0]+(q.att[1]-rc[1])*up[1]>0?chest:pelvis;
    else{const cand=bones.map((b,i)=>i).filter(i=>bones[i].k===pk);let bd=1e9;pb=lastBone.get(pk)??chest;for(const i of cand){const b=bones[i],d=segD(q.att,b.h,b.t);if(d<bd){bd=d;pb=i;}}}
    const r=role.get(q.k),sd=side.get(q.k),pbj=bones[pb]&&bones[pb].k===pk&&(r===bones[pb].role)?bones[pb].j+1:0;
    const ph=r==='leg'?(q.ph??0):r==='arm'?(sd>0?0:Math.PI):r==='head'||r==='neck'?0:(ti++)*1.3;
    // суставы — центры геодезических полос: идут по середине руки, а не по краю
    const J=[q.att];for(let s=1;s<q.nb;s++){const v=s/q.nb*q.dmax,w=Math.max(1.5,q.dmax*.08),L=q.px.filter(i=>Math.abs(q.d[i]-v)<w);J.push(L.length?centroid(L):q.att);}J.push(q.tip);
    const ids=[];let pp=pb;for(let s=0;s<q.nb;s++){pp=B({h:J[s],t:J[s+1],par:pp,role:r,side:sd,j:pbj+s,ph,k:q.k,depth:bones[pb].depth+1+s});ids.push(pp);}
    for(const i of q.px){const d=Math.max(0,q.d[i]);asg[i]=ids[Math.min(q.nb-1,Math.floor(d/(q.dmax+1e-6)*q.nb))];}
    lastBone.set(q.k,ids[ids.length-1]);}
  rig.nArm=bones.filter(b=>b.role==='arm'&&b.j===0).length;rig.nLeg=bones.filter(b=>b.role==='leg'&&b.j===0).length;
  return yield* finishRig(p,rig);}
function segD(p,a,b){const abx=b[0]-a[0],aby=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*abx+(p[1]-a[1])*aby)/(abx*abx+aby*aby||1e-12)));return Math.hypot(a[0]+abx*t-p[0],a[1]+aby*t-p[1]);}
// веса: метка кости → заполнение шва → диффузия только внутри силуэта (через суставы, но не через щель между рукой и телом) → 4 сильнейших → наружу ближайшим
function* finishRig(p,rig){const N=RN,NN=N*N,M=rig.mask,a=rig.asg,nb=rig.bones.length,q=new Int32Array(NN);let h=0,t=0;
  for(let i=0;i<NN;i++)if(M[i]&&a[i]>=0)q[t++]=i;
  while(h<t){const i=q[h++],x=i%N;for(const j of[i-1,i+1,i-N,i+N]){if(j<0||j>=NN||Math.abs(j%N-x)>1||!M[j]||a[j]>=0)continue;a[j]=a[i];q[t++]=j;}}
  let w=new Float32Array(NN*nb),w2=new Float32Array(NN*nb);for(let i=0;i<NN;i++)if(M[i])w[i*nb+Math.max(0,a[i])]=1;
  const T=rig.tear,pk=b=>rig.bones[b].k??-1;
  // соседи считаются один раз (а не в каждом из 10 шагов): сборка скелета ~в 3 раза быстрее
  const nbr=new Int32Array(NN*4).fill(-1),cn=new Uint8Array(NN);
  for(let i=0;i<NN;i++){if(!M[i])continue;const x=i%N,y=i/N|0,c4=[x>0?i-1:-1,x<N-1?i+1:-1,y>0?i-N:-1,y<N-1?i+N:-1];
    for(const j of c4){if(j<0||!M[j])continue;if(T&&(T[i]||T[j])&&pk(Math.max(0,a[i]))!==pk(Math.max(0,a[j])))continue;nbr[i*4+cn[i]++]=j;}}
  yield;
  for(let it=0;it<10;it++){if(it&1)yield;for(let i=0;i<NN;i++){if(!M[i])continue;const o=i*nb,k=cn[i],inv=1/(2+k);
      for(let b=0;b<nb;b++){let s=w[o+b]*2;for(let q=0;q<k;q++)s+=w[nbr[i*4+q]*nb+b];w2[o+b]=s*inv;}}const z=w;w=w2;w2=z;}
  yield;
  // 4 сильнейшие кости на пиксель: порог = 4-й по величине вес (без сортировки и массивов)
  for(let i=0;i<NN;i++){if(!M[i])continue;const o=i*nb;let t0=0,t1=0,t2=0,t3=0;
    for(let b=0;b<nb;b++){const v=w[o+b];if(v>t3){if(v>t0){t3=t2;t2=t1;t1=t0;t0=v;}else if(v>t1){t3=t2;t2=t1;t1=v;}else if(v>t2){t3=t2;t2=v;}else t3=v;}}
    const th=Math.max(.004,t3);let s=0,kept=0;for(let b=0;b<nb;b++){const v=w[o+b];if(v>=th&&kept<4){kept++;s+=v;}else w[o+b]=0;}for(let b=0;b<nb;b++)w[o+b]=s>0?w[o+b]/s:0;}
  yield;
  // снаружи — копия ближайшего пикселя внутри (вершины края прилипают к контуру и берут его веса)
  const src=new Int32Array(NN).fill(-1);h=0;t=0;for(let i=0;i<NN;i++)if(M[i]){src[i]=i;q[t++]=i;}
  while(h<t){const i=q[h++],x=i%N;for(const j of[i-1,i+1,i-N,i+N]){if(j<0||j>=NN||Math.abs(j%N-x)>1||src[j]>=0)continue;src[j]=src[i];q[t++]=j;}}
  for(let i=0;i<NN;i++)if(!M[i]&&src[i]>=0)for(let b=0;b<nb;b++)w[i*nb+b]=w[src[i]*nb+b];
  rig.w=w;rig.nb=nb;rig.cur=new Float32Array(nb*9);rig.tgt=new Float32Array(nb*9);rig.W=new Float32Array(MAXB*16);rig.Mw=[];for(let b=0;b<MAXB;b++)rig.W.set(MX.id(),b*16);
  rig.bytes=new Uint8Array(4*NN*4);for(let i=0;i<NN;i++)for(let b=0;b<nb;b++)rig.bytes[(b>>2)*NN*4+i*4+(b&3)]=Math.round(w[i*nb+b]*255);
  rig.bones.forEach(b=>{b.L=[b.h[0]-.5,b.h[1]-.5,0];b.T=[b.t[0]-.5,b.t[1]-.5,0];});
  delete rig.asg;rig.born=S.t;return rig;}
function rigGPU(p){const r=p.rig,gl=R.gl;if(r.gpu&&r.gpu.gen===R.gen)return r.gpu;const N=RN,t=[];
  for(let k=0;k<4;k++){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,r.bytes.subarray(k*N*N*4,(k+1)*N*N*4));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);t.push(x);}
  const tt=gl.createTexture(),td=new Uint8Array(N*N);if(r.tear)for(let i=0;i<N*N;i++)td[i]=r.tear[i]?255:0;gl.bindTexture(gl.TEXTURE_2D,tt);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,N,N,0,gl.RED,gl.UNSIGNED_BYTE,td);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);t.push(tt);
  return r.gpu={gen:R.gen,t};}
function rigBind(pr,p){const r=p.rig,on=r&&S.anim.on&&r.live;pr.f('uSkin',on?1:0);if(!on)return;const g=rigGPU(p);pr.t('uW0',g.t[0]).t('uW1',g.t[1]).t('uW2',g.t[2]).t('uW3',g.t[3]).t('uTear',g.t[4]);if(pr.U.uB!=null)R.gl.uniformMatrix4fv(pr.U.uB,false,r.W);}
// вес кости в точке (u,v) — для экспорта и для привязки приклеенного патча
function rigW(r,u,v,out){const N=RN,x=Math.min(N-1.001,Math.max(0,u*N-.5)),y=Math.min(N-1.001,Math.max(0,v*N-.5)),i=x|0,j=y|0,fx=x-i,fy=y-j,nb=r.nb,k=(j*N+i)*nb;
  for(let b=0;b<nb;b++)out[b]=r.w[k+b]*(1-fx)*(1-fy)+r.w[k+nb+b]*fx*(1-fy)+r.w[k+N*nb+b]*(1-fx)*fy+r.w[k+N*nb+nb+b]*fx*fy;return out;}

// ---------- движения: гармоники, волна по цепочке (каждое звено позже), противовесы ----------
// углы — вокруг осей патча: rx — к зрителю/от него, ry — поворот, rz — в плоскости рисунка; t — секунды
function poseMode(r,m,t,o,k){const P=MODES[m].P,b=TAU/P,sv=r.side,hd=r.headDir,blob=r.blob,noArm=!r.nArm,sin=Math.sin,cos=Math.cos;
  const fwd=(a,c)=>{if(sv)c[2]+=hd*a;else c[0]-=a;};// шаг вперёд: в профиль — в плоскости рисунка, анфас — к зрителю
  for(let i=0;i<r.bones.length;i++){const B=r.bones[i],j=B.j,s=B.side||1,ph=B.ph||0,c=[0,0,0,0,0,0,0,0,0];// rx ry rz tx ty tz sx sy sz
    const role=B.role;
    if(m==='breathe'){const br=sin(2*b*t);
      if(role==='root'){c[4]=.006*br;if(blob){c[7]=.06*br;c[6]=c[8]=-.03*br;c[2]=.03*sin(b*t);}}
      else if(role==='chest'){c[6]=c[8]=.035*br;c[7]=.012*br;c[0]=-.03*br;}
      else if(role==='head'){c[0]=.05*sin(2*b*t-.8);c[1]=.12*sin(b*t+.5);c[2]=.04*sin(b*t);}
      else if(role==='neck'){c[0]=.03*sin(2*b*t-.5);c[1]=.04*sin(b*t+.2);}
      else if(role==='arm'){c[2]=s*.07*sin(2*b*t-.4-.5*j);c[0]=.04*sin(b*t+j+ph);}
      else if(role==='leg'){c[0]=.02*sin(2*b*t+ph);}
      else{const a=.16+.08*j;c[2]=a*sin(3*b*t-.9*j+ph);c[0]=.08*sin(2*b*t-.7*j+ph);}}
    else if(m==='walk'){const w=b*t;
      if(role==='root'){c[4]=blob?.05*(.5-.5*cos(2*w)):.014*cos(2*w);c[2]=.035*sin(w);c[1]=.05*sin(w);if(blob){const g=Math.pow(.5+.5*cos(2*w),3);c[7]=-.09*g+.05*(1-g);c[6]=c[8]=.045*g-.025*(1-g);}}
      else if(role==='chest'){c[1]=-.09*sin(w);c[2]=-.03*sin(w);}
      else if(role==='head'){c[2]=-.02*sin(w);c[0]=.025*sin(2*w-.6);}
      else if(role==='neck'){c[0]=.02*sin(2*w-.3);}
      else if(role==='leg'){if(j===0)fwd(.42*sin(w+ph),c);else{const kb=.6*Math.pow(.5+.5*sin(w+ph-1.2),2);fwd(-kb,c);}}
      else if(role==='arm'){if(j===0){fwd(.35*sin(w+ph),c);c[2]+=s*.05;}else fwd(.18*sin(w+ph-.7)+.12,c);}
      else{const a=.22*(1+.3*j);c[2]=a*sin(w-.8*j+ph);c[0]=.08*sin(2*w-.6*j+ph);}}
    else if(m==='wave'){const w=b*t;
      if(role==='root'){c[4]=.02*sin(w+Math.PI);if(blob){c[2]=.12*sin(w);c[7]=.04*sin(2*w);}}
      else if(role==='chest'){c[0]=.04*sin(w);}
      else if(role==='head'){c[0]=.06*sin(w-1.4);c[2]=.03*sin(w-1.1);}
      else if(role==='neck'){c[0]=.04*sin(w-.9);}
      else if(role==='arm'){if(j===0)c[2]=s*(.55+.7*sin(w));else c[2]=s*.6*sin(w-.9*j);c[0]=.15*sin(w-.5-.4*j);}
      else if(role==='leg'){c[0]=.1*sin(w-1.6-.5*j);c[2]=s*.04*sin(w-1.2);}
      else{const a=(noArm?.6:.35)*(1+.25*j);c[2]=a*sin(w-.9*j+ph*.3);c[0]=.12*sin(w-.7*j);}}
    else if(m==='dance'){const w=b*t;
      if(role==='root'){c[3]=.04*sin(w);c[4]=-.025*(.5+.5*cos(2*w));c[2]=.12*sin(w);c[1]=.15*sin(w+.6);if(blob){const g=.5+.5*cos(2*w);c[7]=-.08*g+.04;c[6]=c[8]=.04*g-.02;}}
      else if(role==='chest'){c[2]=-.16*sin(w-.35);c[1]=-.1*sin(w);}
      else if(role==='head'){c[2]=.12*sin(2*w-.9);c[0]=.08*sin(2*w-.5);}
      else if(role==='neck'){c[2]=.06*sin(2*w-.6);}
      else if(role==='arm'){if(j===0){c[2]=s*(.9+.5*sin(w+s*Math.PI/2));c[0]=.3*sin(2*w+s);}else c[2]=s*.4*sin(2*w-.8*j);}
      else if(role==='leg'){const g=Math.pow(.5+.5*sin(w+ph),2);if(j===0)fwd(.3*g,c);else fwd(-.5*g,c);}
      else{c[2]=.4*sin(2*w-.8*j+ph);c[0]=.1*sin(w-.5*j);}}
    else if(m==='look'){const w=b*t,f=x=>Math.tanh(2.2*sin(x))/Math.tanh(2.2);// поворот с остановками: взгляд задерживается и быстро переводится
      if(role==='root'){c[1]=.12*f(w-1.);if(blob){c[1]=.5*f(w);c[2]=.06*sin(w+1.5);}c[4]=.004*sin(4*w);}
      else if(role==='chest'){c[1]=.3*f(w-.5);c[6]=c[8]=.02*sin(4*w);}
      else if(role==='head'){c[1]=.6*f(w);c[0]=.12*f(2*w+.7);c[2]=.08*sin(w+1.5);}
      else if(role==='neck'){c[1]=.25*f(w-.25);}
      else if(role==='arm'){c[2]=s*.05*sin(4*w-.4-.5*j);c[1]=.06*f(w-.8);}
      else if(role==='leg'){c[0]=.015*sin(4*w+ph);}
      else{c[2]=.3*sin(4*w-.9*j+ph);c[0]=.06*sin(2*w-.6*j);}}
    for(let z=0;z<9;z++)o[i*9+z]+=c[z]*k;}}
// поза → матрицы: FK в локальных единицах патча, потом в мир; сплющивание и дыхание — только на свою кожу, детям не передаётся
function rigMats(p,r,cur){const F=frameOf(p),Fi=frameInv(p),B=r.bones,Ml=[];r.Mw=[];
  for(let i=0;i<B.length;i++){const b=B[i],c=cur.subarray(i*9,i*9+9),R0=MX.about(b.L,MX.rot(c[0],c[1],c[2]));
    const base=b.par<0?MX.tr(c[3],c[4],c[5]):Ml[b.par],Mb=M4.mul(base,R0);Ml.push(Mb);
    const K=(c[6]||c[7]||c[8])?M4.mul(Mb,MX.about(b.L,MX.sc(1+c[6],1+c[7],1+c[8]))):Mb;
    let Wb=M4.mul(F,M4.mul(K,Fi)),Mw=M4.mul(F,M4.mul(Mb,Fi));
    const H=hostM(p);if(H){Wb=M4.mul(H,Wb);Mw=M4.mul(H,Mw);}
    r.W.set(Wb,i*16);r.Mw.push(Mw);}}
// приклеенный патч (новый контур, начатый на форме) идёт за костью патча-хозяина
function hostM(p){const h=p.host;if(!h||!h.rig||!h.rig.Mw||!S.patches.includes(h))return null;
  if(p.hostB==null){const q=V3.sub(p.O,h.O),u=V3.dot(q,h.R)/h.S+.5,v=V3.dot(q,h.U)/h.S+.5,w=rigW(h.rig,u,v,new Float32Array(h.rig.nb));let bi=0;for(let b=1;b<w.length;b++)if(w[b]>w[bi])bi=b;p.hostB=bi;}
  return h.rig.Mw[p.hostB]||null;}
// скелет собирается в паузах между кадрами (requestIdleCallback, в Safari — setTimeout), кусками ≤4 мс: кадры не задерживаются
function rigPump(p){p.rigJob=buildRigG(p);const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:60}):f=>setTimeout(f,0);
  const step=()=>{if(!S.patches.includes(p)||!p.rigJob){p.rigJob=null;return;}const t0=performance.now();let r;do r=p.rigJob.next();while(!r.done&&performance.now()-t0<4);
    if(!r.done){idle(step);return;}p.rigJob=null;p.rig=r.value;if(!p.rig)p.noRig=1;else if(!S.anim.bones)S.anim.boneT=Math.max(S.anim.boneT,2.6);};idle(step);}
function animUpdate(dt){const A=S.anim,live=!!S.live;A.hold+=((live?0:1)-A.hold)*(1-Math.exp(-dt*(live?10:1.4)));
  let tot=0;for(const m in A.w){A.w[m]+=((A.mode===m?1:0)-A.w[m])*(1-Math.exp(-dt*3));if(A.w[m]<1e-4&&A.mode!==m)A.w[m]=0;tot+=A.w[m];}
  A.boneT=Math.max(0,A.boneT-dt);const want=tot>1e-3||A.bones||A.boneT>0;
  if(want&&!S.patches.some(p=>p.rigJob))for(const p of S.patches)if(!p.rig&&!p.noRig){rigPump(p);break;}
  let move=0;
  for(const p of S.patches){const r=p.rig;if(!r)continue;const tg=r.tgt;tg.fill(0);
    if(tot>1e-3)for(const m in A.w)if(A.w[m]>0)poseMode(r,m,S.t,tg,A.w[m]*A.hold);
    for(let i=0;i<r.nb;i++){const k=1-Math.exp(-dt/(.06+.035*r.bones[i].depth));for(let z=0;z<9;z++){const q=i*9+z;r.cur[q]+=(tg[q]-r.cur[q])*k;if(Math.abs(r.cur[q])>2e-4)move=1;}}
    rigMats(p,r,r.cur);}
  A.on=want||move;for(const p of S.patches)if(p.rig)p.rig.live=A.on;}

// ---------- кости поверх формы: светящиеся «ромбы» и суставы, видны сквозь тело ----------
SH.VS_BONE=`layout(location=0) in vec2 corner;layout(location=1) in vec4 a;layout(location=2) in vec4 b;uniform mat4 uVP;uniform vec2 uView;uniform float uW;out vec2 vC;out float vK;
void main(){vec4 A=uVP*vec4(a.xyz,1),B=uVP*vec4(b.xyz,1);vec2 sa=A.xy/A.w,sb=B.xy/B.w,d=(sb-sa)*uView;float l=length(d);vec2 n=l>1e-5?vec2(-d.y,d.x)/l:vec2(0,1);
 float x=corner.x,pr=x<.18?x/.18:(1.-x)/.82;float w=min(uW,l*.14)*pr+1.2;vec4 c=mix(A,B,x);c.xy+=n/uView*corner.y*w*c.w;vC=vec2(x,corner.y);vK=a.w;gl_Position=c;}`;
SH.FS_BONE=`in vec2 vC;in float vK;uniform float uA;out vec4 o;void main(){float g=exp(-vC.y*vC.y*2.5);vec3 c=mix(vec3(.3,.95,1.),vec3(1.,.66,.28),vK);o=vec4(c*g*uA*(.45+.55*smoothstep(.0,.25,vC.x)),1);}`;
SH.VS_JOINT=`layout(location=0) in vec4 p;uniform mat4 uVP;uniform float uPx;out float vK;void main(){gl_Position=uVP*vec4(p.xyz,1);gl_PointSize=uPx*(1.+p.w*.6);vK=p.w;}`;
SH.FS_JOINT=`in float vK;uniform float uA;out vec4 o;void main(){vec2 c=gl_PointCoord-.5;float r=length(c);float g=exp(-r*r*40.)+.6*smoothstep(.5,.38,r)*smoothstep(.22,.32,r);o=vec4(mix(vec3(.5,1.,1.),vec3(1.,.8,.4),vK)*g*uA,1);}`;
const _cr=createRenderer;
createRenderer=function(cv){const r=_cr(cv);if(!r)return r;const gl=r.gl,G=r.G;
  r.P.bone=G.prog(SH.VS_BONE,SH.FS_BONE,['corner','a','b']);r.P.joint=G.prog(SH.VS_JOINT,SH.FS_JOINT,['p']);
  const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,0,1,.18,-1,.18,1,1,-1,1,1]),gl.STATIC_DRAW);
  r.boneBuf=gl.createBuffer();r.boneVao=gl.createVertexArray();gl.bindVertexArray(r.boneVao);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,r.boneBuf);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(1,1);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,32,16);gl.vertexAttribDivisor(2,1);
  r.jointBuf=gl.createBuffer();r.jointVao=gl.createVertexArray();gl.bindVertexArray(r.jointVao);gl.bindBuffer(gl.ARRAY_BUFFER,r.jointBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);return r;};
function drawBones(cf){const A=S.anim,a=A.bones?1:Math.min(1,A.boneT/.8);if(a<=0)return;const seg=[],jt=[];
  for(const p of S.patches){const r=p.rig;if(!r||!r.Mw.length)continue;const F=frameOf(p);
    r.bones.forEach((b,i)=>{const W=r.W.subarray(i*16,i*16+16),h=MX.ap(W,MX.ap(F,b.L)),t=MX.ap(W,MX.ap(F,b.T)),k=b.role==='arm'||b.role==='leg'?1:0;
      if(Math.hypot(t[0]-h[0],t[1]-h[1],t[2]-h[2])>1e-4)seg.push(h[0],h[1],h[2],k,t[0],t[1],t[2],1);jt.push(h[0],h[1],h[2],b.par<0?1:0);if(!r.bones.some(z=>z.par===i))jt.push(t[0],t[1],t[2],0);});}
  if(!seg.length&&!jt.length)return;const gl=R.gl;gl.disable(gl.DEPTH_TEST);
  if(seg.length){gl.bindBuffer(gl.ARRAY_BUFFER,R.boneBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(seg),gl.DYNAMIC_DRAW);R.P.bone.use().m('uVP',cf.VP).f('uView',R.scene.w*.5,R.scene.h*.5).f('uW',R.scene.h*.016).f('uA',.8*a);
    gl.bindVertexArray(R.boneVao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,6,seg.length/8);R.G.draws++;}
  gl.bindBuffer(gl.ARRAY_BUFFER,R.jointBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(jt),gl.DYNAMIC_DRAW);R.P.joint.use().m('uVP',cf.VP).f('uPx',Math.max(6,R.scene.h*.016)).f('uA',a);
  gl.bindVertexArray(R.jointVao);gl.drawArrays(gl.POINTS,0,jt.length/4);R.G.draws++;gl.enable(gl.DEPTH_TEST);}

// ---------- экспорт: GLB со скелетом (skin) и пятью клипами (дыхание, ходьба, взмахи, танец, оглядывание) ----------
function toAnimGLB(){for(const p of S.patches)if(p.gpu&&!p.rig&&!p.noRig){p.rig=buildRig(p);if(!p.rig)p.noRig=1;}
  const ps=S.patches.filter(p=>p.gpu);if(!ps.length)return null;const bins=[],views=[],acc=[];let off=0;
  const push=(arr,target)=>{const b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);bins.push(b);const pad=(4-b.length%4)%4;if(pad)bins.push(new Uint8Array(pad));const v={buffer:0,byteOffset:off,byteLength:b.length};if(target)v.target=target;views.push(v);off+=b.length+pad;return views.length-1;};
  const A=(arr,ct,type,count,o)=>{acc.push(Object.assign({bufferView:push(arr,o&&o.target),componentType:ct,count,type},o&&o.extra||{}));return acc.length-1;};
  const nodes=[{name:'rig',children:[]}],joints=[],ibm=[],jbase=new Map(),jointOf=new Map(),mats=[],skinPrims=[],statPrims=[];
  // узлы: рамка патча (масштаб S) → кости в локальных единицах; поза покоя — без поворотов, ось кости = оси рисунка
  for(const p of ps){const r=p.rig;if(!r)continue;const F=frameOf(p);const fn=nodes.length;let parentNode=0,frameNode;
    const H=p.host&&p.host.rig&&jointOf.has(p.host)&&S.patches.includes(p.host)?p.host:null;
    if(H){if(p.hostB==null)hostM(p);const hb=H.rig.bones[p.hostB||0],rest=M4.mul(frameOf(H),MX.tr(...hb.L));frameNode={name:'patch'+p.id,matrix:Array.from(M4.mul(M4.inv(rest),F))};parentNode=jointOf.get(H)[p.hostB||0];}
    else{const q=MX.quat(Float32Array.from([p.R[0],p.R[1],p.R[2],0,p.U[0],p.U[1],p.U[2],0,p.N[0],p.N[1],p.N[2],0,0,0,0,1]));frameNode={name:'patch'+p.id,translation:p.O.slice(),rotation:q,scale:[p.S,p.S,p.S]};}
    nodes.push(frameNode);(nodes[parentNode].children=nodes[parentNode].children||[]).push(fn);
    jbase.set(p,joints.length);const ids=[];
    r.bones.forEach((b,i)=>{const ni=nodes.length,pl=b.par<0?[0,0,0]:r.bones[b.par].L;nodes.push({name:(b.role||'bone')+i+'_p'+p.id,translation:[b.L[0]-pl[0],b.L[1]-pl[1],0]});ids.push(ni);
      const pn=b.par<0?fn:ids[b.par];(nodes[pn].children=nodes[pn].children||[]).push(ni);joints.push(ni);ibm.push(...M4.inv(M4.mul(F,MX.tr(...b.L))));});
    jointOf.set(p,ids);}
  // сетки: вершины в мире (поза покоя), 4 кости на вершину
  ps.forEach(p=>{const m=meshOf(p);if(!m.I.length)return;const r=p.rig,nv=m.P.length/3;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let k=0;k<m.P.length;k+=3)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],m.P[k+c]);mx[c]=Math.max(mx[c],m.P[k+c]);}
    mats.push({pbrMetallicRoughness:{baseColorFactor:[...m.color,1],metallicFactor:0,roughnessFactor:.7},doubleSided:m.sheet});
    const attr={POSITION:A(m.P,5126,'VEC3',nv,{target:34962,extra:{min:mn,max:mx}}),NORMAL:A(m.N,5126,'VEC3',nv,{target:34962})};
    if(r){const J=new Uint8Array(nv*4),Wt=new Float32Array(nv*4),tmp=new Float32Array(r.nb),base=jbase.get(p);
      for(let v=0;v<nv;v++){rigW(r,m.UV[v*2],m.UV[v*2+1],tmp);const top=[...tmp.keys()].sort((x,y)=>tmp[y]-tmp[x]).slice(0,4).filter(b=>tmp[b]>.004);let s=0;top.forEach(b=>s+=tmp[b]);if(!top.length){top.push(0);tmp[0]=1;s=1;}
        top.forEach((b,k)=>{J[v*4+k]=base+b;Wt[v*4+k]=tmp[b]/s;});let s2=0;for(let k=0;k<4;k++)s2+=Wt[v*4+k];Wt[v*4]+=1-s2;}
      attr.JOINTS_0=A(J,5121,'VEC4',nv,{target:34962});attr.WEIGHTS_0=A(Wt,5126,'VEC4',nv,{target:34962});}
    (r?skinPrims:statPrims).push({attributes:attr,indices:A(m.I,5125,'SCALAR',m.I.length,{target:34963}),material:mats.length-1});});
  const meshes=[],scene=[0];
  if(skinPrims.length){meshes.push({name:'creature',primitives:skinPrims});nodes.push({name:'creature',mesh:meshes.length-1,skin:0});scene.unshift(nodes.length-1);}
  if(statPrims.length){meshes.push({name:'static',primitives:statPrims});nodes.push({name:'static',mesh:meshes.length-1});scene.push(nodes.length-1);}
  const json={asset:{version:'2.0',generator:'bend-sketch-forge 1.1'},scene:0,scenes:[{nodes:scene}],nodes,meshes,materials:mats,accessors:acc,bufferViews:views,buffers:[{byteLength:0}]};
  if(skinPrims.length){json.skins=[{name:'skeleton',skeleton:0,joints,inverseBindMatrices:A(new Float32Array(ibm),5126,'MAT4',joints.length)}];
    // клипы: 30 кадров в секунду, первый кадр = последнему (петля без шва)
    json.animations=[];const names={breathe:'Дыхание',walk:'Ходьба',wave:'Взмахи',dance:'Танец',look:'Оглядывание'};
    for(const m in MODES){const P=MODES[m].P,n=Math.round(P*30)+1,times=new Float32Array(n);for(let f=0;f<n;f++)times[f]=f/(n-1)*P;
      const inp=A(times,5126,'SCALAR',n,{extra:{min:[0],max:[P]}}),samplers=[],channels=[];
      for(const p of ps){const r=p.rig;if(!r||!jointOf.has(p))continue;const ids=jointOf.get(p),nb=r.nb,rot=new Float32Array(n*nb*4),tr=new Float32Array(n*3),scl=new Float32Array(n*nb*3),o=new Float32Array(nb*9);
        for(let f=0;f<n;f++){o.fill(0);poseMode(r,m,times[f],o,1);for(let i=0;i<nb;i++){let q=MX.quat(MX.rot(o[i*9],o[i*9+1],o[i*9+2]));if(f){const pq=rot.subarray(((f-1)*nb+i)*4,((f-1)*nb+i)*4+4);if(q[0]*pq[0]+q[1]*pq[1]+q[2]*pq[2]+q[3]*pq[3]<0)q=q.map(x=>-x);}
            rot.set(q,(f*nb+i)*4);scl.set([1+o[i*9+6],1+o[i*9+7],1+o[i*9+8]],(f*nb+i)*3);}
          const b0=r.bones[0];tr.set([b0.L[0]+o[3],b0.L[1]+o[4],b0.L[2]+o[5]],f*3);}
        for(let i=0;i<nb;i++){const qa=new Float32Array(n*4),sa=new Float32Array(n*3);let sc=0;for(let f=0;f<n;f++){qa.set(rot.subarray((f*nb+i)*4,(f*nb+i)*4+4),f*4);sa.set(scl.subarray((f*nb+i)*3,(f*nb+i)*3+3),f*3);for(let z=0;z<3;z++)sc=Math.max(sc,Math.abs(sa[f*3+z]-1));}
          samplers.push({input:inp,output:A(qa,5126,'VEC4',n),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:ids[i],path:'rotation'}});
          if(sc>1e-4){samplers.push({input:inp,output:A(sa,5126,'VEC3',n),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:ids[i],path:'scale'}});}}
        samplers.push({input:inp,output:A(tr,5126,'VEC3',n),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:ids[0],path:'translation'}});}
      if(channels.length)json.animations.push({name:names[m],samplers,channels});}}
  json.buffers[0].byteLength=off;
  let js=new TextEncoder().encode(JSON.stringify(json));const jp=(4-js.length%4)%4;const jb=new Uint8Array(js.length+jp).fill(32);jb.set(js);
  const total=12+8+jb.length+8+off,out=new Uint8Array(total),dv=new DataView(out.buffer);dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);
  dv.setUint32(12,jb.length,true);dv.setUint32(16,0x4E4F534A,true);out.set(jb,20);let o=20+jb.length;dv.setUint32(o,off,true);dv.setUint32(o+4,0x004E4942,true);o+=8;for(const b of bins){out.set(b,o);o+=b.length;}return out.buffer;}
function saveAnim(){const g=toAnimGLB();if(!g)return;download(zip([{name:'bend-sketch-alive.glb',data:g}]),'bend-sketch-alive.zip');S.glitch=.5;}

// ---------- экран: значок «оживить» в левой панели, рядом — ряд значков движений ----------
const ANIM_ITEMS=['still','breathe','walk','wave','dance','look','bones'];
function setAnim(m){sndUnlock();S.idle=0;const A=S.anim;if(m==='bones'){A.bones=!A.bones;}else{A.mode=m;if(m!=='still'){S.glitch=Math.max(S.glitch,.3);sound(m==='dance'?62:m==='walk'?48:56);}}animRefresh();}
function animRefresh(){const A=S.anim,f=$('#anim');if(!f)return;f.classList.toggle('on',!!A.open);
  for(const b of f.querySelectorAll('button')){const t=b.dataset.m;b.classList.toggle('on',t==='bones'?!!A.bones:t===A.mode);}
  const ab=document.querySelector('#bar button[data-t="anim"]');if(ab)ab.classList.toggle('on',A.mode!=='still'||!!A.open);}
function animUI(){Object.assign(IC,{anim:'<circle cx="14.5" cy="4.5" r="2"/><path d="M13.5 8L11 14l-3 5H5M11 14l3 3-1 4M7 10l4-2 3 3h3"/>',still:'<circle cx="12" cy="4.5" r="2"/><path d="M12 7.5v7M8.5 10.5h7M9.5 21l2.5-6.5 2.5 6.5"/>',   breathe:'<path d="M12 3v7"/><path d="M12 10c-1.5-2-5-2.5-6.5 1S5 20 8 20s4-3 4-6"/><path d="M12 10c1.5-2 5-2.5 6.5 1S19 20 16 20s-4-3-4-6"/>',   walk:'<path d="M8 3.5c1.6 0 2.5 1.8 2.5 4.2S9.6 11.5 8 11.5 5.5 9.9 5.5 7.7 6.4 3.5 8 3.5zM6.5 14h3"/><path d="M16 9.5c1.6 0 2.5 1.8 2.5 4.2S17.6 17.5 16 17.5s-2.5-1.6-2.5-3.8.9-4.2 2.5-4.2zM14.5 20h3"/>',   wave:'<circle cx="12" cy="8" r="2"/><path d="M12 11v5M9.5 21l2.5-5 2.5 5M12 12.5L7 8M12 12.5l5-4.5"/><path d="M4 7.5c0-1.5.6-2.8 1.6-3.6M20 7.5c0-1.5-.6-2.8-1.6-3.6" opacity=".6"/>',   dance:'<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',   look:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',   bones:'<circle cx="12" cy="4" r="2"/><path d="M12 6.5v11M8 9.5h8M8.5 12.5h7M9.5 15.5h5M9.5 21l2.5-3.5 2.5 3.5"/>',
  alive:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M9 13.5c1 1.4 5 1.4 6 0" /><circle cx="9.5" cy="10" r=".8"/><circle cx="14.5" cy="10" r=".8"/>'});
  const bar=$('#bar'),b=document.createElement('button');b.dataset.t='anim';b.innerHTML=svg('anim');b.setAttribute('aria-label','оживить');
  const un=bar.querySelector('button[data-t="undo"]');bar.insertBefore(b,un);
  b.addEventListener('click',e=>{e.stopPropagation();sndUnlock();S.anim.open=!S.anim.open;const r=b.getBoundingClientRect();const f=$('#anim');f.style.top=Math.max(8,Math.min(innerHeight-8-ANIM_ITEMS.length*50,r.top+r.height/2-ANIM_ITEMS.length*25))+'px';animRefresh();});
  const f=document.createElement('div');f.id='anim';$('#ui').appendChild(f);
  for(const m of ANIM_ITEMS){const x=document.createElement('button');x.dataset.m=m;x.innerHTML=svg(m);x.setAttribute('aria-label',m);f.appendChild(x);
    x.addEventListener('click',e=>{e.stopPropagation();setAnim(m);if(m!=='bones'){S.anim.open=0;animRefresh();}});}
  document.addEventListener('pointerdown',e=>{if(S.anim.open&&!e.target.closest('#anim')&&!e.target.closest('#bar')){S.anim.open=0;animRefresh();}},true);
  // меню ☰: сохранить живую модель и пример «существо оживает»
  const m=$('#menu'),mk=(ic,txt,fn,before)=>{const x=document.createElement('button');x.innerHTML=svg(ic)+'<span>'+txt+'</span>';x.addEventListener('click',e=>{e.stopPropagation();toggleMenu(false);fn();});m.insertBefore(x,m.children[before]||null);};
  mk('alive','Сохранить живую модель (GLB с анимацией в ZIP)',saveAnim,2);mk('anim','Пример: существо оживает',()=>creatureAlive(),6);
  animRefresh();
  if(/alive/.test(location.hash))setTimeout(creatureAlive,300);// ссылка …#alive сразу показывает оживающее существо
  setTimeout(()=>{const B=window.BendSketchForge;if(!B)return;Object.assign(B,{anim:m=>setAnim(m),clear:()=>{clearAll();S.anim.mode='still';},alive:()=>creatureAlive(),
    rig:()=>S.patches.map(p=>p.rig?{bones:p.rig.bones.map(b=>b.role+b.j+(b.side>0?'R':'L')),side:p.rig.side,blob:p.rig.blob,host:!!p.host}:null),
    animGLB:()=>{const g=toAnimGLB();if(!g)return null;const a=new Uint8Array(g);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s);},
    animState:()=>({mode:S.anim.mode,on:S.anim.on,w:Object.values(S.anim.w).map(v=>+v.toFixed(2)),hold:+S.anim.hold.toFixed(2)})});},0);}
function creatureAlive(){if(!ASSET_CREATURE)return;S.anim.mode='still';for(const k in S.anim.w)S.anim.w[k]=0;loadURL(ASSET_CREATURE,()=>{S.anim.boneT=3;setTimeout(()=>setAnim('walk'),1800);});}
const _fg=freeGpu;freeGpu=function(p){if(p.rig&&p.rig.gpu&&R&&p.rig.gpu.gen===R.gen){p.rig.gpu.t.forEach(t=>R.gl.deleteTexture(t));p.rig.gpu=null;}_fg(p);};
const _bui=buildUI;buildUI=function(){_bui();animUI();};
const _help=showHelp;showHelp=function(){_help();const c=document.querySelector('#sheet .card');if(c)c.insertAdjacentHTML('beforeend','<h3>Оживить</h3><p>'+svg('anim')+' внутри фигуры встают кости: тело, голова, руки, ноги, хвост.<br>'+svg('breathe')+' дыхание, '+svg('walk')+' ходьба, '+svg('wave')+' взмахи, '+svg('dance')+' танец, '+svg('look')+' оглядывание, '+svg('still')+' замереть, '+svg('bones')+' показать кости.<br>Пока рисуешь штрих, фигура замирает. ☰ → «Сохранить живую модель»: GLB со скелетом и пятью движениями.</p>');};
// картинки прошлого рисунка отдают видеокарте свои 9 текстур при очистке (в 1.0 они оставались до потери видеокарты)
const _ca=clearAll;clearAll=function(){for(const im of S.images)freeImg(im);_ca();};
