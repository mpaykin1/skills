// ===== СУЩЕСТВО 3D: белый панцирь, тёмно-синие конечности, 8 щупалец-трубок. Каждое кольцо щупальца — своя кость =====
// Поведение — из боя (B.x, B.y, B.h, наклон, углы рук, стопы, цепочки щупалец); здесь оно становится объёмным:
// левые и правые ноги разведены вглубь, щупальца раскрываются веером и в глубину, тело поворачивается к герою плавно.
const BB=128,BN={body:BB,neck:BB+1,head:BB+2,arm:[BB+3,BB+4,BB+5,BB+6],leg:BB+7,tent:BB+15},TN=12,TS_=.2;
const BWH=[.93,.89,.83],BDK=[.2,.21,.34],BEYE=[1,.8,.32];
function beastMesh(){const g=new FGeo();
 // тело: панцирь как у богомола-птицы (вперёд +x), тёмное брюхо, пластины и шипы по хребту
 g.blob(BN.body,[0,-.08,0],[.6,.26,.3],BDK,8,12,8);
 g.blob(BN.body,[.02,.05,0],[.74,.33,.36],BWH,7,16,10,(p,n)=>[p[0],p[1]+(n[1]>.3?.06*Math.cos(n[0]*5):0)-(n[1]<-.4?.12:0),p[2]*(1-.25*Math.max(0,-n[1]))]);
 for(let i=0;i<4;i++){const x=-.55+i*.36;g.blob(BN.body,[x,.32-i*.02,0],[.2,.08,.3-i*.03],BWH.map(v=>v*.95),7,8,5)}
 for(let i=0;i<3;i++){const x=-.45+i*.3;g.cone(BN.body,[x,.36,0],[x-.38,.5,0],.045,0,BWH,7,6)}
 // шея — тёмная, голова — длинная морда вперёд, гребень-клинок назад, узкий жёлтый глаз
 g.cone(BN.neck,[0,0,0],[0,.4,0],.1,.075,BDK,8,10);
 g.blob(BN.head,[.16,0,0],[.27,.1,.105],BWH,7,12,7,(p,n)=>[p[0]+(n[0]>.6?.06*n[0]:0),p[1]-(n[0]>.3?.035*n[0]:0),p[2]*(1-.35*Math.max(0,n[0]))]);
 g.cone(BN.head,[-.02,.06,0],[-.78,.42,0],.075,0,BWH,7,5);g.cone(BN.head,[-.02,.02,.05],[-.5,.18,.16],.04,0,BWH,7,4);g.cone(BN.head,[-.02,.02,-.05],[-.5,.18,-.16],.04,0,BWH,7,4);
 for(const z of[-1,1])g.blob(BN.head,[.25,.025,z*.078],[.045,.014,.012],BEYE,5,8,4);
 g.blob(BN.head,[.28,-.055,0],[.13,.012,.07],BDK,8,8,4);
 // руки: плечо тёмное с белой пластиной, предплечье — тёмный стержень с белым серпом-клинком
 for(let a=0;a<2;a++){const up=BN.arm[a*2],fo=BN.arm[a*2+1];
  g.cone(up,[0,0,0],[0,.72,0],.07,.05,BDK,8,10);g.blob(up,[0,.06,0],[.1,.13,.1],BWH,7,10,6);g.blob(up,[0,.72,0],[.06,.06,.06],BDK,8,8,5);
  g.cone(fo,[0,0,0],[0,.5,0],.05,.032,BDK,8,10);
  // серп: изогнутая плоская пластина вдоль кости, острая кромка
  const n=8;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,y0=.15+t0*1.15,y1=.15+t1*1.15,c0=Math.sin(t0*Math.PI)*.17,c1=Math.sin(t1*Math.PI)*.17,w0=.07*(1-t0*.85),w1=.07*(1-t1*.85);
   const A=[c0,y0,0],Bq=[c1,y1,0],A2=[c0+w0,y0-.03,0],B2=[c1+w1,y1-.03,0],th=.022*(1-t0*.7);
   g.tri(add(A,[0,0,th]),add(Bq,[0,0,th]),add(B2,[0,0,th*.2]),BWH,7,[fo]);g.tri(add(A,[0,0,th]),add(B2,[0,0,th*.2]),add(A2,[0,0,th*.2]),BWH,7,[fo]);
   g.tri(add(A,[0,0,-th]),add(B2,[0,0,-th*.2]),add(Bq,[0,0,-th]),BWH,7,[fo]);g.tri(add(A,[0,0,-th]),add(A2,[0,0,-th*.2]),add(B2,[0,0,-th*.2]),BWH,7,[fo]);
   g.tri(add(A,[0,0,th]),add(A,[0,0,-th]),add(Bq,[0,0,-th]),BWH.map(v=>v*.8),7,[fo]);g.tri(add(A,[0,0,th]),add(Bq,[0,0,-th]),add(Bq,[0,0,th]),BWH.map(v=>v*.8),7,[fo])}}
 // ноги: бедро тёмное, голень — белая кость, шип на колене
 for(let i=0;i<4;i++){const th=BN.leg+i*2,sh=th+1;g.cone(th,[0,0,0],[0,1.15,0],.06,.042,BDK,8,10);g.blob(th,[0,1.15,0],[.05,.05,.05],BDK,8,8,5);g.cone(sh,[0,0,0],[0,1.25,0],.045,.012,BWH,7,9);g.cone(sh,[0,.04,0],[.04,-.16,.04],.03,0,BWH,7,6)}
 // щупальца: трубка, у каждого кольца своя кость; белые костяные шипы через три кольца, белый кончик
 for(let i=0;i<8;i++){const b0=BN.tent+i*TN;g.tube(b0,TN,TS_,u=>.1*Math.pow(1-u,.8)+.014,BDK,8,9,u=>u>.86?BWH:BDK);
  for(let j=3;j<TN-1;j+=4){const s=.04*(1-j/TN)+.015;g.cone(b0+j,[0,.02,s*1.2],[0,.12,s*2.6],s*.7,0,BWH,7,4)}}
 return g.build()}
// ---- кадр: из 2D-состояния боя в 3D-кости ----
const TZ=[-.62,-.44,-.27,-.09,.09,.27,.44,.62];
function beastBones(b,t,dt){if(!b||b.x>90){for(let k=BB;k<BN.tent+8*TN;k++)boneHide(k);return}
 const f=b.face;b.yaw3=b.yaw3==null?(f>0?0:Math.PI):b.yaw3+angD(f>0?0:Math.PI,b.yaw3)*(1-Math.exp(-dt*6));
 const qy=qax(0,1,0,b.yaw3),qb=qmul(qy,qax(0,0,1,b.tilt||0)),body=[b.x,b.y+b.h,0];
 const Wl=p=>add(body,qrot(qb,p));                               // точка тела (вперёд +x) → мир
 const toL=p=>{const d=[p[0]-body[0],p[1]-body[1],p[2]-body[2]];return qrot([-qb[0],-qb[1],-qb[2],qb[3]],d)};
 const dw=[0,0,1];const side=qrot(qy,[0,0,1]);
 boneQ(BN.body,qb,body);
 // шея и голова
 const nk=Wl([.8,.2,0]),ha=b.headA||.25,hd=Wl([.8+Math.cos(ha)*.38,.2+Math.sin(ha)*.38,0]);boneQ(BN.neck,qAlongY(sub(hd,nk),side),nk);
 boneQ(BN.head,qmul(qb,qax(0,0,1,ha*.4+Math.sin(t*1.7)*.05)),hd);b.headP=hd;
 // руки-клинки: углы те же, что в бою; ближняя рука ближе к камере
 const arms=[];for(let a=0;a<2;a++){const z=a?-.34:.34,s=Wl([.55,.2,z]),ang=b.arm[a];const e=Wl([.55+Math.cos(ang[0])*.72,.2+Math.sin(ang[0])*.72,z*1.25]);
  const elL=toL(e),w=Wl([elL[0]+Math.cos(ang[0]+ang[1])*1.25,elL[1]+Math.sin(ang[0]+ang[1])*1.25,z*1.35]);
  boneQ(BN.arm[a*2],qAlongY(sub(e,s),side),s);boneQ(BN.arm[a*2+1],qAlongY(sub(w,e),side),e);arms.push([s,e,w])}
 b.blades3=arms;
 // ноги: колено в плоскости бедро–стопа, наружу; стопы шагают сами (из боя)
 for(let i=0;i<4;i++){const z=[.44,-.44,.36,-.36][i],hip=Wl([i<2?.45:-.35,-.15,z*.7]);const fp=b.feet[i].p;const foot=[fp[0],fp[1],z*1.45];
  const d=sub(foot,hip),L=Math.min(len(d),2.38),l1=1.15,l2=1.25;const dn=nor(d);const c=cl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),sn=Math.sqrt(1-c*c);
  let bend=qrot(qy,[i<2?.35:-.35,.55,z>0?.9:-.9]);bend=nor(sub(bend,mul(dn,dot(bend,dn))));const knee=add(add(hip,mul(dn,c*l1)),mul(bend,sn*l1));
  const footP=add(hip,mul(dn,L));boneQ(BN.leg+i*2,qAlongY(sub(knee,hip),side),hip);boneQ(BN.leg+i*2+1,qAlongY(sub(footP,knee),side),knee)}
 // щупальца: цепочка 2D + глубина веером; каждое кольцо смотрит вдоль своего отрезка
 for(let i=0;i<8;i++){const ch=b.tent[i].p,n=Math.min(TN,ch.length),b0=BN.tent+i*TN;const fan=b.fan||0;
  const P=[];for(let j=0;j<n;j++){const u=j/(n-1);const z=TZ[i]*(.35+u*(1.4+fan*1.8))+Math.sin(t*1.3+i*1.7+j*.45)*.12*u;P.push([ch[j][0],ch[j][1],z])}
  for(let j=0;j<n;j++){const d=j<n-1?sub(P[j+1],P[j]):sub(P[j],P[j-1]);boneQ(b0+j,qAlongY(d,dw),P[j])}}}
