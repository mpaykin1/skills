import fs from 'node:fs';
import {Random,GridSampler,ErosionHydraulicParameters,ErosionHydraulic} from './erosion-vendor/hydraulic.mjs';
const [input,output]=process.argv.slice(2);
const data=JSON.parse(fs.readFileSync(input,'utf8')),n=data.size;
if(!Number.isInteger(n)||n<8||n>512||data.height.length!==n*n||!data.height.every(Number.isFinite))throw Error('Bad height field');
const values=data.height.slice(),sampler=new GridSampler(n,n,values,1,0);
const heightMap={xValues:n,yValues:n,sampler,sampleNormal(x,y){
 const dx=sampler.sample(x-1,y)-sampler.sample(x+1,y),dz=sampler.sample(x,y-1)-sampler.sample(x,y+1);
 const l=Math.hypot(dx,2,dz);return {x:dx/l,y:2/l,z:dz/l};
}};
new ErosionHydraulic(new ErosionHydraulicParameters(2,.05,.03,.4,.7,.8,48,.04),1,new Random(data.seed)).apply(heightMap);
if(!values.every(Number.isFinite))throw Error('Nonfinite erosion');
let rms=Math.sqrt(values.reduce((s,v,i)=>s+(v-data.height[i])**2,0)/values.length);
fs.writeFileSync(output,JSON.stringify({...data,height:values.map(x=>+x.toFixed(6)),erosion:'jobtalle/3dc0a265',rms}));
console.log('Hydraulic erosion',n,'rms',rms);
