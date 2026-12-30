import assert from 'node:assert/strict';import {sampleWaterContact,signedShoreAt,diagnoseWaterRay} from './contact-ray-diagnostic.mjs';
const data=new Uint8Array([32,32,32,255,224,224,224,255]);const field={bytes:data,width:2,height:1,origin:[-1,-1],span:[2,2]};
assert.deepEqual(sampleWaterContact(field,10,0),[2,2,2]);
const left=sampleWaterContact(field,-.5,0),right=sampleWaterContact(field,.5,0);
assert(left[0]<0&&right[0]>0);assert.equal(signedShoreAt([1,2,3],-.018),1);assert.equal(signedShoreAt([1,2,3],.018),3);
assert.equal(signedShoreAt([0,1,2],0),1);
// A physically wet source may be directly visible via a ray crossing a dry shore at water level.
const r=diagnoseWaterRay(field,[-1.5,1.5,0],[1,-.5,0],[1.5,0,0],{level:.75,swell:.018});
const v=diagnoseWaterRay(field,[-2,1.5,0],[1,-.5,0],[1,0,0],{level:.75,swell:.018});
assert(r.sourceVerticallyWet);assert(v.sourceVerticallyWet&&v.possibleDirectFringe);
assert.throws(()=>diagnoseWaterRay(field,[0,1,0],[1,0,0],[1,0,0]));assert.throws(()=>sampleWaterContact({...field,bytes:new Uint8Array(0)},0,0));
console.log(JSON.stringify({sampledDomain:true,wetSourceDryRayDemonstrated:true,invalidCases:2}));
