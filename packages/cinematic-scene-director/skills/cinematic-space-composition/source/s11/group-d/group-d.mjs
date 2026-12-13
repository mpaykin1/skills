// Original procedural meshes: a harbour wrapped around a separate pressure saucer and a torn hull girder.
// Station geometry is Y-up. The local communications yoke has its own rigid axle at the disc centre.
export function buildGroupD(id, high=true){
  let out=[]; const tau=Math.PI*2, add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k),lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{let l=Math.hypot(...v);return l?mul(v,1/l):[0,1,0]};
  const rnd=(i,j=0)=>{let a=Math.imul(i+341,0x4cc12c9d)^Math.imul(j+773,0x18d8cd39);a=Math.imul(a^(a>>>15),0x45d9f3b);return ((a^(a>>>14))>>>0)/4294967296};
  function tri(a,b,c,m){let d=cross(sub(b,a),sub(c,a)),l=Math.hypot(...d);if(l<1e-9)return;d=mul(d,1/l);for(const v of [a,b,c])out.push(...v,...d,m)}
  const q=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m)};
  // Flat-sided, optionally tapered beams form genuine open bays; no back-filled dark painted polygons.
  function beam(a,b,w,h,m,wb=w,hb=h){let x=unit(sub(b,a)),z=unit(cross(x,Math.abs(x[1])>.91?[0,0,1]:[0,1,0])),y=cross(z,x);let ring=(v,W,H)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>add(v,add(mul(z,i*W*.5),mul(y,j*H*.5))));let A=ring(a,w,h),B=ring(b,wb,hb);q(A[3],A[2],A[1],A[0],m);q(B[0],B[1],B[2],B[3],m);for(let i=0;i<4;i++)q(A[i],A[(i+1)%4],B[(i+1)%4],B[i],m)}
  function radial(C,a,r,h){return [C[0]+Math.cos(a)*r,h,C[1]+Math.sin(a)*r]}
  // One cast sector with separate chamfered top, dark fascia and underside.
  function wedge(C,a,b,ri,ro,y,t,m,lip=.018,side=0){let R=(A,r,z)=>radial(C,A,r,z),p0=R(a,ri,y),p1=R(b,ri,y),p2=R(b,ro-lip,y),p3=R(a,ro-lip,y),v0=R(a,ri,y-t),v1=R(b,ri,y-t),v2=R(b,ro,y-t),v3=R(a,ro,y-t),u2=R(b,ro,y-lip),u3=R(a,ro,y-lip);
    q(p0,p1,p2,p3,m);q(p3,p2,u2,u3,m);q(u3,u2,v2,v3,side);q(v0,v3,v2,v1,side);q(p0,v0,v1,p1,side);q(p0,p3,u3,v3,side);tri(p0,v3,v0,side);q(p1,v1,v2,u2,side);tri(p1,u2,p2,side)}
  // Solid tapered turned pieces. No floating discs: foundations, tower, bearing and crown overlap.
  function spindle(C,levels,n,phase=0){for(let j=1;j<levels.length;j++){let [ya,ra]=levels[j-1],[yb,rb,m]=levels[j];for(let i=0;i<n;i++){let a=phase+tau*i/n,b=phase+tau*(i+1)/n;q(radial(C,a,ra,ya),radial(C,a,rb,yb),radial(C,b,rb,yb),radial(C,b,ra,ya),m)}}let [yt,rt,mt]=levels[levels.length-1],[yb,rb]=levels[0];for(let i=0;i<n;i++){let a=phase+tau*i/n,b=phase+tau*(i+1)/n;tri([C[0],yt,C[1]],radial(C,b,rt,yt),radial(C,a,rt,yt),mt);tri([C[0],yb,C[1]],radial(C,a,rb,yb),radial(C,b,rb,yb),0)}}
  const disc=[.44,-.015],mast=[-.21,-.17],arc=[-.25,-.03];
  if(id==='S05'||id==='S05R'){
    if(id==='S05R'){
      // Rotor coordinates are relative to its pin (not world centred); do not independently normalize.
      beam([-.095,.016,0],[.116,.016,0],.016,.018,2);beam([-.082,.017,0],[-.114,.073,-.015],.013,.014,1,.01,.009);
      beam([.093,.018,0],[.116,.059,.01],.018,.019,2,.01,.013);beam([.116,.063,-.029],[.116,.063,.041],.014,.01,1);return new Float32Array(out);
    }
    // Left C-shaped service galleries. Silhouette keeps both arms to front and rear, open to the right.
    const seg=high?24:16,start=.95,end=5.23,dt=(end-start)/seg;
    for(let i=0;i<seg;i++){
      let a=start+i*dt,b=a+dt,mid=(a+b)*.5,k=Math.round((i+.5)*24/seg-.5),n=rnd(k,12),ri=.487+.017*Math.sin(mid*4),ro=.858+(n-.5)*.04;
      // The dark subdeck has interrupted continuous beams; side-on material bands retain three stories.
      wedge(arc,a,b,ri+.008,ro-.052,-.065,.086,k%4===2?2:0,.008,0);
      if(k!==6&&k!==17){wedge(arc,a+.004,b-.005,ri+.003,ro,.061+.009*Math.sin(mid*3),.072,k%6===0?2:1,.021,2);}
      else{wedge(arc,a+.009,b-.014,ri+.012,ri+.066,.046,.049,2,.009,0);beam(radial(arc,a+.019,ri+.07,-.045),radial(arc,b-.016,ro-.02,-.084),.035,.046,3)}
      if(i%2===0||high){let p=radial(arc,mid,ri+.019,-.07),v=radial(arc,mid,ri+.023,.046);beam(p,v,.029,.034,2);if(k%3===0)beam(radial(arc,mid,ro-.04,-.11),radial(arc,mid,ro-.02,.035),.031,.032,3);}
      if(high&&k%3!==1&&k!==6&&k!==17){wedge(arc,a+.018,b-.016,ri+.051,ro-.102,.080+.008*Math.sin(mid*3),.016,k%7===1?2:1,.005,0)}
      if(k===8||k===9||k===21||k===3){let aa=mid-.028,bb=mid+.02;wedge(arc,aa,bb,ro-.055,ro-.042,-.023,.011,4,.002,4);}
    }
    // Wide beheaded bow docks and long spars protrude at nonuniform azimuths, not another complete ring.
    const docks=[[1.10,.49,.10,.20],[1.40,.53,.075,.126],[2.15,.24,.065,.125],[3.15,.22,.052,.16],[4.18,.19,.06,.11],[5.02,.32,.042,.102]];
    docks.forEach(([ang,len,w,h],i)=>{let aa=ang+.04,base=radial(arc,ang,.744,-.075),tip=radial(arc,aa,.83+len,-.10-.085*(i%2));beam(base,tip,w*1.6,h,2,w*.7,h*.54);let C=lerp(base,tip,.51);C[1]+=.105;let D=lerp(base,tip,.92);D[1]+=.066;beam(C,D,w*1.8,.082,i===0?1:2,w*.82,.048);
      if(i===0||i===1||high&&i===5){let p=radial(arc,ang-.088,.785,-.098),qv=radial(arc,aa-.056,.795+len*1.16,-.19);beam(p,qv,.031,.058,1,.013,.022);beam(lerp(p,qv,.34),lerp(base,tip,.57),.017,.022,3);}});
    // A complete, offset control / habitat saucer, unlike the open skinned ring and unlike the drydock.
    let N=high?26:16;spindle(disc,[[-.288,.185],[-.247,.265,0],[-.165,.31,2],[-.146,.47,0],[-.105,.516,2],[-.088,.453,0],[-.016,.463,0],[.035,.547,2],[.08,.51,1],[.118,.322,1],[.127,.195,0],[.166,.151,2],[.165,.088,1]],N,.057);
    for(let i=0;i<N;i++){
      let a=.057+i*tau/N,b=a+tau/N,k=Math.floor(i/N*26+.24),mid=(a+b)*.5;
      if(k%6!==2){wedge(disc,a+.009,b-.011,.225,.525,.110+(k%3)*.002,.026,k%7===0?2:1,.023,0);}
      if(k%5!==1){wedge(disc,a+.01,b-.016,.423,.5,-.057,.039,2,.014,0);}
      if(high&&k%4===1){let p=radial(disc,mid,.48,-.016),v=radial(disc,mid,.453,-.117);beam(p,v,.024,.027,1);}
      if([2,3,7,12,18,22].includes(k)){wedge(disc,a+.023,mid,.456,.467,-.013,.008,4,.002,4)}
    }
    // Building complex in the docking gap; bridges attach at both ends.
    spindle(mast,[[-.26,.14],[-.12,.247,0],[.052,.211,2],[.129,.161,2],[.19,.129,1],[.207,.078,0],[.43,.072,2],[.56,.054,1],[.64,.035,0]],high?9:7,.1);
    for(let i=0;i<4;i++){let a=.25+i*1.49,j=i%2;beam(radial(mast,a,.100,.104),radial(mast,a+.054,.06,.45+.091*j),.034,.05,i===2?1:2,.018,.022)}
    beam([-.223,.55,-.181],[-.215,.785,-.159],.034,.041,2,.012,.013);beam([-.153,.40,-.202],[-.141,.69,-.194],.017,.022,1,.008,.008);
    for(const [endx,endz,width] of [[-.70,.245,.121],[-.57,-.55,.124],[.37,-.064,.132]]){let A=[mast[0],.015,mast[1]],B=[endx,-.003,endz];beam(A,B,width,.093,2);if(high){let z=unit(cross(sub(B,A),[0,1,0]));for(let s of [-1,1])beam(add(A,mul(z,width*.44)),add(B,mul(z,width*.44)),.018,.139,1)}}
    // Cantilevered right crossing dock with a snapped parallel side girder and two inner stays.
    let A=[.762,-.093,.23],B=[1.146,-.116,.386];beam(A,B,.135,.088,2,.074,.051);beam([.811,-.117,.177],[1.196,-.15,.283],.046,.049,1,.021,.031);beam([.75,-.197,.17],[1.079,-.119,.323],.033,.034,2,.014,.023);
    spindle(disc,[[.143,.071],[.185,.060,0],[.195,.037,1]],high?12:8); // rotor pin at (.44,.195,-.015)
    // A mast buried in the dock counterweights the torn arms.
    beam([-.760,.046,-.394],[-.765,.258,-.388],.028,.032,2,.012,.012);
    return new Float32Array(out);
  }
  if(id!=='S06')throw Error('Unknown group D mesh '+id);
  // S06 longitudinal frames. The far side and top survive; the near/right lower flank opens along the length.
  const X=[-1.14,-.968,-.752,-.509,-.263,-.020,.223,.466,.694,.923,1.124],width=[.07,.263,.395,.472,.479,.450,.459,.434,.356,.242,.12],belly=[.043,.139,.201,.230,.24,.251,.239,.211,.18,.131,.082],cZ=[.07,.053,.038,.019,-.008,-.032,-.016,.003,.048,.07,.105],cY=[-.094,-.072,-.053,-.037,-.012,.006,.024,.055,.091,.137,.175];
  const spans=[-1,-.70,-.37,-.03,.31,.66,1];
  function shell(i,j,lower=false){let a=spans[j],w=width[i],c=cY[i],d=(rnd(i*7+j,41)-.5)*.022,x=X[i]+(i===0||i===10?.19:.078)*(rnd(i*7+j,46)-.5),y=c+(lower?-1:1)*belly[i]*(.28+.72*(1-Math.pow(Math.abs(a),1.6)))+d*(lower?.67:1);return [x,y,cZ[i]+w*a*(1+.075*Math.sin(i*.65+a*2))]}
  // Explicit voids are connected between top, side and keel; not black polygons/fake shadow paint.
  const upperHoles=new Set(['0:0','0:1','0:3','0:4','1:0','1:3','1:4','2:2','2:3','3:2','3:3','4:5','5:0','5:1','5:5','6:0','6:1','6:4','6:5','7:0','7:4','8:1','9:0','9:1','9:4','9:5']);
  const lowerHoles=new Set(['0:0','0:1','0:2','0:3','0:4','1:1','1:2','1:3','1:4','2:2','2:3','2:4','2:5','3:2','3:3','3:4','3:5','4:3','4:4','4:5','5:0','5:1','5:3','5:4','5:5','6:0','6:1','6:2','6:4','6:5','7:0','7:1','7:4','7:5','8:1','8:2','8:4','8:5','9:0','9:1','9:4','9:5']);
  function absent(i,j,b){return i<0||i>=10||j<0||j>=6||(b?lowerHoles:upperHoles).has(i+':'+j)}
  // Lobes at breaks, tapered chipped edge thickness, occasional lap plate. Adjacent intact seams nearly meet.
  function sheet(i,j,low){let A=shell(i,j,low),B=shell(i,j+1,low),C=shell(i+1,j+1,low),D=shell(i+1,j,low),all=[A,B,C,D],mid=mul(all.reduce(add,[0,0,0]),.25),ink=rnd(i*13+j,low?11:7),mat=low?(ink>.69?2:0):(ink>.83?2:ink<.046?3:1),touch=[absent(i-1,j,low),absent(i,j+1,low),absent(i+1,j,low),absent(i,j-1,low)],s=low?-1:1;
    let ring=[];for(let k=0;k<4;k++){let p=all[k],n=all[(k+1)%4],v=lerp(p,mid,.01+.020*rnd(i*24+j*4+k,53));v[1]+=(i%3-1)*.002+(low?-.003:.002);ring.push(v);if(touch[k]){let w=lerp(lerp(p,n,.32+.27*rnd(i*31+j*7+k,12)),mid,.10+.36*rnd(i*11+j*7+k,32));w[1]+=s*(rnd(i*5+j,k)-.55)*.03;ring.push(w);if(high&&rnd(i+j*7,k)>.36){let w2=lerp(lerp(p,n,.73),mid,.025);w2[1]+=.01*s;ring.push(w2)}}}
    let down=ring.map((p,k)=>[p[0]+.003,p[1]-s*(.013+.007*rnd(i+j*13,k)),p[2]]);for(let k=0;k<ring.length;k++){let l=(k+1)%ring.length;if(!low)tri(mid,ring[k],ring[l],mat);else tri(mid,ring[l],ring[k],mat);q(ring[k],down[k],down[l],ring[l],touch.some(Boolean)&&((k+i+j)%4===0)?3:2)}
    if(!low&&high&&ink>.66){let m=mid.slice();m[1]+=.006;let p=all.map((x,k)=>{let f=lerp(x,m,.18+(k%2)*.13);f[1]+=.009;return f});q(p[0],p[1],p[2],p[3],mat===2?1:2)}
  }
  for(let i=0;i<10;i++)for(let j=0;j<6;j++){if(!absent(i,j,false))sheet(i,j,false);if(!absent(i,j,true))sheet(i,j,true)}
  // Far, irregular flank ribs and a few stranded side plates leave the opposite side almost completely open.
  for(let i=1;i<9;i++)for(let j of [0,6]){
    let broken=j===6?(i===2||i===4||i===6||i===7):(i===2||i===6);let a=shell(i,j),b=shell(i,j,true),d=shell(i+1,j),c=shell(i+1,j,true);if(broken){let t=lerp(a,b,.30+.21*rnd(i,j));t[2]+=(j===6?1:-1)*.041;beam(a,t,.021,.026,3,.010,.012)}else{beam(a,b,.024,.026,2,.016,.019);if((j===0&&i%3!==1)||j===6&&i===8){let off=(p,v,f)=>lerp(p,v,f);q(off(a,d,.02),off(a,b,.79),off(c,d,.31),off(d,a,.08),i===8?2:0);}}
  }
  // Nested body: keels and sill rails thread through the skeleton rather than filling the cavities.
  for(let k=0;k<3;k++){let j=[1,3,5][k];for(let i=0;i<10;i++){if(k===1&&(i===3||i===6)||k===2&&(i===1||i===4||i===7))continue;let p=lerp(shell(i,j,true),shell(i,j),.28),v=lerp(shell(i+1,j,true),shell(i+1,j),.28);beam(p,v,k===1?.045:.025,k===1?.048:.034,(i+k)%6?2:3)}}
  for(let i=1;i<10;i++){let l=lerp(shell(i,0,true),shell(i,0),.3),m=lerp(shell(i,3,true),shell(i,3),.22),r=lerp(shell(i,6,true),shell(i,6),.29);if(i!==6)beam(l,m,.03,.029,i%5?2:3);if(i!==2&&i!==5&&i!==8)beam(m,r,.028,.029,i%4?2:3);else beam(m,lerp(m,r,.43),.029,.028,3,.011,.013);
    if(i%2===0||high){let top=shell(i,3),side=i%2?l:r;beam(side,lerp(top,side,.11),.019,.022,i%3===0?3:2);}}
  for(let i=1;i<9;i++){for(let j of high?[1,3,5]:[1,5]){let a=shell(i,j,true),b=shell(i+1,j),n=i*7+j;if(n%5===0||n%4===0)continue;let v=lerp(a,b,n%3===0?.60:.92);beam(a,v,.018,.022,n%7<=1?3:0,n%3===0?.007:.014,.014)}}
  // Fractured outrigger on the near flank: a visible, separated, partly twisted double girder under the wreck.
  let railA=[[-.99,-.30,.38],[-.69,-.25,.48],[-.34,-.22,.55],[.06,-.16,.60],[.37,-.09,.57]],railB=[[-1.11,-.33,.43],[-.73,-.33,.54],[-.36,-.28,.62],[.07,-.24,.65],[.40,-.16,.60]];
  for(let i=0;i<4;i++){beam(railA[i],railA[i+1],.047,.049,i===1?1:2);beam(railB[i],railB[i+1],.032,.035,i===2?3:2);beam(railA[i],railB[i+1],.018,.019,2);if(high||i%2===0)beam(railB[i],railA[i+1],.015,.015,3)}
  for(let i of [2,5,7]){let b=railA[i===2?1:i===5?3:4];beam(shell(i,6),b,.025,.025,2,.015,.014);}
  // Jagged tips from actual broken upper seams; only the torn ends get oxidation, no working lights on a wreck.
  for(const [i,j,dx,dy,dz,sz] of [[1,1,-.32,-.12,-.15,.45],[2,5,-.38,-.09,.13,.9],[9,2,.33,.08,-.18,.7],[8,5,.33,-.09,.23,.65],[6,0,.12,.15,-.07,.48],[4,6,-.13,-.3,.13,.50],[8,6,.02,-.25,.16,.42]]){let a=shell(i,j),b=[a[0]+dx,a[1]+dy,a[2]+dz],c=lerp(a,b,.66);beam(a,c,.09*sz,.037,2,.05*sz,.025);beam(c,b,.054*sz,.025,3,.003,.003);}
  return new Float32Array(out);
}
