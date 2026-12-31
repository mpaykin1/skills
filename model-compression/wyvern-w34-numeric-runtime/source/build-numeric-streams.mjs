import fs from 'node:fs';
const D=process.env.W34_SOURCE_DIR||'../wyvern-w33/needlewing-private',jobs=JSON.parse(fs.readFileSync(D+'/jobs.json'));
fs.mkdirSync('numeric-streams',{recursive:true});
let rows=[];
for(let i=0;i<jobs.length+1;i++){
 const [name,idx,kind]=i===jobs.length?['runtime',-1,'js']:jobs[i];
 const raw=fs.readFileSync(i===jobs.length?D+'/runtime.js':D+'/job-'+name+'-'+idx+'.bin');
 if(!raw.every(x=>x>=32&&x<=126||[9,10,13].includes(x)))continue;
 const s=raw.toString('ascii');if(raw.includes(0)||raw.includes(1)||raw.includes(2))throw Error('literal marker collision');
 for(let mode of ['f32','f32f64','f32f64int','f32long','f64only']){
  let lit=[],f32=[],f64=[],ints=[],off=0,count=0,removed=0;
  for(let m of s.matchAll(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)){
   const t=m[0],v=Number(t);let tag=-1;
   if(mode==='f32f64int'&&t.length>=5&&Number.isSafeInteger(v)&&String(v)===t&&Math.abs(v)<2147483648){tag=2;ints.push(v);}
   else if(mode!=='f64only'&&t.length>=(mode==='f32long'?14:8)&&Number.isFinite(v)&&String(Math.fround(v))===t){tag=0;f32.push(v);}
   else if(['f32f64','f32f64int','f64only'].includes(mode)&&t.length>=12&&Number.isFinite(v)&&String(v)===t){tag=1;f64.push(v);}
   if(tag<0)continue;
   lit.push(raw.subarray(off,m.index),Buffer.from([tag]));off=m.index+t.length;count++;removed+=t.length;
  }
  lit.push(raw.subarray(off));let L=Buffer.concat(lit),A=Buffer.from(Float32Array.from(f32).buffer),B=Buffer.from(Float64Array.from(f64).buffer),I=Buffer.from(Int32Array.from(ints).buffer);
  // Independent exact reconstruction before any compression.
  let o0=0,o1=0,o2=0,parts=[],start=0;
  for(let j=0;j<L.length;j++)if(L[j]<=2){parts.push(L.subarray(start,j));let n=L[j]===0?A.readFloatLE(o0):L[j]===1?B.readDoubleLE(o1):I.readInt32LE(o2);if(L[j]===0)o0+=4;else if(L[j]===1)o1+=8;else o2+=4;parts.push(Buffer.from(String(n)));start=j+1;}
  parts.push(L.subarray(start));if(!Buffer.concat(parts).equals(raw)||o0!==A.length||o1!==B.length||o2!==I.length)throw Error('inverse '+name);
  let key=i+'-'+mode;for(let [suffix,b]of [['lit',L],['f32',A],['f64',B],['int',I]])fs.writeFileSync('numeric-streams/'+key+'.'+suffix,b);
  rows.push({i,name,idx,mode,raw:raw.length,count,removed,lit:L.length,f32:A.length,f64:B.length,int:I.length,exact:true});
 }
}
fs.writeFileSync('numeric-streams.json',JSON.stringify(rows,null,2));console.log(rows.filter(x=>x.count>0).map(x=>[x.i,x.name,x.mode,x.count,x.raw-x.lit-x.f32-x.f64-x.int]));
