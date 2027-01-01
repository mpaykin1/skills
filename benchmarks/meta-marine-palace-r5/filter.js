// Index-only replacement of whole contiguous authored parts. Returns original object untouched and fails closed on mixed-part triangles.
function selectPalaceIndices(index,vertexCount,partSize,remove){
 if(!Number.isSafeInteger(vertexCount)||!Number.isSafeInteger(partSize)||partSize<1||vertexCount%partSize||index.length%3)throw Error('Palace index schema');
 const parts=vertexCount/partSize,r=new Set(remove);
 if(r.size!==remove.length||remove.some(x=>!Number.isSafeInteger(x)||x<0||x>=parts))throw Error('Palace removed parts');
 const rest=[];
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  if([a,b,c].some(x=>!Number.isSafeInteger(x)||x<0||x>=vertexCount))throw Error('Palace source index');
  const p=Math.floor(a/partSize);
  if(Math.floor(b/partSize)!==p||Math.floor(c/partSize)!==p)throw Error('Mixed source part');
  if(!r.has(p))rest.push(a,b,c);
 }
 return rest;
}
