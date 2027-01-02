async function r46DataImage(raw,mime,opts){
 if(!['image/png','image/jpeg','image/webp'].includes(mime))throw Error('Unsupported embedded image type');
 const bytes=raw instanceof Uint8Array?raw:ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):new Uint8Array(raw);
 if(!bytes.byteLength)throw Error('Empty embedded image');
 let base='';for(let i=0;i<bytes.length;i+=24576)base+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
 const img=await new Promise((ok,no)=>{let q=new Image;q.onload=()=>ok(q);q.onerror=()=>no(Error('Embedded image decode'));q.src='data:'+mime+';base64,'+base});
 if(typeof createImageBitmap==='function')try{return opts?await createImageBitmap(img,opts):await createImageBitmap(img)}catch{}
 return img;
}
