/* Cinematic Space S13–S15. New geometry generated from the project’s three restored design briefs.
   Space units and lighting only; no physical engineering model. No dependencies or outside assets. */
export function buildGroupB(id,high=true){
 id=Number(String(id).replace(/^S/i,''));const vs=[],pi=Math.PI,tau=2*pi;
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
 const lerp=(a,b,t)=>add(a,mul(sub(b,a),t));let seed=(0x777000+id)|0;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function tri(a,b,c,m){const n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l<1e-9)return;for(const p of [a,b,c])vs.push(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l,m)}
 function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
 // Local cross-sections; flange and web are distinct, not a solid cuboid silhouette.
 function basis(a,b){const d=norm(sub(b,a)),u=norm(cross(Math.abs(d[1])>.96?[0,0,1]:[0,1,0],d)),v=cross(d,u);return [u,v]}
 function pr(a,b,u,v,hw,hh,m,endW=hw,endH=hh){const at=(p,i,j,w,h)=>add(add(p,mul(u,i*w)),mul(v,j*h));
 const make=(p,w,h)=>[at(p,-1,-1,w,h),at(p,1,-1,w,h),at(p,1,1,w,h),at(p,-1,1,w,h)];let l=make(a,hw,hh),r=make(b,endW,endH);
 for(let j=0;j<4;j++){let k=(j+1)&3;quad(l[j],l[k],r[k],r[j],m)}quad(l[3],l[2],l[1],l[0],m);quad(r[0],r[1],r[2],r[3],m)}
 function bar(a,b,w,h,m=2){const [u,v]=basis(a,b);pr(a,b,u,v,w/2,h/2,m)}
 function girder(a,b,w,h,mat=1,tear=false){let [u,v]=basis(a,b);const t=Math.max(.022,h*.12),web=Math.max(.019,w*.17);
 pr(a,b,u,v,web/2,h*.45,mat===3?3:0);
 for(const s of [-1,1]){let off=mul(v,s*(h-t)/2),r=b;if(tear){let d=norm(sub(b,a));r=add(add(b,mul(d,s*.18)),mul(v,s*.08))}pr(add(a,off),add(r,off),u,v,w/2,t/2,mat,tear?w*(s<0?.13:.3):w/2,tear?t*.32:t/2)}
 }
 function pipe(a,b,r,m=2,N=6,r1=r){const [u,v]=basis(a,b),p=(o,k,h)=>add(o,add(mul(u,Math.cos(k*tau/N)*h),mul(v,Math.sin(k*tau/N)*h)));for(let i=0;i<N;i++){quad(p(a,i,r),p(a,i+1,r),p(b,i+1,r1),p(b,i,r1),m);tri(a,p(a,i+1,r),p(a,i,r),m);tri(b,p(b,i,r1),p(b,i+1,r1),m)}}
 const cp=(x,r,a)=>[x,Math.cos(a)*r,Math.sin(a)*r];
 function lathe(rows,m,N,a=0,b=tau){for(let j=1;j<rows.length;j++)for(let i=0;i<N;i++){let t=a+(b-a)*i/N,v=a+(b-a)*(i+1)/N;const [x,r]=rows[j-1],[X,R]=rows[j];quad(cp(x,r,t),cp(x,r,v),cp(X,R,v),cp(X,R,t),m)}}
 function panel(x0,x1,r0,r1,a,b,m){lathe([[x0,r0],[x0+.045,r1],[x1-.06,r1],[x1,r0]],m,high?4:2,a,b);const e=.023;for(const p of [a,b])quad(cp(x0,r0-e,p),cp(x1,r0-e,p),cp(x1-.06,r1,p),cp(x0+.045,r1,p),0)}
 if(id===13){
 // Port slice of a snapped gantry: two different supports remain; rail and under-deck diverge.
 const rail=[[-4.50,-.61,.48],[-2.05,-.01,.52],[.48,.56,.51],[2.55,1.22,.45],[4.31,1.72,.57]];
 for(let i=1;i<rail.length;i++)girder(rail[i-1],rail[i],.29,.34,i===3?2:1,i===4);
 const back=[[-4.48,-.43,-.74],[-2.20,.14,-.75],[-.44,.61,-.70],[.64,.90,-.80]];
 for(let i=1;i<back.length;i++)girder(back[i-1],back[i],.20,.20,2,i===3);
 const v1=[[-2.18,-2.50,.61],[-2.08,-.04,.54],[-2.04,2.15,.56]],v2=[[-2.66,-2.18,-.79],[-2.40,-.11,-.79],[-1.80,1.96,-.79]];
 for(const col of [v1,v2]){girder(col[1],col[0],.22,.19,1,true);girder(col[1],col[2],.24,.20,1)}
 const upper=[[[-2.04,2.15,.56],[-.29,1.87,.48]],[[.08,1.81,.45],[1.04,1.69,.52]],[[-2.04,2.14,.51],[-1.80,1.96,-.79]],[[-1.80,1.96,-.79],[-3.91,1.10,-.93]],[[-.26,1.88,.48],[-.22,-.93,.53]]];
 for(const [i,s] of upper.entries())girder(s[0],s[1],.15,.17,i%2?2:1,i===1||i===3);
 const lower=[[-3.31,-1.11,.39],[-1.90,-.80,.53],[-.11,-1.01,.42],[1.73,-1.33,.24],[3.84,-1.86,.47]];
 for(let i=1;i<lower.length;i++)girder(lower[i-1],lower[i],i===4?.12:.18,.12,i===2?3:2,i===4);
 const br=[[[-2.42,-1.65,-.79],[-1.84,.02,.53]],[[-2.0,.80,.53],[-1.03,.22,.51]],[[-2.01,-1.41,.55],[-.61,.27,.49]],[[1.22,.83,.50],[2.05,-.34,.49]],[[2.05,-.34,.49],[2.03,1.01,.49]],[[2.14,-.15,.47],[2.93,1.23,.48]],[[4.02,1.61,.51],[4.38,.34,.69]],[[-.41,-1.01,.44],[1.78,-1.83,.26]],[[1.78,-1.83,.26],[1.73,-1.31,.24]],[[2.05,-.11,.49],[3.07,-.29,.53]],[[3.07,-.29,.53],[3.19,-.72,.57]],[[-3.56,-.45,.50],[-2.28,-.07,-.75]],[[-2.41,.18,-.77],[-1.8,1.96,-.79]]];
 for(let i=0;i<br.length;i++){const [a,b]=br[i];if(i===6||i===10)girder(a,b,.09,.11,3,true);else bar(a,b,i%3===0?.105:.067,i%2?.071:.11,i%4===2?3:2)}
 // Remnant decking on the truncated left end, angular gussets and bent bolt plates.
 for(let i=0;i<(high?7:4);i++){const x=-4.32+i*(high?.25:.43),y=-.52+(x+4.4)*.22;bar([x,y,.47],[x+.02,y+.06,-.76+rnd()*.18],.19,.052+(i%2)*.03,i%3?1:2)}
 const nodes=[...rail.slice(1),v1[0],v1[1],v1[2],v2[1],v2[2],lower[2],br[4][0]];
 for(let i=0;i<nodes.length;i++){const [x,y,z]=nodes[i],j=.18+(i%2)*.05;
 quad([x-j,y-.10,z+.10],[x+j,y+.00,z+.10],[x+j*.60,y+.14,z+.10],[x-j*.8,y+.07,z+.10],i%4?2:3);
 if(high)for(let k=0;k<2;k++)pipe([x+(k-.5)*j,y+.018,z+.102],[x+(k-.5)*j,y+.018,z+.133],.026,1,5)}
 if(high){for(let i=0;i<6;i++){let A=lerp(rail[i%3],rail[i%3+1],.25+(i%2)*.5);bar(add(A,[-.04,.18,.04]),add(A,[.05,.19,.06]),.13,.05,0)}
 const delam=[[-.25,-1.07,.54],[.79,-1.35,.48],[1.88,-1.42,.39]];for(let i=1;i<delam.length;i++)pipe(delam[i-1],delam[i],.018,3,5)}
 }else if(id===14){
 // Socket origin is the lip centre. Open, recessed throat faces −X; rear mounts go towards +X.
 const n=high?36:18;lathe([[-.035,.86],[.04,.94],[.23,.96],[.36,.88],[.68,.92],[1.08,.95],[1.27,.84],[1.67,.83],[1.85,.79],[2.05,.68],[2.46,.59],[2.7,.65],[2.93,.84],[3.1,.85],[3.18,.72]],1,n);
 // Annular lip, internal corrugations and an actual chamber, not a glowing front cap.
 lathe([[-.035,.86],[-.035,.749],[.045,.715],[.14,.69],[.34,.61],[.53,.50],[.685,.38]],0,n);
 for(const [x,r] of [[.08,.714],[.31,.612],[.53,.491]])lathe([[x,r],[x+.019,r-.026],[x+.040,r-.024]],2,n);
 lathe([[.685,.38],[.675,.31],[.642,.18],[.638,.001]],4,n);
 const bands=[[.14,.955],[.39,.92],[1.07,.95],[1.55,.866],[2.25,.651],[2.78,.77],[3.02,.87]];
 for(const [i,b] of bands.entries()){let [x,r]=b;lathe([[x-.035,r-.023],[x-.016,r+.008],[x+.028,r+.008],[x+.047,r-.02]],i===5?3:2,n)}
 for(let i=0,N=high?14:8;i<N;i++){let a=i*tau/N,s=tau/N;panel(.45,1.14,.913,.987,a+.038,a+s-.035,i%5===1?2:1);
 if(high){panel(1.23,1.66,.841,.886,a+.046,a+s-.049,i%3===1?0:2)}
 panel(2.86,3.105,.827,.917,a+.035,a+s-.04,1);
 }
 for(let i=0,N=high?10:6;i<N;i++){let a=(i+.08)*tau/N,q=(x,r,d=0)=>cp(x,r,a+d);
 const line=[q(1.05,.963),q(1.27,.958,.025),q(1.52,.845,.05),q(2.21,.782,.062),q(2.78,.81,.065),q(2.95,.87)];
 for(let k=1;k<line.length;k++)pipe(line[k-1],line[k],i%3===0?.048:.032,i%3===1?3:2,high?6:4);
 for(const x of [1.35,2.52]){let r=x<2?.887:.772;bar(q(x-.06,r),q(x+.06,r),.095,.095,1)}
 }
 // Discrete nozzle petals, louvered inner wall and structural cage brackets.
 for(let i=0,N=high?27:15;i<N;i++){const a=i*tau/N,b=(i+.59)*tau/N;
 quad(cp(.05,.707,a),cp(.04,.712,b),cp(.47,.515,b+.055),cp(.49,.508,a+.055),i%3?2:1)}
 for(let i=0;i<6;i++){let a=i*tau/6+.15;const A=cp(1.12,.94,a),B=cp(1.43,1.01,a),C=cp(2.61,.94,a+.06),D=cp(2.88,.88,a+.06);
 for(const [p,q] of [[A,B],[B,C],[C,D]])bar(p,q,.10,.10,i===2?3:1);
 if(high)for(const x of [.54,.95,2.98]){const r=x>2?.91:.98;pipe(cp(x,r-.012,a),cp(x,r+.035,a),.031,0,6)}
 }
 lathe([[3.11,.73],[3.19,.65],[3.20,.37],[3.14,.25],[3.14,.001]],0,n);
 }else if(id===15){
 // Convex proxy only: the actual soft luminous volume is evaluated by groupBPlasmaFS, not these faces.
 const X=[-7.10,0],M=.93,bb=(x,y,z)=>[x,y*M,z*M],f=(x)=>[bb(x,-1,-1),bb(x,-1,1),bb(x,1,1),bb(x,1,-1)],a=f(X[0]),b=f(X[1]);
 quad(a[0],a[1],a[2],a[3],4);quad(b[3],b[2],b[1],b[0],4);for(let i=0;i<4;i++){let j=(i+1)%4;quad(a[i],b[i],b[j],a[j],4)}
 }else throw RangeError('Group B has only S13/S14/S15');
 return new Float32Array(vs);
}
export const GROUP_B_SOCKET = Object.freeze({axis:[-1,0,0],lip:[0,0,0],throat:[.65,0,0],outerRadius:.96,throatRadius:.38});
