// Exact content identity, never trust image indices, names or a short hash.
// GPU texture storage is only shared within one GL host and identical sampling/encoding.
export function groupExactImages(assets){
 const unique=[],buckets=new Map(),indices=[];
 const eq=(a,b)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true};
 for(const a of assets){
  const row=[];
  for(const im of a.images){
   if(!(im.bytes instanceof Uint8Array)||!im.bytes.length||typeof im.mime!=='string')throw Error('invalid embedded image');
   const b=im.bytes,n=b.length,key=im.mime+'|'+n+'|'+Array.from(b.subarray(0,16)).join(',')+'|'+Array.from(b.subarray(Math.max(0,n-16))).join(',');
   let matches=buckets.get(key);if(!matches){matches=[];buckets.set(key,matches)}
   let id=matches.find(x=>eq(unique[x].bytes,b));
   if(id===undefined){id=unique.length;unique.push(im);matches.push(id)}row.push(id);
  }
  indices.push(row);
 }
 return {unique,indices,count:indices.reduce((s,x)=>s+x.length,0)};
}
export function textureIdentity(id,srgb,sampler={}){
 if(!Number.isInteger(id)||id<0||typeof srgb!=='boolean')throw Error('invalid texture identity');
 const val=[sampler.wrapS??10497,sampler.wrapT??10497,sampler.magFilter??9729,sampler.minFilter??9987];
 if(![33071,33648,10497].includes(val[0])||![33071,33648,10497].includes(val[1])||![9728,9729].includes(val[2])||![9728,9729,9984,9985,9986,9987].includes(val[3]))throw Error('invalid sampler');
 return {key:[id,srgb?1:0,...val].join(':'),wrapS:val[0],wrapT:val[1],mag:val[2],min:val[3],mipmap:![9728,9729].includes(val[3])};
}
export function rgbaStorageBytes(w,h,mip){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<=0||h<=0)throw Error('invalid texture size');
 let n=4*w*h;if(mip){while(w>1||h>1){w=Math.max(1,w>>1);h=Math.max(1,h>>1);n+=4*w*h}}
 return n;
}
