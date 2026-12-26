import {damageMasks} from './layered-damage.mjs';
export function agedMaterial(THREE,{seed=1,kind='wall',size=512}={}){
let s=seed>>>0;const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');
const bump=document.createElement('canvas');bump.width=bump.height=size;const b=bump.getContext('2d');
const wood=kind==='wood';ctx.fillStyle=wood?'#594735':'#a59a7b';ctx.fillRect(0,0,size,size);b.fillStyle='#888';b.fillRect(0,0,size,size);
for(let i=0;i<1800;i++){let x=rnd()*size,y=rnd()*size,r=2+rnd()*30;ctx.fillStyle='rgba(35,25,15,'+(rnd()*.12)+')';ctx.beginPath();ctx.ellipse(x,y,r,wood?1:r*.45,wood?Math.PI/2:rnd()*6,0,Math.PI*2);ctx.fill();}
if(!wood){
 for(let y=20;y<size;y+=48)for(let x=20;x<size;x+=48){ctx.strokeStyle='#80775e';ctx.beginPath();ctx.ellipse(x,y,3,8,.5,0,6.283);ctx.stroke();}
 const mask=damageMasks(THREE,{size,seed,damage:.55});const weights=mask.image.data;
 const image=ctx.getImageData(0,0,size,size),height=b.getImageData(0,0,size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const i=4*(y*size+x),j=4*((size-1-y)*size+x),w=weights[j]/255,p=weights[j+1]/255,d=weights[j+2]/255;
 const grain=rnd()*22-11,slat=Math.sin(y*.55+Math.sin(x*.025)*.5)>.1;
 const plaster=[145+grain,132+grain,112+grain],lath=slat?[91+grain,66+grain,43+grain]:[36+grain,30+grain,25+grain];
 for(let k=0;k<3;k++){image.data[i+k]=image.data[i+k]*w+plaster[k]*p+lath[k]*d;height.data[i+k]=136*w+104*p+(slat?80:24)*d;}
 }
 ctx.putImageData(image,0,0);b.putImageData(height,0,0);mask.dispose();
}
const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;const bumpMap=new THREE.CanvasTexture(bump);for(const t of [map,bumpMap]){t.wrapS=t.wrapT=THREE.RepeatWrapping;}
const h=b.getImageData(0,0,size,size).data;const n=new Uint8Array(size*size*4),r=new Uint8Array(n.length);const sample=(x,y)=>h[4*((((y+size)%size)*size)+((x+size)%size))]/255;
for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=4*(y*size+x),dx=(sample(x-1,y)-sample(x+1,y))*2,dy=(sample(x,y+1)-sample(x,y-1))*2,L=Math.hypot(dx,dy,1);n[i]=Math.round(127.5*(1+dx/L));n[i+1]=Math.round(127.5*(1+dy/L));n[i+2]=Math.round(127.5*(1+1/L));n[i+3]=255;r[i]=r[i+1]=r[i+2]=Math.round(190+sample(x,y)*55);r[i+3]=255;}
function data(a){const t=new THREE.DataTexture(a,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.flipY=true;t.needsUpdate=true;return t;}
const normalMap=data(n),roughnessMap=data(r);bumpMap.dispose();
return new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:1,metalness:0});
}
