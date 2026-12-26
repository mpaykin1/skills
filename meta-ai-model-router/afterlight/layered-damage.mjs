// Generate material masks in UV space; use matching UVs for all layers.
export function damageMasks(THREE,{size=512,seed=1,damage=.38}={}){
 size=Math.max(64,Math.min(2048,Math.floor(size)||512));damage=Math.max(0,Math.min(1,damage));
 const a=new Uint8Array(size*size*4);let s=seed>>>0;
 const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 const blobs=Array.from({length:14},()=>[rnd(),rnd(),.035+rnd()*.19,rnd()*6.28]);
 const smooth=(lo,hi,v)=>{const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t);};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=x/size,v=y/size;let field=-1;
 for(const [cx,cy,r,p] of blobs){let dx=u-cx,dy=v-cy;dx-=Math.round(dx);dy-=Math.round(dy);const ang=Math.atan2(dy,dx);const edge=r*(.8+.15*Math.sin(5*ang+p)+.1*Math.sin(11*ang-p));field=Math.max(field,edge-Math.hypot(dx,dy));}
 field+=.008*Math.sin(u*94+Math.sin(v*31))*Math.sin(v*117)+.004*Math.sin(u*287+v*193);
 const exposed=damage===0?0:smooth(-.005,.005,field-(1-damage)*.12);
 const deep=exposed*smooth(.018,.035,field-(1-damage)*.12);
 const edge=exposed-deep;const i=(y*size+x)*4;
 a[i]=Math.round((1-exposed)*255);a[i+1]=Math.round(edge*255);a[i+2]=Math.round(deep*255);a[i+3]=255;
 }
 const tex=new THREE.DataTexture(a,size,size,THREE.RGBAFormat);tex.colorSpace=THREE.NoColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
