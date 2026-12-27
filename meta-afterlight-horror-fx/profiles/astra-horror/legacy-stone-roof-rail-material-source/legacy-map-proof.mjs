import {generateLegacyMaps,LEGACY_ROLES} from './legacy-material-std08.mjs';import fs from 'node:fs';import crypto from 'node:crypto';
const sha=a=>crypto.createHash('sha256').update(a).digest('hex');fs.mkdirSync('map-diagnostics',{recursive:true});let rows=[];
for(let role of LEGACY_ROLES){let a=generateLegacyMaps(role,51081+LEGACY_ROLES.indexOf(role)*311,256),channels={color:a.color,orm:a.orm,normal:a.normal};if(a.alpha)channels.alpha=a.alpha;let min=Infinity,max=-Infinity,mean=0;for(let h of a.height){min=Math.min(min,h);max=Math.max(max,h);mean+=h;}let hImage=new Uint8Array(a.height.length*4);for(let i=0;i<a.height.length;i++){let x=Math.round(255*(a.height[i]-min)/Math.max(1e-9,max-min));hImage.set([x,x,x,255],i*4);}channels.heightDiagnostic=hImage;
 let normErr=0;for(let i=0;i<a.normal.length;i+=4){let x=a.normal[i]/127.5-1,y=a.normal[i+1]/127.5-1,z=a.normal[i+2]/127.5-1;normErr=Math.max(normErr,Math.abs(Math.hypot(x,y,z)-1));}
 let row={role,seed:a.seed,size:a.size,extent:a.extent,normalUnitMaxQuantizationError:normErr,heightRangeM:[min,max],heightMeanM:mean/a.height.length,hashes:{}};for(let [name,bytes]of Object.entries(channels)){fs.writeFileSync('map-diagnostics/'+role+'-'+name+'.rgba',bytes);row.hashes[name]=sha(bytes);}rows.push(row);
}
fs.writeFileSync('legacy-map-proof.json',JSON.stringify(rows,null,2));
