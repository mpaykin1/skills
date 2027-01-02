/* Only when verified outer decoder exposes synchronous gunzip and no async API is used. Fail closed on any unsupported bundle signature. */
const A='var _=function(r){return URL.createObjectURL(new Blob([r],{type:"text/javascript"}))},lr=function(r){return new Worker(r)};try{URL.revokeObjectURL(_(""))}catch{_=function(n){return"data:application/javascript;charset=UTF-8,"+encodeURI(n)},lr=function(n){return new Worker(n,{type:"module"})}}';
const B='var _=function(){throw Error("Async worker path disabled in synchronous gzip bundle")},lr=_;';
function removeEagerAsyncProbe(buffer){
 if(!Buffer.isBuffer(buffer))throw Error('byte buffer required');
 const a=Buffer.from(A),b=Buffer.from(B),i=buffer.indexOf(a);
 if(i<0||buffer.indexOf(a,i+a.length)>=0||buffer.indexOf(Buffer.from('window.__clayGunzip=or;'))<0)throw Error('unsupported sync-only fflate signature');
 const out=Buffer.concat([buffer.subarray(0,i),b,buffer.subarray(i+a.length)]);
 if(!Buffer.concat([out.subarray(0,i),a,out.subarray(i+b.length)]).equals(buffer))throw Error('inverse mismatch');
 return out;
}
module.exports={removeEagerAsyncProbe,A,B};
