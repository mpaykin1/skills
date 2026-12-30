// Source-authentic owner membrane recipe: Jacobi tensile PBD, damped inverse
// skin, source corrected geometric normal, and fixed original PCA coefficients.
// No generic new animation or shape substitution.
export function generateMorphs(P,N,J,W,T,B,C,frames=12,iters=250,progress=null,relax=true){
 const nv0=P.length/3,nb=B.length/(16*frames);if(N.length!==P.length||J.length!==4*nv0||W.length!==4*nv0||T.length%3||B.length!==frames*16*nb||C.length!==(frames+1)*6)throw Error('input shape');
 const now=()=>performance.now(),start=now();
 const round5=x=>Math.round(x*1e5);let map=new Map(),uniq=[],inv=new Uint32Array(nv0);
 for(let i=0;i<nv0;i++){let q=[round5(P[3*i]),round5(P[3*i+1]),round5(P[3*i+2])],key=q.join(','),k=map.get(key);if(k===undefined){k=uniq.length;map.set(key,k);uniq.push(q)}inv[i]=k}
 // NumPy unique sorts lexicographically, retain exact accumulation order.
 const order=Array.from({length:uniq.length},(_,i)=>i).sort((a,b)=>uniq[a][0]-uniq[b][0]||uniq[a][1]-uniq[b][1]||uniq[a][2]-uniq[b][2]),remap=new Uint32Array(uniq.length);for(let i=0;i<order.length;i++)remap[order[i]]=i;for(let i=0;i<nv0;i++)inv[i]=remap[inv[i]];
 const nv=uniq.length,cnt=new Uint32Array(nv),Q=new Float64Array(nv*3),rigidity=new Float64Array(nv),weights=new Float64Array(W.length);
 for(let i=0;i<nv0;i++){let k=inv[i],total=W[4*i]+W[4*i+1]+W[4*i+2]+W[4*i+3],m=0;for(let j=0;j<4;j++){let w=W[4*i+j]/total;weights[4*i+j]=w;m=Math.max(m,w)}cnt[k]++;rigidity[k]+=m;for(let j=0;j<3;j++)Q[3*k+j]+=P[3*i+j]}
 for(let i=0;i<nv;i++){rigidity[i]/=cnt[i];for(let j=0;j<3;j++)Q[3*i+j]/=cnt[i]}
 let edges=new Map();for(let i=0;i<T.length;i+=3)for(let j=0;j<3;j++){let a=inv[T[i+j]],b=inv[T[i+(j+1)%3]];if(a>b)[a,b]=[b,a];let k=a*nv+b;edges.set(k,(edges.get(k)||0)+1)}
 const u=[],v=[],L=[],ec=[];for(let k of [...edges.keys()].sort((a,b)=>a-b)){let a=Math.floor(k/nv),b=k%nv,len=Math.hypot(Q[3*a]-Q[3*b],Q[3*a+1]-Q[3*b+1],Q[3*a+2]-Q[3*b+2]);if(len>1e-5){u.push(a);v.push(b);L.push(len);ec.push(edges.get(k))}}
 let deg=new Uint32Array(nv),boundary=new Uint8Array(nv),mob=new Float64Array(nv),fixed=new Uint8Array(nv),den=new Float64Array(u.length);
 for(let i=0;i<u.length;i++){deg[u[i]]++;deg[v[i]]++;if(ec[i]===1){boundary[u[i]]=1;boundary[v[i]]=1}}
 for(let i=0;i<nv;i++){mob[i]=Math.max(.02,Math.min(1,(.999-rigidity[i])/.35));if(boundary[i]){if(relax){mob[i]*=.85;if(rigidity[i]>.995)fixed[i]=1}else fixed[i]=1}if(fixed[i]||Math.abs(Q[3*i])<.6)mob[i]=0}
 for(let i=0;i<u.length;i++)den[i]=Math.max(1e-12,mob[u[i]]+mob[v[i]]);
 const ea=Uint32Array.from(u,x=>3*x),eb=Uint32Array.from(v,x=>3*x),ma=Float64Array.from(u,x=>mob[x]),mb=Float64Array.from(v,x=>mob[x]),th=Float64Array.from(L,x=>x*1.2),th2=Float64Array.from(th,x=>x*x);
 const mats=new Float64Array(nv0*9),V=new Float64Array(P.length),V2=new Float64Array(P.length),X=new Float64Array(nv*3),z=new Float64Array(nv*3),cu=new Float64Array(nv*3),cv=new Float64Array(nv*3);
 function geomnorm(P){let a=new Float64Array(P.length);for(let i=0;i<T.length;i+=3){let j=T[i]*3,k=T[i+1]*3,l=T[i+2]*3,ux=P[k]-P[j],uy=P[k+1]-P[j+1],uz=P[k+2]-P[j+2],vx=P[l]-P[j],vy=P[l+1]-P[j+1],vz=P[l+2]-P[j+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,zz=ux*vy-uy*vx;for(let p of [j,k,l]){a[p]+=x;a[p+1]+=y;a[p+2]+=zz}}for(let i=0;i<a.length;i+=3){let f=1/Math.max(Math.hypot(a[i],a[i+1],a[i+2]),1e-10);a[i]*=f;a[i+1]*=f;a[i+2]*=f}return a}
 // Deterministic 3x3 Cholesky with symmetric positive damping (equiv. normal equations).
 function local(M,bx,by,bz,out,p){let a=M[p],b=M[p+1],c=M[p+2],d=M[p+3],e=M[p+4],f=M[p+5],g=M[p+6],h=M[p+7],i=M[p+8],A=a*a+d*d+g*g+1e-7,D=a*b+d*e+g*h,E=a*c+d*f+g*i,F=b*b+e*e+h*h+1e-7,G=b*c+e*f+h*i,H=c*c+f*f+i*i+1e-7,x=a*bx+d*by+g*bz,y=b*bx+e*by+h*bz,zz=c*bx+f*by+i*bz,l0=Math.sqrt(A),l1=D/l0,l2=E/l0,l3=Math.sqrt(F-l1*l1),l4=(G-l1*l2)/l3,l5=Math.sqrt(H-l2*l2-l4*l4),q0=x/l0,q1=(y-l1*q0)/l3,q2=(zz-l2*q0-l4*q1)/l5,r2=q2/l5,r1=(q1-l4*r2)/l3,r0=(q0-l1*r1-l2*r2)/l0;return [r0,r1,r2]}
 let shapes=[],metrics=[];
 for(let phase=0;phase<frames;phase++){
  let t0=now(),bo=phase*nb*16;X.fill(0);
  for(let i=0;i<nv0;i++){let x=P[3*i],y=P[3*i+1],zz=P[3*i+2],m=i*9;for(let r=0;r<3;r++){let a=0,b=0,c=0,d=0;for(let k=0;k<4;k++){let p=bo+16*J[4*i+k]+4*r,w=weights[4*i+k];a+=B[p]*w;b+=B[p+1]*w;c+=B[p+2]*w;d+=B[p+3]*w}mats[m+3*r]=a;mats[m+3*r+1]=b;mats[m+3*r+2]=c;let val=a*x+b*y+c*zz+d;V[3*i+r]=val;X[3*inv[i]+r]+=val}}
  for(let i=0;i<nv;i++)for(let j=0;j<3;j++)X[3*i+j]/=cnt[i];z.set(X);
  for(let j=0;j<iters;j++){cu.fill(0);cv.fill(0);for(let k=0;k<u.length;k++){let i=ea[k],l=eb[k],dx=z[l]-z[i],dy=z[l+1]-z[i+1],dz=z[l+2]-z[i+2],sq=dx*dx+dy*dy+dz*dz;if(sq<=th2[k]||(!ma[k]&&!mb[k]))continue;let length=Math.sqrt(sq),excess=Math.max(0,length-th[k]);if(!excess)continue;let f=excess/Math.max(length,1e-9)/den[k],x=dx*f,y=dy*f,zz=dz*f,A=ma[k],B=mb[k];cu[i]+=x*A;cu[i+1]+=y*A;cu[i+2]+=zz*A;cv[l]+=x*B;cv[l+1]+=y*B;cv[l+2]+=zz*B}
   for(let i=0;i<nv;i++){let a=3*i;if(fixed[i]){z[a]=X[a];z[a+1]=X[a+1];z[a+2]=X[a+2];continue}let d=Math.max(deg[i],1);for(let k=0;k<3;k++){let l=a+k;z[l]+=.94*(cu[l]-cv[l])/d;z[l]+=(X[l]-z[l])*.0015;}z[a+1]=Math.max(z[a+1],.02)}}
  let disp=0;for(let i=0;i<nv0;i++){let a=3*inv[i],b=3*i,x=z[a]-X[a],y=z[a+1]-X[a+1],zz=z[a+2]-X[a+2];V2[b]=V[b]+x;V2[b+1]=V[b+1]+y;V2[b+2]=V[b+2]+zz;disp=Math.max(disp,Math.hypot(x,y,zz))}
  let g0=geomnorm(V),g1=geomnorm(V2),shape=new Float64Array(P.length*2);
  for(let i=0;i<nv0;i++){let j=3*i,a=3*inv[i],m=9*i,dx=z[a]-X[a],dy=z[a+1]-X[a+1],dz=z[a+2]-X[a+2];shape.set(local(mats,dx,dy,dz,shape,m),j);let nx=N[j],ny=N[j+1],nz=N[j+2],x=mats[m]*nx+mats[m+1]*ny+mats[m+2]*nz,y=mats[m+3]*nx+mats[m+4]*ny+mats[m+5]*nz,zz=mats[m+6]*nx+mats[m+7]*ny+mats[m+8]*nz,l=Math.max(Math.hypot(x,y,zz),1e-9);x/=l;y/=l;zz/=l;let x2=x+g1[j]-g0[j],y2=y+g1[j+1]-g0[j+1],z2=zz+g1[j+2]-g0[j+2],l2=Math.max(Math.hypot(x2,y2,z2),1e-9);shape.set(local(mats,x2/l2-x,y2/l2-y,z2/l2-zz,shape,m),P.length+j)}
  shapes.push(shape);metrics.push({phase,disp,ms:now()-t0});if(progress)progress(phase+1,frames);
 }
 // Stored original author coefficients are not new animation. Solve 6x6
 // least squares exactly from samples using signed authored float32 tracks.
 const K=6,mat=Array.from({length:K},(_,i)=>Array.from({length:K},(_,j)=>{let a=0;for(let r=0;r<frames;r++)a+=C[r*K+i]*C[r*K+j];return a})),inverse=mat.map((r,i)=>[...r,...Array.from({length:K},(_,j)=>i===j?1:0)]);
 for(let i=0;i<K;i++){let k=i;for(let j=i+1;j<K;j++)if(Math.abs(inverse[j][i])>Math.abs(inverse[k][i]))k=j;[inverse[i],inverse[k]]=[inverse[k],inverse[i]];let d=inverse[i][i];if(Math.abs(d)<1e-12)throw Error('bad source coefficient rank');for(let j=0;j<K*2;j++)inverse[i][j]/=d;for(let k=0;k<K;k++)if(k!==i){let d=inverse[k][i];for(let j=0;j<K*2;j++)inverse[k][j]-=d*inverse[i][j]}}
 const proj=Array.from({length:K},(_,i)=>Array.from({length:frames},(_,r)=>{let a=0;for(let j=0;j<K;j++)a+=inverse[i][K+j]*C[r*K+j];return a}));
 let result=[];for(let k=0;k<K;k++){let a=new Float64Array(shapes[0].length);for(let p=0;p<frames;p++){let f=proj[k][p],s=shapes[p];for(let i=0;i<a.length;i++)a[i]+=s[i]*f}result.push(a)}
 return{basis:result,frames,vertices:nv0,welded:nv,edgeCount:u.length,metrics,elapsedMS:now()-start}
}
