// Lossless 32-bit word dictionary: treat words as raw bytes, not floating values.
function decodeMeshGroup(dict64,index64){
 const dict=atob(dict64),indices=atob(index64),chunks=[];
 for(let i=0;i<indices.length;i+=8192){let chunk='';for(let j=i;j<Math.min(indices.length,i+8192);j++){const k=indices.charCodeAt(j)*4;chunk+=dict.slice(k,k+4);}chunks.push(chunk);}
 return btoa(chunks.join(''));
}
