import {blade} from './upstream/src/leaf/blade.js';
import fs from 'node:fs';import crypto from 'node:crypto';
const look={a:[.055,.15,.07],b:[.11,.22,.08],vein:[.21,.32,.10],edge:[.032,.07,.04],under:[.055,.10,.045],glow:[0,0,0],young:[.2,.32,.09]};
const forms=['lance','egg','willow'];let shapes=[];
for(let i=0;i<forms.length;i++){const leaf=blade({id:'titan-leaf-'+i,outline:forms[i],form:{fold:.3,arch:.13,cup:.16},surface:'matte',thick:0,veins:{kind:'feather',n:4},margin:'smooth'},2,i+1,look);
const triangles=[...leaf.solid,...leaf.thin,...leaf.glass];const out={name:forms[i],pos:leaf.pos,faces:triangles,ink:leaf.ink};shapes.push(out);
console.log(forms[i],leaf.n,triangles.length/3,Math.min(...leaf.pos.filter((_,k)=>k%3===1)),Math.max(...leaf.pos.filter((_,k)=>k%3===1)),out.pos.slice(0,15));}
fs.writeFileSync('leaf-templates.json',JSON.stringify(shapes));
