// M14r: lossless exact word sequence indexing for static authored architectural envelopes.
// Numeric open addressing, collision-safe equality. No quantization, seam collapse, triangle reorder.
function m14rIndexArrays(attrs,forcedHashMask=0xffffffff){
 const keys=['position','normal','uv'],sizes=[3,3,2];
 if(!attrs||Object.keys(attrs).sort().join(',')!=='normal,position,uv')throw Error('M14r incompatible attributes');
 const count=attrs.position.length/3;
 if(!Number.isSafeInteger(count)||count<=0||count%3!==0||count>65535)throw Error('M14r invalid source vertex count');
 for(let k=0;k<3;k++){let a=attrs[keys[k]];if(!(a instanceof Float32Array)||a.length!==count*sizes[k]||!a.every(Number.isFinite))throw Error('M14r invalid source data');}
 if(!Number.isInteger(forcedHashMask)||forcedHashMask<0||forcedHashMask>0xffffffff)throw Error('M14r invalid hash mask');
 const words=keys.map(k=>new Uint32Array(attrs[k].buffer,attrs[k].byteOffset,attrs[k].length));
 const store=keys.map((k,j)=>new Uint32Array(count*sizes[j])),index=new Uint16Array(count);
 let slots=1;while(slots<count*2)slots*=2;
 const table=new Int32Array(slots);table.fill(-1);const mask=slots-1;
 let unique=0,collisions=0,maxProbe=0;
 function eq(i,id){for(let k=0;k<3;k++)for(let j=0;j<sizes[k];j++)if(words[k][i*sizes[k]+j]!==store[k][id*sizes[k]+j])return false;return true;}
 for(let i=0;i<count;i++){
  let h=2166136261;for(let k=0;k<3;k++)for(let j=0;j<sizes[k];j++)h=Math.imul(h^words[k][i*sizes[k]+j],16777619);
  let p=(h&forcedHashMask)&mask,probe=0,id;
  for(;;){id=table[p];if(id<0){id=unique++;table[p]=id;for(let k=0;k<3;k++)for(let j=0;j<sizes[k];j++)store[k][id*sizes[k]+j]=words[k][i*sizes[k]+j];break;}
   if(eq(i,id))break;collisions++;p=(p+1)&mask;if(++probe>=slots)throw Error('M14r probe overflow');
  }
  maxProbe=Math.max(maxProbe,probe);index[i]=id;
 }
 let checked=0;
 for(let i=0;i<count;i++)for(let k=0;k<3;k++)for(let j=0;j<sizes[k];j++){if(store[k][index[i]*sizes[k]+j]!==words[k][i*sizes[k]+j])throw Error('M14r exact reconstruction mismatch');checked++;}
 const arrays=Object.fromEntries(keys.map((k,j)=>[k,new Float32Array(store[j].slice(0,unique*sizes[j]).buffer)]));
 const before=keys.reduce((n,k)=>n+attrs[k].byteLength,0),after=keys.reduce((n,k)=>n+arrays[k].byteLength,index.byteLength);
 return{arrays,index,count,unique,checked,before,after,saved:before-after,collisions,maxProbe};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14rIndexArrays};
