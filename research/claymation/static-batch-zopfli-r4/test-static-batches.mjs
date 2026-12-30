import assert from 'node:assert/strict';
import {classifyBatch,updateBatches,invalidateBatch} from './static-batches.mjs';
const stat={matrixWorld:[3]},root={},d={parent:root,matrixWorld:[4]},child={parent:stat,matrixWorld:[7]};
const roots=new Set([root]),mk=()=>({data:[],instanceMatrix:{needsUpdate:false},setMatrixAt(i,m){this.data[i]=m.slice()}});
const a=[classifyBatch(mk(),[stat,child],roots),classifyBatch(mk(),[d],roots)],b=[classifyBatch(mk(),[stat,child],roots),classifyBatch(mk(),[d],roots)];
assert.equal(a[0].dynamic,false);assert.equal(a[1].dynamic,true);
let s={updates:0,skipped:0};for(let i=0;i<60;i++){d.matrixWorld=[4+i];if(i===31){stat.matrixWorld=[123];invalidateBatch(a[0]);}
 updateBatches(a,{stats:s});updateBatches(b,{optimized:false});assert.deepEqual(a.map(x=>x.inst.data),b.map(x=>x.inst.data));}
assert.equal(s.skipped,116);assert.equal(s.updates,64);console.log(JSON.stringify({frames:60,exact:true,updates:s.updates,skipped:s.skipped,explicitInvalidation:true}));
