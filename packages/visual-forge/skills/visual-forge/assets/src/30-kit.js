// НАБОР МАСТЕРА. Оригинальные «резцы» Winter Noir: из них собраны машины, фонари, дома и монстры.
// Новая модель = VF.kit.build(T,k=>{ k.loft(...); k.tube(...); k.ell(...); }) — сразу в стиле, одной отрисовкой.
(()=>{'use strict';const VF=globalThis.VF,K=VF.kit={};
K.pen=(seed=8751)=>{let verts=[];
const add=(p,n,m)=>verts.push(...p,...n,m),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)},dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);function tri(a,b,c,m,na,nb,nc){let n=norm(cross(sub(b,a),sub(c,a)));add(a,na||n,m);add(b,nb||n,m);add(c,nc||n,m)}function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
function box(x0,y0,z0,x1,y1,z1,m){quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],m);quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],m);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],m);quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],m);quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],m);quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],m)}
const fract=x=>x-Math.floor(x),hash=(x,z)=>fract(Math.sin(x*127.1+z*311.7)*43758.5453),mix=(a,b,t)=>a+(b-a)*t;function ns(x,z){let i=Math.floor(x),j=Math.floor(z),u=fract(x),v=fract(z);u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}function fb(x,z){return .52*ns(x,z)+.25*ns(x*2.03+7,z*2.03+7)+.13*ns(x*4.17+19,z*4.17+19)+.07*ns(x*8.3,z*8.3)+.03*ns(x*16.1,z*16.1)}function smooth(a,b,x){let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}function loft(rings,m,center=[0,0,0]){let k=32;function pt(r,i){let a=i/k*Math.PI*2;let [z,w,bot,top]=r;let x=w*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.60),y=(top+bot)*.5+(top-bot)*.5*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.60);return [x+center[0],y+center[1],z+center[2]]}let pts=rings.map(r=>Array.from({length:k},(_,i)=>pt(r,i)));function nn(j,i){let a=pts[j][(i+1)%k],b=pts[j][(i+k-1)%k],c=pts[Math.min(j+1,pts.length-1)][i],d=pts[Math.max(j-1,0)][i];return norm(cross(sub(a,b),sub(c,d)))}for(let j=0;j<pts.length-1;j++)for(let i=0;i<k;i++){let t=(i+1)%k;tri(pts[j][i],pts[j][t],pts[j+1][t],m,nn(j,i),nn(j,t),nn(j+1,t));tri(pts[j][i],pts[j+1][t],pts[j+1][i],m,nn(j,i),nn(j+1,t),nn(j+1,i))}for(let j of [0,pts.length-1])for(let i=0;i<k;i++){let r=rings[j],p=[center[0],center[1]+(r[2]+r[3])*.5,center[2]+r[0]],a=pts[j][i],b=pts[j][(i+1)%k];if(j===0)tri(p,b,a,m);else tri(p,a,b,m)}}
function tube(a,b,r1,r2,m,k=16){let dir=norm(sub(b,a)),u=norm(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),w=cross(dir,u);let point=(p,r,i)=>p.map((x,j)=>x+r*(u[j]*Math.cos(i*2*Math.PI/k)+w[j]*Math.sin(i*2*Math.PI/k)));for(let i=0;i<k;i++){let A=point(a,r1,i),B=point(a,r1,i+1),C=point(b,r2,i+1),D=point(b,r2,i);let n1=norm(sub(A,a)),n2=norm(sub(B,a));tri(A,B,C,m,n1,n2,n2);tri(A,C,D,m,n1,n2,n1);tri(a,B,A,m);tri(b,D,C,m)}}
function ell(p,s,m,k=20,l=12){let pt=(i,j)=>{let a=i*2*Math.PI/k,b=j*Math.PI/l;return [p[0]+s[0]*Math.cos(a)*Math.sin(b),p[1]+s[1]*Math.cos(b),p[2]+s[2]*Math.sin(a)*Math.sin(b)]},nn=q=>norm(q.map((x,i)=>(x-p[i])/(s[i]*s[i])));for(let j=0;j<l;j++)for(let i=0;i<k;i++){let a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);tri(a,b,c,m,nn(a),nn(b),nn(c));tri(a,c,d,m,nn(a),nn(c),nn(d))}}
function winterWheel(x,z){
 const side=Math.sign(x),cy=.36,k=64;
 // Closed radial cross section: inner bead, sidewall, shoulder, tread channels.
 const prof=[[-.145,.210],[-.154,.246],[-.160,.290],[-.145,.326],[-.113,.350],[-.081,.365],[-.062,.365],[-.057,.354],[-.045,.354],[-.040,.365],[-.010,.365],[-.006,.352],[.006,.352],[.010,.365],[.040,.365],[.045,.354],[.057,.354],[.062,.365],[.081,.365],[.113,.350],[.145,.326],[.160,.290],[.154,.246],[.145,.210]];
 function p(j,i){let [ax,r]=prof[j],a=i/k*Math.PI*2;let tread=Math.abs(ax)<.083&&r>.36;let cuts=tread?.008*Math.pow(Math.max(0,Math.cos(a*32+ax*18)),10):0;r-=cuts;return [x+ax,cy+r*Math.cos(a),z+r*Math.sin(a)];}
 function n(j,i){let prev=prof[(j+prof.length-1)%prof.length],next=prof[(j+1)%prof.length],a=i/k*Math.PI*2;let dx=next[0]-prev[0],dr=next[1]-prev[1];return norm([-dr,dx*Math.cos(a),dx*Math.sin(a)]);}
 for(let j=0;j<prof.length;j++){let l=(j+1)%prof.length;for(let i=0;i<k;i++){let a=p(j,i),b=p(j,i+1),c=p(l,i+1),d=p(l,i);tri(a,b,c,3,n(j,i),n(j,i+1),n(l,i+1));tri(a,c,d,3,n(j,i),n(l,i+1),n(l,i));}}
 // Annular rim rather than a solid cap; holes reveal recessed brake rotor.
 const xx=x+side*.145;
 function polar(ax,r,a){return [xx+side*ax,cy+r*Math.cos(a),z+r*Math.sin(a)];}
 function ring(ax1,r1,ax2,r2,m){for(let i=0;i<48;i++){let a=i*Math.PI/24,b=(i+1)*Math.PI/24;let p=polar(ax1,r1,a),q=polar(ax1,r1,b),r=polar(ax2,r2,b),t=polar(ax2,r2,a);tri(p,q,r,m);tri(p,r,t,m);}}
 ring(-.012,.232,.010,.235,4);ring(.010,.235,.014,.210,4);ring(.014,.210,-.055,.201,4);ring(-.055,.201,-.063,.232,5);
 tube([xx-side*.095,cy,z],[xx-side*.073,cy,z],.169,.169,5,36);
 for(let i=0;i<5;i++){let a=i*Math.PI*2/5;const A=polar(.012,.061,a-.28),B=polar(.012,.061,a+.28),C=polar(.009,.208,a+.115),D=polar(.009,.208,a-.115);const E=polar(-.018,.061,a-.28),F=polar(-.018,.061,a+.28),G=polar(-.023,.208,a+.115),H=polar(-.023,.208,a-.115);quad(A,B,C,D,4);quad(E,H,G,F,5);quad(A,E,F,B,4);quad(B,F,G,C,4);quad(C,G,H,D,4);quad(D,H,E,A,4);}
 tube([xx-side*.025,cy,z],[xx+side*.018,cy,z],.072,.072,4,24);
 for(let i=0;i<5;i++){let a=i*Math.PI*2/5;let q=polar(.018,.045,a);tube(q,[q[0]+side*.007,q[1],q[2]],.009,.009,5,8);}
}
function smoothRings(r){let out=[];for(let i=0;i<r.length-1;i++){let a=r[Math.max(0,i-1)],b=r[i],c=r[i+1],d=r[Math.min(r.length-1,i+2)];for(let k=0;k<6;k++){let t=k/6;out.push(b.map((v,j)=>j===0?mix(v,c[j],t):.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t)));}}out.push(r.at(-1));return out;}function skewRange(start,k=.94){for(let i=start;i<verts.length;i+=7){verts[i+2]+=k*(verts[i+1]-1.23);let n=norm([verts[i+3],verts[i+4]-k*verts[i+5],verts[i+5]]);verts[i+3]=n[0];verts[i+4]=n[1];verts[i+5]=n[2]}}
function organicLine(points,radii,m,k=10){for(let i=0;i<points.length-1;i++){tube(points[i],points[i+1],radii[i],radii[i+1],m,k);if(i>0)ell(points[i],[radii[i],radii[i],radii[i]],m,9,6)}}

seed>>>=0;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function branch(p,d,len,r,level,bark=525,snow=16){let end=p.map((v,i)=>v+d[i]*len);tube(p,end,r,r*.61,bark,7);if(level<=0)return;for(let i=0;i<2+(level>2?1:0);i++){let q=norm([d[0]*.55+(rnd()-.5)*1.65,d[1]*.42+.42+rnd()*.6,d[2]*.55+(rnd()-.5)*1.65]);branch(end,q,len*(.45+rnd()*.25),r*.55,level-1,bark,snow)}if(level>1&&snow)tube([p[0],p[1]+r*.78,p[2]],[end[0],end[1]+r*.55,end[2]],r*.40,r*.21,snow,6)}

// Дополнения в том же почерке.
function boxR(x0,y0,z0,x1,y1,z1,m,r=.015){ // ящик со снятой фаской: край ловит блик, не выглядит кубиком
 const X=[x0,x1],Y=[y0,y1],Z=[z0,z1],P=(i,j,k,ax)=>[X[i]+(ax===0?0:(i?-r:r)),Y[j]+(ax===1?0:(j?-r:r)),Z[k]+(ax===2?0:(k?-r:r))];
 const face=(a,b,c,d,out)=>{const n=cross(sub(b,a),sub(c,a));dot(n,out)>0?quad(a,b,c,d,m):quad(a,d,c,b,m)};
 for(const i of [0,1])face(P(i,0,0,0),P(i,1,0,0),P(i,1,1,0),P(i,0,1,0),[i?1:-1,0,0]);
 for(const j of [0,1])face(P(0,j,0,1),P(1,j,0,1),P(1,j,1,1),P(0,j,1,1),[0,j?1:-1,0]);
 for(const k of [0,1])face(P(0,0,k,2),P(1,0,k,2),P(1,1,k,2),P(0,1,k,2),[0,0,k?1:-1]);
 for(const i of [0,1])for(const j of [0,1])face(P(i,j,0,0),P(i,j,1,0),P(i,j,1,1),P(i,j,0,1),[i?1:-1,j?1:-1,0]);
 for(const i of [0,1])for(const k of [0,1])face(P(i,0,k,0),P(i,1,k,0),P(i,1,k,2),P(i,0,k,2),[i?1:-1,0,k?1:-1]);
 for(const j of [0,1])for(const k of [0,1])face(P(0,j,k,1),P(1,j,k,1),P(1,j,k,2),P(0,j,k,2),[0,j?1:-1,k?1:-1]);
 for(const i of [0,1])for(const j of [0,1])for(const k of [0,1]){const a=P(i,j,k,0),b=P(i,j,k,1),c=P(i,j,k,2),o=[i?1:-1,j?1:-1,k?1:-1];dot(cross(sub(b,a),sub(c,a)),o)>0?tri(a,b,c,m):tri(a,c,b,m);}
}
function lathe(prof,m,c=[0,0,0],k=28,axis='y'){ // тело вращения: [радиус, высота]
 const at=(j,i)=>{const a=i/k*Math.PI*2,[r,h]=prof[j],u=r*Math.cos(a),v=r*Math.sin(a);return axis==='y'?[c[0]+u,c[1]+h,c[2]+v]:axis==='x'?[c[0]+h,c[1]+v,c[2]+u]:[c[0]+v,c[1]+u,c[2]+h]};
 for(let j=0;j<prof.length-1;j++){const dr=prof[j+1][0]-prof[j][0],dh=prof[j+1][1]-prof[j][1],s=Math.hypot(dr,dh)||1,nr=dh/s,nh=-dr/s,nn=i=>{const a=i/k*Math.PI*2,u=nr*Math.cos(a),v=nr*Math.sin(a);return axis==='y'?[u,nh,v]:axis==='x'?[nh,v,u]:[v,u,nh]};
  for(let i=0;i<k;i++){const a=at(j,i),b=at(j,i+1),d=at(j+1,i),e=at(j+1,i+1),n0=nn(i),n1=nn(i+1);tri(a,d,e,m,n0,n0,n1);tri(a,e,b,m,n0,n1,n1);}}}
function gear(c,r,teeth,w,m,axis='z',hub=.28){ // настоящая шестерня: зубья, обод, спицы, ступица
 const n=teeth*4,rim=r*.80,pt=(a,q,z)=>axis==='z'?[c[0]+q*Math.cos(a),c[1]+q*Math.sin(a),c[2]+z]:axis==='x'?[c[0]+z,c[1]+q*Math.cos(a),c[2]+q*Math.sin(a)]:[c[0]+q*Math.sin(a),c[1]+z,c[2]+q*Math.cos(a)];
 const R=i=>[r*.90,r,r,r*.90][((i%4)+4)%4],A=i=>(i+[0,.18,-.18,0][((i%4)+4)%4])/n*Math.PI*2,h=w/2;
 for(let i=0;i<n;i++){const a=A(i),b=A(i+1),p=R(i),q=R(i+1);quad(pt(a,p,h),pt(b,q,h),pt(b,rim,h),pt(a,rim,h),m);quad(pt(a,rim,-h),pt(b,rim,-h),pt(b,q,-h),pt(a,p,-h),m);quad(pt(a,p,-h),pt(b,q,-h),pt(b,q,h),pt(a,p,h),m);quad(pt(a,rim,h),pt(b,rim,h),pt(b,rim,-h),pt(a,rim,-h),m);}
 const spokes=Math.max(4,Math.round(teeth/5));for(let i=0;i<spokes;i++){const a=i/spokes*Math.PI*2;tube(pt(a,r*hub*.7,0),pt(a+.12,rim*1.02,0),w*.30,w*.22,m,8);}
 tube(pt(0,0,-h*1.35),pt(0,0,h*1.35),r*hub,r*hub,m,20);tube(pt(0,0,-h*1.7),pt(0,0,h*1.7),r*hub*.42,r*hub*.42,m,14);}
function rivets(a,b,count,r,m){for(let i=0;i<count;i++){const t=(i+.5)/count;ell(a.map((v,j)=>mix(v,b[j],t)),[r,r,r],m,8,5);}}
function icicles(a,b,count,len,m=219){for(let i=0;i<count;i++){const p=a.map((v,j)=>mix(v,b[j],(i+.2+.6*rnd())/count)),L=len*(.35+rnd()*.8);organicLine([p,[p[0]+.004,p[1]-L*.55,p[2]],[p[0],p[1]-L,p[2]]],[.014+.01*rnd(),.008,.0008],m,7);}}
function cable(a,b,sag,r,m,k=12){const ps=[],rs=[];for(let i=0;i<=k;i++){const t=i/k;ps.push([mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)]);rs.push(r);}organicLine(ps,rs,m,7);}
function append(list,shift=[0,0,0],yaw=0,scale=1){const c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<list.length;i+=7){const [x,y,z,a,b,d,m]=list.slice(i,i+7);verts.push((c*x+s*z)*scale+shift[0],y*scale+shift[1],(-s*x+c*z)*scale+shift[2],c*a+s*d,b,-s*a+c*d,m);}}
return {verts,rnd,add,tri,quad,box:boxR,boxSharp:box,loft,tube,ell,wheel:winterWheel,smoothRings,organicLine,skewRange,branch,lathe,gear,rivets,icicles,cable,append,mix,smooth,fb,ns,norm,sub,cross,dot,hash};};
// Снежная корка на ЛЮБОЙ геометрии: рваные островки там, где поверхность смотрит вверх, с толщиной.
K.snowOn=(verts,{amount=.6,depth=.045,tag=16,seed=0}={})=>{const p=K.pen(),out=[],{mix,smooth,fb,norm}=p,f=v=>Math.min((v[4]-.52)*1.8,(fb(v[0]*2.7+8+seed,v[2]*2.7+v[1])-.62+amount*.55)*1.5);
 for(let i=0;i<verts.length;i+=21){const P=[0,7,14].map(o=>verts.slice(i+o,i+o+7));if(P[0][6]===tag)continue;const poly=[];for(let j=0;j<3;j++){const a=P[j],b=P[(j+1)%3],x=f(a),y=f(b);if(x>=0)poly.push(a);if((x>=0)!==(y>=0)){const t=x/(x-y);poly.push(a.map((v,k)=>mix(v,b[k],t)));}}
  for(let j=1;j+1<poly.length;j++)for(const v of [poly[0],poly[j],poly[j+1]]){const n=norm(v.slice(3,6)),d=.006+depth*smooth(0,.38,f(v))*(.55+.45*fb(v[0]*11,v[2]*10));out.push(v[0]+n[0]*d,v[1]+n[1]*d,v[2]+n[2]*d,...n,tag);}}return out;};
K.geometry=(T,verts)=>{const map=new Map(),P=[],N=[],M=[],I=[];for(let i=0;i<verts.length;i+=7){let key='';for(let k=0;k<7;k++)key+=Math.round(verts[i+k]*(k<3?2e4:k<6?200:1))+',';let id=map.get(key);if(id===undefined){id=M.length;map.set(key,id);P.push(verts[i],verts[i+1],verts[i+2]);N.push(verts[i+3],verts[i+4],verts[i+5]);M.push(verts[i+6]);}I.push(id);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('noirMaterial',new T.Float32BufferAttribute(M,1));g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();return g;};
K.build=(T,light,draw,o={})=>{const p=K.pen(o.seed);draw(p,VF.materials.id);let v=p.verts;if(o.snowCrust)v=v.concat(K.snowOn(v,{amount:o.snowCrust,seed:o.seed||0}));const mesh=new T.Mesh(K.geometry(T,v),VF.materials.make(T,light,o));mesh.name=o.name||'kit';mesh.userData.kit=true;return mesh;};
// Голова, пасть, зубы и руки одного и того же оригинального монстра.
K.monsterVerts=()=>{const p=VF.kit.pen(),{verts,tri,quad,ell,tube,organicLine,skewRange,norm,sub,cross}=p;let start=0;
// Monster: asymmetric hollow jaw, layered sculpted skin and independently bent claws.
ell([0,1.04,-.54],[.41,.26,.28],200,28,18);ell([0,1.13,-.68],[.23,.20,.21],200,26,16);
start=verts.length;
const center=[.025,1.214,-.99];const K=64;
const profiles=[[.245,.217,.155],[.245,.206,.055],[.218,.194,-.004],[.173,.161,-.035],[.131,.133,-.063],[.112,.112,-.047],[.096,.099,.025],[.055,.055,.113],[.004,.004,.16]];
function headPt(j,i){let a=i/K*Math.PI*2,[rx,ry,z]=profiles[j],w=1+.055*Math.sin(5*a+.7)+.036*Math.cos(11*a+j*.37);return [center[0]+rx*Math.cos(a)*w,center[1]+ry*Math.sin(a)*(1+.035*Math.sin(8*a)),center[2]+z+.014*Math.sin(a*3+.8)*Math.sin(j/8*Math.PI)]}
for(let j=0;j<profiles.length-1;j++)for(let i=0;i<K;i++){let a=headPt(j,i),b=headPt(j,i+1),c=headPt(j+1,i+1),d=headPt(j+1,i);quad(a,d,c,b,j>=5?202:j>=3?203:201)}
// Back skull, eyes recessed in overlapping brow folds.
ell([.025,1.245,-.70],[.24,.22,.12],201,30,20);for(let side of [-1,1]){let x=.025+side*.122;ell([x,1.366,-1.015],[.077,.049,.036],202,18,12);ell([x,1.365,-1.044],[.035,.019,.012],204,18,10);ell([x,1.365,-1.055],[.011,.013,.007],202,12,8);organicLine([[x-side*.060,1.38,-1.012],[x,1.416,-1.018],[x+side*.063,1.389,-.997]],[.022,.032,.018],201);organicLine([[x+side*.025,1.335,-1.025],[x+side*.075,1.304,-.999],[x+side*.093,1.24,-.977]],[.022,.027,.012],203)}
// Teeth start at the gums and point inward, separated in silhouette.
for(let row=0;row<2;row++)for(let i=0;i<12;i++){let a=(row===0? .12:Math.PI+.12)+(i+.3)/12*(Math.PI-.24);let x=center[0]+.124*Math.cos(a),y=center[1]+.126*Math.sin(a);let L=.030+.033*(.5+.5*Math.sin(i*2.17+row));let tip=[x-Math.cos(a)*L*.70,y-Math.sin(a)*L,-1.050+.014*Math.sin(i*1.4)];organicLine([[x,y,-1.045],[x-Math.cos(a)*L*.25,y-Math.sin(a)*L*.52,-1.065],tip],[.011,.008,.001],row?206:205,9)}
// Secondary inner teeth and wet skin cords.
for(let i=0;i<9;i++){let a=.35+i*.30;let x=.025+.092*Math.cos(a),y=1.214+.084*Math.sin(a);tube([x,y,-1.013],[x*.8+.005,y-.022,-1.033],.007,.001,205,7)}
for(let i=0;i<15;i++){let a=i*Math.PI*2/15;let p=[];for(let j=0;j<5;j++){let f=j/4;p.push([.025+Math.cos(a+.1*Math.sin(j+i))*(.18+.058*f),1.214+Math.sin(a)*(.163+.04*f),-1.013+.12*f])}organicLine(p,[.007,.011,.012,.009,.003],203,7)}
skewRange(start);for(let i=start;i<verts.length;i+=7)verts[i+2]+=.045;
// Hands reach along the rear screen; joint-chain fingers and curved hooked nails.
for(let side of [-1,1]){let start=verts.length,handM=side<0?210:211,nailM=side<0?212:213;let palm=[side*.475,1.145,-1.005];ell(palm,[.081,.102,.055],handM,22,15);organicLine([[side*.29,1.015,-.64],[side*.44,1.045,-.87],palm],[.077,.060,.057],handM,14);for(let i=0;i<4;i++){let x=side*(.407+i*.039),y=1.18+.023*Math.sin(i*.8),l=[.135,.177,.166,.115][i];let fan=side*(-.032+i*.023);let ps=[[x,y,-1.015],[x+fan*.35,y+l*.40,-1.04],[x+fan*.75,y+l*.77,-1.065],[x+fan,y+l,-1.064]];organicLine(ps,[.022,.018,.013,.009],handM,9);organicLine([ps[3],[x+fan-side*.012,y+l+.019,-1.071],[x+fan-side*.024,y+l+.013,-1.081]],[.012,.007,.001],nailM,8)}organicLine([[side*.43,1.116,-1.026],[side*.355,1.16,-1.060],[side*.33,1.204,-1.069],[side*.35,1.224,-1.075]],[.025,.019,.014,.007],handM);skewRange(start);for(let i=start;i<verts.length;i+=7)verts[i+2]+=.085;}

for(let i=6;i<verts.length;i+=7)verts[i]+=300;return verts;};
})();
