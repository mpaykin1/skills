// Hydration is mandatory before glTFLoader sees the stripped template.
export function hydrateScuteJSON(j,bin,gen){
 const m=j.extras?.METAScuteRecipe;if(!m)throw Error('no horn recipe descriptor');
 const keyMap={POSITION:'positions',NORMAL:'normals',TEXCOORD_0:'texcoords',COLOR_0:'colors',JOINTS_0:'joints',WEIGHTS_0:'weights'};
 const byteArrays=[];let offset=bin.byteLength;for(const [k,x] of Object.entries(m.views)){
  const a=gen[keyMap[k]],v=j.bufferViews[x.view],ac=j.accessors[x.accessor],bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
  if(bytes.length!==v.byteLength)throw Error('generated attribute byte length mismatch '+k);
  const pad=(-offset)&3;if(pad){byteArrays.push(new Uint8Array(pad));offset+=pad}
  j.bufferViews[x.view]={buffer:0,byteOffset:offset,byteLength:bytes.length};byteArrays.push(bytes);offset+=bytes.length;
  if(ac.min||ac.max){const stride=k==='POSITION'||k==='NORMAL'?3:k==='TEXCOORD_0'?2:4,mn=Array(stride).fill(Infinity),mx=Array(stride).fill(-Infinity);
   for(let i=0;i<a.length;i++){mn[i%stride]=Math.min(mn[i%stride],a[i]);mx[i%stride]=Math.max(mx[i%stride],a[i]);}ac.min=mn;ac.max=mx;}
 }
 const out=new Uint8Array(offset);out.set(bin);let at=bin.byteLength;for(const a of byteArrays){out.set(a,at);at+=a.length}if(at!==offset)throw Error('hydrate length');j.buffers[0].byteLength=out.length;delete j.extras.METAScuteRecipe;
 return {j,bin:out};
}
