// ===== ПРЕДМЕТЫ 3D: песчаный компас (золотые кольца), глыбы, колонна, куски шара. Всё в полном разрешении =====
// Компас как в эталоне: кольца-браслеты сидят на запястье; когда герой зовёт силу, кольца растут перед ладонью,
// вращаются на разных осях вокруг светящейся сердцевины — и мир отвечает: глыбы встают из песка на орбиты.
const PB=250,CPB={orb:PB,ring:PB+1,dial:PB+6},RK=PB+10,RKN=28,COLB=RK+RKN,CHK=COLB+2,CHN=84;
const CRR=[.25,.2,.16,.12,.085],GOLD=[.86,.62,.26],STONE=[.83,.71,.63],STONE2=[.78,.66,.59];
function compassMesh(){const g=new FGeo();
 g.blob(CPB.orb,[0,0,0],[.06,.06,.06],[1,.86,.55],5,10,7);
 const RR=CRR;for(let i=0;i<5;i++){g.torus(CPB.ring+i,RR[i],.015+i*.0015,GOLD,4,44,5,[1.5,.8]);
  for(let k=0;k<16;k++){const a=k/16*TAU;g.box(CPB.ring+i,[Math.cos(a)*(RR[i]+.016),0,Math.sin(a)*(RR[i]+.016)],[.006,.01,.006],GOLD.map(v=>v*.8),4,qax(0,1,0,-a))}}
 // циферблат: тонкий диск с зубцами и стрелкой (виден, когда компас раскрыт)
 for(let k=0;k<24;k++){const a=k/24*TAU,a1=(k+1)/24*TAU,r0=.035,r1=.07+(k%2)*.012;g.tri([Math.cos(a)*r0,0,Math.sin(a)*r0],[Math.cos(a1)*r0,0,Math.sin(a1)*r0],[Math.cos((a+a1)/2)*r1,0,Math.sin((a+a1)/2)*r1],GOLD.map(v=>v*.9),4,[CPB.dial])}
 g.box(CPB.dial,[.035,0,0],[.035,.004,.004],[.4,.25,.1],4);
 return g.build()}
// глыбы: у каждой своя форма по seed (без повторов), плоские сколы
function rocksMesh(seed){const g=new FGeo();for(let i=0;i<RKN;i++){const s=seed*31+i*17;g.rock(RK+i,[0,0,0],[.82+hash(s,1)*.25,.56+hash(s,2)*.2,.68+hash(s,3)*.22],hash(s,4)>.5?STONE:STONE2,6,s,1)}return g.build()}
function chunksMesh(seed){const g=new FGeo();for(let i=0;i<CHN;i++){const s=seed*7+i*13+5;g.rock(CHK+i,[0,0,0],[.25+hash(s,1)*.12,.2+hash(s,2)*.1,.22+hash(s,3)*.1],hash(s,4)>.4?STONE:STONE2,6,s,1)}return g.build()}
// колонна: обломок римской колонны с каннелюрами и рваными концами
function columnMesh(seed){const g=new FGeo(),r=rng(seed),n=16,L=6,R0=.55;const ring=(y,ra,jag)=>{const o=[];for(let i=0;i<n;i++){const a=i/n*TAU,fl=1-.06*(i%2);const j=jag?(r()-.5)*jag:0;o.push([Math.cos(a)*ra*fl,y+j,Math.sin(a)*ra*fl])}return o};
 const rings=[ring(-L/2,R0,.45)];for(let k=1;k<6;k++)rings.push(ring(-L/2+k*L/6,R0*(1-.02*k),0));rings.push(ring(L/2,R0*.88,.6));
 for(let k=0;k<rings.length-1;k++){const A=rings[k],Bq=rings[k+1];const c=k===2?STONE2:STONE;for(let i=0;i<n;i++){const j=(i+1)%n;const nA=nor([A[i][0],0,A[i][2]]),nB=nor([A[j][0],0,A[j][2]]);
   g.v(A[i],nA,c,6,[COLB],[1]);g.v(A[j],nB,c,6,[COLB],[1]);g.v(Bq[j],nB,c,6,[COLB],[1]);g.v(A[i],nA,c,6,[COLB],[1]);g.v(Bq[j],nB,c,6,[COLB],[1]);g.v(Bq[i],nA,c,6,[COLB],[1])}}
 for(const[R2,up]of[[rings[0],-1],[rings[rings.length-1],1]]){const c=[0,R2[0][1],0];for(let i=0;i<n;i++)g.tri(c,up>0?R2[i]:R2[(i+1)%n],up>0?R2[(i+1)%n]:R2[i],STONE2,6,[COLB])}
 return g.build()}
// ---- кадр компаса: на запястье (браслеты) → перед ладонью (раскрыт) ----
const CMP={open:0,spin:0,glow:0,pos:[0,0,0]};
function compassBones(h,t,dt,want,big){CMP.open=damp(CMP.open,want,want>CMP.open?7:4,dt);CMP.spin+=dt*(1+CMP.open*7+big*6);CMP.glow=damp(CMP.glow,want,5,dt);
 const j=h.joints;if(!j||G.stage==='end'){for(let k=PB;k<PB+8;k++)boneHide(k);return}
 const f=[Math.sin(HP.yaw),0,Math.cos(HP.yaw)],hand=j.hl,el=BP[16]?add([h.x,h.y,0],mul(sub(BP[16],[h.x,h.y,0]),HP.scale)):hand;
 const fore=nor(sub(hand,el));const wrist=add(hand,mul(fore,-.06));
 const front=add(hand,[f[0]*.22,.1,f[2]*.22]);const o=ss(CMP.open);const c=[mix(wrist[0],front[0],o),mix(wrist[1],front[1],o),mix(wrist[2],front[2],o)];CMP.pos=c;
 const qw=qAlongY(fore,[0,1,0]);                                  // браслеты: ось колец вдоль предплечья
 const s=mix(.42,1+big*1.6,o),T=CMP.spin;
 boneQ(CPB.orb,[0,0,0,1],c,[0,0,0],mix(.001,1+big*.6,o));
 for(let i=0;i<5;i++){const qa=qnl(qw,qmul(qax(0,1,0,T*(.6+i*.23)*(i%2?-1:1)),qax(1,0,0,.4+i*.7+Math.sin(T*.3+i)*o*.8)),o);
  const sp=qmul(qa,qax(0,1,0,T*(i%2?1.3:-1.1)));const cc=add(c,mul(fore,(1-o)*(i-2)*.03));boneQ(CPB.ring+i,o>.05?sp:qmul(qw,qax(0,1,0,T*.2*(i%2?1:-1))),cc,[0,0,0],mix((.07+i*.007)/CRR[i],s,o))}
 boneQ(CPB.dial,qmul(qarc([0,1,0],f),qax(0,1,0,T*.5)),c,[0,0,0],o<.1?.001:o*(1+big*.5))}
// ---- глыбы и колонна: из списка боя ----
function rockBones(){const used=new Array(RKN).fill(false);
 for(const r of G.rocks){if(r.slot==null||r.slot<0||used[r.slot]){r.slot=-1;for(let i=0;i<RKN;i++)if(!used[i]){r.slot=i;break}}if(r.slot<0)continue;used[r.slot]=true;
  const q=qmul(qax(0,0,1,r.a||0),qax(1,0,0,(r.a||0)*.6+(r.seed||0)));boneQ(RK+r.slot,q,[r.x,r.y,r.z||0],[0,0,0],r.r*.8)}
 for(let i=0;i<RKN;i++)if(!used[i])boneHide(RK+i);
 const c=G.column;if(c)boneQ(COLB,qmul(qax(0,0,1,c.a),qax(0,1,0,c.spin||0)),[c.x,c.y,c.z||0],[0,0,0],c.s||1);else boneHide(COLB)}
function chunkBones(){const S=G.sphere;if(!S||G.stage!=='sky'||B.st!=='sphere'){for(let i=0;i<CHN;i++)boneHide(CHK+i);return}
 S.parts.forEach((p,i)=>{if(!p.alive||i>=CHN){boneHide(CHK+i);return}const c=spherePos(p);boneQ(CHK+i,qmul(qax(0,1,0,G.t*p.w+p.seed),qax(1,0,0,p.seed*.7)),c,[0,0,0],p.r*3.2)})}
