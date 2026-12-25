// M04: material-only gravity runoff for the actual rounded cast-steel casing.
// The original tiled map is sampled exactly into the dedicated atlas before local weathering.
// One additional 256² albedo map, shared original normal/metalness/roughness textures;
// no new geometry, draw pass or independently animated object.
let castRunoffMaterial=null;
function castRunoff(){
 if(castRunoffMaterial)return castRunoffMaterial;
 if(!coPaint.map?.image)return coPaint;
 const N=256,c=document.createElement('canvas');c.width=c.height=N;
 const ctx=c.getContext('2d'),src=coPaint.map.image;
 for(let u=0;u<2;u++)for(let v=0;v<2;v++)ctx.drawImage(src,u*N/2,v*N/2,N/2,N/2);
 const im=ctx.getImageData(0,0,N,N),data=im.data,base=new Uint8ClampedArray(data);
 // Individual flows originate under flange/fastener areas and start at different heights.
 const flows=Array.from({length:19},(_,i)=>({x:.075+colRand(i,93)*.85,y:.06+colRand(i,29)*.39,
   l:.23+colRand(i,55)*.54,w:.0035+colRand(i,73)*.014,s:.55+colRand(i,81)*.43,phase:colRand(i,17)*6.28}));
 let changed=0,strong=0,flowPix=0,sumDelta=0;
 const mix=(a,b,t)=>a+(b-a)*t;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x+.5)/N,v=(y+.5)/N,k=(y*N+x)*4;
  let soot=0,oxide=0;
  for(const f of flows){
   const t=(v-f.y)/f.l;if(t<0||t>1)continue;
   const center=f.x+.007*Math.sin(v*12+f.phase)+.004*(colNoise(u+f.phase,v,14)-.5);
   const width=f.w*(1-.61*t)+.0015;
   const d=Math.abs(u-center)/width, envelope=Math.pow(1-t,.63)*Math.min(1,t*16);
   const n=.55+.45*colNoise(u+f.phase,v,48);
   soot=Math.max(soot,Math.exp(-d*d*1.8)*envelope*n*f.s);
   oxide=Math.max(oxide,Math.exp(-d*d*.30)*envelope*n*f.s);
  }
  const grime=colNoise(u+.83,v+.21,9)*.62+colNoise(u,v+.62,26)*.38;
  const edge=Math.max(0,(Math.max(Math.abs(u-.5),Math.abs(v-.5))-.31)*4);
  const rim=Math.min(.38,edge*Math.max(0,(grime-.38)*.7));
  const a=Math.min(.85,oxide*.48+rim),b=Math.min(.88,soot*.90);
  let rgb=[mix(base[k],117,a),mix(base[k+1],61,a),mix(base[k+2],29,a)];
  const oil=[23,18,14];rgb=rgb.map((z,i)=>mix(z,oil[i],b));
  let delta=0;for(let i=0;i<3;i++){data[k+i]=rgb[i];delta+=Math.abs(data[k+i]-base[k+i]);}
  if(delta)changed++;if(delta>45)strong++;if(soot>.32)flowPix++;sumDelta+=delta;
 }
 ctx.putImageData(im,0,0);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
 tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;
 const material=coPaint.clone();material.map=tx;material.needsUpdate=true;
 castRunoffMaterial=material;
 mobile.castRunoff={resolution:N,flows:flows.length,changed,strong,flowPix,meanRGBDelta:sumDelta/(3*N*N),addedTextureBytes:4*N*N,extraTriangles:0,extraMeshes:0};
 return material;
}
