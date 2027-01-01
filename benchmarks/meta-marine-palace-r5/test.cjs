const assert=require('assert/strict'),fs=require('fs'),path=require('path');
const base=__dirname;
const f=new Function(fs.readFileSync(path.join(base,'filter.js'),'utf8')+';return selectPalaceIndices')();
const dec=new Function(fs.readFileSync(path.join(base,'decoder.js'),'utf8')+';return decodePalace')();
function enc(a,s){let p=Array(s).fill(0),q=[];for(let k=0;k<a.length;k++){let d=a[k]-p[k%s];p[k%s]=a[k];let v=d<0?-2*d-1:2*d;while(v>=128){q.push(128+v%128);v=Math.floor(v/128)}q.push(v)}return Buffer.from(q).toString('base64')}
let checks=0,rejects=0;
for(let n=2;n<30;n++){
 let a=Uint16Array.from(Array.from({length:n},(_,i)=>[i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3]).flat()),r=Array.from({length:n},(_,i)=>i).filter(i=>i%3===1),b=f(a,n*4,4,r);
 assert.deepEqual(b,Array.from(a).filter(x=>!r.includes(Math.floor(x/4))));checks++;
}
for(const a of [()=>f([0,1,4],8,4,[1]),()=>f([0,1,2],7,4,[1]),()=>f([0,1,2],8,4,[1,1]),()=>f([0,1,7],8,4,[2]),()=>f([0,1,8],8,4,[])]){assert.throws(a);rejects++}
for(let n=3;n<70;n++){
 let p=Array.from({length:n*3},(_,j)=>Math.round(Math.sin(j*4.72)*150000)),c=p.map(x=>Math.abs(x)%256),i=[0,1,2],d={p:enc(p,3),c:enc(c,3),i:enc(i,1),n:[p.length,c.length,i.length],removed:[0]},out=dec(d);
 assert.deepEqual(Array.from(out.p),p);assert.deepEqual(Array.from(out.c),c);assert.deepEqual(out.i,i);checks+=3;
 for(const mut of [d=>d.p=d.p.slice(0,-4),d=>d.n[1]--,d=>d.n[0]++,d=>d.i+='AAAA',d=>d.n[0]=1e9]){let q=structuredClone(d);mut(q);assert.throws(()=>dec(q));rejects++}
}
const result={checks,rejects,scope:'source-neutral deterministic fixtures, not actual model or structural strength'};fs.writeFileSync(path.join(base,'receipt.json'),JSON.stringify(result)+'\n');console.log(result);
