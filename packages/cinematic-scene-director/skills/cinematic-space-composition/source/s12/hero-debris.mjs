// CINEMATIC SPACE — original, pre-buckled near-pass wreckage. No source pixels or runtime dependencies.
// 0 peeled cowl / 1 severed spar / 2 radiator fan, longitudinal local X. Rigid transforms belong to host.
export function buildS12HeroDebris(variant=0,high=true){
  if(!Number.isInteger(variant)||variant<0||variant>2)throw new RangeError('S12 hero debris 0..2');
  const H=!!high,G=[],cs=Math.cos,sn=Math.sin,pi=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const k=Math.hypot(...a);return k?a.map(v=>v/k):[0,0,1]},avg=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const sum=(a,b,k)=>a.map((x,i)=>x+b[i]*k);
  function tri(a,b,c,m){const n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l<1e-9)return;G.push(...a,n[0]/l,n[1]/l,n[2]/l,m,...b,n[0]/l,n[1]/l,n[2]/l,m,...c,n[0]/l,n[1]/l,n[2]/l,m)}
  const quad=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m)};
  // One closed skin for a bent panel. Side faces exist only at an outer boundary or an actual cutout.
  function panel(rows,steps,placement,th,style=1,cut=()=>false,edge=2){
    const N=rows.length-1,top=[],bot=[],alive=(i,j)=>i>=0&&i<N&&j>=0&&j<steps&&!cut(i,j,steps);
    for(const [x,yl,yh]of rows){const a=[],b=[];for(let j=0;j<=steps;j++){let f=j/steps,y=yl+(yh-yl)*f;a.push(placement(x,y,0,f));b.push(placement(x,y,-th,f))}top.push(a);bot.push(b)}
    for(let i=0;i<N;i++)for(let j=0;j<steps;j++)if(alive(i,j)){const a=top[i][j],b=top[i+1][j],c=top[i+1][j+1],d=top[i][j+1],A=bot[i][j],B=bot[i+1][j],C=bot[i+1][j+1],D=bot[i][j+1],m=typeof style==='function'?style(i,j):style;
      quad(a,b,c,d,m);quad(A,D,C,B,0);if(!alive(i,j-1))quad(a,A,B,b,edge);if(!alive(i+1,j))quad(b,B,C,c,edge);if(!alive(i,j+1))quad(c,C,D,d,edge);if(!alive(i-1,j))quad(d,D,A,a,edge)}
  }
  // Constant-width profiled ribs or cable sleeves swept along fitted polylines. Shared rings, closed ends.
  function rib(path,r,rz,m=2,sides=4){if(path.length<2)return;if(!H&&sides===4)sides=3;
    const rings=path.map((p,i)=>{const tan=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)])),v=unit(cross(tan,Math.abs(tan[2])>.89?[0,1,0]:[0,0,1])),w=cross(tan,v);return Array.from({length:sides},(_,j)=>{let a=(j+.5)*pi*2/sides;return sum(sum(p,v,cs(a)*r),w,sn(a)*rz)})});
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides;quad(rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j],m)}
    const A=rings[0],B=rings[rings.length-1];for(let j=1;j<sides-1;j++){tri(A[0],A[j+1],A[j],m);tri(B[0],B[j],B[j+1],m)}
  }
  function bolt(F,x,y,z,r=.022){const a=F(x,y,z),b=F(x,y,z+.017);rib([a,b],r,r,1,H?6:4)}
  function path(F,points,half=.025,height=half,mat=2,round=4){rib(points.map(p=>F(p[0],p[1],p[2])),half,height,mat,round)}
  // Generic skin in a pre-deformed local frame: no clock, noise clock or per-frame mesh rebuild.
  function plateFrame(x,y,z){const a=-.14+.32*(x+1)+.30*Math.max(0,x-.20),fold=Math.max(0,y-.16)*.32;
    return [x+.065*y+.014*sn(7*x)*y,y*cs(a)-z*sn(a),.10*sn(2.8*x+.8)+y*sn(a)+z*cs(a)+fold]}
  function beamFrame(x,y,z){const a=-.30+.29*(x+1)+.56*Math.max(0,x-.33);
    return [x,y*cs(a)-z*sn(a)+.067*x*x+.09*Math.max(0,x-.38),y*sn(a)+z*cs(a)+.09*sn(x*2.75-.7)]}
  function fanFrame(x,y,z){const a=-.14+.18*x;return [x-.045*y,y*cs(a)-z*sn(a),.13*sn(x*2.0+.86)+y*sn(a)+z*cs(a)]}
  if(variant===0){
    const F=plateFrame,R=[[-.99,.015,.11],[-.88,-.13,.23],[-.77,-.29,.235],[-.58,-.36,.30],[-.36,-.32,.37],[-.10,-.40,.32],[.13,-.36,.37],[.35,-.29,.31],[.57,-.34,.22],[.78,-.23,.20],[.94,-.14,.04]];
    const rows=H?R:R.filter((_,i)=>![2,4,8].includes(i));
    panel(rows,H?6:3,F,.040,(i,j)=>i===0||j===0&&i%3===2?2:1,(i,j,n)=>H?i===6&&(j===3||j===4):i===4&&j===1,2);
    // A torn lip stands away from the underlying plate. Between tongues, sky is visible.
    const fang=(lift,twist)=>((x,y,z)=>{const t=cl((x-.34)/.71,0,1),angle=twist*t*t;return F(x,y*cs(angle)-z*sn(angle),y*sn(angle)+z*cs(angle)+lift*t*t)});
    panel([[.30,-.30,-.11],[.52,-.36,-.14],[.73,-.47,-.20],[.90,-.53,-.32],[1.04,-.55,-.46]],H?3:1,fang(.17,-.56),.033,1,undefined,3);
    panel([[.44,.13,.28],[.61,.17,.31],[.75,.26,.34],[.86,.32,.45],[.98,.39,.43]],H?2:1,fang(.12,.84),.027,2,undefined,3);
    // Rolled reinforcement around the broken cowl: long and visibly hollow from below.
    path(F,[[-.94,.10,-.065],[-.53,.27,-.075],[.04,.27,-.063],[.55,.20,-.070],[.93,.10,-.105]],.050,.038,0);
    path(F,[[-.79,-.16,-.082],[-.37,-.23,-.09],[.12,-.21,-.10],[.57,-.20,-.08],[.98,-.19,-.11]],.041,.049,2);
    for(const x of H?[-.64,-.37,-.08,.20,.47]:[-.55,.10,.45]){
      const low=-.22+.018*sn(x*14),hi=.22+.022*cs(x*7);
      path(F,[[x,low,-.048],[x+.024,low+.036,-.13],[x+.056,hi-.04,-.128],[x+.04,hi,-.035]],.034,.025,2);
      if(H){path(F,[[x-.023,low,.006],[x+.025,-.02,.028],[x+.052,hi,.017]],.014,.009,2);bolt(F,x+.025,hi-.039,.022);bolt(F,x+.008,low+.052,.018)}
    }
    if(H){path(F,[[.51,-.38,.065],[.73,-.46,.10],[.94,-.52,.12]],.012,.014,3);path(F,[[-.84,.16,.02],[-.52,.244,.027],[-.07,.273,.023],[.37,.247,.030]],.014,.010,1);path(F,[[-.76,-.15,-.104],[-.58,-.04,-.16],[-.39,.18,-.10]],.015,.017,3)}
  } else if(variant===1){
    const F=beamFrame,flat=(shift,offset)=>(x,y,z)=>F(x,shift+z,y+offset);
    // Rolled I flanges, projecting in Z; the upper one ends early and is split into two cleft tongues.
    panel([[-1.00,-.14,.17],[-.86,-.17,.20],[-.51,-.18,.18],[-.10,-.15,.16],[.33,-.14,.18],[.70,-.09,.15],[.96,-.08,.08],[1.05,-.06,-.01]].filter((_,i)=>H||i!==2&&i!==5),H?3:1,flat(-.118,0),.046,2);
    panel([[-.99,-.16,.18],[-.77,-.19,.20],[-.33,-.17,.19],[.07,-.17,.16],[.41,-.15,.17],[.69,-.101,.13],[.78,-.11,-.035]].filter((_,i)=>H||i!==2),H?3:1,flat(.18,0),.043,1);
    const r=[[-.97,-.11,.18],[-.83,-.13,.17],[-.67,-.12,.18],[-.42,-.12,.18],[-.21,-.12,.18],[-.02,-.12,.18],[.20,-.12,.17],[.40,-.11,.16],[.57,-.09,.14],[.72,-.08,.13],[.87,-.06,.05],[.98,-.06,-.012]];
    panel(H?r:r.filter((_,i)=>![4,7,9,10].includes(i)),H?5:3,(x,y,z)=>F(x,y,.018+z),.045,2,(i,j,n)=>(H?[2,4,6,8]:[2,4]).includes(i)&&j>=1&&j<n-1,3);
    // A circumferential saddle at the root reads like a bulkhead attachment rather than a rectangular truss.
    for(const x of (H?[-.88,-.72]:[-.81])){path(F,[[x,-.17,-.14],[x,.14,-.20],[x+.045,.25,-.08],[x+.049,.25,.20],[x+.021,-.13,.22]],.053,.060,0);
      if(H){bolt(F,x+.031,.13,.214,.035);bolt(F,x+.020,-.078,.222,.029)}}
    const topTongue=(x,y,z)=>{let t=cl((x-.50)/.42,0,1);return F(x,y+.11*t,z+.18*t*t)};
    panel([[.39,.124,.174],[.61,.161,.202],[.72,.182,.222],[.82,.249,.301],[.91,.30,.32]],H?2:1,topTongue,.036,1,undefined,3);
    path(F,[[.59,.115,-.065],[.76,.178,-.108],[.85,.192,-.206],[.92,.271,-.265]],.026,.023,3,H?5:3);
    path(F,[[-.94,-.16,.18],[-.49,-.153,.17],[-.01,-.155,.174],[.46,-.13,.154],[.88,-.08,.10]],.031,.026,1);
    if(H){for(const x of [-.54,-.12,.31,.59]){path(F,[[x-.065,-.105,.025],[x+.059,.113,.021],[x+.08,.17,.109]],.022,.025,2);bolt(F,x-.04,-.075,.035,.021)}
      path(F,[[.32,.08,-.055],[.54,.04,-.081],[.78,-.01,-.14],[.90,.041,-.16],[.98,.04,-.108]],.019,.013,3,5);
      path(F,[[-.71,.02,-.073],[-.48,.045,-.134],[-.22,.136,-.14],[.0,.12,-.11]],.016,.013,0,5)}
  } else {
    const F=fanFrame;
    panel([[-1,-.064,.11],[-.89,-.18,.23],[-.68,-.29,.29],[-.47,-.30,.34],[-.27,-.33,.31],[-.048,-.27,.25],[.04,-.23,.24]],H?4:2,F,.055,2,undefined,3);
    // Four permanent delaminations. Their turns are baked in metal, never fluttering like cloth.
    const leaves=[[-.235,-.54,1.00,-.66,.20,.112],[-.087,-.155,.77,.87,-.16,.104],[.077,.18,.91,-.65,.13,.110],[.233,.49,.65,1.07,.18,.119]];
    for(let j=0;j<leaves.length;j++){const [root,tip,en,twist,lift,w]=leaves[j],beg=-.20+(j%2)*.07;
      const form=(x,y,z)=>{let t=cl((x-beg)/(en-beg),0,1),mid=root+(tip-root)*t*t+t*(1-t)*(.07*(j%2?1:-1)),a=(twist*t*t+.12*sn(pi*t)),h=lift*t*t+.035*sn(pi*1.3*t);return F(x,mid+y*cs(a)-z*sn(a),h+y*sn(a)+z*cs(a))};
      const trim=[[0,-.86,1.0],[.16,-1,1.0],[.40,-.99,1.05],[.61,-.93,.91],[.74,-.62,.96],[.88,-.57,.72],[1,-.18,.23]];
      const cuts=(H?trim:trim.filter((_,i)=>i!==1&&i!==3&&i!==4)).map(([t,l,h])=>[beg+t*(en-beg),l*w,h*w]);panel(cuts,H?(j===1?3:2):1,form,.025,j===1||j===3?1:2,undefined,3);
      const rail=(t,y,z)=>[beg+t*(en-beg),y*w,z];path(form,[rail(.06,.39,-.04),rail(.41,.38,-.035),rail(.70,.27,-.035),rail(.93,.16,-.028)],.015,.021,0);
      if(H){path(form,[rail(.11,-.34,.008),rail(.39,-.41,.020),rail(.65,-.26,.021),rail(.86,-.20,.013)],.0095,.011,1);bolt(form,beg+.14*(en-beg),w*.53,.016,.017)}
    }
    for(const x of (H?[-.78,-.57,-.42,-.255]:[-.69,-.325])){path(F,[[x,-.235,-.032],[x+.04,-.20,-.097],[x+.056,.21,-.09],[x+.011,.267,-.025]],.034,.038,0);
      if(H){path(F,[[x,-.195,.014],[x+.038,.032,.033],[x+.019,.22,.028]],.018,.011,2);bolt(F,x+.02,.162,.031,.025);bolt(F,x+.01,-.145,.026,.021)}}
  }
  // Anchor is the AABB centre and longest span is exactly two, in the same units in both LODs.
  // Fixed by variant (full-detail/collision and far meshes must never jump at a switch).
  const raw=new Float32Array(G),frame=variant===0?[.01032175,-.13964434,.12168679,1.00052698]:variant===1?[.025,.15626720,.07849882,.97560976]:[.01037819,-.02433529,.02398722,.98490319];
  for(let i=0;i<raw.length;i+=7)for(let j=0;j<3;j++)raw[i+j]=(raw[i+j]-frame[j])*frame[3];
  return raw;
}
