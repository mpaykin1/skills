import {createRequire} from 'node:module';
import {buildGrassTuftHQ,grassDisplacement} from './grass-geometry.mjs';
const require=createRequire(import.meta.url),T=require(process.argv[2]);
const g=buildGrassTuftHQ(T),p=g.attributes.position,uv=g.attributes.uv,idx=g.index;
if(p.count!==96||idx.count!==216)throw Error('geometry');
let roots=0,checks=0,minArea=Infinity,maxR=0;
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
for(let i=0;i<p.count;i++)if(uv.getY(i)===0){roots++;if(p.getX(i)!==0||p.getY(i)!==0||p.getZ(i)!==0)throw Error('root')}
if(roots!==12)throw Error('blade count');
for(let k=0;k<idx.count;k+=3){a.fromBufferAttribute(p,idx.getX(k));b.fromBufferAttribute(p,idx.getX(k+1));c.fromBufferAttribute(p,idx.getX(k+2));b.sub(a);c.sub(a);minArea=Math.min(minArea,b.cross(c).length()*.5)}
if(minArea<=0)throw Error('degenerate');
for(let seed=-35;seed<=35;seed+=.77)for(let t=0;t<32;t+=.63)for(let i=0;i<p.count;i++){
 const q=grassDisplacement([p.getX(i),p.getY(i),p.getZ(i)],[uv.getX(i),uv.getY(i)],t,seed);if(!q.every(Number.isFinite)||q[1]<0)throw Error('invalid');
 if(uv.getY(i)===0&&q.some(x=>x!==0))throw Error('moving root');
 maxR=Math.max(maxR,Math.hypot(...q));checks++;
}
console.log(JSON.stringify({checks,roots,triangles:idx.count/3,minArea,maxR,scope:'generic original prototype + CPU shader, not native or art acceptance'}));
