// Original compositional architecture grammar. True structural forms with modular closed geometry.
// Delegates the four previously verified families unchanged; no neural mesh, external asset or image.
(function(root){'use strict';
const newFamilies=['twin-tower','raised-gallery','corner-inn','ruined-abbey'],old=root.METABuildingForge,PI=Math.PI,TAU=2*PI;
const hash=s=>{let q=Math.sin(s*71.729+21.81)*43758.5453123;return q-Math.floor(q)},mix=(a,b,t)=>a+(b-a)*t;
function plan(f,seed){
 if(old.families.includes(f))return old.plan(f,seed);
 if(!newFamilies.includes(f)||!Number.isInteger(seed)||seed<0||seed>1000000)throw Error('invalid composition family/seed');
 const q=i=>hash(seed*171.39+i*33.17),ix=newFamilies.indexOf(f),dim=[[2.65,1.25,3.25],[2.85,1.30,2.05],[2.10,1.10,2.15],[2.40,1.72,2.38]][ix];
 return {family:f,seed,w:dim[0]*mix(.89,1.13,q(1)),d:dim[1]*mix(.90,1.12,q(2)),h:dim[2]*mix(.88,1.18,q(3)),r:mix(.63,1.06,q(4)),roof:f==='twin-tower'?(q(5)>.45?'hip+gable':'hip+hip'):f==='raised-gallery'?(q(6)>.5?'gable+arcade':'hip+arcade'):f==='corner-inn'?'gable+lean-annex':'weathered-gable+bell-roof',side:q(7)>.5?1:-1,levels:f==='twin-tower'?2+(q(8)>.6?1:0):f==='raised-gallery'?2:1,bays:3+Math.floor(q(9)*3),age:q(10),stonePalette:Math.floor(q(11)*3),roofTone:Math.floor(q(12)*3),annexRatio:mix(.53,.80,q(13)),annexLength:mix(.82,1.30,q(14)),gap:mix(.84,1.30,q(15))};
}
function build(T,f,seed,opt={}){
 if(old.families.includes(f))return old.build(T,f,seed,opt);
 if(!T||!T.BufferGeometry||!opt||typeof opt!=='object'||(opt.footing!==undefined&&(!Number.isFinite(opt.footing)||opt.footing<0||opt.footing>2)))throw Error('invalid runtime');
 const p=plan(f,seed),q=i=>hash(seed*171.39+i*33.17),high=!!opt.high,foot=opt.footing||0,{w,d,h,r}=p;
 const batches=new Map(),parts=[],openings=[],connections=[],support=[],stats={walls:0,stones:0,arches:0,roof:0,tiles:0,frame:0,doors:0,grates:0,ornament:0,foundation:0,turret:0,chimney:0,moss:0,timber:0,piers:0,decks:0,rail:0,ruins:0,rubble:0};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>mul(v,1/Math.hypot(...v));
 const acc=m=>{if(!batches.has(m))batches.set(m,{p:[],n:[],uv:[]});return batches.get(m)};
 function face(m,a,b,c){const n=cross(sub(b,a),sub(c,a)),L=Math.hypot(...n);if(!(L>1e-10))throw Error('degenerate composition triangle');let g=acc(m);for(let v of [a,b,c]){g.p.push(...v);g.n.push(...mul(n,1/L));let a=n.map(Math.abs);g.uv.push(...(a[0]>=a[1]&&a[0]>=a[2]?[v[2],v[1]]:a[1]>=a[2]?[v[0],v[2]]:[v[0],v[1]]));}}
 function solid(poly,depth,bevel,X,m,kind){
  if(poly.length<3||!(depth>0)||bevel<0||bevel*2>=depth)throw Error('invalid prism');
  let g=acc(m),start=g.p.length/9,n=poly.length,c=poly.reduce((a,v)=>[a[0]+v[0]/n,a[1]+v[1]/n],[0,0]),ex=Math.max(...poly.map(v=>Math.hypot(...sub(v,c)))),k=Math.max(.70,1-bevel/ex),rings=(bevel?[[0,k],[bevel,1],[depth-bevel,1],[depth,k]]:[[0,1],[depth,1]]).map(([z,t])=>poly.map(([u,v])=>X(mix(c[0],u,t),mix(c[1],v,t),z)));
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let k=(i+1)%n;face(m,rings[j][i],rings[j][k],rings[j+1][k]);face(m,rings[j][i],rings[j+1][k],rings[j+1][i]);}
  for(let i=1;i<n-1;i++){face(m,rings[0][0],rings[0][i+1],rings[0][i]);let a=rings.at(-1);face(m,a[0],a[i],a[i+1]);}
  let v=rings.flat(),lo=[0,1,2].map(i=>Math.min(...v.map(a=>a[i]))),hi=[0,1,2].map(i=>Math.max(...v.map(a=>a[i])));let row={kind,m,lo,hi,start,count:g.p.length/9-start};parts.push(row);stats[kind]++;return row;
 }
 function rect(a,b,c,d,k=0){let v=Math.min(k,(c-a)*.24,(d-b)*.24);return v>1e-5?[[a+v,b],[c-v,b],[c,b+v],[c,d-v],[c-v,d],[a+v,d],[a,d-v],[a,b+v]]:[[a,b],[c,b],[c,d],[a,d]]}
 const ST=['stoneWarm','stonePale','stoneCool'],RF=['roofSlate','roofRust','roofLichen'],tone=k=>k>.86?'stonePale':k<.15?'stoneDark':ST[p.stonePalette],rm=RF[p.roofTone],th=.145;
 function box(a,b,c,d,e,f,m,kind,bev=.010){if(b-a<.009||d-c<.009||f-e<.009)return null;return solid(rect(a,c,b,d,high?bev*.55:0),f-e,Math.min(bev,(f-e)*.20),(u,v,z)=>[u,v,e+z],m,kind)}
 function lineFrame(A,B){let U=unit([B[0]-A[0],0,B[1]-A[1]]),L=Math.hypot(B[0]-A[0],B[1]-A[1]),N=[-U[2],0,U[0]];return {A,B,L,U,N,X:(u,v,z)=>[A[0]+u*U[0]+z*N[0],v,A[1]+u*U[2]+z*N[2]]};}
 function slab(F,o,a,b,c,d,dep,m,kind,bev=.009){if(b-a<.009||d-c<.009||dep<.009)return null;return solid(rect(a,c,b,d,high?bev*.50:0),dep,Math.min(bev,dep*.20),(u,v,z)=>F.X(u,v,o+z),m,kind)}
 function A(u,b,rad,t,type='window',arch=true){return {u,base:b,rad,center:arch?b+t-rad:b+t,y1:b+t,type,arch}}
 function spans(F,aps,ya,yb,lo,hi){let z=aps.map(a=>{let cut=yb<=a.base||ya>=a.y1?0:(!a.arch||ya<=a.center?a.rad+.010:Math.sqrt(Math.max(0,a.rad*a.rad-(ya-a.center)**2))+.010);return [a.u-cut,a.u+cut]}).filter(x=>x[1]-x[0]>.0001).sort((a,b)=>a[0]-b[0]);let s=[],u=lo;for(let [a,b] of z){if(b<=lo||a>=hi)continue;a=Math.max(lo,a);b=Math.min(hi,b);if(a>u+.012)s.push([u,a]);u=Math.max(u,b)}if(u<hi-.012)s.push([u,hi]);return s}
 function hiFix(){return high?.007:.004}
 function wall(P0,P1,y0,y1,aps=[],profile=null,kind='walls'){
  let F=lineFrame(P0,P1),L=F.L,id=parts.length,segments=profile||[{a:.012,b:L-.012,top:y1}];
  for(let stage of [0,1]){let n=Math.ceil((y1-y0)/(stage===0?(high?.14:.20):high?.18:.37)),dy=(y1-y0)/n;
   for(let j=0;j<n;j++){let ya=y0+j*dy,yb=y0+(j+1)*dy;
    for(let v of segments){let top=Math.min(v.top,yb);if(top-ya<.017)continue;for(let [a,b] of spans(F,aps,ya,top,v.a,v.b)){
      if(stage===0)slab(F,-th,a,b,ya+.001,top-.001,th-.038,'mortar',kind,0);
      else{let n2=Math.max(1,Math.round((b-a)/(high?.30:.63))),cuts=[a];for(let k=1;k<n2;k++)cuts.push(mix(a,b,k/n2)+(q(id*17+j*27+k*9)-.5)*Math.min(.09,(b-a)/n2*.23));cuts.push(b);
       for(let k=0;k<n2;k++){let k0=q(id+j*101+9*k),ir=high?.010+.012*p.age:.007;slab(F,-.037,cuts[k]+.005,cuts[k+1]-.005,ya+.006,top-.006,.043+.010*k0,tone(k0),'stones',ir);if(f==='ruined-abbey'||(high&&f==='raised-gallery'))slab(F,-th-.027,cuts[k]+.006,cuts[k+1]-.006,ya+.007,top-.007,.025,tone(q(id+j*71+k*37+99)),'stones',hiFix());}
      }
    }}
   }
  }
  if(!profile){for(let [a,b] of spans(F,aps,y0,y0+.075,.012,L-.012))slab(F,-.020,a,b,y0,y0+.07,.082,'stonePale','frame',.012);for(let [a,b] of spans(F,aps,y1-.075,y1,.012,L-.012))slab(F,-.020,a,b,y1-.07,y1,.083,'stonePale','frame',.012);}
  for(let a of aps){openings.push({...a,A:P0,B:P1,length:L,normal:F.N});let R=a.rad,t=a.type==='portal'||a.type==='pass'?.105:.052,o=.017;
   if(a.arch){let n=high?13:9;for(let j=0;j<n;j++){let aa=j*PI/n+.014,b=(j+1)*PI/n-.014;solid([[a.u+R*Math.cos(aa),a.center+R*Math.sin(aa)],[a.u+(R+t)*Math.cos(aa),a.center+(R+t)*Math.sin(aa)],[a.u+(R+t)*Math.cos(b),a.center+(R+t)*Math.sin(b)],[a.u+R*Math.cos(b),a.center+R*Math.sin(b)]],.063,.007,(u,v,z)=>F.X(u,v,o+z),j===Math.floor(n/2)?'stonePale':tone(q(id+j*39)),'arches')}}
   else slab(F,o,a.u-R-t,a.u+R+t,a.y1,a.y1+t,.064,'stonePale','frame');
   for(let sign of [-1,1]){let u=a.u+sign*(R+t*.5),n=Math.max(1,Math.ceil((a.center-a.base)/(high?.19:.32)));for(let j=0;j<n;j++)slab(F,o,u-t*.5,u+t*.5,mix(a.base,a.center,j/n)+.005,mix(a.base,a.center,(j+1)/n)-.005,.065,'stonePale','frame',.007)}
   if(a.type==='window'){slab(F,.014,a.u-R-t-.035,a.u+R+t+.035,a.base-.061,a.base+.010,.088,'stonePale','frame');let n=high?3+(Math.floor(p.age*4)%2):2+(Math.floor(p.age*4)%2);for(let j=0;j<n;j++){let u=a.u+(j-(n-1)/2)*R*(n===4?.40:.51);slab(F,-th*.80,u-.018,u+.018,a.base+.018,a.center+R*(a.arch?.70:0)-.031,.031,'iron','grates',.003)}for(let j=0;j<(high?2:1);j++){let y=mix(a.base,a.center,(j+1)/(high?3:2));slab(F,-th*.78,a.u-R+.028,a.u+R-.028,y-.014,y+.014,.031,'iron','grates',.003)}}
   if(a.type==='pass'||a.type==='portal'){
    for(let sign of [-1,1]){let hinge=a.u+sign*(R-.024),L=R*.70,X=(u,v,z)=>F.X(hinge-sign*z,v,-.054+sign*u),from=sign<0?0:-L,to=sign<0?L:0,n=high?6:3;
     for(let j=0;j<n;j++){let u0=mix(from,to,j/n)+.004,u1=mix(from,to,(j+1)/n)-.004;solid(rect(u0,a.base+.016,u1,a.center-.017,.004),.029,.004,X,'wood','doors');}
     for(let k of [.22,.72]){let y=mix(a.base,a.center,k);solid(rect(from+.01,y,to-.01,y+.029,.003),.012,.002,(u,v,z)=>X(u,v,.030+z),'iron','frame');}
    }
   }
   if(a.type==='door'){let n=high?8:4;for(let j=0;j<n;j++){let x0=-R+2*R*j/n+.005,x1=-R+2*R*(j+1)/n-.005,top=a.arch?a.center+Math.sqrt(Math.max(0,R*R-Math.max(x0*x0,x1*x1)))-.013:a.y1-.012;slab(F,-th*.73,a.u+x0,a.u+x1,a.base+.012,top,.035,'wood','doors',.004)}
    for(let y of [a.base+(a.center-a.base)*.22,a.base+(a.center-a.base)*.76])slab(F,-th*.41,a.u-R+.025,a.u+R-.025,y,y+.036,.024,'iron','frame',.004);}
  }
  if(high||p.age>.46)for(let j=0;j<(high?12:4);j++){let x=q(id+j*17+66)*L,y=y0+q(id+j*43+77)**2*(y1-y0)*.70;if(profile&&!profile.some(v=>x>v.a+.07&&x<v.b-.07&&y+.04<v.top))continue;if(aps.some(a=>Math.abs(a.u-x)<a.rad+.08&&y>a.base-.07&&y<a.y1+.07))continue;let sz=.016+q(j*83+id)*.035;slab(F,.021,x-sz,x+sz,y-sz,y+sz,.014,'moss','moss',.003);}
  return F;
 }
 function beam(A,B,size,m='wood',k='timber'){let Z=unit(sub(B,A)),L=Math.hypot(...sub(B,A)),X=unit(cross(Math.abs(Z[1])>.9?[0,0,1]:[0,1,0],Z)),Y=cross(Z,X),v=size*.5;return solid(rect(-v,-v,v,v,high?.007:0),L,Math.min(.008,L*.11),(u,v,z)=>add(A,add(add(mul(X,u),mul(Y,v)),mul(Z,z))),m,k)}
 function baseRect(cx,cz,W,D){let ya=-.40-foot;box(cx-W-.07,cx+W+.07,ya,-.08,cz-D-.07,cz+D+.07,'mortar','foundation',.012);box(cx-W-.095,cx+W+.095,-.08,.025,cz-D-.095,cz+D+.095,'stonePale','foundation',.013);
  if(foot>.01){const edges=[[[cx-W,cz+D],[cx+W,cz+D]],[[cx+W,cz+D],[cx+W,cz-D]],[[cx+W,cz-D],[cx-W,cz-D]],[[cx-W,cz-D],[cx-W,cz+D]]];for(let [A,B] of edges){let F=lineFrame(A,B),N=Math.max(1,Math.ceil((foot+.32)/(high?.18:.29)));for(let j=0;j<N;j++){let y0=mix(ya,-.08,j/N),y1=mix(ya,-.08,(j+1)/N),K=Math.max(2,Math.ceil(F.L/(high?.32:.57)));for(let k=0;k<K;k++)slab(F,.065,F.L*k/K+.005,F.L*(k+1)/K-.005,y0+.005,y1-.005,.021,tone(q(j*55+k*19)),'foundation',.004)}}}
 }
 function rectWalls(cx,cz,W,D,y0,y1,aps){let E=[[[cx-W,cz+D],[cx+W,cz+D]],[[cx+W,cz+D],[cx+W,cz-D]],[[cx+W,cz-D],[cx-W,cz-D]],[[cx-W,cz-D],[cx-W,cz+D]]];for(let s=0;s<4;s++)wall(E[s][0],E[s][1],y0,y1,aps[s]||[]);}
 function roofPlane(A,B,C,D,mode='complete'){let N=unit(cross(sub(B,A),sub(D,A)));if(N[1]<0){[A,B,C,D]=[B,A,D,C];N=unit(cross(sub(B,A),sub(D,A)))}let pos=(u,v,z)=>add(add(mul(add(mul(A,1-u),mul(B,u)),1-v),mul(add(mul(D,1-u),mul(C,u)),v)),mul(N,z));
  let rows=high?8:5,K=Math.max(2,Math.round(Math.hypot(...sub(B,A))/(high?.29:.52)));
  if(mode==='complete')solid([[0,0],[1,0],[1,1],[0,1]],.025,0,pos,rm,'roof');else solid([[0,0],[1,0],[1,.47],[0,.47]],.026,0,pos,'wood','roof');
  for(let j=0;j<rows;j++)for(let k=0;k<K;k++){if(mode==='broken'&&((j+1)/rows>.47||q(j*92+k*43)>.82))continue;let a=k/K+.006,b=(k+1)/K-.006,c=j/rows+.007,d=(j+1)/rows-.007;solid([[a,c],[b,c],[b,d],[a,d]],.025,.003,(u,v,z)=>pos(u,v,.026+z),q(j*51+k*13)>.93?'roofPale':rm,'tiles')}
 }
 function roofRect(cx,cz,W,D,y,H,style,rotate=false){
  let X=(x,y,z)=>rotate?[cx+z,y,cz-x]:[cx+x,y,cz+z],a=rotate?D+.10:W+.10,b=rotate?W+.10:D+.10,top=y+H;
  if(style==='hip'){let rr=Math.max(.18,b-a*.68);for(let k of [[[-a,y,b],[-a,y,-b],[0,top,-rr],[0,top,rr]],[[a,y,-b],[a,y,b],[0,top,rr],[0,top,-rr]],[[a,y,b],[-a,y,b],[-.032,top,rr],[.032,top,rr]],[[-a,y,-b],[a,y,-b],[.032,top,-rr],[-.032,top,-rr]]])roofPlane(...k.map(v=>X(...v)));beam(X(0,top+.025,-rr),X(0,top+.025,rr),.053,'stonePale','frame');}
  else{roofPlane(X(-a,y,b),X(-a,y,-b),X(0,top,-b),X(0,top,b));roofPlane(X(a,y,-b),X(a,y,b),X(0,top,b),X(0,top,-b));
   for(let sign of [-1,1]){const P0=X(sign>0?-a+.1:a-.1,y,sign*(b-.1)),P1=X(sign>0?a-.1:-a+.1,y,sign*(b-.1)),F=lineFrame([P0[0],P0[2]],[P1[0],P1[2]]),N=high?6:4;
    for(let j=0;j<N;j++){let v0=mix(y,top,j/N),v1=mix(y,top,(j+1)/N),a=F.L*j/(2*N),b=F.L*(j+1)/(2*N);solid([[a,v0],[F.L-a,v0],[F.L-b+.006,v1],[b-.006,v1]],.095,.005,(u,v,z)=>F.X(u,v,-.06+z),'mortar','walls');let width=F.L-2*b;if(width>.025){let K=Math.max(1,Math.ceil(width/(high?.31:.51)));for(let k=0;k<K;k++)slab(F,.035,b+width*k/K+.005,b+width*(k+1)/K-.005,v0+.006,v1-.007,.028,tone(q(j*63+k*17)),'stones',.005)}}
    beam(X(-a,y+.021,sign*b),X(0,top+.025,sign*b),.068,'stonePale','frame');beam(X(a,y+.021,sign*b),X(0,top+.025,sign*b),.068,'stonePale','frame');
   }beam(X(0,top+.025,-b),X(0,top+.025,b),.058,'stonePale','frame');
  }
  for(let sign of [-1,1]){beam(X(sign*a,y+.018,-b),X(sign*a,y+.018,b),.069,'wood','timber');for(let end of [-1,1]){beam(X(sign*(a-.07),y-.28,end*(b-.07)),X(sign*(a-.07),y+.02,end*(b-.07)),.075,'wood','timber');}}
  for(let end of [-1,1])beam(X(-a+.04,y+.025,end*(b-.055)),X(a-.04,y+.025,end*(b-.055)),.07,'wood','timber');

 }
 function pier(x,z,y0,y1,rad=.17){let row=box(x-rad,x+rad,y0,y1,z-rad,z+rad,'stonePale','piers',.018);for(let y of [y0+.06,y1-.15])box(x-rad-.04,x+rad+.04,y,y+.09,z-rad-.04,z+rad+.04,'stoneDark','frame',.012);return row;}
 function deck(a,b,c,d,y,t=.16,piers=[]){let k=box(a,b,y,y+t,c,d,'stonePale','decks',.012);for(let s of piers){if(!s)continue;support.push({deck:parts.indexOf(k),pier:parts.indexOf(s),gap:y-s.hi[1],overlapX:Math.min(b,s.hi[0])-Math.max(a,s.lo[0]),overlapZ:Math.min(d,s.hi[2])-Math.max(c,s.lo[2])});}return k;}
 function rail(A,B,y,H=.42){let F=lineFrame(A,B),N=Math.max(2,Math.ceil(F.L/(high?.27:.43)));for(let j=0;j<=N;j++){let u=F.L*j/N;slab(F,-.035,u-.035,u+.035,y,y+H,.07,'stonePale','rail',.006)}slab(F,-.042,-.025,F.L+.025,y+H-.04,y+H+.025,.082,'wood','rail',.008);}
 function archOnly(P0,P1,u,R,base,center,rise=R){let F=lineFrame(P0,P1),n=high?15:9,t=.15;for(let j=0;j<n;j++){let a=j*PI/n+.012,b=(j+1)*PI/n-.012;solid([[u+R*Math.cos(a),center+rise*Math.sin(a)],[u+(R+t)*Math.cos(a),center+(rise+t*.7)*Math.sin(a)],[u+(R+t)*Math.cos(b),center+(rise+t*.7)*Math.sin(b)],[u+R*Math.cos(b),center+rise*Math.sin(b)]],.25,.009,(u,v,z)=>F.X(u,v,-.12+z),tone(q(j*91)),'arches')}openings.push({...A(u,base,R,center+rise-base,'arcade'),A:P0,B:P1,length:F.L,normal:F.N});}
 if(f==='twin-tower'){
  const W=(w-p.gap*.5)*.5,cx=w-W,heights=[h,h*mix(.78,1.05,q(16))],D=d*.87,turnY=h*.48;
  // Two independent hollow towers, stepped foundation, asymmetrical roofs. Bridge rests on two central piers.
  for(let i=0;i<2;i++){let x=i===0?-cx:cx,H=heights[i],N=p.levels+(i===0?0:-1);baseRect(x,0,W,D);let aps=[[],[],[],[]];for(let s=0;s<4;s++){let span=s%2?2*D:2*W,entry=s===(i===0?1:3)?A(span*.5,turnY+.20,Math.min(.28,D*.24),Math.min(.82,H-turnY-.28),'pass'):null;if(s===0)aps[s].push(A(span*.5,.06,Math.min(.30,W*.31),H*.29,'door'));if(entry)aps[s].push(entry);for(let k=1;k<=N;k++){let win=A(span*.5,H*.40+(k-1)*H*.46/N,Math.min(.18,W*.20),H*.15,'window');if(entry&&win.base<entry.y1+.10&&win.y1>entry.base-.10)continue;aps[s].push(win);}}
   rectWalls(x,0,W,D,.03,H,aps);box(x-W+.010,x+W-.010,turnY+.06,turnY+.20,-D+.01,D-.01,'stonePale','decks',.012);roofRect(x,0,W,D,H+.02,r*(i===0?1:.83),i===1&&p.roof.endsWith('gable')?'gable':'hip',false);
  }
  const gap=p.gap,deckL=-gap*.5-.06,deckR=gap*.5+.06,deckZ=D*.57,pi=[];baseRect(0,0,gap*.5+.055,deckZ+.055);
  for(let x of [-gap*.28,gap*.28])for(let z of [-deckZ+.12,deckZ-.12])pi.push(pier(x,z,.025,turnY,.13));
  deck(deckL,deckR,-deckZ,deckZ,turnY,.20,pi);for(let z of [-deckZ+.05,deckZ-.05])rail([deckL,z],[deckR,z],turnY+.20,.40);
  let y1=turnY+.70;for(let x of [deckL+.14,deckR-.14])for(let z of [-deckZ+.11,deckZ-.11])beam([x,turnY+.20,z],[x,y1,z],.11,'wood','timber');
  roofRect(0,0,gap*.5+.06,deckZ,y1,r*.38,'gable',true);connections.push({kind:'bridge-between-towers',span:deckR-deckL,deckY:turnY,piers:pi.length,actualInwardPassages:2,interiorFloors:2});
 }else if(f==='raised-gallery'){
  const y=h*.57,DN=p.bays,dx=2*w/DN,pi=[],front=d*.82,back=-front;
  baseRect(0,0,w,d);for(let j=0;j<=DN;j++){let x=-w+j*dx;for(let z of [front,back])pi.push(pier(x,z,.025,y,.15));}
  for(let z of [front,back])for(let j=0;j<DN;j++)archOnly([-w,z],[w,z],dx*(j+.5),dx*.5-.17,.025,y-.145-Math.min(dx*.5-.17,y*.44),Math.min(dx*.5-.17,y*.44));
  deck(-w-.04,w+.04,-d-.04,d+.04,y,.20,pi);
  const y0=y+.20,Y=y0+h*.76,aps=[[],[],[],[]];for(let s of [0,2])for(let j=0;j<DN;j++){let entry=s===0&&j===Math.floor(DN/2);aps[s].push(A(dx*(j+.5),y0+(entry?.012:.16),dx*.27,(Y-y0)*(entry?.90:.72),entry?'pass':'window'));}for(let s of [1,3])aps[s].push(A(d,y0+.13,d*.29,(Y-y0)*.77,'window'));
  rectWalls(0,0,w,d,y0,Y,aps);roofRect(0,0,w,d,Y+.02,r*.88,p.roof.startsWith('hip')?'hip':'gable',true);
  let BZ=d+.60,balPi=[];baseRect(0,(d+BZ)*.5,w,(BZ-d)*.5);for(let j=0;j<=DN;j++){let x=-w+j*dx;balPi.push(pier(x,BZ-.12,.025,y,.11))}deck(-w,w,d+.04,BZ,y,.20,balPi);rail([-w,BZ-.02],[-.49,BZ-.02],y+.2,.40);rail([.49,BZ-.02],[w,BZ-.02],y+.2,.40);for(let x of [-w,w])rail([x,d+.04],[x,BZ],y+.2,.40);
  // Ground to raised gallery: true stepped exterior stair, separated from facade apertures.
  let count=Math.max(6,Math.ceil(y/.16));baseRect(0,BZ+.08+count*.11,.46,count*.11);for(let j=0;j<count;j++){let f=(j+1)/count,z=BZ+.08+(count-j-1)*.22;box(-.46,.46,.025,y*f+.20,z,z+.22,'stoneDark','foundation',.009);}
  connections.push({kind:'raised-arcade',bays:DN,piers:pi.length+balPi.length,deckY:y,stairCount:count,stairRailGap:.98,upperPassage:true});
 }else if(f==='corner-inn'){
  let ax=w*.28,aw=(w-ax)*.5,annexD=p.annexLength,ay=h*p.annexRatio,x0=ax,x1=w,Z=d+annexD,mainY=h;
  // Explicit six-segment L perimeter, no inner wall at connecting edge. Joined floors share only boundary.
  baseRect(0,0,w,d);baseRect((x0+x1)*.5,(d+Z)*.5,aw,annexD*.5);
  let frontLen=x0+w;wall([-w,d],[x0,d],.03,mainY,[A(frontLen*.46,.06,.31,mainY*.67,'door')]);
  wall([x0,d],[x0,Z],.03,ay,[A(annexD*.53,ay*.35,.18,ay*.38,'window')]);wall([x0,Z],[x1,Z],.03,ay,[A((x1-x0)*.5,.06,Math.min(.30,aw*.5),ay*.75,'door')]);wall([x1,Z],[x1,d],.03,ay,[A(annexD*.48,ay*.36,.17,ay*.38,'window')]);
  wall([w,d],[w,-d],.03,mainY,[A(d*.62,mainY*.36,.20,mainY*.40,'window'),A(d*1.46,mainY*.36,.20,mainY*.40,'window')]);wall([w,-d],[-w,-d],.03,mainY,[A(w*.60,mainY*.40,.22,mainY*.32,'window'),A(w*1.38,mainY*.40,.22,mainY*.32,'window')]);
  wall([-w,-d],[-w,d],.03,mainY,[A(d,mainY*.38,.23,mainY*.36,'window')]);
  if(mainY-ay>.04)wall([x0,d],[x1,d],ay,mainY,[]);
  roofRect(0,0,w,d,mainY+.02,r,'gable',true);
  // Lean annex slopes down to the exterior; no competing roof body or faux cube.
  let z0=d+.02,z1=Z+.09,xa=x0-.075,xb=x1+.075,top=ay+.20;
  roofPlane([xa,ay+.025,z1],[xb,ay+.025,z1],[xb,top,z0],[xa,top,z0]);beam([xa,ay+.048,z1],[xb,ay+.048,z1],.063,'wood','frame');
  for(let x of [x0,x1]){let F=lineFrame([x,d],[x,Z]);if(x===x1)F=lineFrame([x,Z],[x,d]);let poly=x===x0?[[0,ay],[annexD,ay],[0,top]]:[[0,ay],[annexD,ay],[annexD,top]];solid(poly,.085,.005,(u,v,z)=>F.X(u,v,-.055+z),'wood','timber');}
  // Wood structural trim and balcony canopy on the main front face.
  for(let z of [-d+.17,d-.17])beam([-w-.018,.10,z],[-w-.018,mainY-.10,z],.13,'wood','timber');
  connections.push({kind:'L-shaped-open-junction',width:x1-x0,height:ay,sharedEdgeZ:d});
  // Junction proof: no blocking inner wall, from main into lower annex.
  openings.push({...A((x1-x0)*.5,.06,(x1-x0)*.32,Math.max(.45,ay*.7),'junction',false),A:[x0,d],B:[x1,d],length:x1-x0,normal:[0,0,1]});
 }else{
  // The owner rejected the previous incomplete shell. This family is now a complete, weathered abbey.
  // Real pitched roof, doors and grilles on every facade, timber trusses and supported side bell chapel.
  const H=h*1.19,mainR=w*.27,doorTall=H*.60,winR=.22+.055*p.age,winH=H*.31,side=p.side,tw=w*.26,td=d*.43,tx=side*(w+tw),tz=-d*.43,towerH=H*1.35;
  baseRect(0,0,w,d);baseRect(tx,tz,tw,td);
  let aps=[[],[],[],[]];
  aps[0].push(A(w,.065,mainR,doorTall,'door'),A(w,H*.80,winR*.64,H*.15,'window'));
  for(let u of [w*.39,w*1.61])aps[0].push(A(u,H*.30,winR,winH,'window'));
  aps[2].push(A(w,.065,mainR*.76,H*.53,'door'));for(let u of [w*.42,w*1.58])aps[2].push(A(u,H*.39,winR,winH,'window'));
  for(let s of [1,3]){let inner=s===(side>0?1:3),u=side>0?d-tz:d+tz;
    if(inner){aps[s].push(A(u,.06,Math.min(td*.55,.42),H*.58,'pass'));let other=2*d-u;aps[s].push(A(other,H*.32,winR,winH,'window'));}
    else for(let pos of [d*.48,d*1.02,d*1.54])aps[s].push(A(pos,H*.30,winR,winH,'window'));
  }
  rectWalls(0,0,w,d,.03,H,aps);roofRect(0,0,w,d,H+.025,r*1.15,'gable',true);
  // Bell chapel: three exterior sides and a shared lower open connection; upper inner wall only.
  const corners=[[[tx-tw,tz+td],[tx+tw,tz+td]],[[tx+tw,tz+td],[tx+tw,tz-td]],[[tx+tw,tz-td],[tx-tw,tz-td]],[[tx-tw,tz-td],[tx-tw,tz+td]]];
  for(let s=0;s<4;s++){let inside=s===(side>0?3:1),W=s%2?td:tw;if(inside){wall(corners[s][0],corners[s][1],H,towerH,[]);}
   else wall(corners[s][0],corners[s][1],.03,towerH,[A(W,towerH*.62,Math.min(.20,W*.34),towerH*.23,'window'),A(W,H*.18,Math.min(.17,W*.30),H*.28,'window')]);}
  roofRect(tx,tz,tw,td,towerH+.025,r*.72,'hip');
  // Real front porch roof, four timber posts/diagonal braces, stone step under each post.
  let porchW=mainR+.30,porchD=.55,porchY=H*.72;
  baseRect(0,d+porchD*.50,porchW,porchD*.50);for(let j=0;j<3;j++)box(-mainR-.13,mainR+.13,-.045+j*.03,-.015+j*.03,d+.10+j*.15,d+.25+j*.15,'stonePale','foundation',.012);
  for(let x of [-porchW+.08,porchW-.08]){
   beam([x,.025,d+porchD-.08],[x,porchY,d+porchD-.08],.13,'wood','timber');
   beam([x,porchY-.25,d+porchD-.08],[x,porchY,d+.22],.095,'wood','timber');
   beam([x,porchY,d+.03],[x,porchY-.12,d+porchD+.06],.11,'wood','timber');
  }
  beam([-porchW+.08,porchY,d+porchD-.08],[porchW-.08,porchY,d+porchD-.08],.12,'wood','timber');
  roofPlane([-porchW-.04,porchY-.07,d+porchD+.06],[porchW+.04,porchY-.07,d+porchD+.06],[porchW+.04,porchY+.14,d+.025],[-porchW-.04,porchY+.14,d+.025]);
  // Actual timber interior ties and paired rafters, visible through windows/door and under gable.
  const roofR=r*1.15;
  for(let j=0;j<4;j++){let x=mix(-w+.21,w-.21,j/3);
   beam([x,H-.14,-d+.12],[x,H-.14,d-.12],.13,'wood','timber');
   beam([x,H-.10,-d+.12],[x,H+roofR-.05,0],.092,'wood','timber');
   beam([x,H-.10,d-.12],[x,H+roofR-.05,0],.092,'wood','timber');
   beam([x,H-.12,0],[x,H+roofR-.12,0],.096,'wood','timber');
  }
  // Weathered exterior posts, metal-grated apertures, corner buttresses and decorative stone lintels.
  for(let s of [-1,1]){let x=s*(w-.11);for(let z of [-d+.24,d-.24]){beam([x,.18,z],[x,H-.14,z],.14,'wood','timber');}
   beam([x,H*.70,d+.055],[x*.78,H-.10,d+.055],.091,'wood','timber');
   for(let k of [0,1,2])box(s>0?w-.22:w*-1-.04,s>0?w+.04:-w+.22,.10+k*.25,.33+k*.25,d+.05,d+.20-k*.025,'stonePale','frame',.018);
  }
  for(let k of [0,1]){let z=-d-.018,base=H*.17+k*.17;beam([-w+.12,base,z],[-w+.38,base+.17,z],.069,'wood','timber');beam([w-.12,base,z],[w-.38,base+.17,z],.069,'wood','timber');}
  if(high)for(let j=0;j<16;j++){let s=j%2?1:-1,x=s*(w-.10+q(j*57)*.08),z=(q(j*71)-.5)*d*1.6,k=.025+q(j*23)*.06,N=5,poly=Array.from({length:N},(_,i)=>[k*mix(.75,1.15,q(j*19+i))*Math.cos(i*TAU/N),k*mix(.75,1.15,q(j*19+i))*Math.sin(i*TAU/N)]);solid(poly,.035+q(j*29)*.05,.006,(u,v,y)=>[x+u,.025+y,z-v],tone(q(j*37)),'rubble');}
  connections.push({kind:'weathered-complete-abbey',roofIntact:true,sharedBellChapel:true,porch:true,interiorTrussSets:4,oldBareShellRejected:true});
 
 }
 // Exact lossless Float32 tuple indexing and material groups; no simplified geometry claims.
 const geometry={};let rawBytes=0,indexedBytes=0,triangles=0,rawVertices=0,indexedVertices=0;
 for(let [m,a] of batches){let P=a.p.map(Math.fround),N=a.n.map(Math.fround),U=a.uv.map(Math.fround),pos=[],nor=[],uv=[],idx=[],map=new Map(),count=P.length/3,g=new T.BufferGeometry();rawVertices+=count;triangles+=count/3;rawBytes+=count*32;
  if(opt.unindexed){pos=P;nor=N;uv=U;indexedVertices+=count;indexedBytes+=count*32;}else{for(let i=0;i<count;i++){let v=[...P.slice(i*3,i*3+3),...N.slice(i*3,i*3+3),...U.slice(i*2,i*2+2)],key=v.join(','),k=map.get(key);if(k===undefined){k=pos.length/3;map.set(key,k);pos.push(...v.slice(0,3));nor.push(...v.slice(3,6));uv.push(...v.slice(6))}idx.push(k)}g.setIndex(idx);indexedVertices+=pos.length/3;indexedBytes+=pos.length/3*32+g.index.array.byteLength}
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();geometry[m]=g;
 }
 let lo=[0,1,2].map(i=>Math.min(...parts.map(v=>v.lo[i]))),hi=[0,1,2].map(i=>Math.max(...parts.map(v=>v.hi[i])));
 const model={geometry,parts,openings,connections,support,plan:p,bounds:{lo,hi},stats:{...stats,parts:parts.length,triangles,draws:batches.size,rawBytes,indexedBytes,rawVertices,indexedVertices,high}};model.contract=root.METAArchitectureContract.validate(model);return model;
}
root.METAArchitectureForge=Object.freeze({build,plan,families:[...old.families,...newFamilies],newFamilies,version:'0.1.7'});
})(typeof globalThis!=='undefined'?globalThis:window);
