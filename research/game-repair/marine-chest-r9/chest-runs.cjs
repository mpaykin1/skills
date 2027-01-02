/* Source-neutral ordered triangle exclusion. A verified whole-component bake must supply the runs. */
function filterTriangleRuns(original,runs){
 if(!ArrayBuffer.isView(original)||original.length%3||!Array.isArray(runs))throw Error('index schema');
 const drop=new Set();
 for(const [a,n]of runs){if(!Number.isSafeInteger(a)||!Number.isSafeInteger(n)||a<0||n<=0||(a+n)*3>original.length)throw Error('run bounds');for(let i=a;i<a+n;i++){if(drop.has(i))throw Error('duplicate run');drop.add(i)}}
 const out=new original.constructor(original.length-drop.size*3);let k=0;for(let i=0;i<original.length/3;i++)if(!drop.has(i))for(let j=0;j<3;j++)out[k++]=original[i*3+j];if(k!==out.length)throw Error('index mismatch');return out;
}
module.exports={filterTriangleRuns};
