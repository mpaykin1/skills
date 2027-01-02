const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),path=require('path');
const neu=new Function(fs.readFileSync(path.join(__dirname,'radix13.js'),'utf8')+'\nreturn unpack125x13')();
let alpha=Array.from({length:128},(_,i)=>i).filter(x=>x!==0&&x!==13&&x!==60).map(x=>String.fromCharCode(x));function encode(x){let p=Buffer.alloc(Math.ceil(x.length/13)*13);x.copy(p);let s='';for(let k=0;k<p.length;k+=13){let a=0n;for(let j=0;j<13;j++)a=a*256n+BigInt(p[k+j]);let q='';for(let j=0;j<15;j++){q=alpha[Number(a%125n)]+q;a/=125n}assert.equal(a,0n);s+=q}return s}
for(let n=0;n<1024;n++){let b=crypto.createHash('sha256').update('fixture'+n).digest();let v=Buffer.alloc(n);for(let i=0;i<n;i++)v[i]=b[i%32]^((i*29)&255);assert(Buffer.from(neu(encode(v),n)).equals(v))}
for(let [s,n] of [[alpha[124].repeat(15),13],[alpha[0].repeat(14),13],[String.fromCharCode(0)+alpha[0].repeat(14),13],[alpha[0].repeat(14)+alpha[1],1],['',-1]])assert.throws(()=>neu(s,n));
console.log(JSON.stringify({fixtures:1024,malformedRejected:5,passed:true}));
