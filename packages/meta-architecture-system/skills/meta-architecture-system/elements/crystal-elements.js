/* Approved crystal elements (cathedral palace + crystal bridge) as META ARCHITECTURE SYSTEM elements.
   Each element is a function (params, kit) that emits triangles into kit.tri; every local primitive is
   wrapped with kit.wrap so Z-GUARD knows which part each face belongs to. Geometry is the approved one:
   same random sequence, same triangles, only route units. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CrystalElements=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
// Geometry kitchen for the route: palaces (from the approved cathedral) and bridges (from the approved bridge).
// Coordinates are built in each original's own units, then mapped to route units (deer units) and packed Int16 x512.
const GTAU=Math.PI*2,gclamp=(x,a,b)=>Math.max(a,Math.min(b,x)),gmix=(a,b,t)=>a+(b-a)*t,gadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],gsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],gmul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],gcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],gnorm=a=>gmul(a,1/(Math.hypot(a[0],a[1],a[2])||1));
const GSC=512;

function buildPalace(o,kit){
const TAU=GTAU,clamp=gclamp,mix=gmix,add=gadd,sub=gsub,mul=gmul,cross=gcross,norm=gnorm;let seed=o.seed;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const coords=[],kinds=[];function tri(a,b,c,k=0){if(Math.hypot(...cross(sub(b,a),sub(c,a)))<1e-7)return;kit.tri(a,b,c,k)}function quad(a,b,c,d,k=0,split=false){if(split){let p=mul(add(add(a,b),add(c,d)),.25);p=add(p,mul(sub(b,a),(rnd()-.5)*.45));p=add(p,mul(sub(d,a),(rnd()-.5)*.45));tri(a,b,p,k);tri(b,c,p,k);tri(c,d,p,k);tri(d,a,p,k)}else{tri(a,b,c,k);tri(a,c,d,k)}}
function panel(a,b,c,d,nx=2,ny=2,k=0){const P=(u,v)=>add(mul(add(mul(a,1-u),mul(b,u)),1-v),mul(add(mul(d,1-u),mul(c,u)),v));let rows=[];for(let j=0;j<=ny;j++){let r=[];for(let i=0;i<=nx;i++)r.push(P((i+(i>0&&i<nx?(rnd()-.5)*.5:0))/nx,(j+(j>0&&j<ny?(rnd()-.5)*.5:0))/ny));rows.push(r)}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)quad(rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i],k,k!==1&&rnd()<.23)}
function box(x,y,z,w,h,d,k=0,n=2){let a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],up=p=>add(p,[0,h,0]);for(const [p,q] of [[a,b],[b,c],[c,e],[e,a]])panel(p,q,up(q),up(p),n,Math.max(1,Math.min(10,Math.round(h/w*n))),k);quad(up(a),up(b),up(c),up(e),k,k!==1)}
function tube(a,b,r1,r2,k=1,n=3){let axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[0,0,1]:[0,1,0])),v=cross(axis,u);let R=(p,r,i)=>add(p,add(mul(u,r*Math.cos(TAU*i/n+Math.PI/4)),mul(v,r*Math.sin(TAU*i/n+Math.PI/4))));for(let i=0;i<n;i++)quad(R(a,r1,i),R(a,r1,i+1),R(b,r2,i+1),R(b,r2,i),k);}
function ringTower(x,z,y,levels,n=8,k=0){let prev;for(let j=0;j<levels.length;j++){let [h,r]=levels[j],ring=Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*(i+.5)/n),y+h,z+r*Math.sin(TAU*(i+.5)/n)]);if(prev)for(let i=0;i<n;i++)quad(prev[i],prev[(i+1)%n],ring[(i+1)%n],ring[i],k,j%3===1);prev=ring}if(prev)for(let i=1;i<n-1;i++)tri(prev[0],prev[i],prev[i+1],k);}
function spire(x,y,z,r,h){ringTower(x,z,y,[[0,r],[.11,r*.98],[h*.16,r*.65],[h*.45,r*.41],[h*.70,r*.19],[h*.96,r*.045],[h,.001]],6,2);for(let i=0;i<6;i++){let a=TAU*(i+.5)/6;let p=[x+r*Math.cos(a),y+.07,z+r*Math.sin(a)],q=[x+r*.78*Math.cos(a),y+h*.16,z+r*.78*Math.sin(a)];tube(p,q,.023,.016,1,3)}tube([x,y+h*.91,z],[x,y+h+.24,z],.035,.001,1,5)}
function cornice(x,y,z,w,d,h=.08){box(x,y,z,w,h,d,1,1)}
function profile(w,h,steps=6){let a=[];for(let i=0;i<=steps;i++){let u=i/steps,xx=-w/2+(w/2)*u,yy=h*Math.pow(u,.59);a.push([xx,yy])}for(let i=steps-1;i>=0;i--){let u=i/steps;a.push([w/2-(w/2)*u,h*Math.pow(u,.59)])}return a}
function archPts(cx,y,z,w,h,stem,dir=0,depth=0){let P=(x,Y)=>dir===0?[cx+x,y+Y,z+depth]:[z+depth,y+Y,cx+x];return [P(-w/2,0),...profile(w,h).map(([x,Y])=>P(x,Y+stem)),P(w/2,0)]}
function band(points,width,k=1){for(let i=0;i<points.length-1;i++)tube(points[i],points[i+1],width,width,k,3)}
// open=true keeps the frame of the portal but leaves the passage free (no glass, sill, mullions or transoms).
function windowG(cx,y,z,w,stem,peak,dir=0,warm=false,open=false){let P=(x,Y,d=0)=>dir===0?[cx+x,y+Y,z+d]:[z+d,y+Y,cx+x];let ps=archPts(cx,y,z,w,peak,stem,dir);let mid=P(0,stem*.68);if(!open){for(let i=0;i<ps.length-1;i++){let a=ps[i],b=ps[i+1];tri(a,b,mid,warm?3:2)}tri(ps[ps.length-1],ps[0],mid,warm?3:2)}band(ps,.032,1);if(open)return;tube(ps[0],ps.at(-1),.032,.032,1);for(let i=-1;i<=1;i++){let x=i*w*.23,top=stem+peak*(i===0?.78:.49);tube(P(x,0,.018),P(x,top,.018),.021,.017,1);if(i!==0){tube(P(x,stem*.74,.019),P(0,stem+peak*.72,.019),.014,.014,1)}}for(let i=0;i<3;i++){let Y=stem*(i+1)/4;tube(P(-w*.48,Y,.02),P(w*.48,Y+.07,.02),.012,.012,1)}}
function archOpen(cx,y,z,w,stem,peak,dir=0){for(let i=0;i<3;i++){let p=archPts(cx,y,z+(dir?0:0),w+i*.13,peak+i*.09,stem,dir);band(p,i===0?.048:i===1?.070:.034,i===1?0:1)}}
function tower(x,z,y,h,r){ringTower(x,z,y,[[0,r*1.15],[.12,r*1.15],[.23,r],[h*.20,r],[h*.25,r*.82],[h*.64,r*.82],[h*.70,r],[h*.76,r],[h*.81,r*.77],[h,r*.77]],6,0);for(let a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){let dx=Math.sin(a),dz=Math.cos(a);tube([x+dx*r*.92,y+.28,z+dz*r*.92],[x+dx*r*.72,y+h,z+dz*r*.72],.035,.028,1,4)}for(const s of [-1,1]){windowG(x,y+h*.33,z+s*r*.76,r*.66,h*.28,h*.12,0,false);windowG(z,y+h*.33,x+s*r*.76,r*.66,h*.28,h*.12,1,false)}ringTower(x,z,y+h*.73,[[0,r*1.05],[.08,r*1.08],[.15,r*.96]],6,1);spire(x,y+h,z,r*.89,h*.49*o.sK);}
function gable(cx,y,z,w,h,sign){let A=[cx-w/2,y,z],B=[cx+w/2,y,z],C=[cx,y+h,z],M=[cx,y+h*.32,z];tri(A,B,M,0);tri(A,M,C,2);tri(M,B,C,0);tube(A,C,.065,.04,1);tube(B,C,.065,.04,1);let q=[cx,y+h*.73,z];for(let f of [-1,1]){let m=[cx+f*w*.19,y+h*.19,z],n=[cx+f*w*.11,y+h*.46,z];tri(m,n,q,3);tube(m,n,.025,.025,1,3);tube(n,q,.025,.025,1,3);tube(q,m,.025,.025,1,3)}tube([cx-w/2,y-.12,z],[cx,y+h-.15,z],.035,.035,1);tube([cx+w/2,y-.12,z],[cx,y+h-.15,z],.035,.035,1)}
function rose(cx,y,z,r,pet){let P=(rad,a,d=0)=>[cx+rad*Math.cos(a),y+rad*Math.sin(a),z+d];const outer=pet*2,core=Math.ceil(pet*10/12);for(let j=0;j<outer;j++){let a=TAU*j/outer,b=TAU*(j+1)/outer;quad(P(r*.91,a),P(r*1.04,a),P(r*1.04,b),P(r*.91,b),1);tri(P(0,a),P(r*.91,a),P(r*.91,b),2)}for(let j=0;j<pet;j++){let a=TAU*j/pet,b=TAU*(j+.5)/pet,c=TAU*(j+1)/pet;let p=P(.15*r,b,.035),q=P(r*.57,a+.08,.035),s=P(.90*r,b,.035),t=P(r*.57,c-.08,.035);tri(p,q,s,j%3===0?3:2);tri(p,s,t,2);for(const [A,B] of [[p,q],[q,s],[s,t],[t,p]])tube(A,B,.025,.025,1,3)}for(let j=0;j<core;j++){let a=TAU*j/core,b=TAU*(j+1)/core;tri(P(0,a,.07),P(r*.12,a,.07),P(r*.12,b,.07),3)}}
// A wall from a to b (base points) of height h, with a pointed doorway cut through its middle.
function wallDoor(a,b,y,h,nx,ny,k,door){const L=Math.hypot(b[0]-a[0],b[2]-a[2]),P=(u,Y)=>[mix(a[0],b[0],u),y+Y,mix(a[2],b[2],u)],hw=door.w/2/L,u0=.5-hw,u1=.5+hw,top=door.stem+door.peak;panel(P(0,0),P(u0,0),P(u0,h),P(0,h),Math.max(2,nx>>1),ny,k);panel(P(u1,0),P(1,0),P(1,h),P(u1,h),Math.max(2,nx>>1),ny,k);panel(P(u0,top),P(u1,top),P(u1,h),P(u0,h),2,Math.max(1,Math.round(ny*(h-top)/h)),k);const pr=profile(door.w,door.peak,8);for(let i=0;i<pr.length-1;i++){const [x0,y0]=pr[i],[x1,y1]=pr[i+1];quad(P(.5+x0/L,door.stem+y0),P(.5+x1/L,door.stem+y1),P(.5+x1/L,top),P(.5+x0/L,top),k)}const out=[P(u0,0),P(u0,door.stem),...pr.map(([x,Y])=>P(.5+x/L,door.stem+Y)),P(u1,door.stem),P(u1,0)];band(out,.03,1)}
function boxDoor(x,y,z,w,h,d,k,n,door){let a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],up=p=>add(p,[0,h,0]),ny=Math.max(1,Math.min(10,Math.round(h/w*n)));wallDoor(a,b,y,h,n,ny,k,door);panel(b,c,up(c),up(b),n,ny,k);wallDoor(c,e,y,h,n,ny,k,door);panel(e,a,up(a),up(e),n,ny,k);quad(up(a),up(b),up(c),up(e),k,k!==1)}
panel=kit.wrap(panel);box=kit.wrap(box);tube=kit.wrap(tube);ringTower=kit.wrap(ringTower);spire=kit.wrap(spire);cornice=kit.wrap(cornice);band=kit.wrap(band);windowG=kit.wrap(windowG);archOpen=kit.wrap(archOpen);tower=kit.wrap(tower);gable=kit.wrap(gable);rose=kit.wrap(rose);wallDoor=kit.wrap(wallDoor);boxDoor=kit.wrap(boxDoor);
const door={w:1.65,stem:1.58,peak:1.05};
// Podium from the water up to the palace ground, so the palace stands level with the bridges.
const pd=o.D/(.94*o.Sp);
box(0,-pd,0,12.3,pd,10.5,0,6);cornice(0,-.09,0,12.45,10.65,.09);cornice(0,-pd*.55,0,12.42,10.62,.06);
for(const s of [-1,1]){for(let j=0;j<5;j++){let zc=-4+j*2;archOpen(zc,-pd+.15,s*6.2,1.3,pd*.42,pd*.28,1);windowG(zc,-pd*.5,s*6.18,.7,pd*.2,pd*.12,1,j%2===0)}for(let j=0;j<5;j++){let xc=-4.8+j*2.4;archOpen(xc,-pd+.15,s*5.3,1.5,pd*.42,pd*.28,0)}for(let j=0;j<4;j++){let zc=-3+j*2;tube([s*6.24,-pd,zc],[s*6.24,-.1,zc],.11,.08,1,4)}}
for(const a of [-1,1])for(const b of [-1,1]){ringTower(a*6.15,b*5.25,-pd,[[0,.62],[.22,.58],[pd*.7,.5],[pd*.75,.58],[pd+.18,.58],[pd+.3,.42]],8,0);spire(a*6.15,.3,b*5.25,.42,1.5*o.sK)}
// Elevated faceted plinth, ceremonial stairs on both ends, nave and transepts.
box(0,0,0,11.7,.68,8.6,0,5);cornice(0,.66,0,11.8,8.7,.09);box(0,.75,0,7.9,.38,7.5,0,5);cornice(0,1.1,0,8.0,7.6,.07);
for(const s of [1,-1])for(let j=0;j<10;j++){let y=.105*j,z=s*(4.90-j*.145);box(0,y,z,2.75,.105,.29,0,4);cornice(0,y+.09,z+s*.1,2.76,.08,.025)}
boxDoor(0,1.17,0,3.85,5.8,6.4,0,4,door);boxDoor(0,1.17,0,7.65,3.45,5.9,0,4,door);cornice(0,4.62,0,7.72,6.0);cornice(0,6.97,0,3.94,6.5);
for(const s of [-1,1]){panel([0,8.70,-3.25],[0,8.70,3.25],[s*2,6.98,3.25],[s*2,6.98,-3.25],8,3,0);for(let j=0;j<o.nw;j++){let z=-2.28+j*4.56/(o.nw-1);windowG(z,4.90,s*1.94,1.0*4/o.nw+.0,1.16,.55,1,false);windowG(z,1.65,s*3.84,.92*4/o.nw,1.65,.61,1,j%2===0);tube([s*3.87,1.18,z-.69*4/o.nw],[s*3.87,4.64,z-.69*4/o.nw],.055,.048,1);}}
for(const s of [-1,1]){let z=s*3.28;gable(0,6.9,z,4.03,1.77,s);rose(0,5.78,z+s*.03,1.08,o.pet);windowG(0,1.18,z+s*.07,1.65,1.58,1.05,0,true,true);archOpen(0,1.18,z+s*.10,1.77,1.60,1.06);archOpen(0,1.18,z+s*.19,2.02,1.64,1.15);
 // the passage: stepped jamb arches inside the wall depth and crystal colonnettes flanking the doorway
 archOpen(0,1.18,z-s*.06,1.6,1.56,1.0);archOpen(0,1.18,z-s*.30,1.62,1.56,1.0);for(const f of [-1,1]){tube([f*.9,1.17,z+s*.13],[f*.9,2.76,z+s*.13],.05,.04,1,5);tube([f*.96,1.17,z+s*.22],[f*.96,2.80,z+s*.22],.04,.035,1,5);spire(f*1.12,1.17,z+s*.3,.09,1.35)}
 for(const x of [-2.91,2.91]){gable(x,4.62,z*.93,1.86,1.05,s);windowG(x,1.26,z*.94,1.08,2.1,.64,0,false);archOpen(x,1.22,z*.96,1.22,2.14,.68)}for(const x of [-1.52,1.52])windowG(x,4.0,z+s*.02,.42,.73,.3,0,true)}
// Main crown and octagonal lantern on crossing (variable number of tiers and spire height).
{let lv=[[0,1.10],[.15,1.17],[.35,.93],[1.30,.84],[1.42,.93]];for(let i=0;i<o.lan;i++){let b=1.42+i*.42;lv.push([b+.08,.86-.06*i],[b+.30,.80-.06*i],[b+.42,.88-.06*i])}ringTower(0,0,7.65,lv,8,0);const top=lv.at(-1);spire(0,7.65+top[0],0,1.08*top[1]/.93,2.65*o.sK)}
for(const s of [-1,1])for(const z of [-2.70,2.70]){tower(s*2.10,z,1.10,6.6*o.tH,.55);tower(s*3.90,z, .75,4.75*o.tH2,.47);tower(s*5.55,z,.64,3.44*o.tH2,.37);}
for(const s of [-1,1]){tower(s*2.1,0,4.65,3.25*o.tH,.40);tower(s*3.92,0,.75,4.22*o.tH2,.42);for(const z of [-2.7,0,2.7]){for(const [xa,xb,ya,yb] of [[2.12,3.9,5.85,4.9],[3.9,5.55,4.25,3.25]]){let pts=[];for(let j=0;j<=o.arcN;j++){let t=j/o.arcN;pts.push([s*mix(xa,xb,t),mix(ya,yb,t)+.75*o.arcA*Math.sin(Math.PI*t),z])}band(pts,.10,0);band(pts.map(p=>add(p,[0,.12,0])),.035,1);band(pts.map(p=>add(p,[0,-.10,0])),.025,1);for(let j=1;j<o.arcN;j+=2)tube(pts[j],add(pts[j],[0,.24,0]),.024,.017,1,3)}}}
// Open outer galleries and railings.
for(const z of [-3.95,3.95]){for(const s of [-1,1]){for(let j=0;j<o.gal;j++){let sp=2.76/o.gal,x=s*(3.1+sp/2-.46+j*sp),hw=Math.min(.46,sp*.5);let y=.73;archOpen(x,y,z,hw*1.8,.59,.41);tube([x-hw,y,z],[x-hw,1.83,z],.065,.06,1);tube([x+hw,y,z],[x+hw,1.83,z],.065,.06,1)}tube([s*2.62,1.82,z],[s*5.86,1.82,z],.045,.045,1);for(let j=0;j<12;j++){let x=s*(2.64+j*.29);tube([x,1.82,z],[x,2.08,z],.025,.025,1,3)}tube([s*2.62,2.09,z],[s*5.86,2.09,z],.045,.045,1)}}
for(const s of [-1,1])for(const z of [-3.8,3.8]){for(const x of [1.62,5.75]){let X=s*x;ringTower(X,z,.7,[[0,.15],[.08,.17],[.18,.10],[.78,.08],[.88,.17]],5,1);ringTower(X,z,1.58,[[0,.15],[.17,.22],[.36,.13]],5,3);spire(X,1.94,z,.17,.48)}}
// Interior: column arcades, pointed vault ribs and hanging lanterns along the passage (all above the deer).
for(const s of [-1,1])for(let j=0;j<=4;j++){let z=-2.4+j*1.2;ringTower(s*1.08,z,1.17,[[0,.14],[.12,.12],[1.78,.09],[1.9,.15]],6,1)}
for(let j=0;j<=4;j++){let z=-2.4+j*1.2;band(archPts(0,1.17,z,2.16,1.15,1.9),.045,1);band(archPts(0,1.17,z,2.0,1.05,1.95,0,.05),.022,1)}
for(const s of [-1,1])for(let j=0;j<4;j++){let zc=-1.8+j*1.2;band(archPts(zc,1.17,s*1.08,1.1,.42,1.62,1),.035,1)}
for(let j=0;j<4;j++){let z=-1.8+j*1.2;tube([0,4.6,z],[0,4.18,z],.012,.012,1,3);ringTower(0,z,3.92,[[0,.05],[.1,.12],[.2,.09],[.27,.04]],6,3);spire(0,4.19,z,.05,.25)}
const C=kit.C;for(let i=0;i<C.length;i+=3){const x=C[i],y=C[i+1],z=C[i+2];C[i]=z*o.Sp;C[i+1]=o.D+y*.94*o.Sp;C[i+2]=x*o.sx*o.Sp}
return kit;
}


function buildBridge(o,kit){
const TAU=GTAU,sin=Math.sin,cos=Math.cos,min=Math.min,max=Math.max;let seed=o.seed;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const tris=[];
function tri(a,b,c,kind=0){if(Math.hypot(...cross(sub(b,a),sub(c,a)))>1e-7)kit.tri(a,b,c,Math.min(kind,3))}
function quad(a,b,c,d,kind=0,seed=0){tri(a,b,c,kind,seed);tri(a,c,d,kind,seed+1);}
function lerp(a,b,t){return a+(b-a)*t}
function mix3(a,b,t){return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
const add=gadd,sub=gsub,mul=gmul,norm=gnorm,cross=gcross;
function box(cx,cy,cz,w,h,d,kind=0){let x=w/2,y=h/2,z=d/2;
 let p=[[cx-x,cy-y,cz-z],[cx+x,cy-y,cz-z],[cx+x,cy+y,cz-z],[cx-x,cy+y,cz-z],[cx-x,cy-y,cz+z],[cx+x,cy-y,cz+z],[cx+x,cy+y,cz+z],[cx-x,cy+y,cz+z]];
 quad(p[0],p[1],p[2],p[3],kind);quad(p[4],p[7],p[6],p[5],kind);quad(p[0],p[4],p[5],p[1],kind+1);quad(p[1],p[5],p[6],p[2],kind);quad(p[2],p[6],p[7],p[3],kind+1);quad(p[4],p[0],p[3],p[7],kind);
}
function tube(a,b,ra,rb,kind=0,sides=6,tw=0){let dir=norm(sub(b,a)),up=Math.abs(dir[1])<.9?[0,1,0]:[1,0,0],u=norm(cross(dir,up)),v=norm(cross(u,dir));let A=[],B=[];for(let i=0;i<sides;i++){let ang=TAU*(i/sides)+tw,ca=cos(ang),sa=sin(ang);A.push(add(a,add(mul(u,ca*ra),mul(v,sa*ra))));B.push(add(b,add(mul(u,ca*rb),mul(v,sa*rb))));}for(let i=0;i<sides;i++){let j=(i+1)%sides;quad(A[i],A[j],B[j],B[i],kind,kind*97+i*7)} }
function pointedArch(x1,x2,y0,stem,peak,z,thick,kind=1,bridgeDepth=.42,E=.62){
  let pts=[]; const steps=10, mid=(x1+x2)/2, hw=(x2-x1)/2;
  pts.push([x1,y0,z]); pts.push([x1,y0+stem,z]);
  for(let i=0;i<=steps;i++){ let u=i/steps; let x=lerp(x1,mid,u); let yy=y0+stem+peak*Math.pow(u,E); pts.push([x,yy,z]); }
  for(let i=1;i<=steps;i++){ let u=i/steps; let x=lerp(mid,x2,u); let yy=y0+stem+peak*Math.pow(1-u,E); pts.push([x,yy,z]); }
  pts.push([x2,y0+stem,z]); pts.push([x2,y0,z]);
  for(let i=0;i<pts.length-1;i++){ tube(pts[i],pts[i+1],thick,thick,kind,5); }
  const inset=.17; if(thick>.06){ let q=[]; q.push([x1+inset,y0,z+bridgeDepth*.05]); q.push([x1+inset,y0+stem*.95,z+bridgeDepth*.05]);
    for(let i=0;i<=steps;i++){ let u=i/steps; let x=lerp(x1+inset,mid,u); let yy=y0+stem*.95+peak*.84*Math.pow(u,E); q.push([x,yy,z+bridgeDepth*.05]); }
    for(let i=1;i<=steps;i++){ let u=i/steps; let x=lerp(mid,x2-inset,u); let yy=y0+stem*.95+peak*.84*Math.pow(1-u,E); q.push([x,yy,z+bridgeDepth*.05]); }
    q.push([x2-inset,y0+stem*.95,z+bridgeDepth*.05]); q.push([x2-inset,y0,z+bridgeDepth*.05]);
    for(let i=0;i<q.length-1;i++) tube(q[i],q[i+1],thick*.43,thick*.43,kind+1,5);
  }
}
function prismTower(x,y,z,h,r,kind=0){
  box(x,y+h*.17,z,r*1.3,h*.34,.72,kind+1); box(x,y+h*.48,z,r,h*.34,.68,kind);
  for(let s of [-1,1]){ tube([x+s*r*.56,y+h*.1,z-.26],[x+s*r*.46,y+h*.72,z-.18],.06,.04,1,5); tube([x+s*r*.56,y+h*.1,z+.26],[x+s*r*.46,y+h*.72,z+.18],.06,.04,1,5); }
  box(x,y+h*.79,z,r*.76,h*.18,.58,kind+1); spire(x,y+h*.88,z,r*.42,h*.92*o.sK);
}
function spire(x,y,z,r,h){
  let levels=[[0,r],[h*.18,r*.9],[h*.45,r*.6],[h*.8,r*.18],[h,.01]];
  for(let i=0;i<levels.length-1;i++){
    let [ya,ra]=levels[i],[yb,rb]=levels[i+1];
    let A=[],B=[],n=4;
    for(let k=0;k<n;k++){ let ang=TAU*(k+.125)/n; A.push([x+cos(ang)*ra,y+ya,z+sin(ang)*ra]); B.push([x+cos(ang+0.2)*rb,y+yb,z+sin(ang+0.2)*rb]); }
    for(let k=0;k<n;k++){ let j=(k+1)%n; tri(A[k],A[j],B[j],2); tri(A[k],B[j],B[k],2); }
  }
  tube([x,y+h,z],[x,y+h+(h<0?-.22:.22),z],.04,.005,1,4);
}
function lamp(x,y,z,s=.18){ box(x,y,z,s*.6,s*.7,s*.6,3); tube([x,y-s*.55,z],[x,y-s*.04,z],.035,.03,1,5); tube([x,y+s*.35,z],[x,y+s*.66,z],.028,.02,1,5); spire(x,y+s*.7,z,s*.13,s*.23); }
function crystalPanel(a,b,c,d,rows=1,cols=1,kind=0){ for(let r=0;r<rows;r++) for(let cl=0;cl<cols;cl++){
  let u0=cl/cols,u1=(cl+1)/cols,v0=r/rows,v1=(r+1)/rows;
  let p00=mix3(mix3(a,b,u0),mix3(d,c,u0),v0), p10=mix3(mix3(a,b,u1),mix3(d,c,u1),v0), p11=mix3(mix3(a,b,u1),mix3(d,c,u1),v1), p01=mix3(mix3(a,b,u0),mix3(d,c,u0),v1);
  if(((r+cl)&1)==0){ tri(p00,p10,p11,kind); tri(p00,p11,p01,kind+2);} else { let m=[(p00[0]+p10[0]+p11[0]+p01[0])/4,(p00[1]+p10[1]+p11[1]+p01[1])/4,(p00[2]+p10[2]+p11[2]+p01[2])/4]; tri(p00,p10,m,kind); tri(p10,p11,m,kind+2); tri(p11,p01,m,kind); tri(p01,p00,m,kind+2);} }}
function archPts(w,peak,stem,x,y0,depth=0){ // arch over the walkway, in the plane x=const, spanning z
  const st=7,P=(zz,Y)=>[x+depth,y0+Y,zz],a=[P(-w/2,0)];for(let i=0;i<=st;i++){let u=i/st;a.push(P(-w/2+w/2*u,stem+peak*Math.pow(u,.59)))}for(let i=st-1;i>=0;i--){let u=i/st;a.push(P(w/2-w/2*u,stem+peak*Math.pow(u,.59)))}a.push(P(w/2,0));return a}
function ribbon(pts,r,kind=1){for(let i=0;i<pts.length-1;i++)tube(pts[i],pts[i+1],r,r,kind,5)}

box=kit.wrap(box);tube=kit.wrap(tube);pointedArch=kit.wrap(pointedArch);prismTower=kit.wrap(prismTower);spire=kit.wrap(spire);lamp=kit.wrap(lamp);crystalPanel=kit.wrap(crystalPanel);ribbon=kit.wrap(ribbon);
const hw=o.hw,bridgeDepth=.58*hw/.55,DECK=4.34,gz=hw+.4;
// span layout: m main arches (odd), two small end arches
const widths=[];for(let i=0;i<o.m;i++){let c=Math.abs(i-(o.m-1)/2);widths.push((c===0?2.9:2.8*(1-.03*c))*o.kS)}
const total=widths.reduce((a,b)=>a+b,0),Pend=total/2,piers=[];{let x=-Pend;piers.push(x);for(const w of widths){x+=w;piers.push(x)}}
const centers=widths.map((w,i)=>piers[i]+w/2),endGate=Pend+1.85,half=endGate+.7;
o.half=half;
// floor deck
box(0,4.25,0,2*half,.18,2*hw,0);
// keel crystals under the deck and crystal fins beside the railings (never above the walkway)
const xs=[-endGate,-(Pend+.45),...centers,Pend+.45,endGate];
for(let i=0;i<xs.length-1;i++){
  let x1=xs[i],x2=xs[i+1]; let top=4.18+(1-Math.abs((x1+x2)/2)/(endGate+.3))*.55;
  crystalPanel([x1,3.3,-bridgeDepth*.9],[x2,3.7,-bridgeDepth*.9],[x2,4.14,-(hw-.06)],[x1,4.14,-(hw-.06)],1,2,0);
  crystalPanel([x1,3.3,bridgeDepth*.9],[x2,3.7,bridgeDepth*.9],[x2,4.14,(hw-.06)],[x1,4.14,(hw-.06)],1,2,0);
  let ft=DECK+.12+(top-4.18)*.5;
  crystalPanel([x1,4.18,-(hw+.03)],[x2,4.18,-(hw+.03)],[x2,ft,-(hw+.10)],[x1,ft,-(hw+.10)],1,2,0);
  crystalPanel([x1,4.18,(hw+.03)],[x2,4.18,(hw+.03)],[x2,ft,(hw+.10)],[x1,ft,(hw+.10)],1,2,0);
}
// arches and piers
for(let x of piers){ box(x,2.0,0,.30,3.5,.68*hw/.55,1); spire(x,0.15,0,.12,.52); }
const smallPiers=[-(Pend+1.2),Pend+1.2];
for(let x of smallPiers){ box(x,2.0,0,.26,2.7,.64*hw/.55,1); spire(x,.15,0,.11,.50); }
const az=hw-.12;
function archFit(x1,x2,stem,peak,thick){let R=stem+peak,lim=4.12-1.18-thick;if(R>lim){let f=lim/R;stem*=f;peak*=f}for(const z of [-az,az]) pointedArch(x1,x2,1.18,stem,peak,z,thick,1,bridgeDepth,o.arcE)}
archFit(smallPiers[0],piers[0],.28,1.2,.095);archFit(piers.at(-1),smallPiers[1],.28,1.2,.095);
for(let i=0;i<widths.length;i++){let c=Math.abs(i-(o.m-1)/2),w=widths[i];if(c===0)archFit(piers[i],piers[i+1],.92,2.62*w/2.9,.13);else archFit(piers[i],piers[i+1],.6,2.2*w/2.8,.12)}
// walkway railings and posts (at the deck edges)
const rz=hw-.08;
for(let z of [-rz,rz]){ tube([-half+.1,4.4,z],[half-.1,4.4,z],.035,.035,1,5); tube([-half+.12,4.88,z],[half-.12,4.88,z],.03,.03,1,5); for(let x=-half+.4;x<=half-.39;x+=o.post) tube([x,4.41,z],[x,4.86,z],.015,.015,1,4); }
// upper ridge crests, now on both sides of the walkway instead of over it
const rx=endGate-.3,rn=2*o.m+5;
for(let z of [-(hw+.08),hw+.08]){ let pts=[];for(let i=0;i<=rn;i++){let x=-rx+2*rx*i/rn,t=Math.abs(x)/rx;pts.push([x,4.92+1.14*Math.pow(1-t,o.ridgeE),z])} for(let i=0;i<pts.length-1;i++) tube(pts[i],pts[i+1],.05,.05,1,5); }
// gates: every former centre-line tower becomes a pair of towers beside the walkway joined by a pointed portal high above the deer
const gates=[{x:-endGate,y:0,h:5.5*o.tK,r:1.05},{x:endGate,y:0,h:5.5*o.tK,r:1.05}];
for(const xc of centers){let c=1-Math.abs(xc)/Pend;gates.push({x:xc,y:2.55+.73*c,h:(3.35+.8*c)*o.tK,r:.62+.1*c})}
gates.sort((a,b)=>a.x-b.x);
for(const g of gates){
  for(const s of [-1,1]){prismTower(g.x,g.y,s*gz,g.h,g.r,0);
    if(g.y>0){spire(g.x,g.y,s*gz,g.r*.32,-1.25);tube([g.x,g.y+.1,s*gz],[g.x-.35,3.45,s*(hw-.12)],.05,.04,1,5);tube([g.x,g.y+.1,s*gz],[g.x+.35,3.45,s*(hw-.12)],.05,.04,1,5)}
    if(o.crown)  {const n=6,yy=g.y+g.h*.79+g.h*.18,rr=g.r*.62;for(let i=0;i<n;i++){let a=TAU*i/n,b=TAU*(i+1)/n;tube([g.x+rr*cos(a),yy,s*gz+rr*sin(a)*.55],[g.x+rr*cos(b),yy,s*gz+rr*sin(b)*.55],.03,.03,1,4)}}
  }
  const st=2.05,pk=.5+.15*Math.min(1,g.h/5),w=2*(gz-.36);
  ribbon(archPts(w,pk,st,g.x,DECK),.06,1);ribbon(archPts(w-.14,pk*.9,st,g.x,DECK,.13),.035,1);ribbon(archPts(w-.14,pk*.9,st,g.x,DECK,-.13),.035,1);
  const top=DECK+st+pk+.2;tube([g.x,top,-gz],[g.x,top,gz],.05,.05,1,5);tube([g.x,top+.16,-gz*.8],[g.x,top+.16,gz*.8],.03,.03,1,5);spire(g.x,top,0,.12,.75);lamp(g.x,DECK+st+pk-.16,0,.22);
}
// connections between neighbouring gate tops, along the tower lines
for(let z of [-gz,gz]) for(let i=0;i<gates.length-1;i++){const a=gates[i],b=gates[i+1];tube([a.x,a.y+a.h*.93,z],[b.x,b.y+b.h*.93,z],.07,.06,1,5);}
// crystal underhangs
for(let x of [...piers,...centers]){ spire(x,1.0,0,.10,.55); }
for(let x of smallPiers) spire(x,.98,0,.085,.5);
// lamps on posts beside the walkway
for(let i=0;i<gates.length-1;i++){const a=gates[i].x,b=gates[i+1].x;for(let q=1;q<=o.lampN;q++){const x=a+(b-a)*q/(o.lampN+1);for(const s of [-1,1]){const z=s*(hw+.16);tube([x,4.34,z],[x,5.12,z],.03,.025,1,5);lamp(x,5.33,z,.34)}}}
// base reflections anchors (small feet)
for(let x of [-endGate,...piers,endGate]) box(x,.1,0,.4,.2,.62*hw/.55,4);
for(const x of [...smallPiers,...piers]){for(const y of [1.2,3.4])tube([x,y,-(hw-.13)],[x,y,(hw-.13)],.052,.052,1,5);}
const C=kit.C;for(let i=0;i<C.length;i++)C[i]*=o.Sb;kit.half=half*o.Sb;return kit;
}

return {buildPalace,buildBridge};
});
