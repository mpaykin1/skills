import fs from 'node:fs';import {proposal,makeWire} from './wire-geometry.mjs';
let plans=JSON.parse(fs.readFileSync('new-glyphs.json')),vis=new Map(JSON.parse(fs.readFileSync('visibility.json')).checks.map(q=>[q.id,q]));
let rows=[],P=[],I=[],M=[],C=[];
for(let p of plans){
 if(p.extent<1.05||vis.get(p.id).groundPixels<12)continue;
 for(let at=0;at<3;at++){let a=proposal(p,at),g=makeWire(a),base=P.length/3,first=I.length;
 P.push(...g.P);M.push(...g.M);C.push(...g.C);I.push(...Array.from(g.I,i=>i+base));rows.push(a); // rows ledger follows exact buffer ranges
 rows[rows.length-1]={...a,attempt:at,base,first,count:g.P.length/3,indexCount:g.I.length,sides:g.sides,ringN:g.ringN};}
}
for(let [k,a,T]of [['V',P,Float32Array],['I',I,Uint32Array],['M',M,Float32Array],['C',C,Float32Array]])fs.writeFileSync('wire-'+k+'.bin',Buffer.from(T.from(a).buffer));
fs.writeFileSync('wire-proposals.json',JSON.stringify(rows));console.log(rows.length,'proposals',new Set(rows.map(w=>w.id)).size,'signs',I.length/3,'triangles')
