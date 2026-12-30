// ===== Рисунок → форма. Доводчик рисунка (видеокарта) + разбор на части (один раз, процессор на маленькой копии) =====
// Соглашение входа (см. guide): жирный замкнутый контур; тонкие линии идут по поверхности (горб вверх = выпуклость, прогиб вниз = впадина);
// короткие косые штрихи = тень (свет слева сверху); жирная линия внутри = складка; внутренние жирные линии делят фигуру на части.
function imageGPU(im){const G=R.G,gl=R.gl;if(im.gpu&&im.gpu.gen===R.gen)return im.gpu;
  const w=im.W,h=im.H,F=G.FMT.rgba16,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im.src);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
  const g={gen:R.gen,tex:t,ink:G.rt(w,h,F),a:G.rt(w,h,F),b:G.rt(w,h,F),thick:G.rt(w,h,F),feat:G.rt(w,h,F),fb:G.rt(w,h,F),sl:G.rt(w,h,F,true,true),gf:G.rt(w,h,F,true,true)};
  const P=R.P,tx=[1/w,1/h],blur=(src,dst,sig)=>{G.target(g.a);P.blur.use().t('uT',src.t).f('uD',tx[0]*Math.max(1,sig/4),0).f('uSig',Math.min(4,sig));G.full();G.target(dst);P.blur.use().t('uT',g.a.t).f('uD',0,tx[1]*Math.max(1,sig/4)).f('uSig',Math.min(4,sig));G.full();};
  // 1) лист и чернила (местная яркость листа — тени от руки не мешают)
  G.target(g.ink);P.ink.use().t('uImg',t).f('uLp',Math.log2(Math.max(w,h)/10));G.full();
  // 2) толщина: размытые чернила; тонкие линии бледнеют, жирные остаются
  blur(g.ink,g.thick,im.blurry?2.2:1.6);
  // 3) замыкание жирных линий: расширить и сузить (разрывы до 2·r пикселей срастаются)
  const rc=im.blurry?4:2;G.target(g.b);P.morpho.use().t('uT',g.thick.t).f('uTx',...tx).f('uR',rc).f('uMax',1);G.full();G.target(g.a);P.morpho.use().t('uT',g.b.t).f('uTx',...tx).f('uR',rc).f('uMax',0);G.full();
  G.target(g.thick);P.copy.use().t('uT',g.a.t);G.full();
  // 4) признаки тонких линий: наклон почти горизонтальных (форма) и доля косых (тень)
  G.target(g.feat);P.feat.use().t('uInk',g.ink.t).t('uThick',g.thick.t).f('uTx',...tx).f('uThr',im.thr||.5);G.full();
  blur(g.feat,g.fb,Math.max(3,Math.max(w,h)*(im.blurry?.014:.008)));
  G.target(g.sl);P.slope.use().t('uF',g.fb.t);G.full();gl.bindTexture(gl.TEXTURE_2D,g.sl.t);gl.generateMipmap(gl.TEXTURE_2D);
  // 5) поле G = градиент высоты: наклон линий минус крупный средний наклон (общий купол даёт надувание)
  G.target(g.gf);P.gfield.use().t('uS',g.sl.t).f('uLod',Math.log2(Math.max(w,h)*.09)).f('uBeta',im.blurry?.15:.3);G.full();gl.bindTexture(gl.TEXTURE_2D,g.gf.t);gl.generateMipmap(gl.TEXTURE_2D);
  if(im.partMask){const pt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,pt);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,im.aw,im.ah,0,gl.RED,gl.UNSIGNED_BYTE,im.partMask);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);g.part=pt;}
  im.gpu=g;return g;}
function freeImg(im){const g=im.gpu;if(!g||g.gen!==R.gen){im.gpu=null;return;}const gl=R.gl;['ink','a','b','thick','feat','fb','sl','gf'].forEach(k=>g[k].free());gl.deleteTexture(g.tex);if(g.part)gl.deleteTexture(g.part);im.gpu=null;}
function readSmall(im){const G=R.G,gl=R.gl,g=imageGPU(im),a=G.rt(im.aw,im.ah,G.FMT.rgba8);G.target(a);R.P.down.use().t('uT',g.thick.t).f('uTx',1/im.aw,1/im.ah);G.full();
  // ink в .g: отдельный проход
  const px=new Uint8Array(im.aw*im.ah*4);gl.readPixels(0,0,im.aw,im.ah,gl.RGBA,gl.UNSIGNED_BYTE,px);
  const b=G.rt(im.aw,im.ah,G.FMT.rgba8);G.target(b);R.P.copy.use().t('uT',g.ink.t);G.full();const pi=new Uint8Array(im.aw*im.ah*4);gl.readPixels(0,0,im.aw,im.ah,gl.RGBA,gl.UNSIGNED_BYTE,pi);a.free();b.free();
  // ряд 0 буфера = верх картинки (картинка загружена без переворота)
  const W=im.aw,H=im.ah,th=new Uint8Array(W*H),ink=new Uint8Array(W*H);for(let i=0;i<W*H;i++){th[i]=px[i*4];ink[i]=pi[i*4];}return{th,ink};}
// разбор: силуэт, части, складки, контур (только на копии до 360 точек по длинной стороне)
function analyze(im){const{th,ink}=readSmall(im),W=im.aw,H=im.ah,N=W*H;
  const hist=new Uint32Array(256);for(let i=0;i<N;i++)hist[th[i]]++;let c=0,p99=255;for(let v=255;v>=0;v--){c+=hist[v];if(c>N*.004){p99=v;break;}}
  const thr=Math.max(40,p99*.5),B=new Uint8Array(N);for(let i=0;i<N;i++)B[i]=th[i]>thr?1:0;im.thr=thr/255;
  const lab=new Int32Array(N).fill(-1),q=new Int32Array(N);
  const flood=(seed,ok,id)=>{let h=0,t=0,n=0;q[t++]=seed;lab[seed]=id;while(h<t){const i=q[h++];n++;const x=i%W,y=(i/W)|0;
    if(x>0){const j=i-1;if(lab[j]<0&&ok(j)){lab[j]=id;q[t++]=j}}if(x<W-1){const j=i+1;if(lab[j]<0&&ok(j)){lab[j]=id;q[t++]=j}}
    if(y>0){const j=i-W;if(lab[j]<0&&ok(j)){lab[j]=id;q[t++]=j}}if(y<H-1){const j=i+W;if(lab[j]<0&&ok(j)){lab[j]=id;q[t++]=j}}}return n;};
  // снаружи: всё, куда можно пройти от края листа, не пересекая жирных линий
  const notB=j=>!B[j];for(let x=0;x<W;x++)for(const y of[0,H-1]){const i=y*W+x;if(lab[i]<0&&!B[i])flood(i,notB,0);}for(let y=0;y<H;y++)for(const x of[0,W-1]){const i=y*W+x;if(lab[i]<0&&!B[i])flood(i,notB,0);}
  // предмет: самая большая связная область «не снаружи»
  let best=-1,bn=0,id=1;for(let i=0;i<N;i++)if(lab[i]<0){const n=flood(i,j=>lab[j]!==0,id);if(n>bn){bn=n;best=id}id++;}
  if(best<0||bn<N*.004)return null;
  const obj=new Uint8Array(N);for(let i=0;i<N;i++)obj[i]=lab[i]===best?1:0;
  // части: области без жирных линий внутри предмета; пустые дыры (чистый лист) = просвет, а не часть
  const pl=new Int32Array(N).fill(-1),parts=[];let pid=0;
  for(let i=0;i<N;i++)if(obj[i]&&!B[i]&&pl[i]<0){let h=0,t=0,n=0,si=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;q[t++]=i;pl[i]=pid;
    while(h<t){const k=q[h++];n++;si+=ink[k];const x=k%W,y=(k/W)|0;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;for(const j of[k-1,k+1,k-W,k+W]){if(j<0||j>=N)continue;if(Math.abs((j%W)-x)>1)continue;if(obj[j]&&!B[j]&&pl[j]<0){pl[j]=pid;q[t++]=j}}}
    const mx=sx/n,my=sy/n,cxx=sxx/n-mx*mx,cyy=syy/n-my*my,cxy=sxy/n-mx*my;parts.push({id:pid,n,ink:si/n/255,ang:.5*Math.atan2(2*cxy,cxx-cyy),cx:mx,cy:my});pid++;}
  const gaps=parts.filter(P=>P.ink<.035&&P.n<bn*.08);im.dbg=parts.map(P=>[P.n,+P.ink.toFixed(3),gaps.includes(P)?1:0]).sort((a,b)=>b[0]-a[0]).slice(0,30);for(const P of gaps)for(let i=0;i<N;i++)if(pl[i]===P.id)obj[i]=0;
  const big=parts.filter(P=>!gaps.includes(P)&&P.n>=bn*.012).sort((a,b)=>b.n-a.n).slice(0,15);
  const pm=new Uint8Array(N);big.forEach((P,k)=>{P.k=k+1;});const pk=new Int16Array(pid).fill(0);big.forEach(P=>pk[P.id]=P.k);for(let i=0;i<N;i++)if(pl[i]>=0&&obj[i])pm[i]=pk[pl[i]]*16;
  // нет внутренних жирных линий → части по толщине силуэта (как у Monster Mash: каждая часть надувается своим куполом):
  // толстое ядро (тело, голова) и тонкие отростки (руки, ноги, пальцы); на стыках — шов, части срастаются в одну модель
  let geo=null;if(big.length<2){geo=splitByThickness(obj,W,H,q);if(geo.n>1){pm.fill(0);for(let i=0;i<N;i++)pm[i]=geo.id[i]*16;big.length=0;for(const g of geo.parts)big.push(g);}}
  // складки: жирные куски внутри предмета, не касаются его края, вытянутые
  const bl=new Int32Array(N).fill(-1),folds=[];let bid=0;
  for(let i=0;i<N;i++)if(B[i]&&obj[i]&&bl[i]<0){let h=0,t=0,edge=0;const px=[];q[t++]=i;bl[i]=bid;while(h<t){const k=q[h++];px.push(k);const x=k%W;
      for(const j of[k-1,k+1,k-W,k+W,k-W-1,k-W+1,k+W-1,k+W+1]){if(j<0||j>=N||Math.abs((j%W)-x)>1)continue;if(!obj[j])edge=1;if(B[j]&&obj[j]&&bl[j]<0){bl[j]=bid;q[t++]=j}}}
    bid++;if(edge||px.length<5)continue;let mx=0,my=0;for(const k of px){mx+=k%W;my+=(k/W)|0}mx/=px.length;my/=px.length;let a=0,b=0,c2=0;for(const k of px){const x=k%W-mx,y=((k/W)|0)-my;a+=x*x;b+=y*y;c2+=x*y}
    const ang=.5*Math.atan2(2*c2,a-b),ux=Math.cos(ang),uy=Math.sin(ang);let lo=1e9,hi=-1e9,spr=0;for(const k of px){const x=k%W-mx,y=((k/W)|0)-my,s=x*ux+y*uy;lo=Math.min(lo,s);hi=Math.max(hi,s);spr+=Math.abs(-x*uy+y*ux)}
    spr/=px.length;const len=hi-lo;if(len<Math.hypot(W,H)*.03||len<spr*5)continue;
    const nb=8,acc=[];for(let b2=0;b2<nb;b2++)acc.push([0,0,0]);for(const k of px){const x=k%W,y=(k/W)|0,s=(x-mx)*ux+(y-my)*uy,bi=Math.min(nb-1,Math.floor((s-lo)/(len+1e-6)*nb));acc[bi][0]+=x;acc[bi][1]+=y;acc[bi][2]++;}
    folds.push(acc.filter(a=>a[2]).map(a=>[(a[0]/a[2]+.5)/W,(a[1]/a[2]+.5)/H]));}
  // контур: квадратики (marching squares) по маске предмета → петли → упрощение
  const loops=traceLoops(obj,W,H).filter(L=>L.length>8).map(L=>simplify(L,.7)).filter(L=>L.length>3).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a))).slice(0,12);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<N;i++)if(obj[i]){const x=i%W,y=(i/W)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  im.partMask=big.length>1?pm:null;im.geoParts=geo&&geo.n>1;
  return{loops:loops.map(L=>L.map(p=>[p[0]/W,p[1]/H])),folds,parts:big,bbox:[x0/W,y0/H,(x1+1)/W,(y1+1)/H],axis:big[0]?big[0].ang:Math.PI/2};}
function splitByThickness(obj,W,H,q,minLimbs=2){const N=W*H,d=new Float32Array(N);for(let i=0;i<N;i++)d[i]=obj[i]?1e6:0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!d[i])continue;let v=d[i];if(x>0)v=Math.min(v,d[i-1]+1);if(y>0){v=Math.min(v,d[i-W]+1);if(x>0)v=Math.min(v,d[i-W-1]+1.414);if(x<W-1)v=Math.min(v,d[i-W+1]+1.414);}if(x===0||y===0||x===W-1||y===H-1)v=Math.min(v,1);d[i]=v;}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(!d[i])continue;let v=d[i];if(x<W-1)v=Math.min(v,d[i+1]+1);if(y<H-1){v=Math.min(v,d[i+W]+1);if(x<W-1)v=Math.min(v,d[i+W+1]+1.414);if(x>0)v=Math.min(v,d[i+W-1]+1.414);}d[i]=v;}
  let mx=0;for(let i=0;i<N;i++)mx=Math.max(mx,d[i]);const core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=d[i]>mx*.42?1:0;
  // ядро расширяем обратно на его толщину (второе расстояние — от ядра), чтобы тело было целым, а отростки начинались у плеч и бёдер
  const dc=new Float32Array(N);for(let i=0;i<N;i++)dc[i]=core[i]?0:1e6;const R0=mx*.42*.9;
  for(let pass=0;pass<2;pass++){const f=pass===0;for(let yy=0;yy<H;yy++){const y=f?yy:H-1-yy;for(let xx=0;xx<W;xx++){const x=f?xx:W-1-xx,i=y*W+x;if(!obj[i]||!dc[i])continue;let v=dc[i];const s=f?-1:1;
    if(x+s>=0&&x+s<W)v=Math.min(v,dc[i+s]+1);if(y+s>=0&&y+s<H){v=Math.min(v,dc[i+s*W]+1);if(x+s>=0&&x+s<W)v=Math.min(v,dc[i+s*W+s]+1.414);if(x-s>=0&&x-s<W)v=Math.min(v,dc[i+s*W-s]+1.414);}dc[i]=v;}}}
  for(let i=0;i<N;i++)if(obj[i]&&dc[i]+d[i]<=mx*.42*1.12)core[i]=1;
  const id=new Uint8Array(N),parts=[];let k=0;const lab=(test)=>{for(let i=0;i<N;i++){if(!test(i)||id[i])continue;let h=0,t=0,n=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;k++;if(k>15){k=15;}q[t++]=i;id[i]=k;
    while(h<t){const c=q[h++];n++;const x=c%W,y=(c/W)|0;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;for(const j of[c-1,c+1,c-W,c+W]){if(j<0||j>=N||Math.abs((j%W)-x)>1)continue;if(!id[j]&&test(j)){id[j]=k;q[t++]=j}}}
    const m1=sx/n,m2=sy/n;parts.push({k,n,cx:m1,cy:m2,ang:.5*Math.atan2(2*(sxy/n-m1*m2),(sxx/n-m1*m1)-(syy/n-m2*m2))});}};
  lab(i=>core[i]);const nc=k;lab(i=>obj[i]&&!core[i]);const limbs=parts.filter(p=>p.k>nc&&p.n>=parts.reduce((a,p)=>a+p.n,0)*.006).length;splitByThickness.dbg={mx,nc,limbs,parts:parts.map(p=>p.n)};if(limbs<minLimbs)return{n:1,id,parts:[]};
  // крошки (меньше 0,6%) отдаём соседней части; шов между частями = 0 (на нём купола сходятся складкой)
  const tot=parts.reduce((a,p)=>a+p.n,0),small=new Set(parts.filter(p=>p.n<tot*.006).map(p=>p.k));
  for(let it=0;it<4;it++)for(let i=0;i<N;i++)if(small.has(id[i])){for(const j of[i-1,i+1,i-W,i+W])if(j>=0&&j<N&&id[j]&&!small.has(id[j])){id[i]=id[j];break;}}
  const out=new Uint8Array(N);for(let i=0;i<N;i++){const a=id[i];if(!a||small.has(a))continue;let seam=0;for(const j of[i-1,i+1,i-W,i+W])if(j>=0&&j<N&&id[j]&&id[j]!==a&&!small.has(id[j]))seam=1;out[i]=seam?0:a;}
  const keep=parts.filter(p=>!small.has(p.k));return{id:out,n:keep.length,parts:keep.map(p=>Object.assign(p,{core:p.k<=nc}))};}
function area(L){let s=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;}
function traceLoops(m,W,H){const at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&m[y*W+x]?1:0,E=new Map(),key=(x,y)=>x*4096+y;
  // рёбра по границе клеток, ориентированные (маска слева); цепочка по точкам середины рёбер
  const segs=[];for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){const a=at(x,y),b=at(x+1,y),c=at(x+1,y+1),d=at(x,y+1),s=a|b<<1|c<<2|d<<3;if(s===0||s===15)continue;
    const T=[x+.5+.5,y+.5],Rt=[x+1+.5,y+.5+.5],Bt=[x+.5+.5,y+1+.5],L=[x+.5,y+.5+.5],add=(p,q)=>segs.push([p,q]);
    switch(s){case 1:add(L,T);break;case 2:add(T,Rt);break;case 3:add(L,Rt);break;case 4:add(Rt,Bt);break;case 5:add(L,T);add(Rt,Bt);break;case 6:add(T,Bt);break;case 7:add(L,Bt);break;
      case 8:add(Bt,L);break;case 9:add(Bt,T);break;case 10:add(T,Rt);add(Bt,L);break;case 11:add(Bt,Rt);break;case 12:add(Rt,L);break;case 13:add(Rt,T);break;case 14:add(T,L);break;}}
  const k2=p=>Math.round(p[0]*2)*100000+Math.round(p[1]*2);for(const s of segs){const k=k2(s[0]);if(!E.has(k))E.set(k,[]);E.get(k).push(s);}
  const used=new Set(),loops=[];for(const s of segs){if(used.has(s))continue;const L=[];let cur=s;while(cur&&!used.has(cur)){used.add(cur);L.push(cur[0]);const nx=E.get(k2(cur[1]));cur=nx?nx.find(z=>!used.has(z)):null;}loops.push(L);}return loops;}
function simplify(L,eps){if(L.length<6)return L;const keep=new Uint8Array(L.length);keep[0]=1;keep[L.length-1]=1;const st=[[0,L.length-1]];
  while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const A=L[a],B=L[b],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1;for(let i=a+1;i<b;i++){const d=Math.abs((L[i][0]-A[0])*dy-(L[i][1]-A[1])*dx)/l;if(d>md){md=d;mi=i}}
    if(md>eps&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b]);}}const o=L.filter((_,i)=>keep[i]);return o.length>520?o.filter((_,i)=>i%2===0):o;}
// построить форму из картинки: картинка встаёт плоскостью перед камерой, предмет надувается из неё
function buildFromImage(src,name){const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height;if(!sw||!sh)return false;
  const blurry=Math.min(sw,sh)<420,sc=Math.min(1024/Math.max(sw,sh),blurry?8:1),W=Math.round(sw*sc),H=Math.round(sh*sc),as=Math.min(1,360/Math.max(W,H));
  // доводчик, шаг 0: увеличение маленьких рисунков (мягко, на видеокарте при рисовании в холст), затем всё остальное — шейдеры
  let up=src;if(sc!==1){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(src,0,0,W,H);up=c;}
  const im={src:up,orig:src,W,H,aw:Math.max(8,Math.round(W*as)),ah:Math.max(8,Math.round(H*as)),blurry,shown:S.t,shownW:performance.now(),name};
  imageGPU(im);const A=analyze(im);freeImg(im);if(!A||!A.loops.length)return false;imageGPU(im);im.res=A;S.images=[im];
  const cf=camFrame(),k=2.4/Math.max((A.bbox[2]-A.bbox[0])*W,(A.bbox[3]-A.bbox[1])*H),cx=(A.bbox[0]+A.bbox[2])/2*W,cy=(A.bbox[1]+A.bbox[3])/2*H;
  const pl={O:S.cam.tgt.slice(),N:V3.mul(cf.fwd,-1),R:cf.right,U:cf.up},toP=q=>[(q[0]*W-cx)*k,-(q[1]*H-cy)*k];
  const p=addPatchFromPlane(A.loops.map(L=>L.map(toP)),pl,{infl:A.parts.length>1?.62:.78,partK:A.parts.length>1?.34:0});
  const d=p.dom;// UV патча → uv картинки
  p.img={ref:im,aff:[((d.cx-.5*d.Sz)/k+cx)/W,(-(d.cy-.5*d.Sz)/k+cy)/H,d.Sz/k/W,-d.Sz/k/H]};
  for(const f of A.folds){const pts=f.map(q=>{const P=toP(q);return[(P[0]-d.cx)/d.Sz+.5,(P[1]-d.cy)/d.Sz+.5]});p.strokes.push({k:4,pts,t:S.t});}
  im.plane={O:V3.add(pl.O,V3.add(V3.mul(pl.R,(W/2-cx)*k),V3.mul(pl.U,-(H/2-cy)*k))),R:pl.R,U:pl.U,w:W*k,h:H*k};
  // кадр: предмет целиком на экране и на телефоне, и на ПК (камера отъезжает плавно)
  {const ow=(A.bbox[2]-A.bbox[0])*W*k,oh=(A.bbox[3]-A.bbox[1])*H*k,t=Math.tan(cf.fov/2);S.cam.dist=Math.max(2.2,Math.min(12,Math.max(oh/2/t,ow/2/(t*cf.asp))/.78+p.S*.3));S.cam.tgt=p.O.slice();}
  S.fin={p,im,axis:A.axis};S.glitch=.6;sound(48);return true;}
// «было / стало» доводчика: две маленькие картинки для меню
function finisherShots(){const F=S.fin;if(!F||!F.p.gpu||!F.im.gpu)return null;const G=R.G,gl=R.gl,n=256,rt=G.rt(n,n,G.FMT.rgba8);G.target(rt);
  R.P.fin.use().t('uSdf',F.p.gpu.sdf.t).t('uSol',F.p.gpu.sol.t).t('uInk',F.im.gpu.ink.t).t('uConf',F.im.gpu.sl.t).f('uAff',...F.p.img.aff).f('uAxis',F.axis+Math.PI/2);G.full();
  const px=new Uint8Array(n*n*4);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,px);rt.free();
  const after=document.createElement('canvas');after.width=after.height=n;const x=after.getContext('2d'),id=x.createImageData(n,n);for(let y=0;y<n;y++)id.data.set(px.subarray((n-1-y)*n*4,(n-y)*n*4),y*n*4);x.putImageData(id,0,0);
  const before=document.createElement('canvas');before.width=before.height=n;const b=before.getContext('2d'),a=F.p.img.aff,o=F.im.orig,ow=o.naturalWidth||o.width,oh=o.naturalHeight||o.height;
  b.fillStyle='#f6f4ee';b.fillRect(0,0,n,n);b.imageSmoothingEnabled=false;b.drawImage(o,a[0]*ow,(a[1]+a[3])*oh,a[2]*ow,-a[3]*oh,0,0,n,n);return{before,after};}
