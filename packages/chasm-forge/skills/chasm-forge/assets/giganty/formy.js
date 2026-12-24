/* ===== КУЗНИЦА ФОРМ (FRM): те же формы игры «Winter Noir: Giants», но каждая копия своя =====
   Слой поверх слоя текстур TXL: строит предметы ночи (раз в ночь, одна отрисовка) вместо простых копий TXL.
   Каждая форма — несколько независимых осей разнообразия (вид × пропорции × поломка × украшение), всё от зерна ночи.
   Паспорт каждой копии пишется в ctx.log, если он есть: по нему scripts/check_formy.mjs считает повторы. */
const FORMS=(()=>{
const TAU=6.2832;
function build(c){
 const{tube,quad,box,push,nrm,add3,mul,crs,HG,N,solid,far,edgeAt,rows,DBG,ISL}=c,LOG=c.log||null,ARC=c.arc||[-7,-12],ARR=c.arr||22;
 // лента: все случайные числа одной копии — её паспорт (для проверки повторов)
 let tape=null;const R=()=>{const v=c.R();if(tape)tape.push(Math.round(v*1e3));return v},begin=()=>{tape=LOG?[]:null};
 const rr=(a,b)=>a+(b-a)*R(),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[R()*a.length|0],q=v=>Math.round(v*100)/100;
 // серый картон и жесть: краска вида 4 без жёлтого (fract(s*5.3)<.6)
 const grey=()=>(ri(0,4)+R()*.58)/5.3;
 const pass=(f,t,p)=>{if(LOG)LOG.push({f,t,p:JSON.stringify(p,(k,v)=>typeof v==='number'?q(v):v),tape})};
 const inWorld=(x,z)=>x>-36.5&&x<22.5&&z>-36.5&&z<12.5;
 const noRav=(x,z)=>!N.sample||N.sample(N.rav,x,z)<.05;
 const TR=(c.GM&&c.GM.TREES)||[];const clearTree=(x,z,r)=>!TR.some(t=>Math.hypot(t[0]-x,t[1]-z)<r);
 const sideOf=d=>nrm([-d[2],0,d[0]]);
 const wires=[];
 // ---------- провод между двумя точками: провис, качание, сосульки ----------
 const wire=(a,b,sag,ph,ice)=>{const pts=[];for(let j=0;j<=10;j++){const t=j/10;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t,Math.sin(Math.PI*t)])}
  for(let j=0;j<10;j++)tube(pts[j],pts[j+1],.022,.022,3,1,R(),pts[j][3],pts[j+1][3],ph,1);wires.push(pts);
  for(let j=0;j<ice;j++){const t=.08+R()*.84,p=pts[Math.floor(t*10)],L=.06+R()*R()*.4,w0=p[3];tube([p[0],p[1]-.01,p[2]],[p[0],p[1]-L,p[2]],.02+L*.04,.002,4,2,R(),w0,w0+L*1.6,ph,1);}};
 // оборванный провод свисает до снега
 const loose=(a,ph)=>{const n=5+ri(0,3),dx=rr(-.6,.6),dz=rr(-.6,.6);let p=a;for(let j=1;j<=n;j++){const t=j/n,y=HG(a[0]+dx*t,a[2]+dz*t)+.03,np=[a[0]+dx*t+.1*Math.sin(j*1.7),a[1]+(y-a[1])*Math.pow(t,.8),a[2]+dz*t];tube(p,np,.02,.02,3,1,R(),j/n*.8,(j+1)/n*.8,ph,1);p=np}};
 // ---------- 13 столбы: дерево, наклон, П-образный, железная решётка, обломок, фонарный ----------
 {const PT=['wood','lean','h','iron','stub','lamp'],sd=R()<.5?1:-1;let last=null,cnt=0;
 for(let i=2;i<rows.length-2;){const{e,d}=edgeAt(i,sd),off=1.4+R()*.6,x=e[0]+d[0]*off,z=e[2]+d[2]*off;i+=5+ri(0,3);
  if(!solid(x,z)||!far(x,z)){last=null;continue}begin();
  const ty=cnt===0?pick(['wood','lean','h']):pick(PT),y=HG(x,z)-.1,s=R(),cr=sideOf(d),fw=nrm(d);cnt++;
  const h=ty==='stub'?rr(1.1,2.6):rr(4.8,7.2),lean=ty==='lean'?rr(.3,.75):rr(0,.12),la=R()*TAU,top=[x+Math.cos(la)*lean,y+h,z+Math.sin(la)*lean];
  const P={h,lean,arms:0,ins:0,poster:0,tr:0,spikes:0,arm:0};
  if(ty==='h'){for(const k of[-1,1]){const o=mul(cr,.45*k);tube(add3([x,y,z],o),add3(top,o),.1,.08,6,0,s)}box(add3(top,[0,-.9,0]),mul(cr,.55),[0,.04,0],mul(fw,.05),0,s)}
  else if(ty==='iron'){const r0=rr(.22,.32),legs=[];for(let k=0;k<3;k++){const a=k/3*TAU+la,o=[Math.cos(a)*r0,0,Math.sin(a)*r0],ot=[Math.cos(a)*.06,0,Math.sin(a)*.06];tube(add3([x,y,z],o),add3(top,ot),.035,.025,4,1,s);legs.push([o,ot])}
   const nb=ri(3,6);for(let b=0;b<nb;b++){const t0=(b+.2)/nb,t1=(b+.75)/nb,k0=b%3,k1=(b+1)%3,P0=add3(add3([x,y,z],mul(legs[k0][0],1-t0)),add3(mul(legs[k0][1],t0),[top[0]-x,0,top[2]-z].map(v=>v*t0))),P1=add3(add3([x,y,z],mul(legs[k1][0],1-t1)),add3(mul(legs[k1][1],t1),[top[0]-x,0,top[2]-z].map(v=>v*t1)));P0[1]=y+h*t0;P1[1]=y+h*t1;tube(P0,P1,.014,.014,3,1,s)}}
  else{tube([x,y,z],top,ty==='stub'?rr(.1,.14):.11,ty==='stub'?.1:.085,6,0,s);
   if(ty==='stub'){const n=ri(2,4);for(let k=0;k<n;k++){const a=R()*TAU,L=rr(.12,.4);tube(add3(top,[Math.cos(a)*.05,-.05,Math.sin(a)*.05]),add3(top,[Math.cos(a)*.08,L,Math.sin(a)*.08]),.035,.004,4,0,R())}}}
  let anchors=[];
  if(ty!=='stub'){const na=ty==='iron'?ri(1,2):ri(1,3);P.arms=na;for(let a=0;a<na;a++){const c1=add3(top,[0,-.35-a*rr(.38,.5),0]),wd=rr(.55,.95)*(a?.85:1);box(c1,mul(cr,wd),[0,.05,0],mul(fw,.05),0,s);
    const ni=ri(2,4);P.ins+=ni;for(let k=0;k<ni;k++){const t=ni<2?0:-1+2*k/(ni-1),pi=add3(c1,add3(mul(cr,t*wd*.9),[0,.05,0]));tube(pi,add3(pi,[0,.09,0]),.03,.022,5,1,R())}
    if(a<2){anchors.push(add3(c1,mul(cr,-wd*.92)),add3(c1,mul(cr,wd*.92)))}}}
  if(ty==='lamp'){P.arm=ri(3,5);let p=add3(top,[0,-.2,0]),dir=mul(fw,-1);const segs=P.arm;for(let k=0;k<segs;k++){const t=(k+1)/segs,np=add3(p,add3(mul(dir,.32),[0,.22*(1-t*1.6),0]));tube(p,np,.04,.035,5,1,s);p=np}
   box(add3(p,[0,-.1,0]),mul(cr,.16),[0,.07,0],mul(fw,.24),4,s);quad(add3(p,[0,-.18,0]),mul(cr,.13),mul(fw,.2),1,R())}
  if(ty!=='iron'&&R()<.5){const n=R()<.4?2:1;P.poster=n;for(let k=0;k<n;k++){const pd=add3([x,y+rr(1.2,2.2)+k*.42,z],mul(d,-.13)),f=nrm([-d[0],0,-d[2]]);quad(pd,mul(nrm(crs([0,1,0],f)),rr(.17,.28)),[0,rr(.22,.37),0],6,R())}}
  if((ty==='wood'||ty==='h')&&R()<.2){P.tr=1;box(add3(top,[0,-1.6,0]),mul(cr,.22),[0,.32,0],mul(fw,.2),4,s);tube(add3(top,[0,-1.25,0]),add3(top,[0,-.5,0]),.02,.02,3,1,R())}
  if(ty==='wood'&&R()<.35){const n=ri(6,10);P.spikes=n;for(let k=0;k<n;k++){const hy=y+1.6+k*.38,sv=k%2?1:-1,b=[x+(top[0]-x)*(hy-y)/h,hy,z+(top[2]-z)*(hy-y)/h];tube(b,add3(b,mul(cr,.2*sv)),.012,.01,3,1,R())}}
  pass('pole',ty,P);(DBG.pole=DBG.pole||[]).push([x,z,ty]);
  if(ty==='stub'){if(last&&R()<.8)loose(last.A[0],R()*TAU);last=null;continue}
  if(last){const n=Math.min(last.A.length,anchors.length),sag=rr(.25,.8),ph=R()*TAU,brk=R()<.14?ri(0,n-1):-1;
   for(let k=0;k<n;k++){if(k===brk){loose(last.A[k],ph);continue}wire(last.A[k],anchors[k],sag*(.85+.3*R()),ph,ri(2,9))}}
  last={A:anchors};}}
 // ---------- 12 знаки: круг, треугольник, прямоугольник, ромб, восьмиугольник, стрелка, широкий, два знака, упавший ----------
 const plate=(cen,rt,up,shape,s)=>{// лицо k3 и спина k4; форма — по зерну шейдера или по своей сетке
  const back=add3(cen,mul(nrm(crs(up,rt)),-.006));
  if(shape==='circle'||shape==='tri'||shape==='rect'||shape==='wide'){const f=shape==='circle'?R()*.32:shape==='tri'?.67+R()*.32:.34+R()*.31,S=(ri(0,1)+f)/2.3,w=shape==='wide'?2:1;
   quad(cen,mul(rt,.33*w),mul(up,.33),3,S);quad(back,mul(rt,-.33*w),mul(up,.33),4,s);return}
  const pts=shape==='diamond'?[[0,1],[1,0],[0,-1],[-1,0]]:shape==='oct'?[...Array(8)].map((_,k)=>[Math.cos((k+.5)/8*TAU),Math.sin((k+.5)/8*TAU)]):[[-1,.35],[.25,.35],[.25,.8],[1,0],[.25,-.8],[.25,-.35],[-1,-.35]];
  const S=(ri(0,1)+.34+R()*.31)/2.3,n=nrm(crs(rt,up)),r=.34,at=p=>add3(cen,add3(mul(rt,p[0]*r),mul(up,p[1]*r))),uvp=p=>[.5+p[0]*.5,.5+p[1]*.5];
  for(let k=1;k+1<pts.length;k++)for(const[pp,fc,kk]of[[[pts[0],pts[k],pts[k+1]],1,3],[[pts[0],pts[k+1],pts[k]],-1,4]])for(const p of pp){const u=uvp(p);push(kk===4?add3(at(p),mul(n,-.006)):at(p),mul(n,fc),u[0],u[1],kk,kk===3?S:s)}};
 {const SH=['circle','tri','rect','diamond','oct','arrow','wide','double'];const want=ri(3,6);
 for(let n=0,tr=0;n<want&&tr<60;tr++){const i=2+(R()*(rows.length-4)|0),sd=R()<.5?1:-1,{e,d}=edgeAt(i,sd),x=e[0]+d[0]*rr(.8,1.3),z=e[2]+d[2]*rr(.8,1.3);if(!solid(x,z)||!far(x,z))continue;n++;begin();
  const shape=pick(SH),y=HG(x,z)-.05,h=rr(1.8,2.6),s=R(),fwd0=nrm([-d[0],0,-d[2]]),tw=R()<.3?rr(-.9,.9):rr(-.15,.15),fwd=nrm([fwd0[0]*Math.cos(tw)-fwd0[2]*Math.sin(tw),0,fwd0[0]*Math.sin(tw)+fwd0[2]*Math.cos(tw)]),rt=nrm(crs([0,1,0],fwd));
  const fallen=R()<.16,bend=!fallen&&R()<.3?rr(.15,.55):0,cap=R()<.45;(DBG.sign=DBG.sign||[]).push([x,z]);pass('sign',shape,{h,tw,fallen,bend,cap});
  if(fallen){const a=R()*TAU,dir=[Math.cos(a),0,Math.sin(a)],tip=add3([x,HG(x,z)+.05,z],mul(dir,h));tube([x,HG(x,z)+.04,z],tip,.035,.03,5,4,s);const up=nrm(dir),r2=nrm(crs([0,1,0],up));plate(add3(tip,[0,.03,0]),mul(r2,1),mul(up,1),shape==='double'?'rect':shape,s);continue}
  const mid=add3([x,y+h*.55,z],[0,0,0]),lean=[(R()-.5)*.15,0,(R()-.5)*.15],tp=add3(add3([x,y+h,z],lean),mul(rt,bend));
  if(bend){tube([x,y,z],mid,.035,.032,5,4,s);tube(mid,tp,.032,.03,5,4,s)}else tube([x,y,z],tp,.035,.03,5,4,s);
  const pc=add3(add3(tp,[0,-.05,0]),mul(fwd,.04)),up=nrm(add3([0,1,0],mul(rt,-bend*.3)));
  if(shape==='double'){plate(pc,rt,up,pick(['circle','tri','rect']),s);plate(add3(pc,[0,-.74,0]),rt,up,pick(['rect','wide','diamond']),R())}else plate(pc,rt,up,shape,s);
  if(cap)box(add3(pc,[0,.35,-.01]),mul(rt,shape==='wide'?.6:.3),[0,.018,0],mul(fwd,.03),2,R());}}
 // ---------- ограды: две и три жерди, штакетник, проволока, барьер; наклон, дыры, сломанная жердь ----------
 {const FT=['rail2','rail3','picket','wire','barrier'],want=ri(2,4);
 for(let n=0,tr=0;n<want&&tr<50;tr++){begin();const i=3+(R()*(rows.length-12)|0),sd=R()<.5?1:-1,s=R(),np=ri(3,9),ty=pick(FT),ph0=rr(.4,.9),miss=rr(0,.25);let prev=null,made=0,broke=0;
  for(let j=0;j<np;j++){const{e,d}=edgeAt(i+j,sd),x=e[0]+d[0]*ph0,z=e[2]+d[2]*ph0;if(!solid(x,z,.3)||!far(x,z)){prev=null;continue}const y=HG(x,z),ph=rr(.7,1.15),ln=[(R()-.5)*.12,0,(R()-.5)*.12];
   (DBG.fence=DBG.fence||[]).push([x,z]);made++;const tp=add3([x,y+ph,z],ln);if(ty==='wire')tube([x,y,z],tp,.03,.025,4,1,s);else box(add3([x,y+ph*.5,z],mul(ln,.5)),[.05,0,0],[0,ph*.5,0],[0,0,.05],4,s);
   if(prev&&R()>miss){const A=prev,B=[x,y,z];
    if(ty==='wire'){for(let k=0;k<ri(2,4);k++){const hh=.25+k*.24;wire([A[0],A[1]+hh,A[2]],[B[0],B[1]+hh,B[2]],rr(.02,.12),R()*TAU,R()<.4?ri(1,3):0)}}
    else if(ty==='picket'){const m=ri(4,7);for(let k=1;k<m;k++){if(R()<.12)continue;const t=k/m,px=A[0]+(B[0]-A[0])*t,pz=A[2]+(B[2]-A[2])*t,py=HG(px,pz),sh=rr(.55,.95);box([px,py+sh*.5,pz],[.035,0,0],[0,sh*.5,0],[0,0,.012],4,s)}
     for(const hh of[.3,.62]){const a=[A[0],A[1]+hh,A[2]],b=[B[0],B[1]+hh,B[2]],mm=mul(add3(a,b),.5),ax=mul([b[0]-a[0],b[1]-a[1],b[2]-a[2]],.5),u=[0,.04,0];quad(add3(mm,mul(nrm(crs(ax,u)),.03)),ax,u,4,s);quad(add3(mm,mul(nrm(crs(ax,u)),-.03)),mul(ax,-1),u,4,s)}}
    else{const HH=ty==='rail3'?[.3,.58,.86]:ty==='barrier'?[.62]:[.55,.82],th=ty==='barrier'?.16:.07;
     for(const hh of HH){let a=[A[0],A[1]+hh,A[2]],b=[B[0],B[1]+hh,B[2]];if(!broke&&R()<.12){broke=1;b=[B[0],HG(B[0],B[2])+.05,B[2]]}const mm=mul(add3(a,b),.5),ax=mul([b[0]-a[0],b[1]-a[1],b[2]-a[2]],.5),u=[0,th,0];
      quad(add3(mm,mul(nrm(crs(ax,u)),.03)),ax,u,ty==='barrier'?3:4,ty==='barrier'?(.34+R()*.31)/2.3:s);quad(add3(mm,mul(nrm(crs(ax,u)),-.03)),mul(ax,-1),u,4,s)}}}
   prev=[x,y,z];}
  if(made>1){n++;pass('fence',ty,{np:made,miss,broke,h:ph0})}}}
 // ---------- 21 мусор: газеты (лист, сложенная, мятая, пачка), афиши в снегу, коробки, бочки, шины ----------
 const spot=(minO,maxO)=>{for(let t=0;t<40;t++){const i=1+(R()*(rows.length-2)|0),sd=R()<.5?1:-1,{e,d}=edgeAt(i,sd),o=rr(minO,maxO),x=e[0]+d[0]*o,z=e[2]+d[2]*o;if(solid(x,z,.4)&&far(x,z)&&noRav(x,z))return[x,z]}return null};
 {const PT=['flat','fold','crumple','stack'],want=ri(10,16);for(let n=0;n<want;n++){const p=spot(.3,3.1);if(!p)break;begin();const[x,z]=p,ty=pick(PT),y=HG(x,z)+.025,a=R()*TAU,sw=rr(.17,.26),sh=rr(.24,.34),ra=[Math.cos(a)*sw,0,Math.sin(a)*sw],ua=[-Math.sin(a)*sh,0,Math.cos(a)*sh],s=R(),cc=[x,y,z];
  (DBG.paper=DBG.paper||[]).push([x,z]);pass('paper',ty,{sw,sh,a});
  if(ty==='flat')quad(cc,ra,ua,5,s);
  else if(ty==='fold'){const cu=rr(.02,.16);quad(add3(cc,mul(ua,-.5)),ra,mul(ua,.5),5,s,[0,0,0,0],0,0,[[0,0],[1,0],[1,.5],[0,.5]]);quad(add3(add3(cc,mul(ua,.5)),[0,cu,0]),ra,add3(mul(ua,.5),[0,cu,0]),5,s,[0,0,0,0],0,0,[[0,.5],[1,.5],[1,1],[0,1]])}
  else if(ty==='crumple'){const m=ri(5,7),ctr=add3(cc,[0,rr(.06,.12),0]),rim=[];for(let k=0;k<m;k++){const b=a+k/m*TAU,r=rr(.08,.16);rim.push([x+Math.cos(b)*r,y+rr(0,.04),z+Math.sin(b)*r])}
   for(let k=0;k<m;k++){const A=rim[k],B=rim[(k+1)%m],nn=nrm(crs([B[0]-ctr[0],B[1]-ctr[1],B[2]-ctr[2]],[A[0]-ctr[0],A[1]-ctr[1],A[2]-ctr[2]]));push(ctr,nn,.5,.5,5,s);push(A,nn,k/m,0,5,s);push(B,nn,(k+1)/m,0,5,s)}}
  else{const m=ri(3,5);for(let k=0;k<m;k++){const b=a+rr(-.5,.5),r2=[Math.cos(b)*sw,0,Math.sin(b)*sw],u2=[-Math.sin(b)*sh,0,Math.cos(b)*sh];quad(add3(cc,[rr(-.05,.05),k*.012,rr(-.05,.05)]),r2,u2,5,R())}}}}
 {const want=ri(1,4);for(let n=0;n<want;n++){const p=spot(.5,3.2);if(!p)break;begin();const[x,z]=p,y=HG(x,z)+.02,a=R()*TAU,r=[Math.cos(a),0,Math.sin(a)],fw=[-r[2],0,r[0]],ty=pick(['flat','curl','torn','pair']),tilt=rr(0,.7);pass('poster',ty,{a,tilt});
  const up=add3(mul(fw,.3*Math.cos(tilt)),[0,.3*Math.sin(tilt),0]),cc=[x,y+.02+tilt*.2,z];
  if(ty==='flat')quad(cc,mul(r,.22),up,6,R());
  else if(ty==='curl'){quad(add3(cc,mul(up,-.5)),mul(r,.22),mul(up,.5),6,R(),[0,0,0,0],0,0,[[0,0],[1,0],[1,.5],[0,.5]]);const u2=add3(mul(up,.5),[0,rr(.05,.14),0]);quad(add3(add3(cc,mul(up,.5)),mul(u2,.5).map((v,i)=>v-mul(up,.25)[i])),mul(r,.22),mul(u2,.5),6,R(),[0,0,0,0],0,0,[[0,.5],[1,.5],[1,1],[0,1]])}
  else if(ty==='torn')quad(cc,mul(r,.22),mul(up,rr(.4,.7)),6,R(),[0,0,0,0],0,0,[[0,0],[1,0],[1,.6],[0,.6]]);
  else{const s1=R();quad(cc,mul(r,.22),up,6,s1);const b=a+rr(.3,1.2),r2=[Math.cos(b),0,Math.sin(b)];quad(add3(cc,[rr(-.12,.12),.01,rr(-.12,.12)]),mul(r2,.2),mul([-r2[2],0,r2[0]],.28),6,R())}}}
 {const BT=['box','crushed','open','pile'],want=ri(2,5);for(let n=0;n<want;n++){const p=spot(.6,3.4);if(!p)break;begin();const[x,z]=p,ty=pick(BT),a=R()*TAU,r=[Math.cos(a),0,Math.sin(a)],f=[-r[2],0,r[0]],y=HG(x,z),s=grey();
  const bw=rr(.16,.32),bd=rr(.14,.28),bh=rr(.12,.3)*(ty==='crushed'?.45:1);pass('box',ty,{bw,bd,bh,a});
  if(ty==='pile'){for(let k=0;k<ri(2,3);k++){const b=a+rr(-.6,.6),r2=[Math.cos(b),0,Math.sin(b)],f2=[-r2[2],0,r2[0]],w=bw*rr(.6,1);box([x+rr(-.1,.1),y+w*.5+k*w*.9,z+rr(-.1,.1)],mul(r2,w*.6),[0,w*.5,0],mul(f2,w*.5),4,grey())}continue}
  box([x,y+bh,z],mul(r,bw),[0,bh,0],mul(f,bd),4,s);
  if(ty==='open'){for(const k of[-1,1]){const e=add3([x,y+bh*2,z],mul(f,bd*k));quad(add3(e,add3(mul(f,bd*.35*k),[0,bd*.25,0])),mul(r,bw),add3(mul(f,bd*.35*k),[0,bd*.25,0]),4,s)}}}}
 {const want=ri(0,3);for(let n=0;n<want;n++){const p=spot(.8,3.6);if(!p)break;begin();const[x,z]=p,y=HG(x,z),lying=R()<.45,r0=rr(.22,.3),hh=rr(.7,.9),s=R(),a=R()*TAU,ax=lying?[Math.cos(a),0,Math.sin(a)]:[0,1,0];pass('barrel',lying?'lying':'stand',{r0,hh,a});
  const b0=lying?[x,y+r0,z]:[x,y,z],b1=add3(b0,mul(ax,hh));tube(b0,b1,r0,r0*rr(.92,1.02),8,4,s);for(const t of[.2,.8])tube(add3(b0,mul(ax,hh*t-.02)),add3(b0,mul(ax,hh*t+.02)),r0+.012,r0+.012,8,1,s);
  if(!lying)quad(add3(b1,[0,.002,0]),[r0*.9,0,0],[0,0,r0*.9],8,s)}}
 {const want=ri(0,3);for(let n=0;n<want;n++){const p=spot(.8,3.6);if(!p)break;begin();const[x,z]=p,y=HG(x,z),st=ri(1,3),R0=rr(.26,.34),rt=rr(.08,.11),lean=R()<.3;pass('tire',lean?'lean':'stack',{st,R0,rt});
  for(let k=0;k<(lean?1:st);k++){const m=10,cy=lean?y+R0:y+rt+k*rt*2,ph=R()*TAU;for(let j=0;j<m;j++){const a0=ph+j/m*TAU,a1=ph+(j+1)/m*TAU,P=a=>lean?[x+Math.cos(a)*R0,cy+Math.sin(a)*R0,z]:[x+Math.cos(a)*R0,cy,z+Math.sin(a)*R0];tube(P(a0),P(a1),rt,rt,5,8,R())}}}}
 // ---------- 14 чёрные листья на голых ветвях: гроздья, длина, изгиб ----------
 for(const gi of[19,24]){const g=c.W.groups[gi];if(!g)continue;const p=g.p,nv=p.length/3,cap=gi===19?190:80;
  for(let n=0,tr=0;n<cap&&tr<1500;tr++){const j=R()*nv|0,x=p[j*3],y=p[j*3+1],z=p[j*3+2];if(y<2.2)continue;if(TR.length&&clearTree(x,z,3.2))continue;
   begin();const cl=R()<.35?ri(2,4):1;for(let k=0;k<cl&&n<cap;k++,n++){const L=rr(.06,.18),a=R()*TAU,ra=[Math.cos(a)*L*.35,0,Math.sin(a)*L*.35],top=[x+rr(-.03,.03)*k,y-k*.02,z+rr(-.03,.03)*k],ph=R()*TAU;
    quad(add3(top,[0,-L*.5-.03,0]),ra,[rr(-.3,.3)*L,-L*.5,0],7,R(),[.03,.03,L+.03,L+.03],ph,3,[[0,-1],[0,1],[1,1],[1,-1]])}
   pass('leaf',cl>1?'cluster':'single',{cl})}}
 // ---------- 15 камни у пропастей: валун, плита, осколок, россыпь, тур из камней ----------
 const ic=[[0,1,.618],[0,-1,.618],[0,1,-.618],[0,-1,-.618],[1,.618,0],[-1,.618,0],[1,-.618,0],[-1,-.618,0],[.618,0,1],[-.618,0,1],[.618,0,-1],[-.618,0,-1]].map(nrm),
  F=[[0,8,4],[0,5,9],[0,4,10],[0,10,5],[0,9,8],[1,4,8],[1,9,5],[1,8,9],[1,6,4],[1,5,7],[2,10,4],[2,5,10],[2,4,6],[2,7,5],[2,6,11],[2,11,7],[3,6,1],[3,1,7],[3,11,6],[3,7,11]];
 const stone=(x,y,z,sz,sx,sy,sz2,rot,tilt)=>{const s=R(),ph=[R()*6,R()*6,R()*6],cs=Math.cos(rot),sn=Math.sin(rot),ct=Math.cos(tilt),st=Math.sin(tilt);
  const T=v=>{const k=1+.16*Math.sin(v[0]*3.1+ph[0])*Math.sin(v[1]*2.7+ph[1])+.1*Math.sin(v[2]*4.3+v[0]*2.+ph[2]);let a=v[0]*sx*k,b=v[1]*sy*k,cz=v[2]*sz2*k;const b2=b*ct-cz*st,c2=b*st+cz*ct;return[x+(a*cs-c2*sn)*sz,y+b2*sz,z+(a*sn+c2*cs)*sz]};
  for(const f of F)for(const i of[f[0],f[2],f[1]]){const v=ic[i];push(T(v),nrm([v[0]/sx,v[1]/sy,v[2]/sz2]),0,0,8,s)}};
 const rocks=[];{const RT=['boulder','slab','shard','cluster','cairn'];
 for(let tr=0;tr<900&&rocks.length<34;tr++){const x=-36+R()*58,z=-36+R()*48,e=N.edge(x,z);if(e<.06||e>.32||rocks.some(r=>Math.hypot(r[0]-x,r[1]-z)<1.4))continue;rocks.push([x,z]);DBG.rocks=rocks;begin();
  const ty=pick(RT),y=HG(x,z),sz=rr(.14,.44),rot=R()*TAU;pass('rock',ty,{sz,rot});
  if(ty==='boulder')stone(x,y+sz*.12,z,sz,1,rr(.5,.85),1,rot,0);
  else if(ty==='slab')stone(x,y+sz*.06,z,sz*1.3,rr(1.2,1.7),rr(.22,.38),rr(.8,1.1),rot,rr(-.25,.25));
  else if(ty==='shard')stone(x,y+sz*.6,z,sz,rr(.35,.55),rr(1.5,2.4),rr(.35,.6),rot,rr(-.5,.5));
  else if(ty==='cluster'){const m=ri(2,4);for(let k=0;k<m;k++){const a=R()*TAU,d=rr(.1,.35);stone(x+Math.cos(a)*d,y+.03,z+Math.sin(a)*d,sz*rr(.35,.6),1,rr(.5,.9),1,R()*TAU,0)}}
  else{let yy=y,s2=sz*.8;const m=ri(3,5);for(let k=0;k<m;k++){stone(x+rr(-.03,.03),yy+s2*.3,z+rr(-.03,.03),s2,1.15,.42,1,R()*TAU,rr(-.12,.12));yy+=s2*.55;s2*=rr(.68,.85)}}}}
 // ---------- 6 островки: список для шейдера стен + сосульки (бахрома, редкие, длинные, гроздья) ----------
 ISL.fill(0);{const L=[...(N.islands||[]),...(N.steps||[]).flat()].slice(0,8),IT=['fringe','sparse','long','clustered'];L.forEach((qq,i)=>{ISL.set([qq.x,qq.z,qq.r,1],i*4);begin();const ty=pick(IT),y=HG(qq.x,qq.z)-.04,n=(ty==='fringe'?12:ty==='sparse'?5:8)+(qq.r*7|0);pass('icicles',ty,{n,r:qq.r});
  for(let j=0;j<n;j++){if(R()<(ty==='sparse'?.45:.25))continue;const a=j/n*TAU+R()*.3,rr2=qq.r*(.93+R()*.1),x=qq.x+Math.cos(a)*rr2,z=qq.z+Math.sin(a)*rr2;if(N.edge(x,z)>.15)continue;
   const m=ty==='clustered'?ri(2,3):1;for(let k=0;k<m;k++){const Lc=(ty==='long'?rr(.5,1.3):rr(.12,.75))*(k?.6:1),ph=R()*TAU,ox=k*.05*Math.cos(a+1.6),oz=k*.05*Math.sin(a+1.6);
    tube([x+ox,y,z+oz],[x+ox+Math.cos(a)*.03,y-Lc,z+oz+Math.sin(a)*.03],.025+Lc*.05,.003,4,2,R(),0,Lc*.6,ph,2)}}})}
 // ---------- сухие деревья за полем боя: голый ствол, развилка, сломанный, наклонный, пень, кривой — ветки по зерну ----------
 {const TT=['snag','fork','broken','leaning','stump','twisted'],want=ri(7,12);let made=0;
  const branch=(p,dir,L,r,depth,s,w,tw)=>{const segs=depth>1?3:2;let a=p;for(let k=0;k<segs;k++){const bend=[Math.sin(tw+k*1.3)*.25,0,Math.cos(tw*1.7+k)*.25],nd=nrm(add3(dir,mul(bend,.6+.3*k))),b=add3(a,mul(nd,L/segs)),rb=r*(1-.25*(k+1)/segs);
    tube(a,b,r*(1-.25*k/segs),rb,depth>1?5:4,9,s,w,w+.12,tw,1);a=b;dir=nd}
   if(depth<=0||L<.35)return;const nb=ri(1,depth>1?3:2);for(let k=0;k<nb;k++){const ang=R()*TAU,sp=rr(.35,.9),nd=nrm(add3(mul(dir,1-sp*.5),[Math.cos(ang)*sp,rr(-.05,.35),Math.sin(ang)*sp]));branch(a,nd,L*rr(.45,.72),r*rr(.5,.68),depth-1,s,w+.12,tw+k*2.1)}};
  for(let tr=0;tr<300&&made<want;tr++){const a=R()*TAU,dd=ARR+rr(.8,9),x=ARC[0]+Math.cos(a)*dd,z=ARC[1]+Math.sin(a)*dd;if(!inWorld(x,z)||!solid(x,z,1)||!clearTree(x,z,2.2)||!far(x,z))continue;
   if((DBG.snag||[]).some(t=>Math.hypot(t[0]-x,t[1]-z)<3))continue;made++;(DBG.snag=DBG.snag||[]).push([x,z]);begin();
   const ty=pick(TT),y=HG(x,z)-.15,s=R(),h=ty==='stump'?rr(.35,.9):rr(2.6,5.6),r0=rr(.12,.26),tw=R()*TAU,up=ty==='leaning'?nrm([rr(-.5,.5),1,rr(-.5,.5)]):nrm([rr(-.08,.08),1,rr(-.08,.08)]);
   pass('snag',ty,{h,r0,tw,up});
   if(ty==='stump'){tube([x,y,z],add3([x,y,z],mul(up,h)),r0*1.25,r0,6,9,s);const n=ri(3,5);for(let k=0;k<n;k++){const b=R()*TAU,L=rr(.08,.3),o=[Math.cos(b)*r0*.7,0,Math.sin(b)*r0*.7];tube(add3([x,y+h,z],o),add3([x,y+h+L,z],mul(o,1.15)),.04,.005,4,9,R())}
    for(let k=0;k<ri(2,4);k++){const b=R()*TAU;tube([x,y+.1,z],[x+Math.cos(b)*r0*3,y-.05,z+Math.sin(b)*r0*3],r0*.4,.02,4,9,R())}continue}
   if(ty==='twisted'){let p=[x,y,z],d=up;for(let k=0;k<5;k++){const nd=nrm(add3(d,[Math.sin(tw+k)*.45,0,Math.cos(tw+k*1.4)*.45])),np=add3(p,mul(nd,h/5));tube(p,np,r0*(1-k*.13),r0*(1-(k+1)*.13),5,9,s,k*.06,(k+1)*.06,tw,1);p=np;d=nd}branch(p,d,h*.4,r0*.35,1,s,.3,tw);continue}
   const trunkH=ty==='broken'?h*rr(.45,.7):h*(ty==='fork'?.45:.62),tp=add3([x,y,z],mul(up,trunkH));tube([x,y,z],tp,r0,r0*.72,6,9,s,0,.05,tw,1);
   if(ty==='broken'){const n=ri(2,4);for(let k=0;k<n;k++){const b=R()*TAU,L=rr(.2,.6);tube(tp,add3(tp,[Math.cos(b)*.06,L,Math.sin(b)*.06]),r0*.35,.01,4,9,R())}branch(add3([x,y,z],mul(up,trunkH*.6)),nrm([Math.cos(tw),.6,Math.sin(tw)]),h*.35,r0*.4,1,s,.08,tw);continue}
   if(ty==='fork'){for(const k of[-1,1])branch(tp,nrm(add3(up,[Math.cos(tw)*.5*k,0,Math.sin(tw)*.5*k])),h*.55,r0*.6,2,s,.05,tw+k)}else branch(tp,up,h*.38,r0*.72,2,s,.05,tw);
   const nl=ri(1,3);for(let k=0;k<nl;k++)branch(add3([x,y,z],mul(up,trunkH*rr(.35,.85))),nrm([Math.cos(tw+k*2.4),rr(.1,.6),Math.sin(tw+k*2.4)]),h*rr(.25,.45),r0*.42,1,s,.08,tw+k)}}
 // ---------- старые фонари без света у дороги: посох, двойной, гусиная шея, разбитый, коробка-фонарь ----------
 {const LT=['crook','double','goose','broken','lantern'],want=ri(1,3);
  for(let n=0,tr=0;n<want&&tr<40;tr++){const i=2+(R()*(rows.length-4)|0),sd=R()<.5?1:-1,{e,d}=edgeAt(i,sd),x=e[0]+d[0]*rr(.9,1.6),z=e[2]+d[2]*rr(.9,1.6);if(!solid(x,z)||!far(x,z))continue;n++;begin();
   const ty=pick(LT),y=HG(x,z)-.05,h=rr(2.8,4.2),s=R(),f=nrm([-d[0],0,-d[2]]),cr=sideOf(d),tp=[x+rr(-.08,.08),y+h,z+rr(-.08,.08)];pass('lamp',ty,{h});(DBG.lamp=DBG.lamp||[]).push([x,z]);
   tube([x,y,z],[x,y+.4,z],.09,.07,6,1,s);tube([x,y+.4,z],tp,.05,.04,6,1,s);
   const head=(p,o)=>{box(add3(p,[0,-.12,0]),mul(cr,.12),[0,.06,0],mul(o,.18),4,s);if(ty!=='broken')quad(add3(p,[0,-.19,0]),mul(cr,.1),mul(o,.15),1,R());else for(let k=0;k<3;k++){const g=add3(p,[rr(-.1,.1),-.19-rr(0,.05),rr(-.1,.1)]);quad(g,[rr(.02,.05),0,0],[0,rr(.03,.07),0],1,R())}};
   if(ty==='lantern'){box(add3(tp,[0,.15,0]),[.11,0,0],[0,.16,0],[0,0,.11],1,R());box(add3(tp,[0,.34,0]),[.14,0,0],[0,.03,0],[0,0,.14],4,s);continue}
   const arms=ty==='double'?[f,mul(f,-1)]:[f];for(const o of arms){let p=tp,dir=[0,1,0];const segs=ty==='goose'?5:3;for(let k=0;k<segs;k++){const t=(k+1)/segs,nd=nrm(add3(mul(dir,1-t),mul(o,t*1.3))),np=add3(p,mul(nd,ty==='goose'?.22:.28));tube(p,np,.035,.03,5,1,s);p=np;dir=nd}
    if(ty==='crook'||ty==='goose')p=add3(p,[0,-.12,0]);head(p,o)}}}
 if(LOG)for(const e of LOG)if(e.tape){e.p+='|'+e.tape.join(',');e.tape=null}
 tape=null;return wires;}
// палитра игры: насыщенность и светлота краски предметов (материалы игры: 0,05–0,34, почти без цвета)
const PAL_S='.30',PAL_L='.30';
// ПАЛИТРА ИГРЫ + ВЕТХОСТЬ (вставляется перед освещением во все виды предметов): ни один предмет не выбивается из цвета игры.
// 1) краска гасится до палитры: насыщенность ≤ PAL_S, светлота ≤ PAL_L (материалы игры: 0,05–0,34, почти без цвета);
// 2) металл (виды 1, 3, 4) ржавеет: пятна от краёв, потёки вниз, дыры, съеденные ржавчиной, заклёпки и болты — у каждой копии своё (зерно s).
// Светятся только угли, огонь, руны, глаза и искры — они добавляются после этого шага.
const PAL=`{float dk=.25+.75*hash(vec2(s*37.1,3.7));
 {float lu=dot(c,vec3(.299,.587,.114));c=mix(vec3(lu)*vec3(1.03,1.,.96),c,${PAL_S})*.82;c=min(c,vec3(${PAL_L}));}
 if(k==1||k==3||k==4){vec2 q=uv;float ed=min(min(q.x,1.-q.x),min(q.y,1.-q.y)),plate=k==1?0.:1.;
  vec3 rc=mix(vec3(.105,.046,.022),vec3(.20,.085,.035),no(q*37.+s*7.));
  if(k==3)c=mix(c,c*.55+vec3(.035,.026,.02),.35+.45*dk);
  float rn=fb(q*vec2(5.,5.)+s*17.)*.7+no(q*23.+s*5.)*.3;
  float rust=smoothstep(.70-.38*dk,.86-.3*dk,rn+(1.-smoothstep(0.,.2,ed))*.4*dk*plate);
  float st=smoothstep(.55,.85,no(vec2(q.x*31.+s*9.,q.y*2.3)))*(1.-q.y)*dk;
  c=mix(c,rc,clamp(max(rust,st*.7),0.,1.));
  if(plate>.5){float hl=fb(q*8.+s*29.);if(dk>.45&&hl>.86-.16*dk&&rust>.55&&ed>.05)discard;
   c=mix(c,vec3(.045,.022,.012),smoothstep(.74-.16*dk,.86-.16*dk,hl)*rust*.9);
   float R=.028+.016*hash(vec2(s,5.)),dd=.06+.035*hash(vec2(s,6.));
   for(int i=0;i<8;i++){float fi=float(i);vec2 P=i==0?vec2(dd,dd):i==1?vec2(1.-dd,dd):i==2?vec2(1.-dd,1.-dd):i==3?vec2(dd,1.-dd):i==4?vec2(.5,dd):i==5?vec2(.5,1.-dd):i==6?vec2(dd,.5):vec2(1.-dd,.5);
    float h=hash(vec2(s*13.+fi,fi*7.+1.));if(h<.22)continue;vec2 dq=q-P;float r=length(dq);
    if(h<.22+.22*dk){if(r<R*.7)discard;c=mix(c,rc*.6,(1.-smoothstep(R*.7,R*1.6,r))*.9);continue;}
    c=mix(c,rc,exp(-r*r/(R*R*5.))*(.35+.5*dk));
    if(dq.y<0.&&abs(dq.x)<R*.7)c=mix(c,rc*.8,(1.-smoothstep(0.,.08+.3*dk,-dq.y))*.65*dk);
    if(r<R){float sh;if(h>.7){float hx=max(abs(dq.x)*.866+abs(dq.y)*.5,abs(dq.y))/R;if(hx>1.)continue;sh=.55+.35*(1.-hx)+.25*sign(dq.y-dq.x)*.4;}
     else{float rr=r/R,nz=sqrt(max(0.,1.-rr*rr));sh=.45+.55*dot(normalize(vec3(dq/R,nz)),normalize(vec3(-.4,.6,.7)));}
     c=mix(vec3(.10,.095,.09),rc,.55+.3*dk)*sh*1.4;}}}}
 c=min(c,vec3(${PAL_L}+.02));}
 `;
// кора сухих деревьев (вид 9): почти чёрная, продольные волокна, иней с наветренной стороны — как деревья игры
const BARK=`else if(k==9){c=vec3(.028,.025,.022)*(.65+.7*no(vec2(uv.x*7.+s*9.,uv.y*26.+s*13.)));float gr=1.-smoothstep(.0,.08,abs(fract(uv.x*9.+.15*no(vec2(uv.y*3.,s)))-.5));c*=1.-.35*gr;
  float fr=(smoothstep(.05,.6,dot(n,normalize(vec3(-.55,.15,.82))))*.75+smoothstep(.5,.9,n.y)*.5)*smoothstep(.35,.66,no(wp.xy*7.+wp.zy*5.));c=mix(c,vec3(.30,.31,.335),fr*.6);
  c+=vec3(.6,.62,.68)*pow(hash(floor(wp.xz*90.+wp.y*40.)),30.)*fr*(1.-smoothstep(.008,.025,fw));}
 `;
return{build,BARK,PAL,PAL_S:+PAL_S,PAL_L:+PAL_L,version:'1.1.0',kinds:['pole','sign','fence','paper','poster','box','barrel','tire','leaf','rock','icicles','snag','lamp']};
})();
