/* Dawn Geometry: semantic luminous ribbons. Shared portable and Three.js profile. */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t, smooth=x=>{x=clamp(x);return x*x*(3-2*x)},pulse=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));
// width in CSS pixels, not device pixels. Width and energy are independent.
const profile={hairline:.28,coreMax:5.6,haloNear:3.2,haloFar:11,mainGain:1,secondaryGain:.24};
const glsl=`float dawnProfile(float x,float a,float b){float z=(x-a)/b;return exp(-z*z);}
float dawnAccent(float t){return max(dawnProfile(t,.23,.15),.72*dawnProfile(t,.73,.12));}
float dawnWidth(float t,float w){return mix(.28,w,pow(dawnAccent(t),1.4));}`;
const stops=[[0,[95,24,54]],[.23,[235,61,86]],[.55,[255,142,61]],[.8,[255,211,138]],[1,[255,249,222]]];
function color(t){t=clamp(t);let i=1;while(i<stops.length-1&&t>stops[i][0])i++;let [a,c]=stops[i-1],[b,d]=stops[i];let k=(t-a)/(b-a);return c.map((v,j)=>mix(v,d[j],k));}
function css(c,a){return `rgba(${c.map(v=>Math.round(clamp(v,0,255))).join(',')},${clamp(a)})`;}
// Tapered ribbon drawn along a projected semantic segment. A single profile supplies core + two halos.
function ribbon(g,a,b,{strength=1,peak=.8,width=4.2,warm=.8,scale=1,darkStart=.08,darkEnd=.02}={}){let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.15||strength<.008)return;let nx=-dy/len,ny=dx/len,N=Math.max(8,Math.min(24,Math.ceil(len/14))),p=[];for(let i=0;i<=N;i++){let t=i/N,accent=pulse(t,peak,.23),energy=clamp(darkStart*(1-t)+darkEnd*t+.98*accent),w=(.28+width*Math.pow(energy,1.5))*scale;p.push([mix(a[0],b[0],t),mix(a[1],b[1],t),w,energy]);}let grad=g.createLinearGradient(a[0],a[1],b[0],b[1]);for(let i=0;i<=N;i++){let t=i/N,e=p[i][3];grad.addColorStop(t,css(color(clamp(.25+.7*e*warm)),strength*e));}function band(k,opacity){g.beginPath();for(let i=0;i<=N;i++){let [x,y,w]=p[i],r=w*k*.5;i?g.lineTo(x+nx*r,y+ny*r):g.moveTo(x+nx*r,y+ny*r);}for(let i=N;i>=0;i--){let [x,y,w]=p[i],r=w*k*.5;g.lineTo(x-nx*r,y-ny*r);}g.closePath();g.globalAlpha=opacity;g.fillStyle=grad;g.fill();}g.save();g.globalCompositeOperation='lighter';band(9,.045);band(4,.10);band(1.9,.24);band(1,1);g.restore();}
// Render true projected mesh silhouette, never a traced replacement. One union mask prevents inter-part seams.
// The distance field is in a bounded ROI; the nearest boundary point transports its light profile into the halo.
let mask,mg,out,og,dist,near;function ensureCanvas(){if(!mask){mask=document.createElement('canvas');mg=mask.getContext('2d',{willReadFrequently:true});out=document.createElement('canvas');og=out.getContext('2d');}}
function silhouette(g,triangles,bounds,scale=1,accents=[]){ensureCanvas();if(!accents.length)return;let [l,t,r,b]=bounds,pad=Math.ceil(21*scale),x0=Math.floor(l-pad),y0=Math.floor(t-pad),w=Math.ceil(r+pad)-x0,h=Math.ceil(b+pad)-y0;if(w<2||h<2||w*h>850000)return;
 if(mask.width!==w||mask.height!==h){mask.width=out.width=w;mask.height=out.height=h;}mg.setTransform(1,0,0,1,-x0,-y0);mg.clearRect(x0,y0,w,h);mg.fillStyle='#fff';mg.beginPath();for(const q of triangles){const [a,b,c]=q;let cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(cross)<.01)continue;mg.moveTo(a[0],a[1]);if(cross>0){mg.lineTo(b[0],b[1]);mg.lineTo(c[0],c[1]);}else{mg.lineTo(c[0],c[1]);mg.lineTo(b[0],b[1]);}mg.closePath();}mg.fill();mg.setTransform(1,0,0,1,0,0);
 const src=mg.getImageData(0,0,w,h).data,n=w*h;if(!dist||dist.length<n){dist=new Float32Array(n);near=new Int32Array(n);}const inside=i=>src[i*4+3]>100;for(let i=0;i<n;i++){dist[i]=9999;near[i]=-1;let xx=i%w,yy=(i/w)|0;if(xx&&xx<w-1&&yy&&yy<h-1){let a=inside(i);if(a!==inside(i-1)||a!==inside(i+1)||a!==inside(i-w)||a!==inside(i+w)){dist[i]=0;near[i]=i;}}}
 function relax(i,j,d){if(near[j]>=0&&dist[j]+d<dist[i]){dist[i]=dist[j]+d;near[i]=near[j];}}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;relax(i,i-1,1);relax(i,i-w,1);relax(i,i-w-1,1.414);relax(i,i-w+1,1.414);}
 for(let y=h-2;y>=1;y--)for(let x=w-2;x>=1;x--){let i=y*w+x;relax(i,i+1,1);relax(i,i+w,1);relax(i,i+w+1,1.414);relax(i,i+w-1,1.414);}
 const img=og.createImageData(w,h),d=img.data,bw=Math.max(1,r-l),bh=Math.max(1,b-t);
 for(let i=0;i<n;i++){let j=near[i];if(j<0)continue;let dd=(dist[i]+.35)/scale;if(dd>21)continue;let xx=j%w,yy=(j/w)|0,u=(xx+x0-l)/bw,v=(yy+y0-t)/bh;
 // Authored semantic anchors supplied by host. They travel with the mesh, not the viewport.
 let e=0;for(const a of accents)e=Math.max(e,(a.gain??1)*pulse(u,a.x,a.rx)*pulse(v,a.y,a.ry));e=clamp(e);let quiet=.018+.982*Math.pow(e,.92);let width=.22+5.6*Math.pow(e,1.5);let side=inside(i);let core=Math.exp(-Math.pow(dd/(width*(side?1:.45)+.16),2))*quiet;let nearGlow=Math.exp(-Math.pow(dd/(2.4+width*.9),2))*.50*quiet,farGlow=Math.exp(-Math.pow(dd/(9+width*.8),2))*.24*quiet;let glow=clamp(nearGlow+farGlow),hot=clamp(core*1.75);let c=color(clamp(.18+.80*e+.22*(.5-v)));let halo=color(clamp(.20+.35*e));let rgb=[0,0,0];for(let k=0;k<3;k++)rgb[k]=clamp((c[k]*core+halo[k]*glow)/255,0,1);if(side){let base=.012+.01*e;rgb[0]+=base;rgb[1]+=base*.3;rgb[2]+=base*.4;d[i*4+3]=255;}else{let a=clamp(Math.max(...rgb));if(a<.002)continue;rgb=rgb.map(v=>v/a);d[i*4+3]=Math.round(a*255);}for(let k=0;k<3;k++)d[i*4+k]=Math.round(clamp(rgb[k])*255);}
 // Restore unlit opaque interior even far from an edge.
 for(let i=0;i<n;i++)if(inside(i)&&d[i*4+3]===0){d[i*4]=4;d[i*4+1]=1;d[i*4+2]=2;d[i*4+3]=255;}
 og.putImageData(img,0,0);g.drawImage(out,x0,y0);
}
root.DawnLight=Object.freeze({profile,glsl,color,ribbon,silhouette});})(globalThis);
