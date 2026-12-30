import fs from 'node:fs';import crypto from 'node:crypto';import {build,distances} from './host.mjs';
const report=[];for(let seed of [17,27,83]){let levels=[];for(let lod=0;lod<3;lod++){
 let f=build(seed,lod),m=f.meshes;let tri=0,verts=0,bytes=0,bloodTris=0,hash=crypto.createHash('sha256');
 for(let x of m){tri+=x.triangles;verts+=x.position.length/3;if(x.blood)bloodTris+=x.triangles;for(let k of ['position','normal','colour','glow','uv','node','index']){bytes+=x[k].byteLength;hash.update(Buffer.from(x[k].buffer));}if([...x.position,...x.normal].some(x=>!Number.isFinite(x)))throw Error('nonfinite');if(x.index.some(i=>i>=x.position.length/3))throw Error('bad index')}
 let d=distances(f.visual,0),source=f.network.distances(0),maxDistDifference=0;for(let i=0;i<d.length;i++)if(Number.isFinite(source[i])&&Number.isFinite(d[i]))maxDistDifference=Math.max(maxDistDifference,Math.abs(source[i]-d[i]));let p=f.visual.heart.map(i=>d[i]/f.network.speed);
 levels.push({lod,tri,verts,bytes,bloodTris,bloodRuns:f.selected,hash:hash.digest('hex'),removedDegenerate:f.removed,contact:f.contact,centerCorrections:f.centerCorrections,maxCenterLift:f.maxCenterLift,maxDistDifference,plantArrivalSeconds:p});
 }
 report.push({seed,levels});}
fs.writeFileSync('host-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report.map(x=>({seed:x.seed,levels:x.levels.map(y=>({lod:y.lod,tri:y.tri,bytes:y.bytes,bloodRuns:y.bloodRuns,removed:y.removedDegenerate,rockBefore:y.contact.before.count,rockAfter:y.contact.after.count,maxLift:y.contact.maxLift,centerCorrect:y.centerCorrections}))})),null,2));
