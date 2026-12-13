// S16 • Orbital wreckage. All shapes are original procedural geometry; no sketch is used at runtime.
// Public: buildGroupC('S16', hi) = complete gallery; 'S16:0'..'S16:6' = individual GPU prototypes.
// Seven floats per vertex: x,y,z,nx,ny,nz,material; unindexed triangles.
// A model is rigid. Its pose comes solely from a timestamp supplied by the host.
const C16Kinds=['peeled-hull','split-spar','curled-armour','broken-clevis','half-coupling','stringer','spall'];
function c16new(light=false){
 const g=[]; const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const m=Math.hypot(...a);return [a[0]/m,a[1]/m,a[2]/m]};
 function tri(a,b,c,m){let n=cross(sub(b,a),sub(c,a));const l=Math.hypot(...n);if(l<1e-9)return;n=n.map(v=>v/l);g.push(...a,...n,m,...b,...n,m,...c,...n,m)}
 function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
 // Bevelled solid member: not a textured rectangle or a billboard.
 function rod(a,b,w,h,mat=2,sides=4,angle=.78){if(light&&sides===4)sides=3;const v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[2])>.91?[0,1,0]:[0,0,1])),q=cross(v,u),cap=(pt,j)=>{let t=j*6.2831853/sides+angle,co=Math.cos(t)*w,si=Math.sin(t)*h;return pt.map((v,i)=>v+u[i]*co+q[i]*si)},A=[],B=[];for(let i=0;i<sides;i++){A.push(cap(a,i));B.push(cap(b,i))}for(let i=0;i<sides;i++){let k=(i+1)%sides;quad(A[i],A[k],B[k],B[i],mat);if(i>0&&i<sides-1){tri(A[0],A[i+1],A[i],mat);tri(B[0],B[i],B[i+1],mat)}}}
 // Each cell may bend in 3D. Concave silhouettes are built out of adjacent convex cells, not an invalid fan.
 function skin(poly,thickness,mat=1,edge=2){let a=poly.slice(),n=a.length,area=0;for(let i=0;i<n;i++){const b=a[(i+1)%n];area+=a[i][0]*b[1]-b[0]*a[i][1]}if(area<0)a.reverse();let b=a.map(v=>[v[0],v[1],v[2]-thickness]);for(let i=1;i<n-1;i++){tri(a[0],a[i],a[i+1],mat);tri(b[0],b[i+1],b[i],0)}for(let i=0;i<n;i++){let j=(i+1)%n;quad(a[i],b[i],b[j],a[j],edge)}}
 function band(xs,lo,hi,z,th=.065){for(let i=0;i<xs.length-1;i++){let p=(j,y)=>[xs[j],y,z[j]+y*.085];skin([p(i,lo[i]),p(i+1,lo[i+1]),p(i+1,hi[i+1]),p(i,hi[i])],th,i%4===2?2:1,i===0||i===xs.length-2?3:2)}}
 function arc(a,r1,r2,z0,z1,m){const i=[r1*Math.cos(a[0]),r1*Math.sin(a[0])],j=[r1*Math.cos(a[1]),r1*Math.sin(a[1])],k=[r2*Math.cos(a[1]),r2*Math.sin(a[1])],l=[r2*Math.cos(a[0]),r2*Math.sin(a[0])];skin([[...i,z1],[...j,z1],[...k,z1],[...l,z1]],z1-z0,m,2)}
 return {g,tri,quad,rod,skin,band,arc};
}
function c16prototype(i,high){
 const {g,skin,band,rod,arc}=c16new(!high&&i<2);if(i===0){
  // Broad double-bayed pressure skin with one peeled corner, rust at its splits and long exposed rails.
  const x=[-1.33,-1.06,-.72,-.29,.11,.57,.88],lo=[-.22,-.41,-.38,-.47,-.41,-.30,-.15],up=[.10,.25,.31,.35,.29,.32,.13],z=[-.06,-.025,.06,.105,.094,.068,.04];
  band(x,lo,up,z,.072);
  skin([[-1.27,-.21,-.06],[-.66,-.37,.025],[-.81,-.70,.20],[-1.18,-.60,.24]],.046,1,3);
  skin([[-.32,.31,.13],[.02,.30,.13],[.14,.52,.05],[-.17,.53,.08]],.042,2);
  const ends=[1.17,1.38,1.21];
  for(let j=0;j<3;j++){let y=-.34+j*.31,ex=ends[j];
   rod([-1.46+.13*j,y-.075,-.12],[.75,y,.037],.055,.06,0);
   rod([.75,y,.037],[ex-.10,y+.055,.055+j*.025],.041,.042,j===1?3:2);
   rod([ex-.10,y+.055,.055+j*.025],[ex,y+.114-.035*j,.09+j*.025],.032,.029,1)}
  for(let j=0;j<2;j++)rod([.70,-.28+j*.31,.013],[1.08,.07+j*.31,.038],.031,.028,2);
  for(let j=0;j<3;j++){let a=[-.94,-.26,.49][j],b=[.035,.12,.095][j];rod([a,-.37,b-.027],[a+.055,.28,b+.038],.035,.032,j===2?3:2);
   if(high){for(let k=0;k<3;k++){let y=-.28+k*.21;rod([a+.012,y,b+.008],[a+.012,y,b+.058],.038,.038,1,6,0)}}}
  if(high){rod([-1.14,.13,.008],[.83,.24,.122],.02,.019,1);rod([-.98,-.33,-.101],[.73,-.17,-.01],.023,.024,2);skin([[.66,-.11,.055],[.93,-.10,.055],[1.03,-.03,.075],[.75,.0,.082]],.032,1)}
 }else if(i===1){
  // Open triangular frame. The upper chord stops before the broken noses; bays have different lengths.
  const xs=[-1.41,-1.04,-.41,.16,.65,1.11,1.35],ys=[-.045,-.012,.025,.072,.10,.147,.24];
  for(let j=0;j<xs.length-1;j++){let a=xs[j],b=xs[j+1],w=ys[j],n=ys[j+1];const P=(x,y,z)=>[x,y,z];
   rod(P(a,w-.076,-.094),P(b,n-.075,-.093),.05,.054,0);if(j<5)rod(P(a,w+.14,-.043),P(b,n+.15,-.04),.042,.036,1);if(j<4)rod(P(a,w-.01,.096),P(b,n-.005,.093),.041,.038,2);
   if(j<5){rod(P(a,w-.06,-.08),P(b,n+.14,-.042),.029,.032,j===3?3:2);if(high||j%2===0)rod(P(a,w+.14,-.04),P(b,n,.09),.026,.027,2);}}
  skin([[-1.36,-.18,-.04],[-.99,-.16,.12],[-.93,.22,.11],[-1.19,.26,0]],.045,2);
  if(high)for(const x of [-.70,-.2,.43])rod([x,-.056,-.10],[x+.015,.11,.10],.023,.026,3);
 }else if(i===2){
  // Detached asymmetrical folded armour with torn edge, bent lip and an open window at the end.
  band([-.59,-.37,.03,.40,.62],[-.26,-.37,-.38,-.24,-.17],[.14,.34,.29,.39,.20],[-.09,.02,.12,.19,.26],.07);
  skin([[-.61,-.20,-.06],[-.35,-.31,.015],[-.46,-.50,.26],[-.67,-.29,.15]],.06,1,3);
  skin([[.14,.29,.15],[.38,.36,.19],[.54,.55,.10],[.29,.60,.07]],.04,2);
  rod([.42,-.28,.11],[.73,-.20,.21],.040,.045,0);rod([.75,-.20,.19],[.75,.14,.24],.032,.036,3);rod([.76,.15,.241],[.59,.17,.245],.034,.034,1);
  if(high){rod([-.35,-.30,.04],[-.28,.28,.085],.03,.034,2);rod([.085,-.32,.14],[.13,.28,.183],.027,.03,2)}
 }else if(i===3){
  // Broken three-way coupling: the fourth arm sheared off, two stiffening webs remain.
  rod([-.64,-.24,-.13],[.64,.25,.13],.072,.088,2,6);
  rod([-.16,-.06,-.03],[.02,.48,-.19],.074,.083,1,5);rod([-.11,-.05,-.03],[.18,-.45,.18],.065,.063,0,5);
  skin([[-.30,-.12,.0],[.21,-.31,.14],[.16,.06,.15]],.055,2);skin([[-.12,.02,.07],[.02,.35,-.07],[.27,.17,.12]],.048,1,3);
  for(const [x,y,z] of [[-.57,-.22,-.12],[.57,.22,.13],[.03,.41,-.14]])rod([x,y,z-.08],[x,y,z+.09],.116,.12,high?1:2,high?6:4);
 }else if(i===4){
  // Interrupted collar and its empty bore: no full disks.
  const n=high?10:6;for(let j=0;j<n;j++){const a=-.45+(Math.PI*1.50)*j/n,b=-.45+(Math.PI*1.50)*(j+1)/n;
   arc([a,b],.27,.45,-.13,.07,j%n===2?3:2);arc([a,b],.32,.49,.07,.13,1);
   if(high&&j%2===0){const ca=Math.cos(a),sa=Math.sin(a);rod([.425*ca,.425*sa,.115],[.44*ca,.44*sa,.175],.027,.025,0,5)}}
  rod([-.17,-.27,-.09],[-.49,-.51,.10],.054,.061,2);rod([.36,-.07,-.12],[.56,-.24,-.21],.048,.052,3);
 }else if(i===5){
  // Twisted rib/stringer, not a smaller truss.
  band([-1.0,-.71,-.19,.33,.76,.91],[-.14,-.14,-.12,-.1,-.04,.02],[.09,.11,.14,.12,.10,.06],[-.10,-.04,.01,.09,.17,.24],.05);
  rod([-.99,-.16,-.2],[.04,-.075,-.085],.072,.092,0);rod([.04,-.075,-.085],[.98,.13,.19],.06,.059,2);
  if(high)for(let j=0;j<3;j++){let x=-.66+j*.48;rod([x,-.15,-.08+j*.06],[x+.03,.09,.025+j*.07],.028,.030,1)}
 }else{
  // Chipped ceramic-metal shingle, with chamfer facets and an oblique fracture instead of a cube.
  skin([[-.43,-.06,-.02],[-.22,-.26,.055],[.26,-.19,.1],[.39,.07,.045],[.09,.26,-.018],[-.24,.22,-.06]],.13,2,0);
  skin([[-.35,-.05,.008],[-.08,-.17,.10],[.17,-.05,.11],[-.14,.12,.027]],.033,1,3);
  if(high)rod([.15,-.15,.075],[.22,.11,.032],.031,.032,2);
 }
 return new Float32Array(g)
}
const C16Cache=new Map();
function c16mesh(i,hi){const k=i*2+ +hi;if(!C16Cache.has(k))C16Cache.set(k,c16prototype(i,hi));return C16Cache.get(k)}
// The major masses in gallery space follow the shape and negative space of the original object sketch.
// [variant, x,y,z, uniform scale, base Euler xyz]. Local X is the rails' longitudinal axis.
const C16G=[
 [0,-.55,-.08,.20,.88,.10,-.30,.42],[1,2.35,1.18,-.21,.77,.16,.32,.65],
 [1,2.32,-.80,.09,.57,-.22,.18,.45],[2,1.15,1.22,-.20,.62,.22,-.29,-.21],
 [5,-2.80,.08,.11,.47,.10,-.08,-.25],[3,-.28,-1.26,.35,.47,.26,.32,.05],
 [3,1.58,-.23,.18,.47,-.24,-.35,-.28],[3,-1.46,1.30,-.33,.38,.80,.70,-.62],
 [2,-2.32,1.31,-.09,.35,.65,-.52,-.90],[3,-.30,.80,-.73,.36,.30,.31,.41],
 [4,2.07,-.36,.49,.35,.78,.33,.08],[5,-2.27,-1.54,-.21,.28,.22,.52,.83]];
const C16Small=[
 [-3.13,1.97],[-2.29,2.15],[-1.69,1.79],[-.79,1.85],[-.36,1.45],[.56,2.18],[1.08,1.69],[1.78,1.75],[2.58,1.99],
 [-3.43,.89],[-2.17,.75],[-1.82,.96],[-1.38,.66],[-.81,.74],[-.42,1.11],[2.82,.57],[3.40,.19],[2.85,-.02],
 [-3.20,-.67],[-2.72,-1.03],[-1.93,-.74],[-1.42,-1.19],[-.87,-1.71],[-.37,-2.00],[.17,-1.63],[.65,-1.55],[1.10,-1.32],[2.63,-1.57],[3.26,-1.18],[1.68,-1.88]];
function c16rand(s){return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
const C16R=c16rand(11819086);
for(let j=0;j<C16Small.length;j++){const xy=C16Small[j],typ=[6,6,2,5,4,6,3,2,6,4][j%10];C16G.push([typ,xy[0],xy[1],(C16R()-.5)*3.4,.115+C16R()*.135,C16R()*2.8-.8,C16R()*2.6-.75,C16R()*2.6-.5])}
const c16rot=(x,y,z,ax,ay,az)=>{const cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay),cz=Math.cos(az),sz=Math.sin(az);const yy=cx*y-sx*z,zz=sx*y+cx*z,xx=cy*x+sy*zz;return [cz*xx-sz*yy,sz*xx+cz*yy,-sy*x+cy*zz]};
function c16union(hi){
 const g=[];for(let i=0;i<C16G.length;i++){let [typ,x,y,z,s,rx,ry,rz]=C16G[i],b=c16mesh(typ,!!hi&&i<14);
  for(let j=0;j<b.length;j+=7){let q=c16rot(b[j],b[j+1],b[j+2],rx,ry,rz),n=c16rot(b[j+3],b[j+4],b[j+5],rx,ry,rz);
   g.push(x+s*q[0],y+s*q[1],z+s*q[2],...n,b[j+6])}}
 return new Float32Array(g);
}
// Authored landscape/orbital anchors. X/Y normalized to frame; Z increases away from camera.
// World entries sit either side of the fighter's flight corridor. Deliberate holes instead of a random sheet.
// [kind,x,y,z,world scale,roll]. Portrait keeps the same major masses, not a random subset.
const C16W=[
 [0,-.68,-.39,13,1.66,.41],[1,.89,.32,17,1.39,.59],[1,.82,-.47,24,1.31,.42],
 [2,.64,.71,29,1.00,-.20],[5,-1.01,.06,17,.68,-.25],[3,-.47,-.75,26,.74,.01],
 [3,.68,-.18,32,.72,-.29],[3,-.66,.42,39,.77,-.60],[2,-.87,.58,37,.89,-.80],
 [3,-.51,.29,47,.68,.40],[4,.91,-.30,34,.56,.05],[5,-.88,-.84,22,.48,.80]];
const c16worldgen=c16rand(732503);
for(let i=12;i<C16G.length;i++){const d=C16G[i],r=c16worldgen,side=d[1]<0?-1:1;
 const x=side*(.46+Math.min(1,Math.abs(d[1])/3.3)*.56)+(r()-.5)*.05,y=d[2]*.36+(r()-.5)*.07,depth=15+(i%4)*11+r()*5;
 C16W.push([d[0],x,y,depth,(.123+.26*r())*depth/25,d[7]])}
const C16Instances=C16W.map(([variant,x,y,z,k,rz],i)=>{let g=C16G[i],f=c16worldgen;return Object.freeze({i,variant,x,y,z,k,rx:g[5],ry:g[6],rz,rate:.035+f()*.118,phase:f()*6.283185,px:x*(i<3?.90:.86),py:y*.90-.02})});
function c16Sample(i,t,out,ofs=0,portrait=false,gallery=false){const a=C16Instances[i],g=C16G[i],base=gallery?g:null,dt=a.rate*t,amp=gallery?.033:.009,sw=i%2?-1:1;
 out[ofs  ]=(base?g[1]:portrait?a.px:a.x)+amp*(Math.sin(dt*.53+a.phase)-Math.sin(a.phase));
 out[ofs+1]=(base?g[2]:portrait?a.py:a.y)+amp*(Math.cos(dt*.34+a.phase)-Math.cos(a.phase));
 out[ofs+2]=(base?g[3]:a.z)+amp*2.4*(Math.sin(dt*.43+a.phase)-Math.sin(a.phase));out[ofs+3]=base?g[4]:a.k;
 out[ofs+4]=(base?g[5]:a.rx)+dt*(i%3?.37:.84)*sw;out[ofs+5]=(base?g[6]:a.ry)+dt*(i%3===2?-.61:.25);out[ofs+6]=(base?g[7]:a.rz)+dt*(i%3?-.32:.19);return out
}
export function buildGroupC(id='S16',high=true){
 if(id==='S16')return c16union(!!high);
 const found=/^S16:([0-6])$/.exec(id);
 if(!found)throw new RangeError('unknown S16 geometry id '+id);
 return c16mesh(+found[1],!!high).slice() // host may normalise mesh in-place; never expose the cached source
}
buildGroupC.variantCount=C16Kinds.length;
buildGroupC.kinds=Object.freeze(C16Kinds.slice());
buildGroupC.instances=Object.freeze(C16Instances);
buildGroupC.gallery=Object.freeze(C16G.map(a=>Object.freeze(a.slice())));
buildGroupC.pose=c16Sample;
