// Lossless indexed static geometry: exact Float32 position/normal/UV tuple bits.
function m14pPackArrays(attrs){
 const keys=['position','normal','uv'],sizes=[3,3,2];
 if(!attrs||Object.keys(attrs).sort().join(',')!=='normal,position,uv')throw Error('M14p unexpected attribute set');
 const count=attrs.position.length/3;
 if(!Number.isSafeInteger(count)||count<=0||count%3!==0||count>65535)throw Error('M14p source vertex count');
 for(let k=0;k<keys.length;k++){let a=attrs[keys[k]];if(!(a instanceof Float32Array)||a.length!==count*sizes[k]||!a.every(Number.isFinite))throw Error('M14p invalid source array');}
 const bits=keys.map(k=>new Uint32Array(attrs[k].buffer,attrs[k].byteOffset,attrs[k].length)),pool=new Map(),ix=new Uint16Array(count),out=keys.map((k,j)=>new Uint32Array(count*sizes[j]));
 let n=0;
 for(let i=0;i<count;i++){let tuple=[];for(let k=0;k<keys.length;k++)for(let j=0;j<sizes[k];j++)tuple.push(bits[k][i*sizes[k]+j]);let key=tuple.join(':');let id=pool.get(key);
  if(id===undefined){id=n++;pool.set(key,id);for(let k=0;k<keys.length;k++)for(let j=0;j<sizes[k];j++)out[k][id*sizes[k]+j]=bits[k][i*sizes[k]+j];}
  ix[i]=id;
 }
 let arrays={};for(let k=0;k<keys.length;k++){let b=out[k].slice(0,n*sizes[k]);arrays[keys[k]]=new Float32Array(b.buffer);}
 let checked=0;
 for(let i=0;i<count;i++)for(let k=0;k<keys.length;k++)for(let j=0;j<sizes[k];j++){if(out[k][ix[i]*sizes[k]+j]!==bits[k][i*sizes[k]+j])throw Error('M14p reconstruction mismatch');checked++;}
 const before=keys.reduce((s,k)=>s+attrs[k].byteLength,0),after=keys.reduce((s,k)=>s+arrays[k].byteLength,ix.byteLength);
 if(after>=before)throw Error('M14p no verified buffer reduction');
 return {arrays,ix,count,unique:n,checked,before,after,saved:before-after};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14pPackArrays};
