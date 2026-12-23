const makeDollKit=(()=>{
/* Original volumetric doll works. +Z faces the walking aisle. No source images, video, extra driver,
   external dependencies or time source. Mount onto a measured chassis; do not stretch the anatomy. */
function makeDollKit(T,parent,placements=[],opts={}){
 if(!T?.InstancedMesh || !parent?.add)throw Error('DollKit needs the existing THREE namespace and scene/group');
 const root=new T.Group();root.name='Chassis-mounted porcelain works';let disposed=false,style='horror',clock={value:0},amplitude={value:1};parent.add(root);
 const TA=Math.PI*2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n;};
 const handRail=opts.handRail==='calender-output-guide-v1';
 if(handRail&&(!Array.isArray(placements)||placements.length!==1||placements[0].id!=='laundry-calender-crown'||placements[0].room!=='laundry'||!opts.authoredProfile||opts.varyAssembly!==false))
  throw Error('Hand carrier must bind to original signed laundry calender');
 const roles=['head','jointed-arm','legs','loose-hands','ocular-jars','ocular-tray','winged-mask'];
 const defaultLayouts=[
  {name:'split nave',head:[-.23,2.58,.18],arm:[-.82,1.88,.16],legs:[.65,1.10,.15],hands:[-.03,1.52,.27],jars:[-.68,1.03,.12],tray:[-.64,.40,.13],mask:[.13,.29,.25],jarsWide:false,armSide:-1},
  {name:'diagonal reliquary',head:[.34,2.41,.19],arm:[.77,1.82,.15],legs:[-.63,1.40,.14],hands:[.20,1.21,.24],jars:[-.30,2.14,.13],tray:[.63,.59,.10],mask:[-.25,.30,.24],jarsWide:true,armSide:1},
  {name:'double gallery',head:[.04,2.63,.13],arm:[-.65,2.19,.12],legs:[.49,1.39,.16],hands:[-.57,1.32,.20],jars:[.65,2.11,.12],tray:[-.56,.67,.16],mask:[.24,.26,.22],jarsWide:false,armSide:-1}
 ];
 // Optional authored mounting table. Reuse anatomy, authored sockets and LOD meshes;
 // never move an existing default preset or scale anatomy nonuniformly.
 const socketNames=['head','arm','legs','hands','jars','tray','mask'];
 const layouts=opts.authoredLayouts??(opts.authoredProfile?defaultLayouts.map((d,i)=>opts.authoredProfile[i]??d):defaultLayouts);
 if(!Array.isArray(layouts)||layouts.length!==3||layouts.some(a=>!a||typeof a.name!=='string'||!a.name||
   ![1,-1].includes(a.armSide)||typeof a.jarsWide!=='boolean'||socketNames.some(k=>!Array.isArray(a[k])||a[k].length!==3||
    !a[k].every(Number.isFinite)||Math.abs(a[k][0])>1.13||a[k][1]<.13||a[k][1]>3.09||Math.abs(a[k][2])>.85)))
   throw Error('Incomplete mounted doll profile; all 7 sockets across 3 layouts are required');
 function makeAtlas(){
  const tile=64,W=tile*4,H=tile*2,data=new Uint8Array(W*H*4);
  const rnd=(x,y,k)=>{let n=Math.imul(x+41,1597334677)^Math.imul(y+69,3812015801)^Math.imul(k+1,2246822507);n=Math.imul(n^(n>>>16),2246822507);return ((n^(n>>>13))>>>0)/4294967296;};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const j=(x>>6)+(y>>6)*4,u=(x%64)/64,v=(y%64)/64,noise=rnd(x,y,j),p=(y*W+x)*4;
   let lum=1,dr=1,dg=1,db=1;
   if(j===0){let a=10,b=10;const gx=u*5+1.1,gy=v*5+1.3,ix=Math.floor(gx),iy=Math.floor(gy);
    for(let h=-1;h<=1;h++)for(let k=-1;k<=1;k++){const tx=ix+k,ty=iy+h,dx=gx-tx-.12-.76*rnd(tx,ty,4),dy=gy-ty-.12-.76*rnd(tx,ty,6),d=dx*dx+dy*dy;if(d<a){b=a;a=d;}else if(d<b)b=d;}
    let seam=clamp((.099-(b-a))/.099,0,1)*(.5+.5*Math.sin(u*5-v*6+.7)**2);lum=.90+.095*noise-.38*seam;dg-=.055*seam;db-=.11*seam;
   } else if(j===3){lum=(.67+.23*noise)*((x%3===0||y%3===0)?.83:1);dg=.96;db=.94;}
   else if(j===1||j===2||j===7){let pits=clamp((Math.sin(u*21+Math.sin(v*13))*Math.sin(v*19+u*6)-.48)*2,0,1);lum=.84+.13*noise-.22*pits;if(j===2){dr-=.26*pits;db-=.06*pits;}}
   else lum=.95+.05*noise;
   data[p]=Math.max(0,Math.min(255,Math.round(255*lum*dr)));data[p+1]=Math.max(0,Math.min(255,Math.round(255*lum*dg)));data[p+2]=Math.max(0,Math.min(255,Math.round(255*lum*db)));data[p+3]=255;
  }
  const tex=new T.DataTexture(data,W,H,T.RGBAFormat);tex.name='Porcelain works · parametric material atlas';tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
 }
 const shared=opts.sharedTexture??null;
 if(shared&&(!shared.isDataTexture||shared.image?.width!==256||shared.image?.height!==128||shared.name!=='Porcelain works · parametric material atlas'))throw Error('Incompatible porcelain atlas');
 const atlas=shared??makeAtlas();const C={
 bone:[0,0xc9ad92],pale:[0,0xe4cbaa],chip:[0,0x998875],wall:[1,0x21251f],char:[4,0x201819],suture:[4,0x57392d],iron:[1,0x4b4940],brass:[7,0xa3854e],copper:[2,0x9d6348],cloth:[3,0x827868],rag:[3,0x655d51],red:[4,0x5e352f],ash:[4,0x87897d],iris:[6,0x719486],white:[6,0xb9b6a0],spec:[6,0xe9e6d6],amber:[5,0xffac48],lens:[5,0xd78633],glass:[6,0x8eb7a2]};
 if(handRail){C.guideDark=[9,0x765e3c];C.guideWorn=[18,0xc5a476];}
 const lin={};for(const [k,[tile,rgb]] of Object.entries(C)){let col=new T.Color(rgb);lin[k]=[tile,col.r,col.g,col.b];}
 const parts=[['head','head'],['arm','jointed-arm'],['legs','legs'],['hands','loose-hands'],['jars','ocular-jars'],['tray','ocular-tray'],['mask','winged-mask']];
 const verts=(s,a,b)=>s.map((v,i)=>v+a[i]*b),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=v=>v.map(q=>q/(Math.hypot(...v)||1)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function recipe(variant,low){
  const L=layouts[variant],bucket=()=>({p:[],u:[],c:[],s:[],m:[],j:[],ix:[]}),solid=bucket(),clear=bucket();let out=solid,socket=[0,0,0],pin=[0,0,0,0],joint=[0,0,0,0],sy=1,sx=1,sz=1,origin=[0,0,0];const tags={},tr=()=>out.ix.length/3;let handRanges=null,legRanges=null;
  function point(v){return [v[0]*sx+origin[0],v[1]*sy+origin[1],v[2]*sz+origin[2]];}
  function put(v,u,w,paint){const q=point(v),k=lin[paint];let i=out.p.length/3;out.p.push(...q);out.u.push((((k[0]%8)%4)+.025+.95*clamp(u,0,1))/4,(((k[0]%8)>>2)+.025+.95*clamp(w,0,1))/2);out.c.push(k[1],k[2],k[3]);out.s.push(...socket,k[0]);out.m.push(...pin);out.j.push(...joint);return i;}
  function tris(a,b,c,d){out.ix.push(a,b,c);if(d!=null)out.ix.push(a,c,d);}
  function blade(points,paint,uv){const ids=points.map((v,i)=>put(v,(uv||[[0,0],[0,1],[1,1],[1,0]])[i][0],(uv||[[0,0],[0,1],[1,1],[1,0]])[i][1],paint));tris(...ids);}
  // Ascending latitudinal strips with authored profiles, positive-Z relief for cheeks, lips and face.
  function lathe(center,rings,seg,paint,relief){const [x,y,z]=center;let start=out.p.length/3;
   for(let j=0;j<rings.length;j++){const [h,w,d,shift=0]=rings[j];for(let i=0;i<=seg;i++){let a=i/seg*TA,S=Math.sin(a),K=Math.cos(a),q=[x+w*K,y+h,z+d*S+shift];if(relief)q=relief(q,K,S,j);put(q,i/seg,j/(rings.length-1),paint);}}
   for(let k=0;k<rings.length-1;k++)for(let i=0;i<seg;i++){const a=start+k*(seg+1)+i;tris(a,a+seg+1,a+seg+2,a+1);}}
  function ball(p,ax,ay,az,m,n=low?6:10,l=low?4:6){if(low){n=Math.min(n,6);l=Math.min(l,3);}const r=[];for(let j=0;j<=l;j++){const b=-Math.PI/2+Math.PI*j/l,rr=Math.max(.016,Math.cos(b));r.push([ay*Math.sin(b),ax*rr,az*rr]);}lathe(p,r,n,m);}
  function tube(A,B,r0,r1,m,num=low?5:7){if(low)num=Math.min(num,4);const n=norm(sub(B,A)),U=norm(cross(Math.abs(n[1])>.82?[1,0,0]:[0,1,0],n)),V=cross(U,n),s=out.p.length/3;
   for(let i=0;i<=num;i++){const a=i/num*TA,off=U.map((q,k)=>q*Math.cos(a)+V[k]*Math.sin(a));put(verts(A,off,r0),i/num,0,m);put(verts(B,off,r1),i/num,1,m);}
   for(let i=0;i<num;i++)tris(s+i*2,s+i*2+1,s+i*2+3,s+i*2+2);
  }
  function wire(pts,r,m,n=low?4:5){for(let i=1;i<pts.length;i++)tube(pts[i-1],pts[i],r,r,m,n);}
  function web(P,m){for(let i=2;i<P.length;i++)blade([P[0],P[i-1],P[i]],m);}
  function ring(p,rx,ry,zoff,r,m,count=low?12:22){let a=[p[0]+rx,p[1],p[2]];for(let k=1;k<=count;k++){let t=k/count*TA,b=[p[0]+rx*Math.cos(t),p[1]+ry*Math.sin(t),p[2]+zoff*Math.sin(2*t)];tube(a,b,r,r,m,low?4:5);a=b;}}
  function box(x,y,z,w,h,d,m){const p=(i,j,k)=>[x+w*i/2,y+h*j/2,z+d*k/2];for(const pts of [[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1)],[p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1)],[p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)],[p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)],[p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)]])blade(pts,m);}
  function motion(p,kind,fn){const old=pin;pin=[...point(p),kind];fn();pin=old;}
  function second(p,kind,fn){const old=joint;joint=[...point(p),kind];fn();joint=old;}
  function scale(r,center,fn){const olds=[sx,sy,sz],old=origin;origin=point(center);sx*=r;sy*=r;sz*=r;fn();[sx,sy,sz]=olds;origin=old;}
  function notary(id){tags[id]=[out.p.length/3,tr()];}
  // Stylised infant-doll head, intentionally nonhuman machinery: muzzle and zygomatic planes have actual depth.
  function skull(){const bands=[
    [-.313,.039,.048,.058],[-.289,.116,.128,.060],[-.240,.184,.167,.047],[-.169,.231,.193,.021],[-.079,.262,.213,.005],
    [.00,.272,.221,0],[.100,.279,.215,0],[.204,.262,.196,-.005],[.283,.207,.154,-.010],[.328,.132,.109,-.013],[.361,.025,.04,-.012]
   ];lathe([0,.02,0],bands.filter((_,i)=>!low||![2,5,7].includes(i)),low?12:24,'bone',(v,K,S)=>{if(S>.22&&v[1]<-.02&&v[1]>-.15)v[2]+=.03*Math.abs(K)*S**2;return v;});
   // Surface-following tapered fissures, not tubes floating in front of the face.
   function skin(x,y){let k=1;while(k<bands.length-1&&bands[k][0]+.02<y)k++;let a=bands[k-1],b=bands[k],t=clamp((y-.02-a[0])/(b[0]-a[0]),0,1),rad=(a[1]+(b[1]-a[1])*t),dep=a[2]+(b[2]-a[2])*t,shift=a[3]+(b[3]-a[3])*t;return [x,y,shift+dep*Math.sqrt(Math.max(.025,1-(x/rad)**2))+(y<-.02&&y>-.15?.027*Math.abs(x/rad):0)+.003];}
   function fissure(P,w,m='suture'){for(let i=1;i<P.length;i++){let [x,y]=P[i-1],[u,v]=P[i],f=1-.62*(i-1)/P.length;const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)||1,n=-dy/len*w*f,h=dx/len*w*f;blade([skin(x+n,y+h),skin(u+n*.70,v+h*.70),skin(u-n*.70,v-h*.70),skin(x-n,y-h)],m);}}
   fissure([[-.153,.275],[-.120,.214],[-.143,.170],[-.106,.135],[-.115,.093]],.0055,'char');
   fissure([[-.139,.170],[-.181,.158],[-.199,.089],[-.232,.061]],.0033);
   fissure([[-.121,.211],[-.076,.240],[-.059,.283],[-.019,.311]],.0029);
   fissure([[.085,.299],[.068,.239],[.101,.211],[.072,.166],[.096,.109]],.0036,'char');
   fissure([[.098,.212],[.132,.189],[.166,.198],[.188,.157]],.0030);
   fissure([[.185,-.032],[.175,-.070],[.202,-.095],[.173,-.133],[.174,-.174]],.006,'suture');
   if(!low){fissure([[.17,-.132],[.128,-.157],[.100,-.218]],.0024);fissure([[-.13,-.040],[-.152,-.092],[-.144,-.143],[-.165,-.162]],.0033);fissure([[-.063,-.191],[-.038,-.210],[-.049,-.250],[.006,-.267]],.0025);}
   for(const dir of [-1,1]){const x=dir*.116,y=.018,z=.201;
    ball([dir*.244,-.007,-.006],.054,.085,.044,'bone',low?6:8);ball([dir*.257,-.007,.024],.019,.045,.021,'suture',6,4);
    ball([x,y,z-.012],.089,.078,.044,'suture',low?8:14);ball([x,y,z+.009],.070,.065,.035,'char',8,5);
    if(dir<0){ball([x,y+.001,z+.021],.055,.052,.048,'white');ball([x-.003,y+.004,z+.061],.034,.035,.018,'iris');ball([x-.007,y+.006,z+.079],.009,.011,.004,'ash',8,4);
    }else{ring([x,y,z+.034],.060,.058,.006,.009,'brass',low?8:14);ball([x,y,z+.037],.039,.039,.029,'lens',low?8:12);ball([x-.003,y,z+.064],.011,.012,.004,'char');if(!low)for(let j=0;j<9;j++){const a=j*TA/9;wire([[x+.047*Math.cos(a),y+.048*Math.sin(a),z+.048],[x+.053*Math.cos(a),y+.053*Math.sin(a),z+.045]],.0033,'iron',4);}}
    ball([x-.012,y+.020,z+(dir<0?.077:.061)],.008,.008,.004,'spec',5,3);
    // Eyelid rim is attached to a recessed socket, rather than a full cartoon outline.
    wire([[x-.077,y+.022,z+.010],[x-.060,y+.057,z+.027],[x-.018,y+.073,z+.041],[x+.018,y+.076,z+.041],[x+.062,y+.041,z+.021]],.012,'chip');
    if(!low)wire([[x-.054,y-.036,z+.011],[x-.016,y-.062,z+.022],[x+.022,y-.057,z+.025],[x+.062,y-.031,z+.015]],.007,'chip');
   }
   lathe([.000,-.072,.205],[[-.059,.028,.018,.032],[-.034,.061,.039,.044],[-.009,.049,.052,.041],[.06,.025,.024,.005],[.102,.021,.014,-.022]],low?8:12,'pale');
   for(const d of [-1,1])ball([d*.033,-.108,.263],.016,.010,.007,'char',6,3);
   ball([.002,-.157,.224],.054,.035,.023,'char');wire([[-.050,-.151,.234],[-.021,-.131,.244],[.001,-.138,.249],[.024,-.132,.242],[.050,-.156,.234]],.012,'red');
   wire([[-.047,-.163,.230],[-.021,-.187,.238],[.002,-.189,.241],[.031,-.179,.237],[.046,-.162,.232]],.011,'red');
   if(!low)for(const x of [-.015,.002,.017])box(x,-.143,.246,.009,.007,.005,'chip');
   // A real incomplete pleated cap spans upper and rear skull; an irregular scalloped edge, not a paper card.
   const s=out.p.length/3,N=low?18:34,S=low?3:6;for(let k=0;k<=S;k++)for(let i=0;i<=N;i++){
    let t=i*TA/N,h=k/S,front=Math.sin(t),left=(1-Math.cos(t))*.5,phi=.06+(1.40+.27*left-.45*front+.075*Math.sin(t*7)+.055*Math.sin(t*13))*h,rr=1+.077*Math.sin(11*t+2*h)*h;
    put([.310*Math.sin(phi)*Math.cos(t)*rr-.017*h,.059+.356*Math.cos(phi),.000+.263*Math.sin(phi)*Math.sin(t)*rr],i/N,h,(i&3)===2?'rag':'cloth');
   }for(let k=0;k<S;k++)for(let i=0;i<N;i++){let j=s+k*(N+1)+i;tris(j,j+1,j+N+2,j+N+1);}
   // Uneven hanging, frayed hair-cloth at the temple. A different silhouette from either side.
   for(let k=0;k<(low?3:7);k++){let t=k/(low?2:6),x=-.230-t*.061,y=.209-.095*t,z=.153-.087*t;web([[x,y,z],[x-.033,y+.016,z-.018],[x-.084,y-.103,z-.043],[x-.098,y-.173-.028*Math.sin(k*2),z-.013],[x-.049,y-.143,z+.006],[x-.035,y-.086,z+.014]],k%2?'cloth':'rag');
    if(!low)wire([[x-.027,y-.013,z+.002],[x-.068,y-.091,z-.015],[x-.083,y-.176,z-.006]],.0036,'rag',4);}
   web([[.242,.19,.074],[.292,.174,.016],[.297,.033,.015],[.264,.006,.043],[.249,.098,.054]],'cloth');
  }
  function hand(p,scaleV,dir=1,turn=.0){scale(scaleV,p,()=>{
   lathe([0,-.049,0],[[-.084,.032,.022],[-.065,.050,.027],[-.025,.063,.032],[.035,.056,.031],[.093,.030,.026]],low?7:11,'bone');
   const lengths=[.116,.136,.127,.103];for(let i=0;i<4;i++){const x=dir*((i-1.5)*.028),y=-.104+(i===3?.012:0),l=lengths[i],s=(i-1.5)*.008*dir;let a=[x,y,0],b=[x+s,y-l*.55,.020+turn],d=[x+s*1.1,y-l,.042+turn];tube(a,b,.016,.013,'pale',low?4:6);tube(b,d,.013,.009,'bone',low?4:6);if(!low)ball(d,.011,.013,.010,'bone',5,3);}
   const t=[dir*.052,-.025,.017],u=[dir*.089,-.050,.029],v=[dir*.095,-.091,.050];tube(t,u,.021,.017,'pale',low?4:6);tube(u,v,.017,.010,'bone',low?4:6);
  });}
  function calenderHands(){
   // Only this physically sampled crown seat is used. mm/pose choices are in
   // the final isotropic doll frame; the original Day mesh is kept separately.
   const direction=L.armSide,spread=variant===0?.188:variant===1?.172:.195;
   const lugs=[[-spread-.006,.068,.036,-1,.99],[.014,.042,.048,1,1.0],[spread+(variant===1?.054:0),.078,.027,1,.94]];
   function tendon(rows,n,material){
    const q=out.p.length/3;
    for(let j=0;j<rows.length;j++){
     const [x,y,z,rad,depth]=rows[j],P=[x,y,z],A=rows[Math.max(0,j-1)],B=rows[Math.min(j+1,rows.length-1)],
      axis=norm([B[0]-A[0],B[1]-A[1],B[2]-A[2]]),U=norm(cross(axis,[0,0,1])),V=cross(U,axis);
     for(let i=0;i<n;i++){
      const a=TA*i/n,co=Math.cos(a)*rad,si=Math.sin(a)*depth;
      put(P.map((p,k)=>p+U[k]*co+V[k]*si),i/n,j/(rows.length-1),typeof material==='function'?material(j,i):material);
      if(j){const a=q+(j-1)*n+i,b=q+(j-1)*n+(i+1)%n;tris(a,b,b+n,a+n);}
     }
    }
   }
   function palm(P,sz,side,pose){
    scale(sz,P,()=>{
     const flex=[.10,.47,.24,.35][pose],roll=[-.125,.080,.19,.37][pose];
     lathe([0,-.041,0],[
      [-.098,.036,.025],[-.070,.070,.035],[-.035,.079,.041],[.015,.064,.037],[.061,.045,.031],[.093,.028,.023]
     ],low?6:8,'bone',([x,y,z],c,s,j)=>[x+.019*(j/5-.5)*side,y,z+x*roll+.007*s*(1-j/5)]);
     for(let i=0;i<4;i++){
      const u=(i-1.5),x=side*u*.037,y=-.115+(i===3?.011:i===0?.006:0),len=[.141,.178,.160,.124][i]*[1,.88,1.04,.93][pose],
       ds=side*u*[.020,.006,.021,.016][pose],base=x*roll+.009,
       dep=flex*(i%2?.141:.108),peak=(i===0||i===3)?.0160:.0190, tip=side*(pose===1?.014:0),rib=i===2&&pose===2;
      const shape=[[x,y+.022,base,peak*.83,.81*peak],
       [x,y,base,peak,peak*.83],[x+ds*.23,y-len*.35,base+dep*.40,peak*.89,peak*.77],
       [x+ds*.62+tip,y-len*.67,base+dep*.82+(rib?.006:0),peak*.71,peak*.64],
       [x+ds+tip,y-len,base+dep,peak*.48,peak*.46],
       [x+ds+tip,y-len-.011,base+dep-.002,.003,.003]];
      tendon(low?shape.filter((_,i)=>i!==0&&i!==2&&i!==4):shape.slice(1),low?4:6,(j,k)=>j===3&&(k===3||k===4)?'pale':j===1&&pose===1?'chip':'bone');
     }
     const thumbReach=[.103,.093,.119,.134][pose],z=.022+roll*.03;
     const thumb=[[side*.049,-.043,z,.026,.023],[side*.073,-.062,z+.015,.023,.020],
      [side*thumbReach,-.100,z+.030,.016,.016],[side*(thumbReach+.009),-.140+flex*.025,z+.050,.011,.010],
      [side*(thumbReach+.004),-.152+flex*.024,z+.050,.003,.003]];
     tendon(low?thumb.filter((_,i)=>i!==1&&i!==3):thumb,low?4:6,(j)=>j>1?'pale':'bone');
     // Small embedded stapled repair splint on one existing work glove, not a repeated whole sleeve.
     if(!low&&pose===1)wire([[-.055,-.039,.037],[-.049,-.068,.046],[-.032,-.083,.042]],.0057,'copper',4);
    });
   }
   const stub=[.528,.499,.547][variant];
   // Extruded anchored carrier rear returns to the original crown bracket,
   // using a dark shadow band plus a narrow old-atlas warm cam edge.
   box(.0,.186,-.080,stub,.054,.196,'copper');
   box(.0,.154,-.060,stub*.89,.025,.103,'iron');
   for(const h of [-1,1])tube([h*stub*.45,.174,-.137],[h*stub*.45,.174,-.018],.023,.022,'brass',6);
   for(let i=0;i<3;i++){
    const [x,y,z,sg,sc]=lugs[i],wear=(i+variant)%3;
    const hanger=[[x,.180,-.051],[x+.010*sg,.129,-.006],[x,.096,.016],[x,y+.024,z]];
    wire(hanger,.013,'brass',5);
    motion([x,.149,-.021],i+3,()=>{
     lathe([x,y+.043,z-.003],[[-.026,.038,.024],[-.015,.045,.030],[.014,.039,.030],[.022,.034,.027]],low?7:9,'copper');
     palm([x,y,z],sc,sg,wear);
    });
   }
   // The prior floating fourth hand now actually comes from an open shallow
   // service mouth. No black plate spans the opening; worn bronze walls
   // surround the original moving wrist pin.
   const X=direction*(variant===1?.280:.271),Y=-.331,w=.114,h=.077;
   const rect=[[-1,-.37],[-.89,-.91],[-.38,-1],[.67,-.92],[1,-.42],[1,.53],[.53,1],[-.65,.94],[-1,.49]];
   const A=([x,y],s,z)=>[X+w*x*s,Y+h*y*s-.008*x,z];
   for(let k=0;k<rect.length;k++){
    const u=rect[k],v=rect[(k+1)%rect.length];
    // Recess darkened behind the visible rolled rim, not a luminous panel.
    const rim=k===0||k===6?'brass':k===2||k===5?'copper':'iron';
    blade([A(u,1.08,.111),A(v,1.08,.111),A(v,.66,.128),A(u,.66,.128)],rim);
    blade([A(u,.66,.128),A(v,.66,.128),A(v,.63,.041),A(u,.63,.041)],'wall');
    blade([A(u,1.08,.111),A(v,1.08,.111),A(v,1.016,-.096),A(u,1.016,-.096)],'iron');
   }
   // One folded steel link from the existing hanger to the mouth; routed
   // behind the anatomical swing, so it cannot read as another ghost hand.
   wire([[direction*.132,.174,-.125],[direction*.274,.067,-.129],[X+direction*.052,Y+.030,-.063]],.025,'iron',6);
   wire([[direction*.145,.129,-.100],[direction*.238,-.092,-.110],[X+direction*.083,Y+.005,-.052]],.010,'brass',5);
   motion([X,Y,.009],6,()=>{
    sleeve([X,Y+.013,.039],[X+direction*.018,Y-.008,.198],.033,.030,'bone');
    palm([X+direction*.020,Y-.011,.204],.84,-direction,3);
   });
   return {hangers:lugs.map(q=>q.slice(0,3)),slot:[X,Y,w,h],modes:['long reach','guarded grip','spread','emerging grasp'],pointGroups:[3,4,5,6]};
  }

  function calenderLegGuide(){
   // Laundry's captive lower-body cassette: a split top casting and arched
   // ankle return close on the two existing legs. The rear spindle is retained.
   // This is not a second cage beside the original legs, nor another wheel.
   const W=[.248,.238,.253][variant],shift=variant===1?.012:0,K=low?5:8;
   // Under the second real roller pitch the left brass collar needs a 31 mm
   // outboard relief in its own cage frame. Move the left side of the casting
   // and its pin as a unit, not the leg or its original point/clock.
   const relief=x=>variant===1?.031*Math.min(1,Math.max(0,(-x-.100)/.106)):0;
   const At=(x,y,z)=>[x+shift-relief(x),y,z];
   const PA=[[-W,.397],[-W+.012,.468],[-.161,.493],[-.113,.491],[-.062,.529],
    [.062,.529],[.122,.484],[.175,.489],[W-.012,.460],[W,.391],[W-.042,.372],
    [.155,.383],[.128,.421],[.049,.425],[.029,.401],[-.028,.397],[-.049,.425],[-.142,.419],[-.163,.378],[-W+.041,.372]];
   const lower=[[-W-.009,-.535],[-W+.002,-.456],[-W+.045,-.449],[-.143,-.482],
    [-.065,-.483],[0,-.497],[.076,-.480],[.149,-.482],[W-.045,-.440],[W+.005,-.457],[W+.020,-.530],
    [W-.029,-.566],[.102,-.562],[.063,-.577],[-.076,-.576],[-.127,-.565],[-W+.027,-.565]];
   const holes=[[[-.147,-.512],[-.066,-.506],[.050,-.508],[.109,-.502],
    [.179,-.488],[.154,-.542],[.075,-.556],[-.065,-.558],[-.147,-.545]]];
   function rail(P,z0,z1,metal,holes=[]){
    const flat=P.concat(...holes),row=arr=>arr.map(p=>new T.Vector2(...p));
    const faces=T.ShapeUtils.triangulateShape(row(P),holes.map(row));
    const b0=out.p.length/3;
    const putFace=(z)=>{for(const [x,y] of flat)put(At(x,y,z),.5+x*1.85,.4+y*1.07,metal);};
    putFace(z1);putFace(z0);
    for(const [a,b,c] of faces){tris(b0+a,b0+b,b0+c);tris(b0+flat.length+c,b0+flat.length+b,b0+flat.length+a);}
    for(const p of [P,...holes]){
     for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length];
      blade([At(...a,z1),At(...b,z1),At(...b,z0),At(...a,z0)],j%4===1?'guideWorn':'iron');}
    }
   }
   // Old rear spindle meets a new bronze key. The shaped shelf is cut below
   // both original thigh mounts; no plate is inserted behind the vitreous skin.
   rail(PA,-.121,.046,'guideDark');
   box(shift,.454,-.169,.150,.067,.096,'guideDark');
   // Two concealed heel blocks grip the old pin tubes through their original upper returns.
   // The dissimilar y heights match the old right thigh's existing lower hinge.
   box(-.089,.433,-.063,.080,.065,.136,'guideDark');
   box(.088,.422,-.048,.080,.077,.126,'guideDark');
   rail(lower,.021,.098,'guideDark',holes);
   // Long tapered sleeves and three rim collars are geometrically joined at
   // the stepped ankle yoke. Opposite guide is deliberately open and slim.
   for(const q of [-1,1]){
    const pipeX=q*(W-.018),Z=q===1?.061:.020;const p=At(pipeX,.425,q===1?.039:Z),A=At(pipeX,-.518,q===1?.064:.037);
    tube(p,A,.015,.014,'guideWorn',K);
    const y=q===1?-.228:.183,sz=q===1?.235:.137;
    const rings=[[-.016,.022,.022],[.006,.023,.023],[.025,.027,.027],
     [sz-.026,.027,.027],[sz-.012,.036,.036],[sz+.007,.032,.031],[sz+.020,.024,.025]];
    lathe(At(pipeX,y,Z),low?rings.filter((_,i)=>![1,3,5].includes(i)):rings,K,q===1?'guideDark':'guideWorn');
    for(const Y of low?[]:[-.474]){
     const cx=pipeX+q*.023,ez=Y>0?.044:.098,r=.018;
     tube(At(cx,Y,ez-.008),At(cx,Y,ez+.016),r,r*.88,'guideDark',low?5:7);
     if(!low)blade([At(cx-.009,Y-.003,ez+.017),At(cx+.009,Y-.003,ez+.017),At(cx+.009,Y+.003,ez+.017),At(cx-.009,Y+.003,ez+.017)],'guideWorn');
    }
   }
   // Local wear highlights on genuine machined edges, from the shared atlas.
   // No change to scene lighting or the older hands' atlas properties.
   // Axial twins through the existing hip straps, not floating rivet decals.
   for(const [x,y] of [[-.089,.462],[.088,.454]]){
    const a=At(x-shift,y,.036),b=At(x-shift,y,.062);
    tube(a,b,.022,.016,'guideWorn',K);
    const P=[];
    for(let j=0;j<K;j++){const u=j*TA/K;P.push(At(x-shift+.016*Math.cos(u),y+.016*Math.sin(u),.062));}
    web(P,'guideDark');
   }
   const strips=[[[-.21,-.540],[-.154,-.556],[-.106,-.558]],[[-.064,.513],[.048,.515],[.084,.495]],[[.125,-.551],[.215,-.552],[.241,-.522]],
    [[-.203,.464],[-.164,.484],[-.123,.484]],[[.130,.473],[.174,.481],[.219,.459]]];
   for(let i=0;i<(low?3:strips.length);i++){
    const p=strips[i],z=i===0||i===2?.099:.047;
    for(let j=1;j<p.length;j++){const a=p[j-1],b=p[j],r=.006;
     blade([At(a[0],a[1]-r,z),At(b[0],b[1]-r,z),At(b[0],b[1]+r,z),At(a[0],a[1]+r,z)],'guideWorn');}
   }
   return {attachments:{crown:[shift,.454,-.201],originalHipSupportX:[-.089,.088],guideX:[At(-(W-.018),0,0)[0],At(W-.018,0,0)[0]],returnY:-.505,guideEnds:[-.505,.414]},
    boxLocal:[At(-W-.025,0,0)[0],-.604,-.218,W+.025+shift,.530,.125]};
  }

  function peeper(p,r,off=0){ball(p,r,r*.93,r*.86,'white',low?7:10);ball([p[0]+off,p[1],p[2]+r*.70],r*.61,r*.64,r*.23,'iris',low?6:9);ball([p[0]+off,p[1]+r*.02,p[2]+r*.88],r*.28,r*.32,r*.15,'char',low?5:8);if(!low)ball([p[0]+off-r*.16,p[1]+r*.25,p[2]+r],r*.11,r*.10,r*.04,'spec',5,3);}
  function jar(p,h,r,index){scale(1,p,()=>{const lowJ=-h*.5,top=h*.5;
   for(const y of [lowJ,top]){lathe([0,y,0],[[-.022,r*1.11,r*1.11],[-.008,r*1.21,r*1.21],[.015,r*1.13,r*1.13],[.022,r*1.05,r*1.05]],low?9:14,'brass');}
   out=clear;lathe([0,0,0],[[lowJ+.021,r*.87,r*.87],[lowJ+.043,r,r],[top-.049,r,r],[top-.020,r*.83,r*.83]],low?9:15,'glass');out=solid;
   for(const e of [-1,1])tube([e*r*.90,lowJ,-r*.40],[e*r*.90,top,-r*.40],.009,.009,'copper',4);
   second([0,0,0],index?9:8,()=>{peeper([-.016,h*.17,.0],r*.53,-.004);peeper([r*.18,-h*.18,-.018],r*.47,.004);});
   if(!low)wire([[-r*.60,lowJ+.033,r*.74],[-r*.71,0,r*.66],[-r*.56,top-.038,r*.77]],.005,'spec',4);
  });}
  function sleeve(a,b,r0,r1,m){tube(a,b,r0,r1,m,low?7:10);const n=norm(sub(b,a));tube(verts(a,n,.009),verts(a,n,.024),r0*1.025,r0,m==='brass'?'wall':'brass',low?7:10);}
  function limb(side,source){const [ox,oy,oz]=source;scale(1,[ox,oy,oz],()=>{let h=[0,.30,-.012],k=[side*.036,-.04,.009],ank=[side*.055,-.292,-.002];
   tube([0,.46,-.072],h,.025,.028,'brass');motion(h,side>0?4:3,()=>{
    ball(h,.068,.066,.064,'brass');lathe([side*.014,.128,-.010],[[-.143,.041,.047],[-.101,.050,.054],[-.019,.078,.084],[.076,.087,.091],[.132,.072,.073],[.157,.042,.052]],low?8:13,'bone');wire([[side*.058,.224,.057],[side*.049,.17,.073],[side*.061,.114,.074],[side*.050,.078,.067]],.0045,'suture',4);
    ball(k,.052,.047,.050,'brass');second(k,side>0?6:5,()=>{
     lathe([side*.044,-.163,.001],[[-.112,.033,.039],[-.073,.039,.045],[-.005,.054,.059],[.048,.062,.071],[.103,.046,.046]],low?7:10,'bone');
     ball(ank,.041,.036,.038,'brass');ball([ank[0]+side*.008,-.344,.048],.060,.041,.093,'bone',low?7:10);
     for(let j=0;j<(low?3:5);j++)ball([ank[0]+side*(j-2)*.018,-.349,.105-.005*Math.abs(j-1)],.018-j*.001,.015,.037-j*.002,'pale',low?4:5,3);
    });});});}
  for(const [key,role] of parts){socket=L[key];origin=socket;sx=sy=sz=1;pin=[...socket,0];joint=[...socket,0];notary(role);
   if(key==='head'){
    ring([0,.026,-.106],.297,.34,0,.029,'brass');for(const d of [-1,1]){wire([[d*.19,-.17,-.035],[d*.28,-.24,-.045],[d*.32,-.28,-.09]],.019,'iron');ball([d*.277,-.091,.002],.032,.032,.041,'brass',7,4);}
    motion([0,-.31,-.07],1,skull);
   }else if(key==='arm'){const d=L.armSide,sh=[-d*.030,.246,-.005],el=[d*.036,-.025,.042],wr=[d*.060,-.238,.102];
    wire([[-d*.16,.28,-.105],[-d*.10,.30,-.025],sh],.022,'iron');ball(sh,.061,.055,.058,'brass');
    motion(sh,2,()=>{sleeve(sh,el,.058,.039,'bone');wire([[d*.049,.133,.044],[d*.016,.101,.075],[d*.029,.058,.068]],.004,'suture',4);
     ball(el,.040,.038,.042,'brass',low?7:10);second(el,5,()=>{sleeve(el,wr,.048,.030,'bone');ball(wr,.034,.028,.033,'copper');hand(wr,.86,d,.004);});
    });
   }else if(key==='legs'){
    const origStart=out.ix.length,w=.195;box(0,.454,-.09,.44,.048,.22,'iron');for(const dd of [-1,1]){tube([dd*w,.443,-.09],[dd*w,-.49,-.09],.018,.017,'brass');tube([dd*w,-.49,-.09],[dd*w,-.49,.065],.022,.022,'copper');}
    box(0,-.489,-.007,.45,.039,.204,'brass');
    const origEnd=out.ix.length;
    limb(-1,[-.089,0,.014]);limb(1,[.088,-.027,.047]);
    if(handRail){
     const p0=out.p.length/3,i0=out.ix.length,ex=calenderLegGuide();
     legRanges={origStart,origEnd,p0,p1:out.p.length/3,i0,i1:out.ix.length,...ex};
     if((legRanges.i1-i0-origEnd+origStart)/3>(low?304:520))throw Error('Open leg guide exceeded its local casting allowance');
    }
   }else if(key==='hands'){const origStart=out.ix.length;box(0,.187,-.080,.49,.043,.158,'copper');
    for(let h=0;h<3;h++){let x=(h-1)*.133,y=.064-(h===1?.028:0);wire([[x,.17,-.042],[x,.098,.002],[x,y,.008]],.008,'brass');motion([x,.150,-.023],h+3,()=>hand([x,y,0],.69+.035*h,h===2?-1:1));}
    let d=L.armSide,x=d*.263;box(x,-.291,-.043,.150,.106,.065,'iron');box(x,-.285,-.001,.123,.066,.027,'char');
    motion([x,-.265,.008],6,()=>{sleeve([x,-.260,.003],[x+d*.052,-.262,.099],.035,.027,'bone');hand([x+d*.052,-.263,.104],.65,-d,.018);});
    if(handRail){const p0=out.p.length/3,i0=out.ix.length,what=calenderHands();
     handRanges={origStart,p0,p1:out.p.length/3,i0,i1:out.ix.length,...what};
    }
   }else if(key==='jars'){
    const w=L.jarsWide?.118:.032;const a=L.jarsWide?[[-w,-.03,0],[w,.1,-.008]]:[[-w,.165,0],[w,-.171,.008]];
    for(let k=0;k<2;k++){const b=a[k];jar(b,k?.238:.261,k?.095:.100,k);wire([[b[0],b[1]-.10,-.08],[b[0],b[1]-.10,-.156],[b[0]+.06,b[1]-.072,-.180]],.016,'iron');}
   }else if(key==='tray'){box(0,-.045,0,.305,.035,.238,'brass');box(0,-.020,.124,.318,.062,.025,'copper');for(const d of [-1,1])box(d*.143,-.002,-.005,.024,.100,.249,'brass');box(0,.017,-.118,.305,.12,.027,'iron');
    for(const [x,z,r] of [[-.082,-.012,.058],[.038,-.053,.050],[.076,.051,.055],[-.017,.054,.045]])peeper([x,.012+r*.4,z],r);
   }else if(key==='mask'){for(const d of [-1,1]){
    web([[d*.04,-.028,-.018],[d*.117,.049,-.018],[d*.252,.124,-.022],[d*.224,.063,-.016],[d*.142,.009,-.009],[d*.084,-.047,.002]],'brass');
    for(let n=0;n<3;n++)wire([[d*.076,-.023+n*.014,.0],[d*.14,.008+n*.020,.009],[d*(.215-.012*n),.063+n*.017,-.001]],.007,'copper',4);}
    scale(.39,[0,0,.015],()=>{lathe([0,0,0],[[-.225,.014,.026],[-.185,.098,.072],[-.096,.157,.128],[.047,.191,.141],[.142,.164,.117],[.202,.084,.086],[.215,.031,.02]],low?8:13,'brass');
     for(const d of [-1,1]){ball([d*.071,.028,.124],.043,.026,.016,'char',low?5:7,3);wire([[d*.035,.052,.149],[d*.105,.069,.103]],.011,'copper');}
     ball([.0,-.025,.14],.022,.048,.022,'brass');wire([[-.042,-.092,.114],[0,-.096,.13],[.042,-.092,.113]],.009,'char');});}
  }
  function finish(b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setIndex(b.ix);g.computeVertexNormals();
   // 46 bytes/vertex rather than 92. Native WebGL1/2 byte/short vertex inputs; no FP16 extension.
   const UN=(v,lim)=>v.map(n=>Math.round(clamp(n,0,1)*lim));
   g.setAttribute('normal',new T.Int8BufferAttribute(Int8Array.from(g.attributes.normal.array,n=>Math.round(clamp(n,-1,1)*127)),3,true));
   g.setAttribute('uv',new T.Uint16BufferAttribute(UN(b.u,65535),2,true));g.setAttribute('color',new T.Uint8BufferAttribute(UN(b.c,255),3,true));
   for(const [name,vals] of [['dSlot',b.s],['dPin',b.m],['dJoint',b.j]]){g.setAttribute(name,new T.Int16BufferAttribute(Int16Array.from(vals,(v,i)=>(i&3)===3?v:Math.round(v*2048)),4));}
   g.userData.dollSocketUnit=1/2048;g.computeBoundingBox();g.computeBoundingSphere();return g;}
  const pack=finish(solid),glass=finish(clear);
  function bounds(vertices,omit){
   const box=new T.Box3(),v=new T.Vector3();
   for(let i=0;i<vertices.count;i++)if(!omit.some(([a,b])=>i>=a&&i<b))box.expandByPoint(v.fromBufferAttribute(vertices,i));
   const c=box.getCenter(new T.Vector3());let radius=0;
   for(let i=0;i<vertices.count;i++)if(!omit.some(([a,b])=>i>=a&&i<b))radius=Math.max(radius,c.distanceToSquared(v.fromBufferAttribute(vertices,i)));
   return {box,ball:new T.Sphere(c,Math.sqrt(radius))};
  }
  if(!handRanges)return {solid:pack,glass,roleShapes:tags,layout:L.name,low,triangles:(solid.ix.length+clear.ix.length)/3};
  const h=handRanges,l=legRanges,ix=solid.ix,positions=pack.attributes.position;
  if(!l)throw Error('Calender guide requires the original two articulated legs');
  // One active index interval per mode, same vertex channels and atlas. Old Day
  // culling ball excludes both newer casters, including previously cached hands.
  function omit(ranges){
   let last=0,k=[];for(const [a,b] of ranges){if(a<last||b<a||b>ix.length)throw Error('Calender native range crossed an original part');k=k.concat(ix.slice(last,a));last=b;}
   return k.concat(ix.slice(last));
  }
  const old=omit([[l.i0,l.i1],[h.i0,h.i1]]),newIx=omit([[l.origStart,l.origEnd],[h.origStart,h.i0]]);
  const bx=bounds(positions,[[l.p0,l.p1],[h.p0,h.p1]]),altBounds={box:pack.boundingBox,ball:pack.boundingSphere};
  pack.setIndex(old.concat(newIx));pack.boundingSphere=bx.ball;pack.boundingBox=bx.box;pack.setDrawRange(0,old.length);
  const edited={oldCount:old.length,newCount:newIx.length,oldBound:bx,newBound:altBounds,summary:{
    sharedDraw:1,hinges:4,suspended:3,emerging:1,originalHandTriangles:(h.i0-h.origStart)/3,newHandTriangles:(h.i1-h.i0)/3,
    hangingPins:h.hangers,slot:h.slot,clockGroups:h.pointGroups,cut:[h.origStart,h.i0,h.i1]}};
  const legGuide={tag:'calender captive pairs · open bridge and eccentric guide sleeves',originalMotions:true,hips:2,ankleOpening:true,bodyDrawsAdded:0,
    originalFixingTris:(l.origEnd-l.origStart)/3,newFixingTris:(l.i1-l.i0)/3,attachments:l.attachments,boxLocal:l.boxLocal};
  return {solid:pack,glass,roleShapes:tags,layout:L.name,low,triangles:(old.length+clear.ix.length)/3,handPatch:edited,legGuide};

 }
 const glBase=`
 attribute vec4 dSlot, dPin, dJoint, dDress;
 vec3 dollDressPos(vec3 m){float a=m.x,b=(m.y-1.5)/1.6;return vec3(.094*(1.-.6*abs(a))*(a*dDress.y+b*dDress.x),.13*(a*dDress.z+b*dDress.w),.060*(a*dDress.w-b*dDress.y));}
 vec3 dollIncline(vec3 v,vec3 m){float k=.155*(m.x*dDress.w+(m.y-1.5)*.625*dDress.z),c=inversesqrt(1.+k*k);return vec3((v.x-k*v.y)*c,(k*v.x+v.y)*c,v.z);}
 
 uniform float dollTime,dollAmp;
 varying float vDollTile;
 vec3 dollR(vec3 v,vec3 ax,float th){float c=cos(th),s=sin(th);return v*c+cross(ax,v)*s+ax*dot(ax,v)*(1.-c);}
 vec3 dollAxis(float typ){return typ<1.5?vec3(0.,1.,0.):(typ<2.5?vec3(.0,.0,1.):(typ<7.5?vec3(1.,0.,0.):vec3(0.,1.,0.)));}
 float dollAngle(float k){if(k<.5)return 0.;float t=dollTime;float salt=dot(instanceMatrix[3].xyz,vec3(.71,.283,.93));
   float stroke=sin(t*(k<5.?1.59:3.18)+salt+.24*k);return dollAmp*(k<1.5?.105:(k<2.5?.085:(k<7.5?.082:.18)))*stroke;}
 vec3 dollRig(vec3 v,bool normalPass){if(dJoint.w>.5){vec3 p=normalPass?vec3(0.):dJoint.xyz/2048.;v=dollR(v-p,dollAxis(dJoint.w),dollAngle(dJoint.w))+p;}if(dPin.w>.5){vec3 p=normalPass?vec3(0.):dPin.xyz/2048.;v=dollR(v-p,dollAxis(dPin.w),dollAngle(dPin.w))+p;}return v;}
 vec3 dollAx(){return vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));}
 `;
 const localBounce={value:Math.min(.23,Math.max(0,Number(opts.warmBounce)||0))};
 const mat=new T.MeshStandardMaterial({color:0xffffff,map:atlas,vertexColors:true,roughness:.60,metalness:.12,side:T.DoubleSide});
 mat.name='Doll works · shared porcelain/iron/bonnet atlas';
 const glassMat=new T.MeshStandardMaterial({color:0xffffff,map:atlas,vertexColors:true,roughness:.19,metalness:0,transparent:true,opacity:.23,depthWrite:false,side:T.FrontSide});glassMat.name='Doll works · clear shell (no refraction buffer)';
 for(const m of [mat,glassMat]){m.onBeforeCompile=function(s){
  s.uniforms.dollTime=clock;s.uniforms.dollAmp=amplitude;s.uniforms.dollBounce=localBounce;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+glBase).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=dollIncline(dollRig(objectNormal,true),dSlot.xyz/2048.)*dollAx();')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 dAx=dollAx();float dIso=min(dAx.x,min(dAx.y,dAx.z));
    vec3 mount=dSlot.xyz/2048.;transformed=mount+dollDressPos(mount)+dollIncline(dollRig(transformed,false)-mount,mount)*(dIso/max(dAx,vec3(.0001)));vDollTile=dSlot.w;
    `);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDollTile;\nuniform float dollBounce;');
  if(m===mat)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=(vDollTile<.5?.32:(vDollTile<2.5?.43:(vDollTile<3.5?.91:(vDollTile<6.5?.27:.44))));
  `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  metalnessFactor=((vDollTile>.5&&vDollTile<2.5)||vDollTile>6.5)?.57:.035;
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  if(abs(vDollTile-5.)<.4)totalEmissiveRadiance+=vec3(.71,.24,.026);
  float wb=1.-smoothstep(.60,2.65,vDollTile);
  // One room-supplied approximation of reflected furnace/iron warmth; zero by default.
  // Preserve texture material contrast, do not make cloth or all metal self-illuminating.
  totalEmissiveRadiance+=wb*dollBounce*diffuseColor.rgb*vec3(.74,.48,.30);
  `);
  if(handRail&&m===mat){
   const mark='#include <emissivemap_fragment>';
   s.fragmentShader=s.fragmentShader.replace(mark,mark+'\n'+`
    // Baked, diegetic return from the real glasshouse above the receiver, limited to the new bevels.
    if(vDollTile>8.5&&vDollTile<18.5){
      float sat=vDollTile>16.0?.20:.095;
      float refl=.47+.53*abs(normal.z);
      totalEmissiveRadiance+=sat*refl*diffuseColor.rgb*vec3(.97,.80,.59);
    }`);
  }
 };m.customProgramCacheKey=()=>m===mat?(handRail?'doll-work-v2-cassette-bronze':'doll-work-v2-local-bounce-solid'):'doll-work-v2-local-bounce-clear';}
 const processed=[],seen=new Set();for(const r of placements){const id=String(r.id??'');if(!id||seen.has(id)){throw Error('missing or duplicate doll-kit asset '+id);}seen.add(id);
  const y=r.y??0,yaw=r.yaw??0,vals=[r.x,y,r.z,yaw,r.width,r.height,r.depth];if(!vals.every(Number.isFinite)||Math.min(r.width,r.height,r.depth)<=.018)throw Error('missing chassis envelope '+id);
  const variant=((r.variant??hash(id+'|'+(r.seed??opts.seed??0)))%3+3)%3;if(!Number.isInteger(variant))throw Error('nonintegral variant '+id);
  let v=hash(id+'|build/'+(r.seed??opts.seed??0));const dress=Array.from({length:4},()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return opts.varyAssembly===false?0:(v>>>0)%255-127;});
  const row={id,dress,x:r.x,y,z:r.z,yaw,width:r.width,height:r.height,depth:r.depth,variant,room:r.room||'',tier:0,
   matrix:new T.Matrix4().compose(new T.Vector3(r.x,y,r.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),new T.Vector3(r.width/2,r.height/3.2,r.depth))};processed.push(row);
 }
 const byVariant=[];const meta=(r)=>{const l=layouts[r.variant],dress=r.dress.map(q=>q/127),assembled=m=>{const [x,y,z]=m.map(q=>Math.round(q*2048)/2048),b=(y-1.5)/1.6;return [x+.094*(1-.6*Math.abs(x))*(x*dress[1]+b*dress[0]),y+.13*(x*dress[2]+b*dress[3]),z+.060*(x*dress[3]-b*dress[1])];};return {recipe:l.name,roleIds:roles,assemblyKey:r.variant+':'+r.dress.join(','),detail:{porcelainHead:1,agedBonnet:1,glazedEye:1,clockworkAmberEye:1,sideArm:1,thighs:2,calves:2,feet:2,suspendedHands:3,reachThroughSlot:1,ocularJars:2,jarEyes:4,ocularTray:1,trayEyes:4,wingedMask:1},sockets:Object.fromEntries(parts.map(([name,role])=>[role,assembled(l[name])]))};};
 const stats={id:'porcelain-workshop-v2-seeded',chassisCount:processed.length,rolesPerChassis:roles.length,recipes:[],uniqueSharedAtlas:1,atlasSourceBytes:256*128*4,renderTargets:0,newLights:0,near:0,far:0,draws:0,triangles:0,clock:0,minuteDeviceFPS:null,inventory:processed.map(r=>({id:r.id,variant:r.variant,room:r.room,...meta(r),chassisEnvelope:[r.width,r.height,r.depth]}))};
 for(let i=0;i<3;i++){const rs=processed.filter(r=>r.variant===i);if(!rs.length)continue;
  const caches=[0,1].map(n=>{const rec=recipe(i,!!n),meshes=[];for(const [g,m] of [[rec.solid,mat],[rec.glass,glassMat]]){g.setAttribute('dDress',new T.InstancedBufferAttribute(new Int8Array(rs.length*4),4,true).setUsage(T.DynamicDrawUsage));const e=new T.InstancedMesh(g,m,rs.length);e.name=layouts[i].name+' · '+(n?'wide view':'approach')+' · '+(m===mat?'body':'jars');e.instanceMatrix.setUsage(T.DynamicDrawUsage);e.count=0;e.visible=false;e.frustumCulled=true;if(m===glassMat)e.renderOrder=3;root.add(e);meshes.push(e);}return {rec,meshes,count:0};});
  byVariant.push({rows:rs,caches});stats.recipes.push({name:layouts[i].name,nearTriangles:caches[0].rec.triangles,farTriangles:caches[1].rec.triangles});
 }
 let force=true,last=[Infinity,Infinity,Infinity],quality=null;const loc=new T.Vector3();let priorHands=false;
 function setStyle(name){
  style=name==='day'?'day':'horror';amplitude.value=(opts.reducedMotion?.24:1)*(style==='horror'?1:.62);
  if(!handRail)return;
  const next=style==='horror';if(priorHands!==next){
   for(const v of byVariant)for(const c of v.caches){
    const h=c.rec.handPatch;if(!h)throw Error('Missing native hand carrier ranges');
    const g=c.rec.solid,b=next?h.newBound:h.oldBound;
    g.setDrawRange(next?h.oldCount:0,next?h.newCount:h.oldCount);g.boundingSphere=b.ball;g.boundingBox=b.box;
    const o=c.meshes[0];if(o.count){o.computeBoundingSphere?.();if(o.boundingSphere)o.boundingSphere.radius+=.20+.06*Math.max(...v.rows.map(a=>Math.max(a.width,a.height,a.depth)));}
   }
   priorHands=next;force=true;
  }
  stats.calenderHandRail={active:next,scope:placements[0].id,LOD:byVariant.flatMap(q=>q.caches.map(x=>x.rec.handPatch.summary))};
  stats.calenderLegGuide={active:next,scope:placements[0].id,LOD:byVariant.flatMap(q=>q.caches.map(x=>x.rec.legGuide))};
 }
 function update(t,camera,tier='high'){
  if(disposed||!Number.isFinite(t))return;clock.value=t%100000;stats.clock=clock.value;
  if(camera?.position){root.updateWorldMatrix(true,false);loc.copy(camera.position);root.worldToLocal(loc);}else loc.set(0,0,0);
  if(!force&&quality===tier&&(loc.x-last[0])**2+(loc.y-last[1])**2+(loc.z-last[2])**2<.55**2)return;
  force=false;quality=tier;last=[loc.x,loc.y,loc.z];let near=0,far=0,draws=0,tris=0;for(const v of byVariant){
   let dirty=false;for(const r of v.rows){const dx=r.x-loc.x,dy=clamp(loc.y-r.y,0,r.height)+r.y-loc.y,dz=r.z-loc.z;
    const nearAt=(tier==='low'?4.7:7.5)+Math.min(6,r.height*.42),d=Math.hypot(dx,dy,dz);
    const level=!camera||d<nearAt+(r.tier===1?1.0:0)?1:2;if(r.tier!==level){r.tier=level;dirty=true;}
   }
   for(let l=0;l<2;l++){const c=v.caches[l];if(dirty){let idx=0;for(const r of v.rows)if(r.tier===l+1){for(const m of c.meshes){m.setMatrixAt(idx,r.matrix);m.geometry.attributes.dDress.array.set(r.dress,idx*4);}idx++;}c.count=idx;
     for(const m of c.meshes){m.count=idx;m.visible=idx>0;if(idx){m.instanceMatrix.needsUpdate=true;m.geometry.attributes.dDress.needsUpdate=true;m.computeBoundingSphere?.();if(m.boundingSphere)m.boundingSphere.radius+=.20+.06*Math.max(...v.rows.map(a=>Math.max(a.width,a.height,a.depth)));}}
    }if(l===0)near+=c.count;else far+=c.count;if(c.count){draws+=2;tris+=c.count*(c.rec.triangles+(priorHands&&c.rec.handPatch?(c.rec.handPatch.newCount-c.rec.handPatch.oldCount)/3:0));}
   }
  }Object.assign(stats,{near,far,draws,triangles:tris});
 }
 setStyle(opts.style??'horror');update(0,null);
 function dispose(){if(disposed)return;disposed=true;for(const v of byVariant)for(const h of v.caches){for(const m of h.meshes)m.dispose?.();h.rec.solid.dispose();h.rec.glass.dispose();}
  mat.dispose();glassMat.dispose();if(!shared)atlas.dispose();root.removeFromParent();}
 return {root,stats,setStyle,update,dispose,sharedTexture:atlas};
}

return makeDollKit;})();