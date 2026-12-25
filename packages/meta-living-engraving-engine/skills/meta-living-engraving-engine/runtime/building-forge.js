// Original procedural architecture grammar. No imported model, image, neural inference or network.
(function(root){'use strict';
const families=['chapel','cottage','gatehouse','workshop'],PI=Math.PI,TAU=PI*2;
function architectureGuard(model){
 if(!model||!model.geometry||!Array.isArray(model.parts)||!Array.isArray(model.openings)||!model.bounds)throw Error('architecture contract: missing actual model');
 const ps=model.parts,op=model.openings,stats=model.stats||{},lo=model.bounds.lo,hi=model.bounds.hi;
 const real=p=>p&&p.count>0&&[...p.lo,...p.hi].every(Number.isFinite)&&p.hi.every((v,i)=>v>p.lo[i]+1e-6)&&model.geometry[p.m]?.attributes?.position?.count>0;
 const windows=op.filter(a=>a.type==='window'&&a.rad>.035),entrances=op.filter(a=>['entry','door','pass','portal'].includes(a.type)&&a.rad>.06),doors=ps.filter(p=>p.kind==='doors'&&p.m==='wood'&&real(p)),bars=ps.filter(p=>p.kind==='grates'&&p.m==='iron'&&real(p)),timber=ps.filter(p=>p.kind==='timber'&&p.m==='wood'&&real(p)&&Math.max(...p.hi.map((v,i)=>v-p.lo[i]))>.13),roofs=ps.filter(p=>p.kind==='roof'&&real(p)),tiles=ps.filter(p=>p.kind==='tiles'&&real(p));
 // Every family must read as an actual complete inhabited structure, not a blank wall kit.
 let hits=0;const N=20;for(let x=0;x<N;x++)for(let z=0;z<N;z++){let X=lo[0]+(hi[0]-lo[0])*(x+.5)/N,Z=lo[2]+(hi[2]-lo[2])*(z+.5)/N;if(roofs.some(p=>X>=p.lo[0]&&X<=p.hi[0]&&Z>=p.lo[2]&&Z<=p.hi[2]))hits++}
 const evidence={windows:windows.length,entries:entrances.length,doorParts:doors.length,grateParts:bars.length,timberBeams:timber.length,roofParts:roofs.length,tileParts:tiles.length,roofProjectionCoverage:hits/(N*N)};
 if(windows.length<1||entrances.length<1||doors.length<2||bars.length<windows.length*3||timber.length<3||roofs.length<1||tiles.length<8||evidence.roofProjectionCoverage<.30)throw Error('architecture contract: complete windows, doors, timber beams, iron window grilles and substantial roof required '+JSON.stringify(evidence));
 return evidence;
}
root.METAArchitectureContract=Object.freeze({validate:architectureGuard,version:'0.1.7'});

const hash=s=>{let x=Math.sin(s*72.391+77.193)*43758.5453;return x-Math.floor(x)},mix=(a,b,t)=>a+(b-a)*t;
function plan(family,seed){
 if(!families.includes(family)||!Number.isInteger(seed)||seed<0||seed>1000000)throw Error('invalid family/seed');
 let q=i=>hash(seed*163.731+i*31.773),f=families.indexOf(family),dim=[[1.42,1.64,2.15],[1.70,1.18,1.68],[1.98,1.25,2.44],[1.96,1.34,1.76]][f];
 return {family,seed,w:dim[0]*mix(.88,1.14,q(1)),d:dim[1]*mix(.86,1.16,q(2)),h:dim[2]*mix(.86,1.18,q(3)),r:mix(.66,1.26,q(4)),roof:family==='chapel'?'gable':family==='cottage'?(q(5)>.42?'gable':'hip'):family==='gatehouse'?'hip':(q(6)>.45?'lean':'gable'),stonePalette:Math.floor(q(7)*3),side:q(8)>.5?1:-1,trim:Math.floor(q(9)*4),roofTone:Math.floor(q(10)*3),chimney:family==='workshop'||family==='cottage',turret:family==='chapel'||family==='gatehouse'};
}
function build(T,family,seed,opt={}){
 if(!T||!T.BufferGeometry||!opt||typeof opt!=='object'||(opt.footing!==undefined&&(!Number.isFinite(opt.footing)||opt.footing<0||opt.footing>2)))throw Error('invalid runtime');
 const P=plan(family,seed),q=i=>hash(seed*163.731+i*31.773),hi=!!opt.high,footing=opt.footing||0,{w,d,h,r}=P,bs=new Map(),parts=[],openings=[];
 const stats={walls:0,stones:0,arches:0,roof:0,tiles:0,frame:0,doors:0,grates:0,ornament:0,foundation:0,turret:0,chimney:0,moss:0,timber:0};
 const ac=m=>{if(!bs.has(m))bs.set(m,{p:[],n:[],uv:[]});return bs.get(m)},sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/Math.hypot(...a));
 function face(m,a,b,c){let g=ac(m),n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(!(l>1e-10))throw Error('degenerate facet');n=mul(n,1/l);for(let p of [a,b,c]){g.p.push(...p);g.n.push(...n);let a=n.map(Math.abs);g.uv.push(...(a[0]>=a[1]&&a[0]>=a[2]?[p[2],p[1]]:a[1]>=a[2]?[p[0],p[2]]:[p[0],p[1]]));}}
 function solid(poly,depth,bev,X,m,kind){
  if(poly.length<3||depth<=0||bev<0||bev*2>=depth)throw Error('invalid prism');
  const g=ac(m),start=g.p.length/9,n=poly.length,c=poly.reduce((a,p)=>[a[0]+p[0]/n,a[1]+p[1]/n],[0,0]),ex=Math.max(...poly.map(p=>Math.hypot(...sub(p,c)))),sh=Math.max(.70,1-bev/ex);
  let ls=(bev?[[0,sh],[bev,1],[depth-bev,1],[depth,sh]]:[[0,1],[depth,1]]).map(([z,k])=>poly.map(([u,v])=>X(mix(c[0],u,k),mix(c[1],v,k),z)));
  for(let j=0;j<ls.length-1;j++)for(let i=0;i<n;i++){let k=(i+1)%n;face(m,ls[j][i],ls[j][k],ls[j+1][k]);face(m,ls[j][i],ls[j+1][k],ls[j+1][i]);}
  for(let i=1;i<n-1;i++){face(m,ls[0][0],ls[0][i+1],ls[0][i]);let A=ls.at(-1);face(m,A[0],A[i],A[i+1]);}
  let pts=ls.flat(),lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])));
  parts.push({kind,m,lo,hi:max,start,count:g.p.length/9-start});stats[kind]++;
 }
 function rect(a,b,c,d,k=0){let v=Math.min(k,(c-a)*.22,(d-b)*.22);return v>1e-5?[[a+v,b],[c-v,b],[c,b+v],[c,d-v],[c-v,d],[a+v,d],[a,d-v],[a,b+v]]:[[a,b],[c,b],[c,d],[a,d]]}
 const xf=(side,o)=>{let a=side*PI/2,c=Math.cos(a),s=Math.sin(a);return(u,v,z)=>[u*c+(o+z)*s,v,-u*s+(o+z)*c]};
 function box(a,b,c,d,e,f,m,k,bv=.014){if(b-a<.008||d-c<.008||f-e<.008)return;solid(rect(a,c,b,d,hi?bv*.50:0),f-e,Math.min(bv,(f-e)*.20),(u,v,z)=>[u,v,e+z],m,k)}
 function slab(s,o,a,b,c,d,dep,m,k,bv=.010){if(b-a<.009||d-c<.009||dep<.009)return;solid(rect(a,c,b,d,hi?bv*.55:0),dep,Math.min(bv,dep*.20),xf(s,o),m,k)}
 const ST=['stoneWarm','stonePale','stoneCool'],RF=['roofSlate','roofRust','roofLichen'],masonry=x=>x>.90?'stonePale':x<.11?'stoneDark':ST[P.stonePalette],rm=RF[P.roofTone],th=.16,outer=[d,w,d,w],span=[w,d-th,w,d-th],ap=openings;
 function aperture(s,u,base,rad,tall,type,arch=true){ap.push({s,u,base,rad,center:arch?base+tall-rad:base+tall,y1:base+tall,type,arch});}
 const mainR=family==='gatehouse'?w*.40:family==='workshop'?w*.32:w*.27,mainH=h*(family==='gatehouse'?.77:.70);
 aperture(0,0,.055,mainR,mainH,'entry');
 if(family==='gatehouse')aperture(2,0,.055,mainR,mainH,'pass');else aperture(2,0,h*.38,w*.18,h*.34,'window');
 if(family==='chapel')aperture(0,0,h*.77,w*.10,h*.18,'window');
 if(family==='cottage')aperture(0,w*.63,h*.37,w*.15,h*.33,'window',false);
 if(family==='workshop')aperture(0,-w*.64,h*.40,w*.14,h*.30,'window',false);
 for(let s of [1,3]){if(family==='workshop'||family==='cottage'){for(let u of [-d*.48,d*.48])aperture(s,u,h*.37,d*.17,h*.33,'window',family==='cottage');}else aperture(s,0,h*.41,d*.20,h*.36,'window');}
 function cut(a,ya,yb){if(yb<=a.base||ya>=a.y1)return 0;if(!a.arch||ya<=a.center)return a.rad+.012;return Math.sqrt(Math.max(0,a.rad*a.rad-(ya-a.center)**2))+.012}
 function spans(s,ya,yb,l){let ints=ap.filter(a=>a.s===s).map(a=>[a.u-cut(a,ya,yb),a.u+cut(a,ya,yb)]).filter(x=>x[1]-x[0]>.0001).sort((a,b)=>a[0]-b[0]),out=[],u=-l;for(let [a,b] of ints){a=Math.max(-l,a);b=Math.min(l,b);if(a>u+.01)out.push([u,a]);u=Math.max(u,b)}if(u<l-.01)out.push([u,l]);return out}
 for(let s=0;s<4;s++){let end=span[s]-.008,o=outer[s],n=Math.ceil(h/(hi?.16:.27)),dy=h/n,N=Math.ceil(h/.14);
  for(let j=0;j<N;j++){let ya=j*h/N,yb=(j+1)*h/N;for(let [a,b] of spans(s,ya,yb,end))slab(s,o-th,a,b,ya+.001,yb-.001,th-.041,'mortar','walls',0);}
  for(let j=0;j<n;j++){let ya=j*dy,yb=(j+1)*dy;for(let [a,b] of spans(s,ya,yb,end)){let kN=Math.max(1,Math.round((b-a)/(hi?.28:.45))),cuts=[a];for(let k=1;k<kN;k++)cuts.push(mix(a,b,k/kN)+(q(s*97+j*13+k*3)-.5)*Math.min(.09,(b-a)/kN*.25));cuts.push(b);for(let k=0;k<kN;k++){let u=q(k*21+j*151+s*71);slab(s,o-.042,cuts[k]+.006,cuts[k+1]-.006,ya+.006,yb-.006,.045+u*.010,masonry(u),'stones',hi?.009:.006)}}}
  for(let y of [.02,h-.085]){for(let [a,b] of spans(s,y,y+.07,end))slab(s,o-.018,a,b,y,y+.07,.092,'stonePale','frame',.012)}
  let count=Math.ceil(2*end/.44);for(let j=0;j<count;j++){let u=-end+2*end*(j+.5)/count;if(ap.some(a=>a.s===s&&a.y1>h-.24&&Math.abs(a.u-u)<a.rad+.07))continue;slab(s,o+.028,u-.07,u+.07,h-.225,h-.09,.045,masonry(q(j*223+s)),'frame',.008)}
 }
 for(let i=0;i<ap.length;i++){let a=ap[i],s=a.s,o=outer[s],R=a.rad,t=a.type==='entry'||a.type==='pass'?.105:.064;
   if(a.arch){let n=hi?13:9;for(let j=0;j<n;j++){let aa=j*PI/n+.016,b=(j+1)*PI/n-.016;solid([[a.u+R*Math.cos(aa),a.center+R*Math.sin(aa)],[a.u+(R+t)*Math.cos(aa),a.center+(R+t)*Math.sin(aa)],[a.u+(R+t)*Math.cos(b),a.center+(R+t)*Math.sin(b)],[a.u+R*Math.cos(b),a.center+R*Math.sin(b)]],.065,.007,xf(s,o+.017),j===Math.floor(n/2)?'stonePale':masonry(q(i*77+j*83)),'arches')}}
   else slab(s,o+.014,a.u-R-t,a.u+R+t,a.y1,a.y1+t,.064,'stonePale','frame');
   for(let sign of [-1,1]){let u=a.u+sign*(R+t*.5),n=Math.max(1,Math.ceil((a.center-a.base)/(hi?.19:.34)));for(let j=0;j<n;j++)slab(s,o+.016,u-t*.5,u+t*.5,mix(a.base,a.center,j/n)+.004,mix(a.base,a.center,(j+1)/n)-.004,.066,'stonePale','frame',.009);}
   if(a.type==='window'){slab(s,o+.015,a.u-R-t-.045,a.u+R+t+.045,a.base-.06,a.base+.009,.09,'stonePale','frame');let n=hi?3+(P.trim%2):2+(P.trim%2);for(let j=0;j<n;j++){let x=a.u+(j-(n-1)/2)*R*(n===4?.42:.55);slab(s,o-th*.83,x-.016,x+.016,a.base+.018,a.center+R*(a.arch?.73:0)-.035,.033,'iron','grates',.004)}for(let k=0;k<(hi?2:1);k++){let y=mix(a.base,a.center,(k+1)/(hi?3:2));slab(s,o-th*.80,a.u-R+.026,a.u+R-.026,y-.015,y+.015,.031,'iron','grates',.004);}}
   if((a.type==='entry'||a.type==='pass')&&family==='gatehouse'){
    // Open hinged gate leaves along reveals, not across the passage center.
    for(let sign of [-1,1]){let hinge=a.u+sign*(R-.027),L=R*.80,X=(u,v,z)=>xf(s,o)(hinge-sign*z,v,-.055+sign*u),from=sign<0?0:-L,to=sign<0?L:0,n=hi?6:3;
     for(let j=0;j<n;j++){let u0=mix(from,to,j/n)+.004,u1=mix(from,to,(j+1)/n)-.004;solid(rect(u0,a.base+.016,u1,a.center-.018,.004),.029,.004,X,'wood','doors');}
     for(let k of [.22,.72]){let y=mix(a.base,a.center,k);solid(rect(from+.01,y,to-.01,y+.030,.003),.012,.002,(u,v,z)=>X(u,v,.030+z),'iron','frame');}
    }
   }
   if(a.type==='entry'&&family!=='gatehouse'){let n=hi?9:5;for(let j=0;j<n;j++){let x0=-R+2*R*j/n+.006,x1=-R+2*R*(j+1)/n-.006,y=a.center+Math.sqrt(Math.max(0,R*R-Math.max(x0*x0,x1*x1)))-.015;slab(s,o-th*.70,a.u+x0,a.u+x1,a.base+.014,y,.033,'wood','doors',.004)}for(let y of [a.base+(a.center-a.base)*.23,a.base+(a.center-a.base)*.75]){slab(s,o-th*.41,a.u-R+.035,a.u+R-.035,y,y+.035,.023,'iron','frame',.005);if(hi)for(let j=0;j<7;j++){let u=a.u-R+.06+(2*R-.12)*j/6;slab(s,o-th*.20,u-.013,u+.013,y+.008,y+.025,.012,'brass','ornament',.003)}}}
 }
 if(footing>.015){
 box(-w-.125,w+.125,-.48-footing,-.48,-d-.125,d+.125,'mortar','foundation',.013);
 const nr=Math.max(1,Math.ceil(footing/(hi?.17:.26)));for(let side=0;side<4;side++){let o=outer[side]+.12,end=span[side]+.126;
  for(let j=0;j<nr;j++){let y0=-.48-footing+footing*j/nr,y1=-.48-footing+footing*(j+1)/nr,kN=Math.max(2,Math.ceil(end*2/(hi?.32:.53)));for(let k=0;k<kN;k++)slab(side,o,-end+end*2*k/kN+.007,-end+end*2*(k+1)/kN-.007,y0+.006,y1-.006,.019,masonry(q(j*73+k*19+side*101)),'foundation',.004)}}
 }
 box(-w-.14,w+.14,-.48,-.095,-d-.14,d+.14,'stoneDark','foundation',.025);box(-w-.09,w+.09,-.095,.025,-d-.09,d+.09,'stonePale','foundation',.013);
 if(family!=='gatehouse')for(let k=0;k<3;k++)box(-mainR-.15+k*.032,mainR+.15-k*.032,-.10+k*.032,-.071+k*.032,d+.05+k*.055,d+.33-k*.045,'stonePale','foundation',.01);
 for(let s of [0,2])for(let sign of [-1,1]){let n=hi?6:4;for(let k=0;k<n;k++){let u=sign*(w-.16+.02*(n-k)),e=.22-k*.11/n;slab(s,d+.035,u-e*.5,u+e*.5,.11+k*h*.65/n,.11+(k+1)*h*.65/n-.008,.14-k*.060/n,masonry(q(s*211+k*79+(sign>0?13:0))),'frame',.01)}}
 function medallion(s,u,y,R){let o=outer[s]+.06,n=hi?16:10;for(let j=0;j<n;j++){let a=j*TAU/n+.015,b=(j+1)*TAU/n-.015,k=.68*R;solid([[u+k*Math.cos(a),y+k*Math.sin(a)],[u+R*Math.cos(a),y+R*Math.sin(a)],[u+R*Math.cos(b),y+R*Math.sin(b)],[u+k*Math.cos(b),y+k*Math.sin(b)]],.027,.004,xf(s,o),'stonePale','ornament')}for(let j=0;j<4;j++){let a=j*PI/2+P.trim*.24,x=u+Math.cos(a)*R*.31,Y=y+Math.sin(a)*R*.31;slab(s,o+.012,x-.023,x+.023,Y-.023,Y+.023,.025,'brass','ornament',.004)}}
 if(family==='chapel')for(let s of [0,2])for(let sign of [-1,1])medallion(s,sign*w*.55,h*.70,.12+.02*P.trim);
 if(family==='gatehouse')for(let s of [0,2])medallion(s,0,h*.88,.13+.02*P.trim);
 const ex=w+.13,ez=d+.14,b=h+.02,H=b+r;
 function beam(A,B,size,material='stonePale'){let v=sub(B,A),L=Math.hypot(...v),Z=unit(v),X=unit(cross(Math.abs(Z[1])>.9?[0,0,1]:[0,1,0],Z)),Y=cross(Z,X),q=size*.5;solid(rect(-q,-q,q,q,hi?.008:0),L,Math.min(.009,L*.12),(u,v,z)=>add(A,add(add(mul(X,u),mul(Y,v)),mul(Z,z))),material,'frame')}

 // Surface interpolation with positive Jacobian: thick actual shell and individually staggered tiles.
 function roofPlane(A,B,C,D,normalFix=false){let N=unit(cross(sub(B,A),sub(D,A)));if(N[1]<0){[A,B,C,D]=[B,A,D,C];N=unit(cross(sub(B,A),sub(D,A)))}const pos=(u,v,z)=>add(add(mul(add(mul(A,1-u),mul(B,u)),1-v),mul(add(mul(D,1-u),mul(C,u)),v)),mul(N,z));
  solid([[0,0],[1,0],[1,1],[0,1]],.023,0,pos,rm,'roof');let rows=hi?9:6,NN=Math.max(2,Math.round(Math.hypot(...sub(B,A))/(hi?.24:.45)));
  for(let j=0;j<rows;j++){let v0=j/rows+.008,v1=(j+1)/rows-.008,shift=(j%2)*.20;for(let k=0;k<NN;k++){let u0=(k===0?0:(k+shift)/NN)+.006,u1=(k===NN-1?1:(k+1+shift)/NN)-.006,t=q(j*137+k*23+Math.round(A[0]*31));solid([[u0,v0],[u1,v0],[u1,v1],[u0,v1]],.019+t*.008,.003,(u,v,z)=>pos(u,v,.025+z),t>.93?'roofPale':rm,'tiles')}}
 }
 if(P.roof==='gable'){
  roofPlane([-ex,b,ez],[-ex,b,-ez],[0,H,-ez],[0,H,ez]);roofPlane([ex,b,-ez],[ex,b,ez],[0,H,ez],[0,H,-ez]);
  for(let s of [0,2]){let n=hi?6:4;for(let j=0;j<n;j++){let y0=b+r*j/n,y1=b+r*(j+1)/n,ww=Math.max(.012,w*(1-(j+1)/n)),wl=w*(1-j/n);solid([[-wl,y0],[wl,y0],[ww,y1],[-ww,y1]],.10,.006,xf(s,d-.065),'mortar','walls');let kN=Math.max(1,Math.ceil(ww*2/(hi?.31:.52)));for(let k=0;k<kN;k++)slab(s,d+.036,-ww+2*ww*k/kN+.005,-ww+2*ww*(k+1)/kN-.005,y0+.008,y1-.008,.027,masonry(q(j*37+k*19+s*123)),'stones',.004)}}
  box(-.038,.038,H+.016,H+.074,-ez-.02,ez+.02,'stonePale','frame',.01);
 for(let zz of [-ez-.028,ez+.028]){beam([-ex-.015,b+.018,zz],[0,H+.035,zz],.074);beam([ex+.015,b+.018,zz],[0,H+.035,zz],.074);}
 for(let xx of [-ex,ex])beam([xx,b+.018,-ez-.02],[xx,b+.018,ez+.02],.068,'wood');
 }else if(P.roof==='hip'){let ridge=Math.max(.25,ez-ex*.70);roofPlane([-ex,b,ez],[-ex,b,-ez],[0,H,-ridge],[0,H,ridge]);roofPlane([ex,b,-ez],[ex,b,ez],[0,H,ridge],[0,H,-ridge]);roofPlane([ex,b,ez],[-ex,b,ez],[-.035,H,ridge],[.035,H,ridge]);roofPlane([-ex,b,-ez],[ex,b,-ez],[.035,H,-ridge],[-.035,H,-ridge]);box(-.04,.04,H+.013,H+.064,-ridge,ridge,'stonePale','frame',.01);
 for(let xx of [-ex,ex])beam([xx,b+.012,-ez],[xx,b+.012,ez],.065,'wood');
 for(let zz of [-ez,ez])beam([-ex,b+.012,zz],[ex,b+.012,zz],.065,'wood');
 }else{roofPlane([-ex,b,ez],[-ex,b,-ez],[ex,H,-ez],[ex,H,ez]);for(let s of [0,2]){let pp=s===0?[[-w,b],[w,b],[w,H]]:[[-w,b],[w,b],[-w,H]];solid(pp,.10,.007,xf(s,d-.055),'wood','timber')}slab(1,w-.075,-d,d,b,H,.10,'wood','timber',.016);for(let zz of [-ez-.023,ez+.023])beam([-ex,b+.026,zz],[ex,H+.026,zz],.07,'wood');}
 // Actual exposed beams on every building: end posts, horizontal eave tie and corbel beam ends.
 for(let s of [1,3]){for(let u of [-d+.17,d-.17])slab(s,w+.032,u-.045,u+.045,.15,h-.10,.058,'wood','timber',.007);
  slab(s,w+.037,-d+.11,d-.11,h-.15,h-.082,.071,'wood','timber',.008);
 }
 for(let s of [0,2]){let end=w-.20;for(let u of [-end,end])slab(s,d+.028,u-.035,u+.035,h*.58,h-.15,.054,'wood','timber',.006);slab(s,d+.034,-end,end,h-.095,h-.031,.065,'wood','timber',.008);}

 if(P.turret){let tx=P.side*(w+.23),tz=-d*.64,rad=(family==='chapel'?.36:.42)*mix(.90,1.12,q(103)),n=8,top=h+r*.48,cN=hi?11:6;
  for(let [R,ya,yb] of [[rad+.09,-.48-footing,-.10],[rad+.04,-.10,.027]]){let poly=Array.from({length:8},(_,j)=>[R*Math.cos(j*TAU/8),R*Math.sin(j*TAU/8)]);solid(poly,yb-ya,.015,(u,v,z)=>[tx+u,ya+z,tz-v],'stoneDark','foundation');}
  for(let k=0;k<cN;k++){let ya=.025+k*top/cN,yb=.025+(k+1)*top/cN-.008,rr=rad*(1-.09*k/cN);for(let j=0;j<n;j++){let a=(j+.5)*TAU/n,s=Math.sin(a),c=Math.cos(a),u=rr*Math.sin(PI/n),o=rr*Math.cos(PI/n)-.045;solid(rect(-u+.005,ya,u-.005,yb,hi?.011:0),.115,.008,(x,y,z)=>[tx+x*c+(o+z)*s,y,tz-x*s+(o+z)*c],masonry(q(k*13+j*17)),'turret')}}
  let R=rad+.09,ch=r*.70;for(let j=0;j<n;j++){let a=j*TAU/n,k=(j+1)*TAU/n;roofPlane([tx+R*Math.cos(a),top,tz+R*Math.sin(a)],[tx+R*Math.cos(k),top,tz+R*Math.sin(k)],[tx+.074*Math.cos(k),top+ch,tz+.074*Math.sin(k)],[tx+.074*Math.cos(a),top+ch,tz+.074*Math.sin(a)])}
  box(tx-.041,tx+.041,top+ch,top+ch+.18,tz-.041,tz+.041,'brass','ornament',.006)
 }
 if(P.chimney){let x=P.side*w*.56,z=-d*.58,y=b+r*.10,t=H+.26,n=hi?6:3;for(let j=0;j<n;j++)box(x-.14,x+.14,mix(y,t,j/n),mix(y,t,(j+1)/n)-.007,z-.14,z+.14,masonry(q(j*31+12)),'chimney',.008);box(x-.19,x+.19,t,t+.06,z-.19,z+.19,'stoneDark','chimney',.012)}
 for(let i=0;i<(hi?24:7);i++){let s=i%4,u=(q(i*19+321)-.5)*span[s]*1.65,y=.16+q(i*31+156)**2*h*.76;if(ap.some(a=>a.s===s&&Math.abs(a.u-u)<a.rad+.09&&y>a.base-.05&&y<a.y1+.05))continue;let sz=.015+q(i*51+7)*.035;slab(s,outer[s]+.02,u-sz,u+sz,y-sz,y+sz,.014,'moss','moss',.003)}
 // Exact Float32 tuple indexing and batch material IDs.
 let geometry={},rawBytes=0,indexedBytes=0,tris=0,rv=0,iv=0;
 for(let [m,a] of bs){let P=a.p.map(Math.fround),N=a.n.map(Math.fround),U=a.uv.map(Math.fround),p=[],n=[],u=[],idx=[],map=new Map(),count=P.length/3,g=new T.BufferGeometry();rv+=count;tris+=count/3;rawBytes+=count*32;
  if(opt.unindexed){p=P;n=N;u=U;iv+=count;indexedBytes+=count*32}else{for(let i=0;i<count;i++){let x=[...P.slice(i*3,i*3+3),...N.slice(i*3,i*3+3),...U.slice(i*2,i*2+2)],key=x.join(','),k=map.get(key);if(k===undefined){k=p.length/3;map.set(key,k);p.push(...x.slice(0,3));n.push(...x.slice(3,6));u.push(...x.slice(6))}idx.push(k)}g.setIndex(idx);iv+=p.length/3;indexedBytes+=p.length/3*32+g.index.array.byteLength}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeBoundingBox();g.computeBoundingSphere();geometry[m]=g;
 }
 let lo=[0,1,2].map(i=>Math.min(...parts.map(p=>p.lo[i]))),max=[0,1,2].map(i=>Math.max(...parts.map(p=>p.hi[i])));
 const model={geometry,parts,openings,plan:P,bounds:{lo,hi:max},stats:{...stats,parts:parts.length,triangles:tris,draws:bs.size,rawBytes,indexedBytes,rawVertices:rv,indexedVertices:iv,high:hi}};model.contract=architectureGuard(model);return model;
}
root.METABuildingForge=Object.freeze({build,plan,families,version:'0.1.7'});
})(typeof globalThis!=='undefined'?globalThis:window);
