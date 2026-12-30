import fs from 'node:fs';import {makeWire,wireFrame} from './wire-geometry.mjs';
const q=x=>Math.round(x*1e5)/1e5;
let plans=JSON.parse(fs.readFileSync('new-glyphs.json')),map=new Map(plans.map(p=>[p.id,p])),primary=JSON.parse(fs.readFileSync('wire-primary.json')),rows=[];
function read(n,T){let d=fs.readFileSync(n);return Array.from(new T(d.buffer,d.byteOffset,d.byteLength/T.BYTES_PER_ELEMENT))}
let P=read('wire-V.bin',Float32Array),M=read('wire-M.bin',Float32Array),I=read('wire-I.bin',Uint32Array),C=read('wire-C.bin',Float32Array);
for(let old of primary){let p=map.get(old.id),{W,H}=wireFrame(p),xs=old.knots.map(k=>k[0]),lo=Math.min(...xs),hi=Math.max(...xs),side=W-hi>lo+W?1:-1;
 for(let at=0;at<3;at++){let x0=side*W*(.84-.09*at),y=-H-.015,z=.028,rad=.015+.001*((p.id+at)%3),len=Math.min(.29,H*(.23-at*.035)+.024),bend=side*Math.min(.085,W*.13),knots=[];
  for(let i=0;i<=8;i++){let t=i/8,x=x0+bend*(.45*t+.55*Math.sin(Math.PI*.85*t)),Y=y-len*(.72*t+.28*t*t),Z=z+.019*Math.sin(t*Math.PI*.65),r=rad*(t<.72?1:1-(t-.72)/.28*.58);knots.push([q(x),q(Y),q(Z),q(r)])}
  let a={id:p.id,district:p.district,word:p.word,hit:p.hit,zoneNormal:p.zoneNormal,standoff:p.standoff,mode:p.mode,extent:p.extent,count:p.count,vertical:p.vertical,recipe:1+(p.id+at)%2,knots,amp:.009+.001*(p.id%3),additional:true},g=makeWire(a),base=P.length/3,first=I.length;P.push(...g.P);M.push(...g.M);C.push(...g.C);I.push(...Array.from(g.I,k=>k+base));rows.push({...a,attempt:at+3,base,first,count:g.P.length/3,indexCount:g.I.length,sides:g.sides,ringN:g.ringN});
 }
}
for(let [k,a,T]of [['V',P,Float32Array],['I',I,Uint32Array],['M',M,Float32Array],['C',C,Float32Array]])fs.writeFileSync('wire-'+k+'.bin',Buffer.from(T.from(a).buffer));fs.writeFileSync('wire-additional-proposals.json',JSON.stringify(rows));console.log('secondary source-supported proposals',rows.length);
