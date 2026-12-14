/* World elements for META ARCHITECTURE SYSTEM (MIT, META GAMES): the pieces that tie approved palaces and
   bridges into a whole world, drawn after the crystal-world sketch.
   buildTerrace: a plaza on terraced, faceted dark-crystal cliffs that step down into the water, with a
   balustrade, lanterns, walkway arms toward each linked neighbour, an optional gargoyle-dragon on a pillar,
   plus side data: waterfall sheets with mist at the foot, and instanced props (crystal plants and blooms,
   red banners, hanging crystal vines, lanterns hanging on chains from gold brackets and hook posts).
   Every primitive is wrapped with kit.wrap so Z-GUARD knows which part each face belongs to.
   Kinds: 0 stone/floor, 1 gold or wood trim, 2 stained glass, 3 lamp, 5 dark crystal. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.WorldElements=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const TAU=Math.PI*2,add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(a[0],a[1],a[2])||1));
const DIRA=[0,Math.PI/2,Math.PI,-Math.PI/2];// E N W S as angles in the x-z plane (x=cos, z=sin)
const angDist=(a,b)=>{let d=Math.abs(((a-b)%TAU+TAU)%TAU);return Math.min(d,TAU-d)};

// o: {seed, R plaza radius, h plaza height, arms:[{d,len}], hub:-1|dir, gargoyle:bool, falls:n, plants:n, big:0..1, chapels:n}
function buildTerrace(o,kit){
  let seed=(o.seed|0)||1;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const R=o.R,h=o.h,arms=o.arms||[],tri=(a,b,c,k)=>kit.tri(a,b,c,k);
  const armAng=arms.map(a=>DIRA[a.d]),gap=Math.atan2(1.95,R)+.08,inGap=t=>armAng.some(a=>angDist(a,t)<gap);
  const quad=(a,b,c,d,k,split)=>{if(split){let p=mul(add(add(a,b),add(c,d)),.25);p=add(p,mul(sub(b,a),(rnd()-.5)*.4));p=add(p,mul(sub(d,a),(rnd()-.5)*.4));tri(a,b,p,k);tri(b,c,p,k);tri(c,d,p,k);tri(d,a,p,k)}else{tri(a,b,c,k);tri(a,c,d,k)}};
  const box=kit.wrap((x,y,z,w,hh,d,k,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(dx,dy,dz)=>[x+dx*c-dz*s,y+dy,z+dx*s+dz*c],
    q=[P(-w/2,0,-d/2),P(w/2,0,-d/2),P(w/2,0,d/2),P(-w/2,0,d/2)],u=q.map(p=>add(p,[0,hh,0]));for(let i=0;i<4;i++)quad(q[i],q[(i+1)%4],u[(i+1)%4],u[i],k);quad(u[0],u[1],u[2],u[3],k)});// no bottom face: it sits on a floor (would z-fight) and is never seen
  const tube=kit.wrap((a,b,r,k,n=4)=>{const ax=norm(sub(b,a)),u=norm(cross(ax,Math.abs(ax[1])>.9?[1,0,0]:[0,1,0])),v=cross(ax,u),Rg=(p,i)=>add(p,add(mul(u,r*Math.cos(TAU*i/n+.4)),mul(v,r*Math.sin(TAU*i/n+.4))));for(let i=0;i<n;i++)quad(Rg(a,i),Rg(a,i+1),Rg(b,i+1),Rg(b,i),k)});
  const lamp=kit.wrap((x,y,z,s)=>{const top=[x,y+s*2.1,z],bot=[x,y,z],m=[0,1,2,3,4,5].map(i=>[x+s*.62*Math.cos(TAU*i/6),y+s*.95,z+s*.62*Math.sin(TAU*i/6)]);for(let i=0;i<6;i++){tri(bot,m[i],m[(i+1)%6],3);tri(top,m[(i+1)%6],m[i],3)}
    const c=[0,1,2,3].map(i=>[x+s*.3*Math.cos(TAU*i/4+.78),y+s*2.1,z+s*.3*Math.sin(TAU*i/4+.78)]),tp=[x,y+s*2.75,z];for(let i=0;i<4;i++)tri(c[i],c[(i+1)%4],tp,1)});
  const props=[],falls=[];
  // gold vase balusters between rail posts (ATLAS prop type 5): 3 per span, seed from position, no rnd() so the layout never shifts
  const vases=(a,b,yaw)=>{for(const f of [.25,.5,.75]){const x=a[0]+(b[0]-a[0])*f,z=a[2]+(b[2]-a[2])*f;props.push(x,h,z,1,yaw,(Math.abs(x*7.13+z*3.71))%1,5,0)}};
  const lanternPost=kit.wrap((x,z,hh,yaw,banner,out)=>{box(x,h,z,.34,.28,.34,1,yaw);box(x,h+.28,z,.2,hh,.2,1,yaw);lamp(x,h+.28+hh,z,.26);
    if(banner)props.push(x,h+.28+hh-.35,z,1.05+.25*rnd(),yaw,rnd(),1,0);
    // a gold bracket reaching outward, a lantern hanging on a chain from its end (prop type 3)
    if(out){const y=h+.28+hh-.14,e=[x+out[0]*.78,y,z+out[1]*.78];tube([x,y,z],e,.045,1);tube([x,y-.32,z],[x+out[0]*.4,y,z+out[1]*.4],.03,1);props.push(e[0],y-.02,e[2],.85+.2*rnd(),yaw,rnd(),3,0)}});

  // 1. cliff: rings stepping down and out (plaza lip, two ledges, foot under the water), faceted, dark crystal
  const n=16,ang=Array.from({length:n},(_,i)=>TAU*(i+.5)/n+(rnd()-.5)*.16),jit=ang.map(()=>.94+.12*rnd());
  const prof=[[0,h],[.2,h-.6],[.6,h*.64],[3.4,h*.64-.25],[3.9,h*.34],[6.6,h*.34-.3],[7.3,-1.4]];
  const ring=(k)=>ang.map((t,i)=>{const r=(R+prof[k][0])*(k<2?1:jit[i]*(1+.05*Math.sin(i*2.3+k))),y=prof[k][1]+(k>1&&k<6?(rnd()-.5)*.35:0);return [r*Math.cos(t),y,r*Math.sin(t)]});
  const rings=prof.map((_,k)=>ring(k));
  // crags: inner rows of a cliff face bulge out by a hash of (column, row) - shared by both neighbours, no rnd() call,
  // so the world layout does not move; every other column juts further -> vertical crystal ridges as on the etalon
  const crag=(p,i,A,r,rows)=>{if(r>=rows)return p;const q=(Math.sin((i%n)*12.9898+r*78.233+rows*3.7+A[0][1]*.37)*43758.5453)%1,s=1+(.035+.06*Math.abs(q))*((i%2)?1.6:.6)*Math.sin(Math.PI*r/rows);return [p[0]*s,p[1],p[2]*s]};
  const cliff=kit.wrap((A,B,rows)=>{for(let i=0;i<n;i++){const a=A[i],b=A[(i+1)%n],c=B[(i+1)%n],d=B[i];let pa=a,pb=b;
    for(let r=1;r<=rows;r++){const f=r/rows,j=r<rows?(rnd()-.5)*.5:0,pd=crag(add(add(mul(a,1-f),mul(d,f)),[j,0,-j]),i,A,r,rows),pc=crag(add(add(mul(b,1-f),mul(c,f)),[-j*.6,0,j*.6]),i+1,A,r,rows);quad(pa,pb,pc,pd,5,true);pa=pd;pb=pc}}});
  for(let k=0;k<prof.length-1;k++){const dy=Math.abs(prof[k][1]-prof[k+1][1]);cliff(rings[k],rings[k+1],Math.max(1,Math.min(4,Math.round(dy/3.2))))}

  // 2. plaza top (floor material) and its kerb
  const top=kit.wrap(()=>{const c=[0,h,0];for(let i=0;i<n;i++)tri(c,rings[0][i],rings[0][(i+1)%n],0)});top();

  // 3. balustrade around the rim, open where an arm leaves; lantern posts with banners at every opening
  const bal=kit.wrap(()=>{const rr=R-.38,steps=Math.round(TAU*rr/1.5);let prev=null;
    for(let s=0;s<=steps;s++){const t=TAU*s/steps;if(inGap(t)){prev=null;continue}const x=rr*Math.cos(t),z=rr*Math.sin(t);box(x,h,z,.16,.95,.16,1,t);
      const p=[x,h+.98,z];if(prev){tube(prev,p,.07,1);vases(prev,p,t)}prev=p}});bal();
  for(const a of armAng)for(const sg of [-1,1]){const t=a+sg*gap,rr=R-.38;lanternPost(rr*Math.cos(t),rr*Math.sin(t),2.3,a,true)}

  // 4. walkway arms toward linked neighbours: deck at plaza height, rails, lanterns, crystal piers to the water
  for(const arm of arms){if(arm.len<=.05)continue;const a=DIRA[arm.d],ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux,s0=R-1.3,s1=R+arm.len,hw=1.75;
    const P=(s,w,y)=>[ux*s+vx*w,y,uz*s+vz*w];
    kit.wrap(()=>{quad(P(s0,-hw,h),P(s1,-hw,h),P(s1,hw,h),P(s0,hw,h),0);for(const w of [-hw,hw])quad(P(s0,w,h),P(s1,w,h),P(s1,w,h-.75),P(s0,w,h-.75),0);quad(P(s0,-hw,h-.75),P(s1,-hw,h-.75),P(s1,hw,h-.75),P(s0,hw,h-.75),0)})();
    for(const w of [-hw+.17,hw-.17]){const rail=kit.wrap(()=>{let prev=null;const m=Math.max(1,Math.round((s1-R-.3)/1.5));for(let i=0;i<=m;i++){const s=R+.3+(s1-R-.3)*i/m,p=P(s,w,h);box(p[0],h,p[2],.16,.95,.16,1,a);const q=[p[0],h+.98,p[2]];if(prev){tube(prev,q,.07,1);vases(prev,q,a)}prev=q}});if(s1-R>1.2)rail()}
    for(let s=R+7;s<s1-1.5;s+=7.5)for(const w of [-hw+.17,hw-.17]){const p=P(s,w,h),sg=Math.sign(w);lanternPost(p[0],p[2],1.9,a,false,[vx*sg,vz*sg])}
    // crystal vines hang from the deck edges over the drop (prop type 2): air below, nothing on the walk
    for(let s=R+1.6;s<s1-1;s+=1.7+rnd()*1.1)for(const w of [-hw-.07,hw+.07])if(rnd()<.75){const p=P(s,w,h-.05);props.push(p[0],p[1],p[2],1.6+.9*rnd(),a,rnd(),2,0)}
    for(let s=R+5.2;s<s1-.8;s+=6.5){const p=P(s,0,0);box(p[0],-1.4,p[2],1.1,h-.75+1.4+.08,1.1,5,a)}}

  // 5. gargoyle-dragon on a pillar at a landmark node, on the outer ledge between arms
  let gargT=null;if(o.gargoyle){let t=Math.PI/4;for(let i=0;i<8&&inGap(t);i++)t+=Math.PI/2;const rr=R+2.2,x=rr*Math.cos(t),z=rr*Math.sin(t),y0=h*.64-.3,ph=h-y0+3.2;
    kit.wrap(()=>{const nn=8,lv=[[0,1.05],[ph*.08,.9],[ph*.92,.78],[ph,.98],[ph+.35,1.05]];let pr=null;for(const [yy,r] of lv){const rg=Array.from({length:nn},(_,i)=>[x+r*Math.cos(TAU*i/nn),y0+yy,z+r*Math.sin(TAU*i/nn)]);if(pr)for(let i=0;i<nn;i++)quad(pr[i],pr[(i+1)%nn],rg[(i+1)%nn],rg[i],yy>ph*.9||yy<ph*.1?1:5);pr=rg}const c=[x,y0+ph+.35,z];for(let i=0;i<nn;i++)tri(pr[i],pr[(i+1)%nn],c,1)})();
    dragon(kit,[x,y0+ph+.35,z],t+Math.PI,1.25,rnd,quad,tri);gargT=t}

  // 5b. two hook posts on the first ledge, each with a lantern hanging from its arm (as on the sketch's right ledge)
  for(let i=0,tries=0;i<2&&tries<30;tries++){const t=rnd()*TAU;if(inGap(t)||(gargT!==null&&angDist(t,gargT)<.6))continue;i++;const r=R+2.3,ux=Math.cos(t),uz=Math.sin(t),x=r*ux,z=r*uz,y0=h*.64-.25,top=y0+2.7;
    kit.wrap(()=>{tube([x,y0-.25,z],[x,top,z],.075,1,5);tube([x,top,z],[x+ux*.85,top,z+uz*.85],.045,1);tube([x,top-.4,z],[x+ux*.45,top,z+uz*.45],.03,1);lamp(x,top+.02,z,.12)})();
    props.push(x+ux*.85,top-.02,z+uz*.85,.9+.2*rnd(),t,rnd(),3,0)}

  // 6. waterfalls from the rim over both ledges into the water (side data: x,y,z,u,v,len per vertex)
  const fallN=o.falls||0;for(let f=0,tries=0;f<fallN&&tries<20;tries++){const t=rnd()*TAU;if(inGap(t)||armAng.some(a=>angDist(a,t)<gap+.35))continue;f++;
    const w=2.6+rnd()*2.4,ux=Math.cos(t),uz=Math.sin(t),tx=-uz,tz=ux,sheets=[[R+.95,h-.4,h*.64-.25],[R+4.25,h*.64-.3,h*.34-.3],[R+7.65,h*.34-.35,-.05]];
    for(const [r,y0,y1] of sheets){const ww=w*(1+.25*(r-R)/7),L=y0-y1,p=(s,y)=>[ux*r+tx*s*ww/2,y,uz*r+tz*s*ww/2],A=p(-1,y0),B=p(1,y0),C=p(1,y1),D=p(-1,y1);
      falls.push(...A,0,0,L,...B,1,0,L,...C,1,1,L,...A,0,0,L,...C,1,1,L,...D,0,1,L)}
    // mist where the water lands: two crossed soft sheets (L=-1 marks mist for the shader)
    const mr=R+8.05,mw=w*1.25+1.1,mc=[ux*mr,0,uz*mr];for(const [ax,az] of [[tx,tz],[ux,uz]]){const q=(s,y)=>[mc[0]+ax*s*mw/2,y,mc[2]+az*s*mw/2];
      falls.push(...q(-1,1.9),0,0,-1,...q(1,1.9),1,0,-1,...q(1,-.1),1,1,-1,...q(-1,1.9),0,0,-1,...q(1,-.1),1,1,-1,...q(-1,-.1),0,1,-1)}}

  // 7. crystal plants and open crystal blooms on the ledges and at the waterline
  //    (instanced, 8 floats: x,y,z,scale,yaw,seed,type,0; types 0 plant, 1 banner, 2 vine, 3 hanging lantern, 4 bloom)
  const big=o.big||.22; // share of large glowing crystal clusters (location type: grotto has more)
  const plants=(r0,r1,y,count)=>{for(let i=0,tries=0;i<count&&tries<40;tries++){const t=rnd()*TAU;if(inGap(t))continue;i++;const r=r0+(r1-r0)*rnd();const bl=rnd()<.35,k=rnd();props.push(r*Math.cos(t),y,r*Math.sin(t),bl?.8+.8*k:k>1-big?2.4+1.3*(k-1+big)/big:.7+1.6*k,rnd()*TAU,rnd(),bl?4:0,0)}};
  plants(R+1.1,R+3.1,h*.64-.3,o.plants||7);plants(R+4.4,R+6.3,h*.34-.4,(o.plants||7)+2);plants(R+7.6,R+8.6,-.15,5);
  // 8. small gothic chapels on the first ledge with a lit pointed window facing out (as on the sketch's cliffs);
  //    built last so the rnd() sequence of everything above is unchanged
  const chapel=kit.wrap((t,y)=>{const r=R+2.1,ux=Math.cos(t),uz=Math.sin(t),vx=-uz,vz=ux,x=ux*r,z=uz*r,W=1.5,D=1.9,H=1.7,RH=1.05,
    P=(a,b,yy)=>[x+ux*a+vx*b,y+yy,z+uz*a+vz*b];box(x,y,z,W,H,D,4,t);
    const f1=P(-W/2,-D/2,H),f2=P(W/2,-D/2,H),f3=P(W/2,D/2,H),f4=P(-W/2,D/2,H),r1=P(-W/2,0,H+RH),r2=P(W/2,0,H+RH);
    quad(f1,f2,r2,r1,0);quad(f3,f4,r1,r2,0);tri(f2,f3,r2,0);tri(f4,f1,r1,0);
    const sp=P(W*.15,0,H+RH),st=P(W*.15,0,H+RH+1.25);tube(sp,st,.07,1);tri(P(W*.15-.12,-.12,H+RH+1.05),P(W*.15+.12,.12,H+RH+1.05),st,1);
    const o2=W/2+.03,wa=P(o2,-.3,.45),wb=P(o2,.3,.45),wc=P(o2,.3,1.15),wd=P(o2,-.3,1.15),wt=P(o2,0,1.5);quad(wa,wb,wc,wd,3);tri(wd,wc,wt,3);
    const o3=o2+.02,g1=P(o3,-.36,.4),g2=P(o3,.36,.4);tube(g1,P(o3,-.36,1.15),.035,1);tube(g2,P(o3,.36,1.15),.035,1);tube(P(o3,-.36,1.15),P(o3,0,1.56),.035,1);tube(P(o3,.36,1.15),P(o3,0,1.56),.035,1)});
  const nCh=o.chapels===undefined?1:o.chapels;for(let c=0,tries=0;c<nCh&&tries<20;tries++){const t=rnd()*TAU;if(inGap(t)||armAng.some(a=>angDist(a,t)<gap+.3))continue;c++;chapel(t,h*.64-.2)}
  return {props:new Float32Array(props),falls:new Float32Array(falls)};
}

// A crouching gargoyle-dragon from lofted rings (body, neck, head, tail) and folded crystal wings (stained glass).
function dragon(kit,base,yaw,S,rnd,quad,tri){const c=Math.cos(yaw),s=Math.sin(yaw),W=p=>[base[0]+(p[0]*c-p[2]*s)*S,base[1]+p[1]*S,base[2]+(p[0]*s+p[2]*c)*S];
  const loft=kit.wrap((sec,k,nn=7)=>{let pr=null;for(let j=0;j<sec.length;j++){const [p,r1,r2]=sec[j],q=sec[Math.min(j+1,sec.length-1)][0],o=sec[Math.max(j-1,0)][0],ax=norm(sub(q,o)),u=norm(cross(ax,Math.abs(ax[1])>.9?[1,0,0]:[0,1,0])),v=cross(ax,u);
      const rg=Array.from({length:nn},(_,i)=>{const t=TAU*i/nn;return W(add(p,add(mul(u,r1*Math.cos(t)),mul(v,r2*Math.sin(t)))))});if(pr)for(let i=0;i<nn;i++)quad(pr[i],pr[(i+1)%nn],rg[(i+1)%nn],rg[i],k);pr=rg}
    const tip=W(sec[sec.length-1][0]);for(let i=0;i<nn;i++)tri(pr[i],pr[(i+1)%nn],tip,k)});
  loft([[[ .55,.35,0],.05,.05],[[.35,.45,0],.3,.26],[[0,.55,0],.38,.32],[[-.35,.62,0],.33,.28],[[-.55,.8,0],.2,.18],[[-.62,1.15,0],.15,.14],[[-.72,1.38,0],.17,.15],[[-1.0,1.42,0],.13,.11],[[-1.2,1.38,0],.04,.05]],5);
  loft([[[.5,.38,0],.16,.14],[[.85,.25,.15],.11,.1],[[1.05,.05,.35],.08,.07],[[.95,-.25,.5],.05,.05],[[.75,-.45,.45],.01,.01]],5,5);
  for(const sd of [-1,1]){loft([[[-.3,.5,.2*sd],.1,.09],[[-.42,.2,.28*sd],.08,.07],[[-.5,0,.26*sd],.05,.05]],5,5);loft([[[.3,.45,.18*sd],.12,.1],[[.35,.15,.27*sd],.09,.08],[[.28,0,.25*sd],.05,.05]],5,5);
    loft([[[-.78,1.45,.06*sd],.04,.04],[[-.7,1.68,.12*sd],.03,.03],[[-.55,1.8,.16*sd],.005,.005]],1,4);
    kit.wrap(()=>{const r=[-.1,.7,.25*sd],tips=[[.35,1.55,.75*sd],[.65,1.15,1.0*sd],[.75,.75,.9*sd],[.6,.45,.55*sd]],bones=tips.map(p=>W(p)),root=W(r);
      for(let i=0;i<tips.length-1;i++){tri(root,bones[i],bones[i+1],2)}for(const b of bones){const m=mul(add(root,b),.5);quad(root,add(root,[0,.03*S,0]),add(b,[0,.03*S,0]),b,1)}})();
    loft([[[-.86,1.42,.07*sd],.035,.035],[[-.9,1.42,.075*sd],.03,.03]],3,4)}
  loft([[[-.86,1.43,.07],.03,.03],[[-.9,1.43,.075],.025,.025]],3,4);
}

return {buildTerrace,DIRA};
});
