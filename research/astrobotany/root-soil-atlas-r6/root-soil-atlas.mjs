// Original source-neutral packed contact atlas. Single sampler; never alter source red.
export function bakeRootSoil(red,width,height,bounds,roots,channels=2){
 if(!(red instanceof Uint8Array)||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width*height!==red.length||![2,4].includes(channels)||bounds.length!==4||!bounds.every(Number.isFinite)||bounds[2]<=0||bounds[3]<=0||!Array.isArray(roots))throw Error('invalid root atlas domain');
 const [x0,z0,sx,sz]=bounds,SX=sx/width,SZ=sz/height,data=new Uint8Array(red.length*channels);
 for(let i=0;i<red.length;i++){data[i*channels]=red[i];if(channels===4)data[i*4+3]=255}
 for(const root of roots){
  if(!Array.isArray(root)||root.length!==3||!root.every(Number.isFinite)||root[2]<=0)throw Error('invalid root');
  const [x,z,scale]=root,u=(x-x0)/SX-.5,v=(-z-z0)/SZ-.5,r=.48*scale;
  if(u<-.5||v<-.5||u>width-.5||v>height-.5)throw Error('root outside source atlas');
  const a=Math.sin(x*.89+z*.43)*2.6,c=Math.cos(a),sn=Math.sin(a),rr=r*1.16;
  for(let j=Math.max(0,Math.floor(v-rr/SZ));j<=Math.min(height-1,Math.ceil(v+rr/SZ));j++)for(let i=Math.max(0,Math.floor(u-rr/SX));i<=Math.min(width-1,Math.ceil(u+rr/SX));i++){
   const dx=(i-u)*SX,dz=(j-v)*SZ,X=dx*c+dz*sn,Z=-dx*sn+dz*c,d=Math.hypot(X/(r*1.12),Z/(r*.85));
   const f=Math.max(0,1-d),t=f*f*(3-2*f),val=Math.round(255*t),k=(j*width+i)*channels+1;if(val>data[k])data[k]=val;
  }
 }
 let affected=0,maxInfluence=0;for(let i=0;i<red.length;i++){if(data[i*channels]!==red[i])throw Error('source red changed');const g=data[i*channels+1];if(g){affected++;maxInfluence=Math.max(maxInfluence,g)}}
 const sample=(x,z)=>{const u=(x-x0)/SX-.5,v=(-z-z0)/SZ-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;const get=(x,y)=>data[(Math.max(0,Math.min(height-1,y))*width+Math.max(0,Math.min(width-1,x)))*channels+1];return (get(i,j)*(1-a)+get(i+1,j)*a)*(1-b)+(get(i,j+1)*(1-a)+get(i+1,j+1)*a)*b};
 let minRoot=255,sumRoot=0;for(const [x,z] of roots){const v=sample(x,z);minRoot=Math.min(minRoot,v);sumRoot+=v}
 return {data,sample,stats:{roots:roots.length,affected,maxInfluence,minRoot:roots.length?minRoot:0,meanRoot:roots.length?sumRoot/roots.length:0,channels,texelBytes:data.byteLength,sourceRedExact:true,textureWidth:width,textureHeight:height}};
}
