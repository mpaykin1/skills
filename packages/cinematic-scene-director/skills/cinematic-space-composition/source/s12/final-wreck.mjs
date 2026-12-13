// S12. Foreground fracture collar. New hollow, rigid geometry on the starboard side of *normalized* S06.
// Coordinate system = extraNormalize('S06',buildGroupD('S06',high)); share S06 model transform unchanged.
// Angular holes are real openings. Nothing here replaces any triangle of the approved S06.
export function buildS12FinalWreck(high=true){
 const o=[],a=(v,w)=>[v[0]+w[0],v[1]+w[1],v[2]+w[2]],s=(v,w)=>[v[0]-w[0],v[1]-w[1],v[2]-w[2]],k=(v,t)=>[v[0]*t,v[1]*t,v[2]*t],ler=(v,w,t)=>a(v,k(s(w,v),t)),dot=(v,w)=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2],cr=(v,w)=>[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]],unit=v=>k(v,1/(Math.hypot(...v)||1));
 function T(p,q,r,m){let n=cr(s(q,p),s(r,p)),l=Math.hypot(...n);if(l<1e-8)return;n=k(n,1/l);for(const v of [p,q,r])o.push(...v,...n,m)}
 function Q(p,q,r,t,m){T(p,q,r,m);T(p,r,t,m)}
 function spar(p,q,w,h,m,wq=w,hq=h){let xx=unit(s(q,p)),zz=unit(cr(xx,Math.abs(xx[1])>.91?[0,0,1]:[0,1,0])),yy=cr(zz,xx);function rim(v,W,H){return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,t])=>a(v,a(k(zz,u*W*.5),k(yy,t*H*.5))))}let f=rim(p,w,h),b=rim(q,wq,hq);Q(f[3],f[2],f[1],f[0],m);Q(...b,m);for(let j=0;j<4;j++)Q(f[j],f[(j+1)%4],b[(j+1)%4],b[j],m)}
 // A bent open-ended channel section, with flanges on either side. Its torn end is not a solid primitive.
 function curved(path,w,h,mat,oxide=false){const N=path.length;let left=[],right=[],lp=[],rp=[];for(let i=0;i<N;i++){let tang=unit(s(path[Math.min(N-1,i+1)],path[Math.max(0,i-1)])),z=unit(cr(tang,[0,1,0])),y=unit(cr(z,tang));if(Math.hypot(...z)<.001){z=[1,0,0];y=unit(cr(z,tang))}let t=i/(N-1),W=w*(1-.64*t),H=h*(1-.44*t),l=a(path[i],k(z,-W*.5)),r=a(path[i],k(z,W*.5));left.push(l);right.push(r);lp.push(a(l,k(y,H)));rp.push(a(r,k(y,H*(i===N-1?.41:1))))}
  for(let i=0;i<N-1;i++){let j=i+1;Q(left[i],right[i],right[j],left[j],mat);Q(left[i],left[j],lp[j],lp[i],i===N-2&&oxide?3:mat);Q(right[i],rp[i],rp[j],right[j],i===N-2&&oxide?3:2);if(high){let hl=ler(lp[i],left[i],.26),hr=ler(rp[i],right[i],.26),hl2=ler(lp[j],left[j],.26),hr2=ler(rp[j],right[j],.26);Q(lp[i],lp[j],a(hl2,k(s(right[j],left[j]),.12)),a(hl,k(s(right[i],left[i]),.12)),2);Q(rp[i],a(hr,k(s(left[i],right[i]),.12)),a(hr2,k(s(left[j],right[j]),.12)),rp[j],2);}}
 }
 // Long backdrop side armour. Obliquely overlapping skins, not a solid wall: the missing forward face
 // reveals a real deep trough between the outboard rib cage and the old pressure hull.
 const spineX=[-.95,-.77,-.59,-.32,-.05,.25,.54,.76,.95];
 function side(x){const w=1-x*x;return [x,-.076+.144*x+.036*Math.cos(3.5*x),.082+.258*w+.032*Math.sin(6*x)]}
 function lip(x,sideIndex){let p=side(x),wy=1-x*x;return a(p,[[0,.178+.039*wy,-.102-.044*wy],[.012,.112+.04*wy,.025],[.025,-.033,.155+.022*wy],[.002,-.158-.036*wy,.112],[0,-.19,-.014]][sideIndex])}
 for(let i=0;i<spineX.length-1;i++){
   let x=spineX[i],y=spineX[i+1],gap=.003,offset=i%2?.012:.002;let A=x+gap,B=y-gap;
   for(let z=0;z<4;z++){
    if((i<3&&(z===1||z===2))||(i===4&&z===2)||(i===2&&z===3))continue;
    let P=lip(A,z),R=lip(B,z),S=lip(B,z+1),U=lip(A,z+1);let dz=[0,0,offset];P=a(P,dz);R=a(R,dz);S=a(S,dz);U=a(U,dz);
    // Ragged flank ports between shutter plates cut into their far edge, creating irregular negative space.
    if(z===1&&(i===3||i===5)){let t=ler(R,S,.46),notch=a(ler(t,P,.35),[0,.003,-.018]);T(P,R,t,2);Q(P,t,notch,U,0);T(U,notch,ler(U,S,.60),0)}else Q(P,R,S,U,z===0?(i%3?2:0):z===1?0:2);
    if(z===0||high&&z===2){let m=unit(cr(s(R,P),s(U,P))),D=k(m,-.014);Q(P,U,a(U,D),a(P,D),i%4?2:3);Q(R,a(R,D),a(S,D),S,0)}
    if(high&&z===0&&i>1){let a1=ler(P,U,.08),a2=ler(R,S,.08),c1=ler(P,U,.21),c2=ler(R,S,.21);Q(a(a1,[0,.006,0]),a(a2,[0,.006,0]),a(c2,[0,.006,0]),a(c1,[0,.006,0]),i===4?1:2);}
   }
 }
 // Sheet coordinate: u along the transverse broken edge, v along the bent sheet from its captive end to the tear.
 // Each one has an individual fold line, profile and torn tabs; separated spans preserve skyline openings.
 function leaf(from,to,profile,dy,dz,sweep,base,mat,tag){
  function pos(u,v){let x=from+(to-from)*u,p=side(x),f=Math.max(0,(v-.39)/.61),h=dy*(.33*v+.67*f),ext=dz*(.78*Math.min(v/.45,1)+.22*f),ax=sweep*(.26*v+.74*f)+.023*Math.sin(u*4+tag)*v;
   return [p[0]+ax,p[1]+base+h+.017*Math.sin(1.8*u+tag)*v,p[2]-.055+ext+.021*Math.sin(4*u+tag)*f]}
  const count=profile.length,front=[],back=[],layers=high?[0,.23,.40,1]:[0,.40,1],end=layers.length-1;
  for(let j=0;j<layers.length;j++){let f=layers[j];front[j]=[];back[j]=[];for(let i=0;i<count;i++){let [u,H]=profile[i],V=j===end?H:f*Math.min(1,H*.94),p=pos(u,V);front[j].push(p);back[j].push(a(p,[.004,-.008-.004*(1-V),-.011]));}}
  for(let j=0;j<end;j++)for(let i=0;i<count-1;i++){let n=i+1;Q(front[j][i],front[j+1][i],front[j+1][n],front[j][n],j===0?0:mat);Q(back[j][n],back[j+1][n],back[j+1][i],back[j][i],0);if(i===0)Q(front[j][i],back[j][i],back[j+1][i],front[j+1][i],2);if(i===count-2)Q(front[j][n],front[j+1][n],back[j+1][n],back[j][n],2)}
  for(let i=0;i<count-1;i++)Q(front[end][i],back[end][i],back[end][i+1],front[end][i+1],(i+tag)%4===0?3:2);
  if(high){ // Raised turned lips are continuous across each unbroken section, never laser-like outlines.
    let stripe=layers.length-2;for(let i=0;i<count-1;i++){let p=front[stripe][i],q=front[stripe][i+1],r=front[end][i+1],t=front[end][i];Q(a(p,[0,.001,.002]),a(q,[0,.001,.002]),a(ler(q,r,.067),[0,.001,.002]),a(ler(p,t,.067),[0,.001,.002]),tag%4?2:1)}
    for(const u of [.23,.74]){let p=pos(u,.17),q=pos(u,.75);spar(a(p,[0,-.003,-.015]),a(q,[0,-.003,-.015]),.014,.016,2,.009,.012)}
  }
 }
 // Matte graphite plate backs dominate the right half; only the torn/sun-facing facets pick up steel light.
 leaf(-.86,-.64,[[0,.30],[.19,.71],[.30,.62],[.45,1.06],[.60,.88],[.68,.91],[1,.36]],.30,.24,-.12,.11,2,1);
 leaf(-.67,-.51,[[0,.38],[.17,.75],[.39,1.17],[.49,.62],[.69,.54],[.87,.83],[1,.46]],.37,.15,-.084,.13,0,2);
 leaf(-.47,-.30,[[0,.33],[.22,1.08],[.31,1.0],[.51,.64],[.68,.79],[.86,.49],[1,.54]],.54,.21,-.102,.14,2,3);
 leaf(-.255,-.074,[[0,.42],[.12,.74],[.37,.67],[.49,.96],[.71,.86],[1,.35]],.31,.16,-.055,.14,0,4);
 leaf(-.063,.075,[[0,.33],[.15,.83],[.34,1.08],[.53,.74],[.73,.49],[.86,.65],[1,.39]],.49,.18,-.065,.13,2,5);
 leaf(.125,.344,[[0,.41],[.16,.69],[.34,.58],[.56,.94],[.72,.96],[.84,.74],[1,.62]],.34,.195,-.08,.135,0,6);
 // The big folded ear subtends far more skyline than its neighbouring teeth, as in the fly-past.
 leaf(.351,.920,[[0,.40],[.09,.63],[.17,.56],[.23,.82],[.34,1.07],[.48,.98],[.67,.95],[.82,.87],[.93,.68],[1,.52]],.53,.28,-.18,.13,0,8);
 // Two planes folded back across the large ear give a weighty solid near-field mass rather than a thin grille.
 for(let j=0;j<2;j++){let x=.39+j*.20;let p=side(x),q=side(x+.19),A=a(p,[0,.11,-.08]),B=a(q,[.03,.14,-.06]),C=a(q,[-.05,.44,.15]),D=a(p,[-.09,.43,.15]);Q(A,D,C,B,0);Q(D,a(D,[-.02,.016,-.012]),a(C,[-.02,.016,-.012]),C,2)}
 // Three broken hoop-stiffeners with different radii, bends, and one opposing hook. Genuine open C sections.
 const ribs=[
 [[-.67,-.135,.24],[-.77,-.073,.43],[-.87,.005,.54],[-.955,.088,.59],[-1.045,.185,.55],[-1.068,.254,.48]],
 [[-.30,-.082,.31],[-.36,-.003,.48],[-.44,.12,.575],[-.56,.206,.607],[-.64,.285,.592],[-.706,.346,.516]],
 [[.13,-.071,.29],[.065,.013,.50],[-.025,.101,.606],[-.076,.218,.619],[-.107,.321,.583],[-.082,.373,.532]]
 ];
 for(let i=0;i<ribs.length;i++){let path=ribs[i];curved(path, i===0?.073:.049,i===0?.036:.023,2,i!==0);if(high){for(let j=0;j<3;j++){let A=path[j],B=path[j+1],x=ler(A,B,.46);spar(a(x,[.005,-.006,-.007]),a(x,[.041,.016,-.014]),.015,.012,j===0?3:2);}}}
 // Box-girder sheared at two levels: unsupported last bays have no solid infill; tips are unequal.
 let G=[[-.81,-.18,.27],[-.64,-.107,.45],[-.43,-.048,.535],[-.155,.031,.584]],H=[[-.84,-.23,.32],[-.66,-.179,.508],[-.439,-.116,.592],[-.187,-.021,.641]];
 for(let i=0;i<3;i++){spar(G[i],G[i+1],.023,.029,2);spar(H[i],H[i+1],.021,.023,i===1?3:2);spar(G[i],H[i+1],.010,.013,2);if(high)spar(H[i],G[i+1],.010,.013,3)}
 spar(G[3],[-.092,.051,.61],.023,.026,2,.005,.006);spar(H[3],[-.148,-.018,.647],.021,.021,3,.007,.007);
 // Severed narrow ribs rise from *actual* intersections of old S06 ribs, with kinked rather than straight tips.
 const spikes=[[-.73,.10,.28,-.15,.27,.02],[-.52,.09,.33,-.10,.38,.055],[-.31,.12,.34,-.052,.40,.075],[-.18,.13,.34,-.092,.26,.034],[.04,.15,.35,-.026,.43,.052],[.26,.17,.31,-.03,.23,.08],[.53,.19,.25,-.079,.25,.075]];
 for(let i=0;i<spikes.length;i++){let [x,y,z,dx,dy,dz]=spikes[i],P=[x,y,z],M=[x+dx*.44,y+dy*.63,z+dz*.8],V=[x+dx,y+dy,z+dz];spar(P,M,i%2?.022:.028,.025,2,.015,.018);spar(M,V,.016,.018,i%3?0:3,.004,.004)}
 // Registered tabs connect the collar to upper and lower webs of the original wreck. Deliberately unlit.
 for(const x of [-.72,-.48,-.26,.02,.30,.58,.75]){let p=side(x);spar(a(p,[.0,.08,-.11]),a(p,[.015,-.01,.12]),.034,.039,2,.023,.031);if(high)spar(a(p,[.05,.050,-.09]),a(p,[.04,-.102,.101]),.016,.020,3,.012,.017);}
 return new Float32Array(o);
}
