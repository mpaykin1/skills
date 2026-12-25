// ===== Слой 2D поверх: только эффекты и значки (линии скорости, орбиты компаса, свечение, метки, интерфейс). Герои — объёмные, в fine.js =====
const FX={cv:$('fx'),x:null,dpr:1,w:0,h:0};FX.x=FX.cv.getContext('2d');
function fxResize(){const d=Math.min(devicePixelRatio||1,2);const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);if(FX.cv.width!==w||FX.cv.height!==h){FX.cv.width=w;FX.cv.height=h}FX.dpr=d;FX.w=w;FX.h=h}
const COL={ink:'#2b1a17',coat:'#ece1d2',coatS:'#c7b2a1',scarf:'#9b2a24',scarfS:'#62150f',shirt:'#2f2628',pants:'#3f2d29',pantsS:'#291d1a',boot:'#4c3429',bootS:'#33221b',skin:'#f1d3bf',skinS:'#d3a690',hair:'#2a1d1c',hairH:'#54403b',
 bone:'#efe7dc',boneS:'#c9baa8',flesh:'#2c2e4c',fleshS:'#1b1c31',rock:'#cfae9c',rockS:'#a8857a',rockH:'#e2c7b8',gold:'#d49a32',goldS:'#8a5a12',goldH:'#ffe2a0'};
// проекция мира в экран (та же матрица, что у ASCII-мира) → пиксели canvas
const CAM={vp:null,eye:[0,3,13],tgt:[0,1.5,0],roll:0,fov:.73,shake:0};
function proj(p){const m=CAM.vp;const x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];
 return[(x/w*.5+.5)*FX.w,(1-(y/w*.5+.5))*FX.h,w]}
function pxPerM(p){const a=proj(p),b=proj([p[0],p[1]+1,p[2]]);return Math.hypot(a[0]-b[0],a[1]-b[1])}
class Chain{constructor(n,len,p){this.n=n;this.len=len;this.p=[];this.o=[];for(let i=0;i<n;i++){this.p.push([p[0],p[1]-i*len]);this.o.push([p[0],p[1]-i*len])}}
 step(anchor,dt,grav,wind,stiff=0,dirx=0,diry=-1,damp_=.985){this.tt=(this.tt||0)+dt;const P=this.p,O=this.o;P[0][0]=anchor[0];P[0][1]=anchor[1];
  for(let i=1;i<this.n;i++){const p=P[i],o=O[i];const vx=(p[0]-o[0])*damp_,vy=(p[1]-o[1])*damp_;o[0]=p[0];o[1]=p[1];const fl=this.flut?Math.sin(this.tt*this.flut-i*.75)*Math.abs(wind[0])*.9:0;p[0]+=vx+wind[0]*dt*dt;p[1]+=vy+(wind[1]-grav+fl)*dt*dt;
   if(stiff){const tx=P[i-1][0]+dirx*this.len,ty=P[i-1][1]+diry*this.len;p[0]=mix(p[0],tx,stiff);p[1]=mix(p[1],ty,stiff)}}
  for(let it=0;it<3;it++)for(let i=1;i<this.n;i++){const a=P[i-1],b=P[i];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1e-5,d=(l-this.len)/l;if(i===1){b[0]-=dx*d;b[1]-=dy*d}else{a[0]+=dx*d*.5;a[1]+=dy*d*.5;b[0]-=dx*d*.5;b[1]-=dy*d*.5}}}
 shift(dx,dy){for(const p of this.p){p[0]+=dx;p[1]+=dy}for(const o of this.o){o[0]+=dx;o[1]+=dy}}}
// ---------- ГЕРОЙ: молодой боец, тёмные лохматые волосы, длинный красный шарф, светлый плащ ----------
function speedLines(x,c,n,r0,r1,seed,w){x.lineWidth=w;x.strokeStyle=COL.ink;for(let i=0;i<n;i++){const a=hash(seed,i)*TAU,q=hash(seed+2,i);x.beginPath();x.moveTo(c[0]+Math.cos(a)*r0*(1+q),c[1]+Math.sin(a)*r0*(1+q));x.lineTo(c[0]+Math.cos(a)*r1*(1+q*.5),c[1]+Math.sin(a)*r1*(1+q*.5));x.stroke()}}
// орбиты компаса: тонкие золотые эллипсы вокруг героя (как карта орбит в эталоне), глыбы бегут по ним
function orbitDraw(x,c,R,tilt,a0,alpha,w){const d=FX.dpr;x.beginPath();for(let k=0;k<=64;k++){const a=k/64*TAU;const p=proj([c[0]+Math.cos(a)*R,c[1]+Math.sin(a)*R*Math.sin(tilt)+Math.cos(a)*R*.08,c[2]+Math.sin(a)*R*Math.cos(tilt)]);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}
 x.lineWidth=(w||1.2)*d;x.strokeStyle=`rgba(214,154,52,${alpha})`;x.stroke()}
function glowAt(x,p,r,a,col='255,214,140'){const c=proj(p);if(c[2]<.1)return;const s=pxPerM(p)*r;const g=x.createRadialGradient(c[0],c[1],0,c[0],c[1],s);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(.3,`rgba(${col},${a*.35})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(c[0]-s,c[1]-s,s*2,s*2)}
