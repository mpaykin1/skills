/* Dawn Geometry: semantic luminous ribbons. Shared portable and Three.js profile. */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t, smooth=x=>{x=clamp(x);return x*x*(3-2*x)},pulse=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));
// width in CSS pixels, not device pixels. Width and energy are independent.
const profile={hairline:.20,coreMax:7.2,haloNear:5.0,haloFar:26,mainGain:1,secondaryGain:.24};
const glsl=`float dawnProfile(float x,float a,float b){float z=(x-a)/b;return exp(-z*z);}
float dawnAccent(float t){return max(dawnProfile(t,.23,.15),.72*dawnProfile(t,.73,.12));}
float dawnWidth(float t,float w){return mix(.28,w,pow(dawnAccent(t),1.4));}`;
const stops=[[0,[95,24,54]],[.23,[235,61,86]],[.55,[255,142,61]],[.8,[255,211,138]],[1,[255,249,222]]];
function color(t){t=clamp(t);let i=1;while(i<stops.length-1&&t>stops[i][0])i++;let [a,c]=stops[i-1],[b,d]=stops[i];let k=(t-a)/(b-a);return c.map((v,j)=>mix(v,d[j],k));}
function css(c,a){return `rgba(${c.map(v=>Math.round(clamp(v,0,255))).join(',')},${clamp(a)})`;}
// Tapered ribbon drawn along a projected semantic segment. A single profile supplies core + two halos.
function ribbon(g,a,b,{strength=1,peak=.8,width=4.2,warm=.8,scale=1,darkStart=.08,darkEnd=.02}={}){
 let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.15||strength<.008)return;
 let nx=-dy/len,ny=dx/len,N=Math.max(7,Math.min(15,Math.ceil(len/10))),p=[];for(let i=0;i<=N;i++){let t=i/N,accent=pulse(t,peak,.33),e=clamp(darkStart*(1-t)+darkEnd*t+.94*accent);let w=(.18+width*Math.pow(e,1.85))*scale;p.push([mix(a[0],b[0],t),mix(a[1],b[1],t),w,e]);}
 function band(k,opacity,offset,tint){let grad=g.createLinearGradient(a[0],a[1],b[0],b[1]);for(let i=0;i<=N;i++){let e=p[i][3],c=tint===0?[255,75+90*e,48+42*e]:tint===1?[255,126+75*e,72+65*e]:color(clamp(.25+.78*e*warm));grad.addColorStop(i/N,css(c,strength*Math.pow(e,1.4)));}g.beginPath();for(let i=0;i<=N;i++){let [x,y,w]=p[i],r=(w*k+offset*scale)*.5;i?g.lineTo(x+nx*r,y+ny*r):g.moveTo(x+nx*r,y+ny*r);}for(let i=N;i>=0;i--){let [x,y,w]=p[i],r=(w*k+offset*scale)*.5;g.lineTo(x-nx*r,y-ny*r);}g.closePath();g.globalAlpha=opacity;g.fillStyle=grad;g.fill();}
 g.save();g.globalCompositeOperation='lighter';if(width>3&&strength>.24){band(1,.045,23,0);band(1,.085,10,1);band(1,.20,4,1);band(1,.87,0,2);band(.28,.45,0,2);}else if(width>1&&strength>.25){band(1,.12,3,1);band(1,.88,0,2);}else{band(1,.88,0,2);}g.restore();
}
// Render true projected mesh silhouette, never a traced replacement. One union mask prevents inter-part seams.
// The distance field is in a bounded ROI; the nearest boundary point transports its light profile into the halo.
let mask,mg,out,og,dist,near;function ensureCanvas(){if(!mask){mask=document.createElement('canvas');mg=mask.getContext('2d',{willReadFrequently:true});out=document.createElement('canvas');og=out.getContext('2d');}}
function silhouette(g,triangles,bounds,scale=1,accents=[]){ensureCanvas();if(!accents.length)return;let [l,t,r,b]=bounds,pad=Math.ceil(30*scale),x0=Math.floor(l-pad),y0=Math.floor(t-pad),w=Math.ceil(r+pad)-x0,h=Math.ceil(b+pad)-y0;if(w<2||h<2||w*h>1250000)return;
 if(mask.width!==w||mask.height!==h){mask.width=out.width=w;mask.height=out.height=h;}mg.setTransform(1,0,0,1,-x0,-y0);mg.clearRect(x0,y0,w,h);mg.fillStyle='#fff';mg.beginPath();for(const q of triangles){const [a,b,c]=q;let cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(cross)<.01)continue;mg.moveTo(a[0],a[1]);if(cross>0){mg.lineTo(b[0],b[1]);mg.lineTo(c[0],c[1]);}else{mg.lineTo(c[0],c[1]);mg.lineTo(b[0],b[1]);}mg.closePath();}mg.fill();mg.setTransform(1,0,0,1,0,0);
 const src=mg.getImageData(0,0,w,h).data,n=w*h;if(!dist||dist.length<n){dist=new Float32Array(n);near=new Int32Array(n);}const inside=i=>src[i*4+3]>100;for(let i=0;i<n;i++){dist[i]=9999;near[i]=-1;let xx=i%w,yy=(i/w)|0;if(xx&&xx<w-1&&yy&&yy<h-1){let a=inside(i);if(a!==inside(i-1)||a!==inside(i+1)||a!==inside(i-w)||a!==inside(i+w)){dist[i]=0;near[i]=i;}}}
 function relax(i,j,d){if(near[j]>=0&&dist[j]+d<dist[i]){dist[i]=dist[j]+d;near[i]=near[j];}}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;relax(i,i-1,1);relax(i,i-w,1);relax(i,i-w-1,1.414);relax(i,i-w+1,1.414);}
 for(let y=h-2;y>=1;y--)for(let x=w-2;x>=1;x--){let i=y*w+x;relax(i,i+1,1);relax(i,i+w,1);relax(i,i+w+1,1.414);relax(i,i+w-1,1.414);}
 const img=og.createImageData(w,h),d=img.data,bw=Math.max(1,r-l),bh=Math.max(1,b-t);
 // Cache art-directed light energy on the true moving outline. Signed subpixel distance preserves a sharp edge.
 const energy=new Float32Array(n),temper=new Float32Array(n);
 for(let j=0;j<n;j++){if(near[j]!==j)continue;let u=(j%w+x0-l)/bw,v=(((j/w)|0)+y0-t)/bh,e=0;for(const a of accents)e=Math.max(e,(a.gain??1)*pulse(u,a.x,a.rx)*pulse(v,a.y,a.ry));energy[j]=clamp(e);temper[j]=clamp(.56+.60*(u-.5)-.42*(v-.5));}
 const gauss=(d,s)=>Math.exp(-d*d/(s*s));
 for(let i=0;i<n;i++){let j=near[i];if(j<0)continue;let dd=Math.max(0,dist[i]-.30)/scale;if(dd>30)continue;let e=energy[j],heat=temper[j],side=inside(i);let power=.003+.997*Math.pow(e,1.36);let width=.21+8.0*Math.pow(e,2.0);let sharp=.40+.83*Math.pow(e,2);let core=gauss(dd,sharp)*power*.91;
 // An asymmetric luminous surface ribbon: its sharp gold edge melts into warm red on the inside.
 let brush=gauss(dd,side?width:width*.24)*power*(side?.87:.18);
 let nearGlow=gauss(dd,3.8+width*.58)*power*(side?.36:.31),farGlow=gauss(dd,12.0+width*.8)*power*(side?.16:.10);
 let hot=[1,.75+.22*heat,.60+.31*heat], warm=[1,.19+.59*heat,.19+.15*heat], red=[1,.06+.13*heat,.15+.16*(1-heat)];
 let rgb=hot.map((c,k)=>Math.min(1,c*core+warm[k]*brush+warm[k]*nearGlow+red[k]*farGlow));
 if(side){let base=.005+.003*e;rgb[0]+=base;rgb[1]+=base*.38;rgb[2]+=base*.55;d[i*4+3]=255;}else{let a=clamp(Math.max(...rgb));if(a<.002)continue;rgb=rgb.map(v=>v/a);d[i*4+3]=Math.round(a*255);}for(let k=0;k<3;k++)d[i*4+k]=Math.round(clamp(rgb[k])*255);
 }
 // Restore unlit opaque interior even far from an edge.
 for(let i=0;i<n;i++)if(inside(i)&&d[i*4+3]===0){d[i*4]=4;d[i*4+1]=1;d[i*4+2]=2;d[i*4+3]=255;}
 og.putImageData(img,0,0);g.save();g.globalCompositeOperation="screen";g.globalAlpha=.65;g.filter=`blur(${7*scale}px)`;g.drawImage(out,x0,y0);g.filter="none";g.restore();g.drawImage(out,x0,y0);
}
root.DawnLight=Object.freeze({profile,glsl,color,ribbon,silhouette});})(globalThis);
