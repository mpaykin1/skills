// ===== ГЕРОЙ 3D: сетка, скелет, анимации и плащ из «Saltlamp Row» (сетка — «Winter Noir: Giants», движения — Mesh2Motion/Quaternius, CC0) =====
async function inflate(b64){const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
const dataText=id=>{const e=$(id);return e?e.textContent.trim():''};let TT=0;
const W=await(async()=>{const j=JSON.parse(dataText('d-hero')),r=await inflate(j.z),n2=j.np*2,u16=(off,n)=>{const o=new Int32Array(n);for(let i=0;i<n;i++){const v=r[off+i]|r[off+n+i]<<8;o[i]=(v>>>1)^-(v&1)}return o};
 const P=u16(0,j.np),I=u16(n2,j.ni);let po=0,io=0;const groups=j.meta.map(([mat,nv,ni,morph])=>{const p=new Array(nv*3);for(let a=0;a<3;a++){let s=0;for(let k=0;k<nv;k++){s+=P[po+a*nv+k];p[k*3+a]=s/16000}}po+=nv*3;const i=new Array(ni);let s=0;for(let k=0;k<ni;k++){s+=I[io+k];i[k]=s}io+=ni;return{mat,p,i,morph}});return{groups}})();
const ANIMDATA=JSON.parse(dataText('d-anim'));
const CX=-.035,NB=22,CC=15,CR=[21,17,13,9,4,0],NN=CC*CR.length;
// кости: 0 таз, 1–3 спина, 4 шея, 5 голова, 6–9 правая рука, 10–13 правая нога, 14–17 левая рука, 18–21 левая нога
const PAR=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20];
const J=[[-.02,.95,.01],[-.028,1.06,-.02],[-.035,1.2,-.04],[-.037,1.36,-.055],[-.038,1.6,-.04],[-.037,1.70,-.015],
[-.06,1.585,-.045],[-.175,1.59,-.05],[-.235,1.355,-.07],[-.188,1.105,-.008],[-.105,.955,.05],[-.147,.505,.022],[-.165,.105,-.005],[-.167,.035,.125],
[-.01,1.585,-.045],[.105,1.59,-.05],[.157,1.355,-.07],[.152,1.105,-.008],[.06,.955,-.02],[.081,.505,-.046],[.086,.105,-.07],[.085,.035,.06]];
const ANIM=ANIMDATA,CL=ANIM.clips;
{const b=Uint8Array.from(atob(ANIM.z),c=>c.charCodeAt(0)),r=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),n=r.length/2,ch=NB*4+3,F=ANIM.frames,D=new Float32Array(n);for(let c=0;c<ch;c++){let s=0;for(let f=0;f<F;f++){const i=c*F+f;s+=(r[i]|r[i+n]<<8)<<16>>16;D[f*ch+c]=s/(c<NB*4?16383:8000)}}ANIM.D=D;ANIM.ch=ch}
const rest=ANIM.bones.map(b=>ANIM.rest[b]);
const ALIGN=J.map((p,i)=>{const kid={7:8,8:9,10:11,11:12,15:16,16:17,18:19,19:20}[i];if(kid)return qarc(sub(J[kid],p),sub(rest[kid],rest[i]));if(i===9||i===17){const s=i===9?1:-1,f=[0,-1,0],t=[s,0,0],h=ANIM.hand,F=h[i===9?0:2],T=h[i===9?1:3],A=qmat(f,t,cross(f,t)),B=qmat(F,T,cross(F,T));return qmul(B,[-A[0],-A[1],-A[2],A[3]])}return[0,0,0,1]});
const newPose=()=>({q:Array.from({length:NB},()=>[0,0,0,1]),t:[0,0,0]});
function sample(k,t,o){const c=CL[k],u=c.loop?((t/c.d)%1+1)%1*(c.n-1):cl(t/c.d,0,1)*(c.n-1),i=Math.min(c.n-1,u|0),j=Math.min(c.n-1,i+1),f=u-i,D=ANIM.D,a=(c.o+i)*ANIM.ch,b=(c.o+j)*ANIM.ch;for(let n=0;n<NB;n++){const p=a+n*4,q=b+n*4;o.q[n]=qnl([D[p],D[p+1],D[p+2],D[p+3]],[D[q],D[q+1],D[q+2],D[q+3]],f)}for(let n=0;n<3;n++)o.t[n]=D[a+88+n]*(1-f)+D[b+88+n]*f;return o}
const blend=(a,b,k,o)=>{for(let i=0;i<NB;i++)o.q[i]=qnl(a.q[i],b.q[i],k);for(let i=0;i<3;i++)o.t[i]=a.t[i]*(1-k)+b.t[i]*k;return o};
const copyPose=(a,o)=>{for(let i=0;i<NB;i++)o.q[i]=a.q[i].slice();o.t=a.t.slice();return o};
const BM=J.map(()=>[0,0,0,1]),BP=J.map(p=>p.slice());
const legIK=(h,g)=>{const k=h+1,a=h+2,H=BP[h],K=BP[k],A=BP[a];const T=[A[0],Math.max(A[1],g+.105),A[2]];if(T[1]-A[1]<.004)return;const l1=len(sub(K,H)),l2=len(sub(A,K)),d=sub(T,H),L=Math.min(len(d),(l1+l2)*.999),n=nor(d);let bd=sub(K,H);bd=sub(bd,mul(n,dot(bd,n)));if(len(bd)<.01)bd=qrot(BM[0],[0,0,1]);bd=nor(sub(bd,mul(n,dot(bd,n))));const x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x)),K2=add(add(H,mul(n,x)),mul(bd,y)),dy=sub(T,A);BM[h]=qmul(qarc(sub(K,H),sub(K2,H)),BM[h]);BM[k]=qmul(qarc(sub(A,K),sub(T,K2)),BM[k]);BP[k]=K2;BP[a]=T;BP[a+1]=add(BP[a+1],dy)};
function solve(P,root,yaw,lean,pitch,look,ground){const Y0=qmul(qax(0,1,0,yaw),qmul(qax(1,0,0,pitch),qax(0,0,1,lean)));for(let i=0;i<NB;i++){let q=qmul(P.q[i],ALIGN[i]);if(i===4)q=qmul(qax(0,1,0,look*.4),q);if(i===5)q=qmul(qax(0,1,0,look),q);BM[i]=qmul(Y0,q)}const off=qrot(Y0,[P.t[0]+J[0][0]-CX,J[0][1]+P.t[1]*1.02,P.t[2]+J[0][2]]);BP[0]=add(root,off);for(let i=1;i<NB;i++)BP[i]=add(BP[PAR[i]],qrot(BM[PAR[i]],sub(J[i],J[PAR[i]])));if(ground){legIK(10,ground(BP[12][0],BP[12][2]));legIK(18,ground(BP[20][0],BP[20][2]))}}
const sB=(i,p)=>add(BP[i],qrot(BM[i],sub(p,J[i])));

// ----- вес каждой точки тела: какая кость её ведёт -----
const sst=(a,b,x)=>ss((x-a)/(b-a));
const spineW=y=>{const c=[.96,1.08,1.21,1.36];if(y<=c[0])return[[0,1]];if(y>=c[3])return[[3,1]];let i=0;while(y>c[i+1])i++;const k=ss((y-c[i])/(c[i+1]-c[i]));return[[i,1-k],[i+1,k]]};
const chain=(p,ids,cuts,s)=>{let i=0;while(i<cuts.length&&p[1]<cuts[i]-s)i++;if(i<cuts.length){const k=sst(cuts[i]-s,cuts[i]+s,p[1]);return k>=1?[[ids[i],1]]:[[ids[i],k],[ids[i+1],1-k]]}return[[ids[i],1]]};
const torsoW=p=>{const w=spineW(p[1]),r=p[0]<CX,l=Math.abs(p[0]-CX),a=sst(.09,.18,l)*sst(1.30,1.52,p[1])*.62;return a>.01?[...w.map(q=>[q[0],q[1]*(1-a)]),[r?7:15,a]]:w};
const headW=p=>{const rad=Math.hypot(p[0]-CX,p[2]),k=sst(1.62,1.76,p[1])*(rad<.105?1:sst(1.76,1.86,p[1]));return k>.99?[[5,1]]:[[5,k],[3,1-k]]};
const W8={1:headW,0:()=>[[5,1]],2:()=>[[5,1]],3:()=>[[5,1]],
4:p=>{const r=p[0]<CX+(p[1]>.8?.02:0)?10:18;return p[1]>.98?[[0,.6],[r,.4]]:p[1]>.84?(k=>[[0,.6*k],[r,1-.6*k]])(sst(.84,.98,p[1])):chain(p,[r,r+1,r+2],[.49,.13],.05)},
5:p=>{const r=p[0]<CX?12:20,k=sst(r===12?.08:.02,r===12?.15:.09,p[2]);return[[r,1-k],[r+1,k]]},
11:p=>{const r=p[0]<CX?6:14;return p[1]>1.6?(k=>[[r,k*.8],[r+1,1-k*.8]])(sst(1.58,1.66,p[1])):chain(p,[r+1,r+2],[1.355],.06)},
12:p=>[[p[0]<CX?9:17,1]],13:p=>[[3,1]],14:p=>spineW(p[1]),
10:p=>{if(p[1]>1.02)return torsoW(p);const k=sst(1.0,.6,p[1])*.85,r=sst(CX+.07,CX-.07,p[0]);return[[0,1-k],[10,k*r],[18,k*(1-r)]]}};
W8[6]=W8[7]=W8[5];

// ----- пальто: 90 узлов ткани живут по физике, ведут за собой все 4746 точек -----
const coat=W.groups[8].p,cAt=(r,c)=>{const i=(r*113+c)*3;return[coat[i],coat[i+1],coat[i+2]]};
const slim=p=>{const k=1-.16*sst(1.62,1.46,p[1])*sst(.8,1.05,p[1]);return[CX+(p[0]-CX)*k,p[1],p[2]]};
const ND=[];for(const r of CR)for(let c=0;c<CC;c++)ND.push(slim(cAt(r,c*8)));
const clothW=(u,row)=>{let i=0;while(i<CR.length-2&&row<CR[i+1])i++;const k=cl((CR[i]-row)/(CR[i]-CR[i+1]),0,1),x=u*(CC-1),c=Math.min(CC-2,x|0),f=x-c,b=NB+i*CC+c;return[[b,(1-k)*(1-f)],[b+1,(1-k)*f],[b+CC,k*(1-f)],[b+CC+1,k*f]]};
const X=new Float32Array(NN*3),XP=new Float32Array(NN*3),GO=new Float32Array(NN*3),NQ=Array.from({length:NN},()=>[0,0,0,1]);let clothNew=true;
const vl=[],hl=[];for(let i=0;i<NN;i++){vl[i]=i<CC?0:len(sub(ND[i],ND[i-CC]))*.92;hl[i]=i%CC===CC-1?0:len(sub(ND[i],ND[i+1]))}
const KG=[0,95,46,24,14,9];
function cloth(dt,wind,ground){const pq=BM[0];for(let i=0;i<NN;i++){let g;if(i<CC){const w=spineW(ND[i][1]);g=[0,0,0];for(const[b,k]of w)g=add(g,mul(sB(b,ND[i]),k))}else{const t=ND[i%CC],q=ND[i],k=.42*Math.min(1,(i/CC|0)/2);g=sB(0,[q[0]+(t[0]*1.25-CX*.25-q[0])*k,q[1],q[2]+(t[2]*1.35-q[2])*k])}GO[i*3]=g[0];GO[i*3+1]=g[1];GO[i*3+2]=g[2]}if(clothNew||Math.hypot(X[0]-GO[0],X[2]-GO[2])>1.6){X.set(GO);XP.set(GO);clothNew=false}
const n=Math.min(6,Math.max(1,Math.ceil(dt*110))),h=dt/n,sx=GO.slice(0,CC*3),x0=X.slice(0,CC*3);const caps=[[10,11,.115],[11,12,.085],[18,19,.115],[19,20,.085],[0,1,.13]];
for(let s=1;s<=n;s++){const f=s/n;for(let i=0;i<CC*3;i++)X[i]=x0[i]+(sx[i]-x0[i])*f;const dr=Math.exp(-1.25*h);for(let i=CC;i<NN;i++){const r=i/CC|0,a=i*3,k=KG[r],e=r/5;const fl=Math.sin(TT*3.1+i*.7+r)*.5+Math.sin(TT*5.3+i*1.9)*.35;const ax=[k*(GO[a]-X[a])+(wind[0]+fl*1.1)*e*2.2,k*(GO[a+1]-X[a+1])-7.2+fl*.5*e,k*(GO[a+2]-X[a+2])+(wind[2]+fl*.7)*e*2.2];for(let c=0;c<3;c++){let v=(X[a+c]-XP[a+c])*dr;v=cl(v,-.09,.09);XP[a+c]=X[a+c];X[a+c]+=v+ax[c]*h*h}}
for(let it=0;it<3;it++){for(let i=CC;i<NN;i++){const a=i*3,b=(i-CC)*3;let dx=X[a]-X[b],dy=X[a+1]-X[b+1],dz=X[a+2]-X[b+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4,m=cl(l,vl[i]*.86,vl[i]*1.03);if(m!==l){const q=(l-m)/l,w=i<CC*2?1:.6;X[a]-=dx*q*w;X[a+1]-=dy*q*w;X[a+2]-=dz*q*w;if(i>=CC*2){X[b]+=dx*q*.4;X[b+1]+=dy*q*.4;X[b+2]+=dz*q*.4}}if(hl[i]){const c=a+3;dx=X[c]-X[a];dy=X[c+1]-X[a+1];dz=X[c+2]-X[a+2];l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4;m=cl(l,hl[i]*.7,hl[i]*1.22);if(m!==l){const q=(l-m)/l*.5;X[a]+=dx*q;X[a+1]+=dy*q;X[a+2]+=dz*q;X[c]-=dx*q;X[c+1]-=dy*q;X[c+2]-=dz*q}}}
for(let i=CC;i<NN;i++){const a=i*3;for(const[p,q,R]of caps){const A=BP[p],B=BP[q],ex=B[0]-A[0],ey=B[1]-A[1],ez=B[2]-A[2],t=cl(((X[a]-A[0])*ex+(X[a+1]-A[1])*ey+(X[a+2]-A[2])*ez)/(ex*ex+ey*ey+ez*ez),0,1),dx=X[a]-A[0]-ex*t,dy=X[a+1]-A[1]-ey*t,dz=X[a+2]-A[2]-ez*t,l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l<R&&l>1e-4){const k=(R-l)/l;X[a]+=dx*k;X[a+1]+=dy*k;X[a+2]+=dz*k}}const g=ground+.03;if(X[a+1]<g){X[a+1]=g;XP[a]+=(X[a]-XP[a])*.4;XP[a+2]+=(X[a+2]-XP[a+2])*.4}}}}
for(let i=0;i<NN;i++){if(i<CC){NQ[i]=qnl(BM[0],BM[1],.6);continue}const a=i*3,b=(i-CC)*3,q=qmul(qarc([GO[a]-GO[b],GO[a+1]-GO[b+1],GO[a+2]-GO[b+2]],[X[a]-X[b],X[a+1]-X[b+1],X[a+2]-X[b+2]]),pq);NQ[i]=q}}
function skinW(gi,g){const p=g.p,v=p.length/3,A=new Float32Array(v*4),B=new Float32Array(v*4),row=g.morph?(v===4746?113:73):0;for(let i=0;i<v;i++){const q=[p[i*3],p[i*3+1],p[i*3+2]];let w;if(row){const r=(i/row|0)*(row===113?1:41/22),u=(i%row)/(row-1);w=r>=21?torsoW(q):clothW(u,r)}else w=(W8[gi]||torsoW)(q);w=w.filter(a=>a[1]>.002).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=w.reduce((a,b)=>a+b[1],0);w.forEach((a,k)=>{A[i*4+k]=a[0];B[i*4+k]=a[1]/s})}return[A,B]}
for(const gi of[4,11]){const g=W.groups[gi],p=g.p.slice(),I=[],M=new Map,mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!M.has(k)){M.set(k,p.length/3);for(let c=0;c<3;c++)p.push((p[a*3+c]+p[b*3+c])/2)}return M.get(k)};for(let k=0;k<g.i.length;k+=3){const[a,b,c]=[g.i[k],g.i[k+1],g.i[k+2]],d=mid(a,b),e=mid(b,c),f=mid(c,a);I.push(a,d,f,d,b,e,f,e,c,d,e,f)}g.p=p;g.i=I}
{const g=W.groups[12],p=g.p.slice(),r=.0235;for(let i=0;i<p.length;i+=3){if(p[i+1]<1.05){const x=(1.05-p[i+1])/r,a=Math.min(x,p[i]<CX?2.85:1.1),t=p[i+2]-.0085;p[i+1]=1.05-(r+t)*Math.sin(a);p[i+2]=.0085-r+(r+t)*Math.cos(a)}}W.groups[12].film=true;W.groups.push({...g,p,film:false,game:true,gi:12})}

// ===== аниме-герой: шляпы нет, лохматые тёмные волосы, красный шарф, светлый плащ, тёмные штаны =====
const ID_B=MAXB-1;boneQ(ID_B,[0,0,0,1],[0,0,0]);                    // кость «как есть» для живых лент (шарф)
const HCOL={1:[.94,.76,.64],3:[.1,.06,.06],4:[.25,.17,.15],5:[.2,.14,.12],6:[.11,.08,.07],7:[.62,.52,.42],8:[.9,.85,.76],9:[.7,.6,.53],10:[.3,.11,.11],11:[.88,.83,.73],12:[.93,.74,.62],13:[.4,.14,.13],14:[.3,.2,.18]};
const HAIR=[.17,.11,.11],SCARF=[.66,.13,.12];
function heroMesh(){const g=new FGeo();
 W.groups.forEach((gr,gi)=>{if(gr.film)return;const gid=gr.gi??gi;if(gid===0||gid===2)return;let p=gr.p.slice();if(gid===8||gid===9)for(let k=0;k<p.length;k+=3){const q=slim([p[k],p[k+1],p[k+2]]);p[k]=q[0]}
  const nn=new Float32Array(p.length);for(let k=0;k<gr.i.length;k+=3){const a=gr.i[k],b=gr.i[k+1],c=gr.i[k+2],A=[p[a*3],p[a*3+1],p[a*3+2]],B=[p[b*3],p[b*3+1],p[b*3+2]],C=[p[c*3],p[c*3+1],p[c*3+2]],n=cross(sub(B,A),sub(C,A));for(const v of[a,b,c])for(let q=0;q<3;q++)nn[v*3+q]+=n[q]}
  const[A,B]=skinW(gid,{...gr,p:gr.p});
  for(const v of gr.i){const P3=[p[v*3],p[v*3+1],p[v*3+2]],n=nor([nn[v*3],nn[v*3+1],nn[v*3+2]]);let c=HCOL[gid]||[.5,.5,.5],k=2;
   if(gid===8||gid===11||gid===13){if(P3[1]>.97&&P3[1]<1.07)c=[.42,.27,.22]}                             // пояс-кушак
   if(gid===1){const head=P3[1]>1.64||(P3[1]>1.6&&Math.hypot(P3[0]+.035,P3[2]-.01)<.115);c=head?HCOL[1]:SCARF;k=head?1:2;if(head&&P3[1]>1.86&&P3[2]<.06)c=HAIR}
   if(gid===12){c=P3[1]>1.06?[.22,.16,.15]:HCOL[12];k=1}                                                  // кисти и тёмные напульсники
   if(gid===4&&P3[1]<.3)c=[.58,.5,.42];
   if(gid===10&&P3[1]<1.02)c=[.8,.74,.65];                                                                 // низ подкладки — светлый, как плащ                                                                    // обмотки на щиколотках
   g.v(P3,n,c,k,[A[v*4],A[v*4+1],A[v*4+2],A[v*4+3]],[B[v*4],B[v*4+1],B[v*4+2],B[v*4+3]])}});
 // волосы: пряди-клинья от макушки, у каждой свой наклон и длина; чёлка падает на лоб, сзади длиннее
 const C=[-.036,1.815,-.012],r0=.112;let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 g.blob(5,C,[r0*1.06,r0*.98,r0*1.08],HAIR,3,12,8,(p,n)=>n[2]>.25&&n[1]<.55?[p[0],p[1],p[2]-(n[2]-.25)*.05]:p);
 for(let i=0;i<46;i++){const u=R(),v=R();const a=u*TAU,el=Math.acos(1-v*1.25);let n=[Math.sin(el)*Math.cos(a),Math.cos(el),Math.sin(el)*Math.sin(a)];
  const front=n[2]>.35&&n[1]<.75;if(front&&n[1]<.2)continue;
  const base=add(C,[n[0]*r0*.95,n[1]*r0*.95,n[2]*r0*.95]);let d=nor(add(n,[0,-.9-(front?.5:0),-.5*(1-Math.abs(n[2]))+(front?.2:-.25)]));d=nor(add(d,[(R()-.5)*.6,(R()-.5)*.3,(R()-.5)*.4]));
  const L=(front?.09:.12)+R()*(n[2]<-.2?.13:.08);const tip=add(base,mul(d,L));const w=.035+R()*.025;
  const side=nor(cross(d,n)),up=nor(cross(side,d));const b1=add(base,mul(side,w)),b2=add(base,mul(side,-w)),b3=add(base,mul(up,w*.9));
  g.tri(b1,b2,tip,HAIR,3,[5]);g.tri(b2,b3,tip,HAIR,3,[5]);g.tri(b3,b1,tip,HAIR,3,[5])}
 // шарф вокруг шеи: толстый жгут
 for(let i=0;i<2;i++){const a0=g.a.length;g.torus(4,.083-i*.008,.034,SCARF,2,18,5);for(let q=a0;q<g.a.length;q+=18){g.a[q]+=-.04;g.a[q+1]+=1.53+i*.055;g.a[q+2]+=-.01}}
 return g.build()}
// ---- ленты шарфа: 2 хвоста по 11 узлов, ткань живёт сама (верле в 3D), волна бежит от шеи к концу ----
class Chain3{constructor(n,l,p){this.n=n;this.l=l;this.p=[];this.o=[];for(let i=0;i<n;i++){this.p.push([p[0],p[1]-i*l,p[2]]);this.o.push([p[0],p[1]-i*l,p[2]])}this.t=0}
 step(a,dt,g,wind,flut=0,dmp=.982){this.t+=dt;const P=this.p,O=this.o;P[0]=a.slice();const d2=dt*dt;
  for(let i=1;i<this.n;i++){const p=P[i],o=O[i];const fl=flut?Math.sin(this.t*flut-i*.7)*.9:0;for(let c=0;c<3;c++){const v=(p[c]-o[c])*dmp;o[c]=p[c];p[c]+=v+(wind[c]*(1+fl*.6*(c!==1?1:0))+(c===1?-g+fl*Math.abs(wind[0])*.35:0))*d2}}
  for(let it=0;it<3;it++)for(let i=1;i<this.n;i++){const a=P[i-1],b=P[i];const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1e-5,k=(l-this.l)/l;
   if(i===1){b[0]-=dx*k;b[1]-=dy*k;b[2]-=dz*k}else{a[0]+=dx*k*.5;a[1]+=dy*k*.5;a[2]+=dz*k*.5;b[0]-=dx*k*.5;b[1]-=dy*k*.5;b[2]-=dz*k*.5}}}
 shift(d){for(const p of this.p)for(let c=0;c<3;c++)p[c]+=d[c];for(const o of this.o)for(let c=0;c<3;c++)o[c]+=d[c]}}
function ribbonMesh(chains,w0,w1,col,out,tw){const a=out;let o=0;const put=(p,n,c)=>{a[o++]=p[0];a[o++]=p[1];a[o++]=p[2];a[o++]=n[0];a[o++]=n[1];a[o++]=n[2];a[o++]=c[0];a[o++]=c[1];a[o++]=c[2];a[o++]=2;a[o++]=ID_B;a[o++]=0;a[o++]=0;a[o++]=0;a[o++]=1;a[o++]=0;a[o++]=0;a[o++]=0};
 for(const ch of chains){const P=ch.p,n=P.length;let L=[],Rr=[],N=[];for(let i=0;i<n;i++){const q=P[Math.min(n-1,i+1)],p0=P[Math.max(0,i-1)];const d=nor(sub(q,p0));const tw_=Math.sin(ch.t*4.5-i*.8)*.5*tw*(i/n);
   let s=nor(cross(d,[Math.sin(tw_),0,Math.cos(tw_)]));if(len(s)<.01)s=[1,0,0];const w=mix(w0,w1,i/(n-1))*(i===n-1?.4:1);L.push(add(P[i],mul(s,w)));Rr.push(add(P[i],mul(s,-w)));N.push(nor(cross(d,s)))}
  for(let i=0;i<n-1;i++){const sh=1-(i%3===1?.06:0);const c=col.map(v=>v*sh);put(L[i],N[i],c);put(Rr[i],N[i],c);put(Rr[i+1],N[i+1],c);put(L[i],N[i],c);put(Rr[i+1],N[i+1],c);put(L[i+1],N[i+1],c)}}
 return o}
const SCARF_BUF=new Float32Array(2*12*6*18);
// ---- позы: клип по состоянию боя, плавный переход между клипами ----
const HP={pA:newPose(),pB:newPose(),pC:newPose(),pOut:newPose(),pSnap:newPose(),cur:'',bt:1,bd:.15,yaw:Math.PI/2,lean:0,pitch:0,look:0,t:0,scale:.9,land:0};
function heroGo(k,b=.12){if(HP.cur===k)return;copyPose(HP.pOut,HP.pSnap);HP.cur=k;HP.bt=0;HP.bd=b;HP.t=0}
// рука тянется к точке (компас, удар): поворот всей руки в плече, потом локоть распрямляется
function armAim(sh,T,w){if(w<=.01)return;const el=sh+1,hd=sh+2;const rot=(q,c,ids)=>{for(const i of ids){BP[i]=add(c,qrot(q,sub(BP[i],c)));BM[i]=qmul(q,BM[i])}};
 const q1=qnl([0,0,0,1],qarc(sub(BP[hd],BP[sh]),sub(T,BP[sh])),w);rot(q1,BP[sh],[sh,el,hd]);const q2=qnl([0,0,0,1],qarc(sub(BP[hd],BP[el]),sub(T,BP[el])),w*.85);rot(q2,BP[el],[el,hd])}
function heroAnim(h,dt,t){TT=t;const st=h.st,sp=Math.abs(h.vx);let want;
 if(st==='idle'||st==='run')want='loc';else if(st==='air')want=h.vy>1.5?'js':'ja';else if(st==='atk')want='atk'+h.atk;else want=st;
 if(h.st==='idle'&&HP.cur==='ja')HP.land=.35;
 if(want!==HP.cur)heroGo(want,want.startsWith('atk')?.07:want==='hurt'?.05:.14);HP.t+=dt;const P=HP.pA,u=HP.t;
 if(HP.land>0&&want==='loc'){HP.land-=dt;sample('jl',.15+(.35-HP.land)*1.4,P)}
 else if(want==='loc'){const s=sp;let a,b,k;if(s<.95){a='idle';b='walk';k=ss(s/.8)}else if(s<4.73){a='walk';b='jog';k=ss((s-.95)/3.1)}else{a='jog';b='sprint';k=cl((s-4.73)/1.4,0,1)}
  const f=n=>1/CL[n].d,rate=a==='idle'?f('walk')*Math.max(.55,s/.95):a==='walk'?mix(f('walk')*Math.max(1,Math.min(1.45,s/.95)),f('jog')*cl(s/4.73,.72,1),k):mix(f('jog'),f('sprint'),k);const o=h.aph||0;h.aph=o+rate*dt;
  const at=n=>n==='idle'?t:((h.aph+CL[n].ph)%1)*CL[n].d;sample(a,at(a),HP.pB);sample(b,at(b),HP.pC);blend(HP.pB,HP.pC,k,P);if(s>.5&&Math.floor(o*2)!==Math.floor(h.aph*2))AUD.step&&AUD.step(.5+s*.08)}
 else if(want==='js')sample('js',.02+u*1.05,P);
 else if(want==='ja')sample('ja',u,P);
 else if(want==='atk0')sample('A',.02+u*1.1,P);
 else if(want==='atk1')sample('B',.02+u*1.05,P);
 else if(want==='atk2')sample('Ar',.05+u*1.25,P);
 else if(want==='atk3')sample('C',.25+u*2.4,P);
 else if(want==='dash')sample('roll',.12+u*3.6,P);
 else if(want==='hurt')sample('hit',u,P);
 else if(want==='cast'||want==='hold')sample('idle',t,P);
 else if(want==='slide')sample('jl',.28,P);
 else if(want==='down')sample('jl',.3,P);
 else if(want==='win')sample('idle',t*.6,P);
 else sample('idle',t,P);
 HP.bt+=dt;const k=ss(HP.bt/HP.bd);if(k<1)blend(HP.pSnap,P,k,HP.pOut);else copyPose(P,HP.pOut);
 // поворот к врагу течёт (тело догоняет взгляд, плащ и шарф догоняют тело)
 const ty=h.face>0?Math.PI/2:-Math.PI/2;HP.yaw+=angD(ty,HP.yaw)*(1-Math.exp(-dt*(st==='atk'?18:9)));
 HP.lean=damp(HP.lean,st==='slide'?-.25:st==='dash'?.2:0,8,dt);HP.pitch=damp(HP.pitch,st==='run'?cl(sp*.012,0,.07):st==='slide'?-.1:0,5,dt);
 HP.look=damp(HP.look,0,4,dt);
 const gy=h.gy??0,root=[h.x,h.y,0];solve(HP.pOut,root,HP.yaw,HP.lean,HP.pitch,HP.look,h.ground&&st!=='dash'?(()=>gy):null);
 if(st==='dash'||st==='air'){let lo=9;for(const i of[0,3,5,9,13,17,21])lo=Math.min(lo,BP[i][1]-gy);if(lo<.06&&st==='dash')for(const p of BP)p[1]+=.06-lo}
 // рука с компасом (левая): тянется вперёд, пока кольца работают
 h.aimW=damp(h.aimW||0,st==='cast'||st==='hold'?1:0,10,dt);if(h.aimW>.01){const f=[Math.sin(HP.yaw),0,Math.cos(HP.yaw)];armAim(14+1,add(BP[15],[f[0]*.7,(st==='hold'?.15:.05),f[2]*.7+.12]),h.aimW)}
 // плащ живёт по физике в размере модели, потом всё ужимается вокруг ступней: 1,93 м → 1,74 м
 const wind=[-h.vx*.22-.55+Math.sin(t*.9)*.35,0,Math.sin(t*.7)*.3];cloth(Math.max(dt,1e-3),wind,gy);
 const s=HP.scale,sc=p=>add(root,mul(sub(p,root),s));
 for(let i=0;i<NB;i++)boneQ(i,BM[i],sc(BP[i]),J[i],s);for(let i=0;i<NN;i++)boneQ(NB+i,NQ[i],sc([X[i*3],X[i*3+1],X[i*3+2]]),ND[i],s);
 // точки суставов для игры: шея, таз, грудь, кисти, голова
 h.joints={neck:sc(BP[4]),hip:sc(BP[0]),ch:sc(BP[3]),hl:sc(BP[17]),hr:sc(BP[9]),head:sc(BP[5]),fl:sc(BP[20]),fr:sc(BP[12])}}
// шарф: хвосты от шеи назад по ветру
function scarfTick(h,dt,t){const nk=h.joints?h.joints.neck:[h.x,h.y+1.45,0];const f=[Math.sin(HP.yaw),0,Math.cos(HP.yaw)];const back=[-f[0]*.07,-.02,-f[2]*.07];
 if(!h.sc){h.sc=[new Chain3(10,.075,add(nk,back)),new Chain3(8,.075,add(nk,back))]}
 const wind=[-h.vx*5-7+Math.sin(t*1.7)*4,Math.sin(t*2.3)*2,Math.sin(t*1.1)*3];
 h.sc[0].step(add(add(nk,back),[0,-.03,.03]),dt,8,wind,11);h.sc[1].step(add(add(nk,back),[0,-.05,-.03]),dt,8,[wind[0]*1.1,wind[1]+1.5,wind[2]-2],13);
 for(const c of h.sc)for(const p of c.p)if(p[1]<(h.gy??0)+.03)p[1]=(h.gy??0)+.03;
 const n=ribbonMesh(h.sc,.075,.05,SCARF,SCARF_BUF,1);FINE.geos.get('scarf').arr=SCARF_BUF.subarray(0,n);FINE.geos.get('scarf').dirty=true}
