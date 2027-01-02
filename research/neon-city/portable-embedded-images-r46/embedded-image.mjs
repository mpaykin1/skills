// Original source-neutral restricted/offline texture decoder.
export function imageDataURL(bytes,mime){
 if(!(bytes instanceof Uint8Array)||!bytes.length||!['image/jpeg','image/png','image/webp'].includes(mime))throw Error('invalid embedded texture');
 let b64='';
 // 24,576 is divisible by three: internal chunks cannot add '=' padding.
 for(let off=0;off<bytes.length;off+=24576)b64+=btoa(String.fromCharCode(...bytes.subarray(off,off+24576)));
 return 'data:'+mime+';base64,'+b64;
}
export async function decodeEmbeddedImage(bytes,mime,{ImageClass=globalThis.Image,bitmap=globalThis.createImageBitmap}={}){
 const url=imageDataURL(bytes,mime);
 const img=await new Promise((resolve,reject)=>{
  const q=new ImageClass();q.onload=()=>{q.onload=q.onerror=null;resolve(q)};q.onerror=()=>{q.onload=q.onerror=null;reject(Error('source image decode'))};q.src=url;
 });
 if(typeof bitmap==='function'){try{return await bitmap(img)}catch{}}
 return img;
}
