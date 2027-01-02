// Final owner-source DataTexture payloads only, no texture object replacement.
export function createFinalTexturePool(Source) {
 const buckets=new Map(),seen=new WeakSet(),shared=new WeakSet(),rows=[];
 const count={eligible:0,groups:0,reused:0,exactBytesCompared:0,detached:0};
 const fields=["wrapS","wrapT","wrapR","magFilter","minFilter","anisotropy","internalFormat","format","type","generateMipmaps","premultiplyAlpha","flipY","unpackAlignment","colorSpace","compareFunction"];
 function key(t,im){return JSON.stringify([im.width,im.height,...fields.map(k=>t[k]??null)])}
 function uv(t){return JSON.stringify([t.mapping,t.channel,t.offset?.toArray(),t.repeat?.toArray(),t.center?.toArray(),t.rotation,t.matrixAutoUpdate,t.matrix?.toArray()])}
 function sample(a){let q="";for(let j=0;j<32;j++)q+=String(a[Math.floor((a.length-1)*j/31)])+":";return q}
 function register(t,role){
  if(!t?.isDataTexture||seen.has(t))return;seen.add(t);const im=t.image,a=im?.data;
  if(!(a instanceof Uint8Array)||im.width!==768||im.height!==768||a.length!==768*768*4||t.source?.dataReady===false||t.mipmaps?.length||t.isCompressedTexture)return;
  count.eligible++;const k=key(t,im)+"|"+sample(a),items=buckets.get(k)||[],before=uv(t),id=t.id,oldSource=t.source;
  for(const p of items){
   if(oldSource===p.source)return;
   const b=p.source.data?.data;if(!(b instanceof Uint8Array)||b.length!==a.length)continue;
   let same=true;for(let j=0;j<a.length;j++){count.exactBytesCompared++;if(a[j]!==b[j]){same=false;break}}
   if(!same)continue;
   // Three source/cache-key reference counting owns actual GPU lifetime.
   t.dispose();t.source=p.source;t.needsUpdate=true;
   if(t.id!==id||uv(t)!==before||t.source.data.data!==b)throw Error("shared source altered texture identity");
   shared.add(p.source);count.reused++;rows.push({role,textureId:id,ownerRole:p.role,ownerId:p.id,oldSource:oldSource.id??oldSource.uuid,sharedSource:t.source.id??t.source.uuid,uvExact:true,bytes:a.length});return;
  }
  items.push({source:oldSource,role,id});buckets.set(k,items);count.groups++;
 }
 function beforeUpdate(t,size){
  // A subsequent write to any shared Source must detach; don't mutate another texture's image.
  if(shared.has(t.source)){t.dispose();t.source=new Source({data:t.image.data,width:t.image.width,height:t.image.height});seen.delete(t);count.detached++}
  else if(t.image.width!==size||t.image.height!==size)t.dispose()
 }
 function finish(){buckets.clear()}
 function stats(){return {...count,rows:rows.slice(),scope:"immutable final 768x768 exact byte + sampler match; allocation externally measured"}}
 return {register,beforeUpdate,finish,stats}
}
