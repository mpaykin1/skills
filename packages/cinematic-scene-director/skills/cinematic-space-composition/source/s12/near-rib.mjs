// Original near-pass scenery: sheared radiator bulkhead with exposed longitudinal services.
// Local +Y is vertical; +Z is the armor face; the torn service bundle extends toward +X.
// Bake only at setup/context restore. No clock, textures, borrowed video pixels, or external imports.
export function buildS12NearRib(high=true){
 const V=[],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
 const hash=i=>{i=Math.imul(i+14981,0x27d4eb2d);i=Math.imul(i^(i>>>15),0x85ebca6b);return ((i^(i>>>13))>>>0)/4294967296};
 function tri(a,b,c,m){const n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l<1e-8)return;for(const p of [a,b,c])V.push(...p,n[0]/l,n[1]/l,n[2]/l,m)}
 const quad=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m)};
 function cap(p,m){let c=[0,0,0];for(const q of p)c=add(c,mul(q,1/p.length));for(let i=0;i<p.length;i++)tri(c,p[i],p[(i+1)%p.length],m)}
 function link(a,b,m){for(let i=0;i<a.length;i++)quad(a[i],a[(i+1)%a.length],b[(i+1)%a.length],b[i],typeof m==='function'?m(i):m)}
 function armor(poly,depth,thick,m,edge=2,bev=.005){
  const a=poly.map(([x,y,z])=>[x,y,typeof depth==='function'?depth(x,y)+(z||0):depth+(z||0)]);
  let c=[0,0,0];for(const p of a)c=add(c,mul(p,1/a.length));const f=a.map(p=>{const d=sub(p,c),k=Math.hypot(d[0],d[1])||1;return [p[0]-bev*d[0]/k,p[1]-bev*d[1]/k,p[2]+bev*.55]});
  const b=a.map(p=>[p[0],p[1],p[2]-thick]);cap(f,m);link(f,a,edge);link(a,b,(i)=>i%7===4?0:edge);cap(b.reverse(),0);
 }
 function axis(path,radii,sides,material,mode='round',closed=true){
  if(!Array.isArray(radii[0]))radii=path.map(()=>radii);
  const rings=path.map((p,i)=>{let d=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)])),u=unit(cross(d,Math.abs(d[2])>.85?[0,1,0]:[0,0,1])),v=cross(d,u);let [ra,rb]=radii[i];
   const square=[[-1,-.66],[-.67,-1],[.64,-1],[1,-.65],[1,.62],[.65,1],[-.67,1],[-1,.65]],block=[[-1,-1],[1,-1],[1,1],[-1,1]];
   return Array.from({length:sides},(_,j)=>{const a=2*Math.PI*j/sides,[x,y]=mode==='channel'?(sides===4?block:square)[j]:[Math.cos(a),Math.sin(a)];return add(add(p,mul(u,x*ra)),mul(v,y*rb))});
  });for(let j=1;j<rings.length;j++)link(rings[j-1],rings[j],typeof material==='function'?(i)=>material(j-1,i):material);if(closed){cap(rings[0].slice().reverse(),0);cap(rings.at(-1),typeof material==='function'?2:material);}
 }
 const bar=(a,b,w,h,m)=>axis([a,b],[w,h],high?8:4,m,'channel');
 const cFace=(x,y)=>.084+.036*y-.073*x+.016*Math.sin(y*3.2);
 // Structural rear keel: rail bends forward at the twist but remains one rigid section.
 const rail=[[-.064,-.985,-.096],[-.10,-.66,-.092],[-.074,-.18,-.104],[-.13,.37,-.105],[-.158,.71,-.126],[-.19,.98,-.111]];
 axis(rail,[[.050,.058],[.062,.071],[.049,.061],[.039,.054],[.031,.045],[.017,.031]],high?8:4,(j,i)=>i%4===2?1:2,'channel');
 const rail2=rail.map(([x,y,z],i)=>[x+.108-(i>3?.018:0),y-.035,z-.039]);axis(rail2,[[.038,.041],[.042,.046],[.037,.04],[.034,.035],[.021,.026],[.015,.02]],high?8:4,0,'channel');
 for(let i=0;i<rail.length-1;i++){bar(rail[i],rail2[i],.012,.015,2);bar(rail2[i],rail[i+1],.009,.012,high&&i%2===0?1:2);}
 // Broken graphite pressure skin: the blade is widest at its shear, not an upright rectangular slab.
 armor([[-.248,-.715],[-.155,-.80],[-.127,-.738],[-.075,-.854],[.041,-.683],[.021,-.568],[.081,-.522],[.057,-.235],[.098,-.088],[.055,.12],[.077,.241],[-.001,.434],[-.079,.465],[-.297,.66],[-.252,.40],[-.270,.298],[-.222,.048],[-.252,-.186],[-.227,-.413]],cFace,.14,0,2,.009);
 // One raised, slightly folded plate and a separated strip: broad areas deliberately stay dark.
 armor([[-.23,-.42],[-.19,.015],[-.244,.435],[-.169,.369],[-.109,.23],[-.086,-.117],[-.117,-.421],[-.151,-.519]],(x,y)=>cFace(x,y)+.012,.018,2,0,.006);
 armor([[-.052,-.487],[.028,-.450],[.064,-.173],[.015,.026],[-.017,.005],[-.054,-.204]],(x,y)=>cFace(x,y)+.014,.018,0,2,.005);
 // Seven exposed cooling ledges: staggered forked tips and true gaps on the right edge.
 for(let i=0;i<7;i++){const y=.118+i*.120,root=-.046-.112*(y+.13),ext=[.214,.224,.247,.208,.208,.201,.171][i],lip=.055+.008*hash(i+10),front=-.037+.024*hash(i+17);
  const q=[[root-.04,y-.047],[root+.032,y-.067],[root+ext-.012,y-.019],[root+ext,y+.018],[root+ext-.026,y+.036],[root+.011,y+.009]];
  armor(q,front,.077,2,i%3===0?1:0,.004);
  // Directional catch light on broken edges only, no stack of luminous stripes.
  if(high||i%2===0)armor([[root+.055,y+.004],[root+ext-.028,y+.026],[root+ext-.019,y+.017],[root+.071,y-.008]],front+.005,.011,1,2,.002);
  if(high&&i%2===0){const e=root+ext;bar([e-.055,y-.027,front-.056],[e-.032,y-.035,front-.12],.007,.008,2);}
 }
 // Offset root shoe. The bbox is open on the reverse side so the interior plates and guides show.
 const lower=(x,y)=>.010-.12*(x-.2)+.012*y;
 armor([[-.182,-.78],[-.10,-.929],[.098,-.99],[.182,-.913],[.412,-.946],[.512,-.888],[.73,-.864],[.801,-.756],[.719,-.649],[.429,-.564],[.311,-.519],[.137,-.467],[-.006,-.494],[-.086,-.617]],lower,.166,0,2,.012);
 armor([[.112,-.795],[.218,-.841],[.661,-.816],[.721,-.759],[.659,-.714],[.388,-.638],[.199,-.604],[.141,-.653]],(x,y)=>lower(x,y)+.035,.054,2,0,.01);
 armor([[.44,-.656],[.719,-.727],[.842,-.71],[.813,-.649],[.622,-.592],[.485,-.571]],(x,y)=>lower(x,y)+.014,.043,0,2,.006);
 for(let i=0;i<3;i++){const sx=.102+.198*i;
  bar([sx,-.861+i*.014,-.155],[sx+.151,-.616+i*.006,-.163],.025,.018,2);
  if(high)bar([sx,-.861+i*.014,-.155],[sx+.15,-.84+i*.01,-.195],.010,.014,1);}
 // Five neighboring service pipes form a bent bundle. Different radii, mouth heights and exit lengths.
 // Each is physically seated in the foot, bends through an elbow, and survives its own broken cut.
 const radii=[.024,.016,.020,.018,.013],ends=[.91,.83,.953,.865,.72];
 const N=high?8:5;
 for(let i=0;i<5;i++){const u=i*.041,up=i*.008,rr=radii[i],x0=.012+u*.42,yy=-.575+u,jz=.053+i*.023;
  let p=[[x0,-.877+up,jz-.032],[x0,-.755+up,jz+.006],[x0+.014,-.676+u*.76,jz+.033],[x0+.040,yy-.034,jz+.057],[x0+.087,yy+.011,jz+.077],[.236+u,yy+.021,jz+.075],[.509+u*.68,yy-.025,jz+.049],[ends[i]-.09,yy-.080+up,jz+.026],[ends[i],yy-.096+up+(i===2?.025:0),jz+.008]];
  if(!high)p=[p[0],p[2],p[4],p[6],p.at(-1)];axis(p,[rr,rr],N,(j,k)=>i%3===2?2:(k===1||k===2&&i===3?1:2));
  // socket band around the elbow; cut mouth is dark at the end, rather than a solid bright disk
  let a=p[p.length-2],b=p.at(-1),d=unit(sub(b,a)),lp=mix(a,b,.88);
  axis([lp,b],[[rr*1.18,rr*1.18],[rr*1.07,rr*1.07]],N,2);
  if(high)axis([add(b,mul(d,.001)),add(b,mul(d,.005))],[rr*.67,rr*.67],N,0);
 }
 // Embossed clamps bind the packet to the mounting shoe; not an extra floating ladder.
 for(const x of [.30,.59]){bar([x-.025,-.612,.065],[x+.003,-.362,.219],.018,.019,0);
  if(high){bar([x-.027,-.606,.074],[x+.002,-.357,.22],.007,.009,1);bar([x-.020,-.625,.059],[x+.039,-.616,.057],.015,.009,2);}}
 // Slender exposed return wires make a negative-space silhouette at the outside of the broken blade.
 const cable=[[-.195,.45,-.028],[-.286,.342,-.065],[-.321,.130,-.043],[-.303,-.085,-.011],[-.252,-.236,-.024]];
 axis(high?cable:[cable[0],cable[2],cable[4]],[.007,.007],high?6:4,2);
 if(high){axis([[-.199,.42,-.051],[-.272,.26,-.094],[-.30,.040,-.099],[-.271,-.101,-.081],[-.271,-.166,-.098]],[.006,.006],5,0);
  // Split riveted flange along the far corner and a few exposed primer chips; never uniform rust.
  for(let j=0;j<5;j++){let y=-.55+j*.121,x=-.174+.027*Math.sin(j*.8);axis([[x,y,cFace(x,y)+.014],[x,y,cFace(x,y)+.026]],[.012,.012],6,j===1?3:2);}
  armor([[-.08,-.655],[-.037,-.64],[-.016,-.62],[-.072,-.639]],(x,y)=>cFace(x,y)+.009,.012,3,2,.001);
 }
 return new Float32Array(V);
}

