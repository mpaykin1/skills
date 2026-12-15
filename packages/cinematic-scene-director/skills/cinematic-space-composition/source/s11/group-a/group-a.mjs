// CINEMATIC SPACE / individual source studies S10, S11 and S12. Original procedural solid meshes.
// Unit frame x horizontal/long, y up, z forward. Seven floats per vertex; no images, textures,
// imports or frame callbacks. The same deterministic silhouette is retained in both LODs.
function gaKit(){
 const V=[];const add=(p,q)=>p.map((a,i)=>a+q[i]),sub=(p,q)=>p.map((a,i)=>a-q[i]),mul=(p,k)=>p.map(a=>a*k),mix=(p,q,k)=>p.map((a,i)=>a+(q[i]-a)*k),neg=p=>mul(p,-1);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
 function tri(p,q,r,m){const n=cross(sub(q,p),sub(r,p)),d=Math.hypot(...n);if(d<1e-8)return;for(const x of [p,q,r])V.push(...x,n[0]/d,n[1]/d,n[2]/d,m)}
 const quad=(p,q,r,s,m)=>{tri(p,q,r,m);tri(p,r,s,m)};
 function fan(poly,m){let c=[0,0,0];for(const p of poly)c=add(c,mul(p,1/poly.length));for(let j=0;j<poly.length;j++)tri(c,poly[j],poly[(j+1)%poly.length],m)}
 function stitch(a,b,m){for(let j=0;j<a.length;j++)quad(a[j],a[(j+1)%a.length],b[(j+1)%a.length],b[j],typeof m==='function'?m(j):m)}
 function plate(poly,n,t,m=1,edge=2,bot=0){const back=poly.map(p=>sub(p,mul(n,t)));fan(poly,m);fan(back.slice().reverse(),bot);stitch(poly,back,edge)}
 // Real rectangular rolled sections. Supports stronger flange, circular boss, and shallow strip variants.
 function bar(p,q,halfWidth,halfDepth,m=2,hint){const d=norm(sub(q,p));let h=hint|| (Math.abs(d[1])>.82?[0,0,1]:[0,1,0]);let u=norm(cross(d,h));if(Math.hypot(...u)<.5)u=norm(cross(d,[1,0,0]));const v=norm(cross(u,d));
  const ring=x=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>add(add(x,mul(u,a*halfWidth)),mul(v,b*halfDepth)));let a=ring(p),b=ring(q);stitch(a,b,m);quad(...a,m);quad(...b,m)}
 function pin(p,axis,r,h,m,N=6){let d=norm(axis),u=norm(cross(d,Math.abs(d[1])>.85?[1,0,0]:[0,1,0])),v=cross(d,u);let a=[],b=[];for(let i=0;i<N;i++){const aa=i*2*Math.PI/N;let delta=add(mul(u,r*Math.cos(aa)),mul(v,r*Math.sin(aa)));a.push(add(p,delta));b.push(add(add(p,mul(d,h)),mul(delta,.85)))}stitch(a,b,m);fan(b,m)}
 const hash=(x,y=0,k=0)=>{let a=(Math.imul(x+41,0x1e35a7bd)^Math.imul(y+139,0x46b5a953)^Math.imul(k+71,0x27d4eb2d))>>>0;a=Math.imul(a^(a>>>15),0x85ebca6b)>>>0;return ((a^(a>>>13))>>>0)/4294967296};
 return {V,add,sub,mul,mix,neg,cross,norm,tri,quad,fan,stitch,plate,bar,pin,hash,result:()=>new Float32Array(V)};
}
function gaArmor(high,seed){
 const g=gaKit(),{add,mul,mix,norm,sub,cross,quad,bar,hash}=g;
 // Octagonal barrel with two open ends. Every collar is an annulus, never a capped box.
 const shell=[[-.64,1.05],[.56,1.05],[1.05,.58],[1.05,-.55],[.58,-1.05],[-.62,-1.05],[-1.04,-.59],[-1.04,.59]];
 const pt=(x,j,u=0,s=1)=>{const a=shell[(j+8)%8],b=shell[(j+9)%8];return [x,(a[0]+(b[0]-a[0])*u)*s,(a[1]+(b[1]-a[1])*u)*s]};
 const out=(j)=>{const p=pt(0,j,.5);return norm([0,p[1],p[2]])};
 function collar(x,width,ro,ri,mat){for(let j=0;j<8;j++){let k=j+1;quad(pt(x-width,j,0,ro),pt(x-width,k,0,ro),pt(x+width,k,0,ro),pt(x+width,j,0,ro),mat);
  quad(pt(x-width,j,0,ro),pt(x-width,k,0,ro),pt(x-width,k,0,ri),pt(x-width,j,0,ri),1);
  quad(pt(x+width,j,0,ro),pt(x+width,k,0,ro),pt(x+width,k,0,ri),pt(x+width,j,0,ri),2);
  quad(pt(x-width,j,0,ri),pt(x-width,k,0,ri),pt(x+width,k,0,ri),pt(x+width,j,0,ri),0)}}
 const sleeve=[-3.07,-2.58,-1.33,-.06,1.20,2.62,3.02];for(let i=0;i<sleeve.length;i++)collar(sleeve[i],i===0||i===6?.102:.060,i===0||i===6?1.12:1.035,i===0||i===6?.835:.82,i===0||i===6?2:0);
 for(let j=0;j<8;j++){
  let n=out(j);bar(pt(-3.05,j,0,.978),pt(3.04,j,0,.978),.061,.059,1,n);
  if(high)bar(pt(-2.91,j,0,.914),pt(2.91,j,0,.914),.027,.028,2,n);
  for(let bi=0;bi<sleeve.length-1;bi++){let a=sleeve[bi]+.07,b=sleeve[bi+1]-.07;
   // V-braced bays below the side armor, visible continuously from both open ends.
   const v0=pt(a,j,.10,.91),v1=pt(b,j,.88,.91);
   bar(v0,v1,.041,.045,bi%2?1:2,n);if(high||j===0||j===4||j===6)bar(pt(a,j,.87,.91),pt(b,j,.11,.91),.033,.034,2,n);
  }
 }
 // Clipped armor panels in two clear banks, with a service gap toward the right-hand end.
 function patch(x0,x1,j,u0,u1,m,scale=1.046,t=.078){let w=x1-x0,k=Math.min(w*.14,.082),h=Math.min((u1-u0)*.13,.052);
  const p=[[x0+k,u0],[x1-k*.42,u0],[x1,u0+h],[x1,u1-h*.65],[x1-k,u1],[x0+k*.60,u1],[x0,u1-h],[x0,u0+h]].map(([x,u])=>pt(x,j,u,scale));g.plate(p,out(j),t,m,2,0)}
 const bays=[[-2.67,-1.96],[-1.925,-1.19],[-1.15,-.34],[-.30,.49],[.53,1.03],[1.57,2.19],[2.23,2.80]];
 for(let j=0;j<8;j++){let ns=out(j);for(let i=0;i<bays.length;i++){let [a,b]=bays[i],r=hash(i,j,seed);if(j===6||((j===5||j===7)&&i!==0&&i!==6))continue;
   let lo=(j===0||j===4)?.18:.04,hi=.96;if(j===0||j===4){lo=(i===1||i===4)?.30:.20;}
   let m=i===1&&j===1||i===6&&j===3||r<.065&&j===5?2:1;
   patch(a,b,j,lo,hi,m);if(high){const k=a+(b-a)*(.17+.14*r);if((i+j)%3===0)patch(k,k+(b-a)*.34,j,lo+.07,lo+.13,3,1.060,.018);
    // Access hatch is asymmetric, nested and relieved, not a painted rectangle.
    if(j===0&&(i===1||i===3)||j===3&&i===5){patch(a+.09,b-.07,j,.47,.86,0,1.059,.014);patch(a+.12,b-.10,j,.51,.84,2,1.074,.017);}
    if((i+j)%2===0){for(let u of [lo+.08,.87])g.pin(pt(a+.085,j,u,1.055),ns,.018,.026,2,5)}
   }
  }}
 // Sparse warm, sun-bleached caution plates. In the legacy palette slot 3 is oxidised metal.
 for(let [a,b,j,u] of [[-2.49,-2.17,1,.12],[-.98,-.60,0,.22],[1.75,2.04,2,.73]])patch(a,b,j,u,u+.105,3,1.075,.018);
 // Four internal open tie struts, mounted behind the front flange, do not seal the aperture.
 for(let j of [0,2,4,6]){const A=pt(-2.88,j,.24,.81),B=pt(-2.48,j+2,.73,.72);bar(A,B,.035,.030,2)}
 if(high)for(let j of [0,2,4,6]){let ns=out(j);for(let x of [-3.04,3.02])for(let u of [.16,.80])g.pin(pt(x,j,u,1.125),ns,.037,.034,1,6);}
 return g.result();
}
const GA_TRUSS_PITCH=1.76,GA_TRUSS_N=5;
function gaBay(high,seed=2461){
 const g=gaKit(),{bar,quad}=g,L=GA_TRUSS_PITCH,Y=.65,Z=.40;
 // The four chords are rolled I-beams (two load flanges + slender central web) not pipes.
 const beam=(y,z)=>{bar([0,y-.049,z],[L,y-.049,z],.095,.019,1);bar([0,y+.049,z],[L,y+.049,z],.095,.019,2);bar([0,y,z],[L,y,z],.023,.049,0);};
 for(let sy of [-1,1])for(let sz of [-1,1]){beam(sy*Y,sz*Z);if(high)bar([.05,sy*(Y+.077),sz*(Z+.057)],[L-.05,sy*(Y+.077),sz*(Z+.057)],.018,.014,1);}
 // Continuous front/back X with alternately offset crossing planes and real welded gussets.
 for(let sz of [-1,1]){let z=sz*Z,layer=g.hash(2,sz+9,seed)>.5?1:-1;
  bar([.03,-Y+.05,z-.023*sz*layer],[L-.035,Y-.035,z-.023*sz*layer],.035,.048,1,[0,0,1]);
  bar([.035,Y-.035,z+.032*sz*layer],[L-.035,-Y+.035,z+.032*sz*layer],.035,.048,2,[0,0,1]);
  g.plate([[.04,-Y+.055,z+sz*.086],[.36,-Y+.055,z+sz*.086],[.055,-Y+.32,z+sz*.086]],[0,0,sz],.036,2,0);
  if(high){g.pin([L*.5,0,z+sz*.077],[0,0,sz],.055,.039,1,6);for(let u of [.10,.17])g.pin([u,-Y+.10,z+sz*.088],[0,0,sz],.016,.016,1,5);}
 }
 bar([.02,Y,-Z],[L-.02,Y,Z],.034,.028,2);bar([.02,-Y,Z],[L-.02,-Y,-Z],.026,.027,0);
 return g.result();
}
function gaJoints(high){const g=gaKit(),Y=.65,Z=.40,P=GA_TRUSS_PITCH,N=GA_TRUSS_N,left=-P*N/2;
 for(let i=0;i<=N;i++){let x=left+i*P;let major=i===0||i===2||i===4||i===N,w=major?.073:.041;
  for(let z of [-Z,Z]){g.bar([x,-Y-.055,z],[x,Y+.055,z],w,w,major?1:2);if(major)g.bar([x,-Y-.087,z+Math.sign(z)*.059],[x,Y+.088,z+Math.sign(z)*.059],.044,.068,0);}
  for(let y of [-Y,Y])g.bar([x,y,-Z],[x,y,Z],w,w,2);
  if(major){for(let sy of [-1,1])for(let sz of [-1,1]){
    const z=Z*sz,y=Y*sy,zz=z+.106*sz;
    const patch=[[x-.14,y-.128,zz],[x+.086,y-.128,zz],[x+.139,y-.085,zz],[x+.14,y+.115,zz],[x-.087,y+.13,zz],[x-.14,y+.088,zz]];g.plate(patch,[0,0,sz],.095,2,1);if(high){for(let off of [-.064,.064])g.pin([x+off,y+off*.72,zz+.01*sz],[0,0,sz],.021,.02,i===2&&sy===1&&sz===1?3:1,6);}
   }}
 }
 return g.result();
}
// Runtime may cache 'bay' once + issue instanced integer x translations, then draw fixed connections.
// buildGroupA also produces an equivalent single static mesh for existing four-program renderers.
export function buildGroupATrussParts(high=true,seed=2461){return {bay:gaBay(high,seed),x:Array.from({length:GA_TRUSS_N},(_,j)=>(j-GA_TRUSS_N/2)*GA_TRUSS_PITCH),joints:gaJoints(high)}}
function gaTruss(high,seed){const b=buildGroupATrussParts(high,seed),out=new Float32Array(b.bay.length*b.x.length+b.joints.length);let n=0;for(const x of b.x){out.set(b.bay,n);for(let k=n;k<n+b.bay.length;k+=7)out[k]+=x;n+=b.bay.length;}out.set(b.joints,n);return out}
function gaPanel(high,seed){
 const g=gaKit(),{mix,hash,add,sub,norm,cross,bar}=g;
 // Bottom-to-top occupancy. The large aperture is real in both LODs: the four cells at (6,2)..(7,3)
 // are absent and physically unbacked. End perimeter is torn, stepped, not a rectangular cutout.
 const rows=['0011100000','0111111110','0111110011','1111110011','1111111111','0111011111','0000000110'],W=10,H=7;
 const occ=(i,j)=>i>=0&&i<W&&j>=0&&j<H&&rows[j][i]==='1';
 function vertex(i,j){let x=(i-5)*.66+(hash(i,j,seed)-.5)*.095,y=(j-3.3)*.48+x*.27+(hash(i,j,seed+1)-.5)*.09;return [x,y,.075*Math.sin(x*.86+y*.92)+.047*Math.sin(y*2.5)-.026*x+.07*Math.max(0,x-1)*Math.max(0,.5-y)]}
 const shiftZ=(p,z)=>[p[0],p[1],p[2]+z];let h=0;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){if(!occ(i,j))continue;
  const p=[vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1)],cen=mul3(p,.25);
  const next=[[i,j-1],[i+1,j],[i,j+1],[i-1,j]],rim=[],thickness=.087+.04*hash(i,j,seed+2);
  for(let k=0;k<4;k++){let a=mix(p[k],cen,.018),b=mix(p[(k+1)%4],cen,.018);rim.push(a);if(occ(...next[k]))continue;const d=norm(sub(b,a)),n=[d[1],-d[0],0],K=i*4+k,R=hash(K,j,seed+6),t=.22+.10*R;
   const dent=(l,delta,bend)=>{let v=mix(a,b,l);return [v[0]+n[0]*delta,v[1]+n[1]*delta,v[2]+bend]};const kind=hash(K,j,seed+27);if(kind<.19)continue;
   if(kind<.47){rim.push(dent(.48+.17*R,-.018-.038*R,-.014));continue;}
   if(kind<.77){rim.push(dent(t,-.06-.045*R,-.028),dent(t+.12,.012+.033*R,.026));continue;}
   rim.push(dent(t,-.043-.048*R,-.018),dent(t+.12,.036+.063*R,.04*R),dent(.73,-.038*hash(K,j,seed+9),-.020));}
  const rear=rim.map(p=>shiftZ(p,-thickness));const m=(i===2&&j===1)?3:(hash(i,j,seed+11)<.26?2:1);g.fan(rim,m);g.fan(rear.slice().reverse(),0);g.stitch(rim,rear,k=>k%7===0?3:2);
  if(high){let n=norm(cross(sub(p[1],p[0]),sub(p[3],p[0])));let at=(u,v)=>mix(mix(p[0],p[1],u),mix(p[3],p[2],u),v);
   // Paired bolt heads; some missing. Recessed access hatch only in two genuine plates.
   for(let [u,v] of [[.10,.12],[.90,.88]])if(hash(i+u*10,j,seed+14)>.27)g.pin(shiftZ(at(u,v),.008),n,.018,.016,hash(i,j,seed+17)>.65?3:2,5);
   if((i===4&&j===2)||(i===8&&j===4)){let q=[[.16,.20],[.80,.20],[.84,.66],[.73,.76],[.16,.76]].map(([u,v])=>shiftZ(at(u,v),.023));g.plate(q,n,.013,2,3,0);}
  }
  // Stiffener strips on the BACK run to adjacent occupied tiles only; no blind sheet across holes.
  if(occ(i+1,j))bar(shiftZ(mix(p[0],p[3],.47),-.150),shiftZ(mix(p[1],p[2],.47),-.150),.025,.035,2,[0,0,1]);
  if(occ(i,j+1)&&(i%2===0||high&&j%2===0))bar(shiftZ(mix(p[0],p[1],.43),-.152),shiftZ(mix(p[3],p[2],.43),-.152),.026,.033,0,[0,0,1]);
  h++;
 }
 // Bent exposed frame rails at torn extremities, following the irregular sheet (not a border).
 for(let chain of [[[0,3],[1,3],[2,3]],[[8,1],[9,1],[10,2]],[[7,6],[8,7],[9,7]],[[6,2],[6,3]],[[2,0],[2,1],[1,2]]]){
  let pp=chain.map(([i,j])=>shiftZ(vertex(i,j),-.11));for(let i=1;i<pp.length;i++)bar(pp[i-1],pp[i],.038,.047,2,[0,0,1]);
 }
 function mul3(a,k){return [0,1,2].map(j=>a.reduce((v,x)=>v+x[j],0)*k)}
 return g.result();
}
export function buildGroupA(id,high=true,seed=2461){let j=Number(String(id).replace(/^S/i,''));if(j===10)return gaArmor(!!high,seed);if(j===11)return gaTruss(!!high,seed);if(j===12)return gaPanel(!!high,seed);throw new RangeError('Group A supports S10/S11/S12');}
export const groupAPlacement={
 S10:{name:'Броневой грузовой модуль',solo:[.28,.60,.16],soloDistance:10.4,role:'One local child of S05 or wreck; nearest free one may drift independently. Mesh long on X. End openings at x≈±3.1.',accent3:[.35,.245,.091]},
 S11:{name:'Пространственная ферма',solo:[.22,.36,.27],soloDistance:13.0,role:'Attach local X along station or wreck span, not through the flight lane. No independent rotation for mounted copy.',repeat:{bayPitch:1.76,bays:5}},
 S12:{name:'Оторванная бронепанель',solo:[-.13,-.27,.10],soloDistance:10.3,role:'Rigid drift independent of distant fleet; use lower-right/side band, avoid blocking S07. Mesh faces +Z; back and open aperture visible on rotation.'}
};

