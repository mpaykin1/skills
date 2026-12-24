// ===== СКЕЛЕТ: движения из открытого набора Mesh2Motion / Quaternius (CC0), пересажены на незнакомца =====
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return[v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]};
const qax=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const qarc=(a,b)=>{a=nor(a);b=nor(b);const c=cross(a,b),d=dot(a,b);if(d<-.9999)return qax(0,0,1,Math.PI);const q=[c[0],c[1],c[2],1+d],l=Math.hypot(...q);return q.map(v=>v/l)};
const qnl=(a,b,k)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-k:k,j=1-k,x=a[0]*j+b[0]*s,y=a[1]*j+b[1]*s,z=a[2]*j+b[2]*s,w=a[3]*j+b[3]*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);return[x*l,y*l,z*l,w*l]};
const qmat=(X,Y,Z)=>{const t=X[0]+Y[1]+Z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(Y[2]-Z[1])/s,(Z[0]-X[2])/s,(X[1]-Y[0])/s,s/4]}else if(X[0]>Y[1]&&X[0]>Z[2]){const s=Math.sqrt(1+X[0]-Y[1]-Z[2])*2;q=[s/4,(Y[0]+X[1])/s,(Z[0]+X[2])/s,(Y[2]-Z[1])/s]}else if(Y[1]>Z[2]){const s=Math.sqrt(1+Y[1]-X[0]-Z[2])*2;q=[(Y[0]+X[1])/s,s/4,(Z[1]+Y[2])/s,(Z[0]-X[2])/s]}else{const s=Math.sqrt(1+Z[2]-X[0]-Y[1])*2;q=[(Z[0]+X[2])/s,(Z[1]+Y[2])/s,s/4,(X[1]-Y[0])/s]}return q};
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
const KG=[0,95,46,24,14,9],SPW=[],X0T=new Float32Array(CC*3),CAPS=[[10,11,.115],[11,12,.085],[18,19,.115],[19,20,.085],[0,1,.13]];
function cloth(dt,wind,ground){const pq=BM[0];for(let i=0;i<NN;i++){let g;if(i<CC){const w=SPW[i]||(SPW[i]=spineW(ND[i][1]));g=[0,0,0];for(let j=0;j<w.length;j++){const b=sB(w[j][0],ND[i]),k=w[j][1];g[0]+=b[0]*k;g[1]+=b[1]*k;g[2]+=b[2]*k}}else{const t=ND[i%CC],q=ND[i],k=.42*Math.min(1,(i/CC|0)/2);g=sB(0,[q[0]+(t[0]*1.25-CX*.25-q[0])*k,q[1],q[2]+(t[2]*1.35-q[2])*k])}GO[i*3]=g[0];GO[i*3+1]=g[1];GO[i*3+2]=g[2]}if(clothNew||Math.hypot(X[0]-GO[0],X[2]-GO[2])>1.6){X.set(GO);XP.set(GO);clothNew=false}
const n=Math.min(6,Math.max(1,Math.ceil(dt*110))),h=dt/n,sx=GO,x0=X0T;for(let i=0;i<CC*3;i++)x0[i]=X[i];const caps=CAPS;
for(let s=1;s<=n;s++){const f=s/n;for(let i=0;i<CC*3;i++)X[i]=x0[i]+(sx[i]-x0[i])*f;const dr=Math.exp(-1.25*h);for(let i=CC;i<NN;i++){const r=i/CC|0,a=i*3,k=KG[r],e=r/5;const fl=Math.sin(TT*3.1+i*.7+r)*.5+Math.sin(TT*5.3+i*1.9)*.35;const f0=k*(GO[a]-X[a])+(wind[0]+fl*1.1)*e*2.2,f1=k*(GO[a+1]-X[a+1])-7.2+fl*.5*e,f2=k*(GO[a+2]-X[a+2])+(wind[2]+fl*.7)*e*2.2;let v=cl((X[a]-XP[a])*dr,-.09,.09);XP[a]=X[a];X[a]+=v+f0*h*h;v=cl((X[a+1]-XP[a+1])*dr,-.09,.09);XP[a+1]=X[a+1];X[a+1]+=v+f1*h*h;v=cl((X[a+2]-XP[a+2])*dr,-.09,.09);XP[a+2]=X[a+2];X[a+2]+=v+f2*h*h}
for(let it=0;it<3;it++){for(let i=CC;i<NN;i++){const a=i*3,b=(i-CC)*3;let dx=X[a]-X[b],dy=X[a+1]-X[b+1],dz=X[a+2]-X[b+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4,m=cl(l,vl[i]*.86,vl[i]*1.03);if(m!==l){const q=(l-m)/l,w=i<CC*2?1:.6;X[a]-=dx*q*w;X[a+1]-=dy*q*w;X[a+2]-=dz*q*w;if(i>=CC*2){X[b]+=dx*q*.4;X[b+1]+=dy*q*.4;X[b+2]+=dz*q*.4}}if(hl[i]){const c=a+3;dx=X[c]-X[a];dy=X[c+1]-X[a+1];dz=X[c+2]-X[a+2];l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4;m=cl(l,hl[i]*.7,hl[i]*1.22);if(m!==l){const q=(l-m)/l*.5;X[a]+=dx*q;X[a+1]+=dy*q;X[a+2]+=dz*q;X[c]-=dx*q;X[c+1]-=dy*q;X[c+2]-=dz*q}}}
for(let i=CC;i<NN;i++){const a=i*3;for(let j=0;j<5;j++){const C=CAPS[j],R=C[2],A=BP[C[0]],B=BP[C[1]],ex=B[0]-A[0],ey=B[1]-A[1],ez=B[2]-A[2],t=cl(((X[a]-A[0])*ex+(X[a+1]-A[1])*ey+(X[a+2]-A[2])*ez)/(ex*ex+ey*ey+ez*ez),0,1),dx=X[a]-A[0]-ex*t,dy=X[a+1]-A[1]-ey*t,dz=X[a+2]-A[2]-ez*t,l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l<R&&l>1e-4){const k=(R-l)/l;X[a]+=dx*k;X[a+1]+=dy*k;X[a+2]+=dz*k}}const g=ground+.03;if(X[a+1]<g){X[a+1]=g;XP[a]+=(X[a]-XP[a])*.4;XP[a+2]+=(X[a+2]-XP[a+2])*.4}}}}
for(let i=0;i<NN;i++){if(i<CC){NQ[i]=qnl(BM[0],BM[1],.6);continue}const a=i*3,b=(i-CC)*3,q=qmul(qarc([GO[a]-GO[b],GO[a+1]-GO[b+1],GO[a+2]-GO[b+2]],[X[a]-X[b],X[a+1]-X[b+1],X[a+2]-X[b+2]]),pq);NQ[i]=q}}

// ----- всё это — в одну маленькую текстуру костей (5 КБ за кадр) -----
const NT=NB+NN,TB=new Float32Array(NT*12),boneTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,boneTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,NT,0,gl.RGBA,gl.FLOAT,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
function upload(){const put=(k,q,p,b)=>{const[x,y,z,w]=q,o=k*12,R=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];for(let r=0;r<3;r++){TB[o+r*4]=R[r*3];TB[o+r*4+1]=R[r*3+1];TB[o+r*4+2]=R[r*3+2];TB[o+r*4+3]=p[r]-R[r*3]*b[0]-R[r*3+1]*b[1]-R[r*3+2]*b[2]}};for(let i=0;i<NB;i++)put(i,BM[i],BP[i],J[i]);for(let i=0;i<NN;i++)put(NB+i,NQ[i],[X[i*3],X[i*3+1],X[i*3+2]],ND[i]);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,boneTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,NT,gl.RGBA,gl.FLOAT,TB);gl.activeTexture(gl.TEXTURE0)}
function bindSkin(gi,g,p,n){const v=n/3,A=new Float32Array(v*4),B=new Float32Array(v*4),row=g.morph?(v===4746?113:73):0;for(let i=0;i<v;i++){const q=[p[i*3],p[i*3+1],p[i*3+2]];let w;if(row){const r=(i/row|0)*(row===113?1:41/22),u=(i%row)/(row-1);w=r>=21?torsoW(q):clothW(u,r)}else w=(W8[gi]||torsoW)(q);w=w.filter(a=>a[1]>.002).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=w.reduce((a,b)=>a+b[1],0);w.forEach((a,k)=>{A[i*4+k]=a[0];B[i*4+k]=a[1]/s})}[A,B].forEach((d,k)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(10+k);gl.vertexAttribPointer(10+k,4,gl.FLOAT,false,0,0)})}

// ноги и рукава — мельче сетка, чтобы колени и локти гнулись мягко; перчатка сжимает рукоять
for(const gi of[4,11]){const g=W.groups[gi],p=g.p.slice(),I=[],M=new Map,mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!M.has(k)){M.set(k,p.length/3);for(let c=0;c<3;c++)p.push((p[a*3+c]+p[b*3+c])/2)}return M.get(k)};for(let k=0;k<g.i.length;k+=3){const[a,b,c]=[g.i[k],g.i[k+1],g.i[k+2]],d=mid(a,b),e=mid(b,c),f=mid(c,a);I.push(a,d,f,d,b,e,f,e,c,d,e,f)}g.p=p;g.i=I}
{const g=W.groups[12],p=g.p.slice(),r=.0235;for(let i=0;i<p.length;i+=3){if(p[i+1]<1.05){const x=(1.05-p[i+1])/r,a=Math.min(x,p[i]<CX?2.85:1.1),t=p[i+2]-.0085;p[i+1]=1.05-(r+t)*Math.sin(a);p[i+2]=.0085-r+(r+t)*Math.cos(a)}}W.groups[12].film=true;W.groups.push({...g,p,film:false,game:true,gi:12})}