const m14pAudit={groups:0,meshes:0,sourceVertices:0,uniqueVertices:0,triangles:0,checkedBits:0,beforeBytes:0,afterBytes:0,savedBytes:0,records:[],drawsChanged:0,texturesChanged:0};
function m14pPackGroup(group){
 if(!group?.isGroup)throw Error('M14p static group expected');
 for(let m of group.children){if(!m.isMesh||m.isInstancedMesh)throw Error('M14p unsupported source mesh');let g=m.geometry,attrs=g.attributes;
 if(g.index||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.morphTargetsRelative||!m.userData.m12Ranges?.length)throw Error('M14p ineligible source geometry');
 for(let [k,a] of Object.entries(attrs)){if(a.isInterleavedBufferAttribute||a.normalized||a.usage!==35044||!(a.array instanceof Float32Array)||a.itemSize!==(k==='uv'?2:3))throw Error('M14p ineligible source attribute');}
 let ranges=m.userData.m12Ranges,sourceCount=attrs.position.count;if(ranges.reduce((n,r)=>n+r.end-r.start,0)!==sourceCount/3||ranges.some((r,i)=>r.start!==(i?ranges[i-1].end:0)||r.end<=r.start))throw Error('M14p source range partition');
 let q=m14pPackArrays(Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,a.array]))),next=new T.BufferGeometry();
 for(let [k,a] of Object.entries(q.arrays))next.setAttribute(k,new T.BufferAttribute(a,attrs[k].itemSize));next.setIndex(new T.BufferAttribute(q.ix,1));
 next.name=g.name;next.userData={...g.userData};if(g.boundingBox)next.boundingBox=g.boundingBox.clone();if(g.boundingSphere)next.boundingSphere=g.boundingSphere.clone();
 m.geometry=next;if(m.userData.m12Ranges!==ranges||next.index.count!==sourceCount)throw Error('M14p semantic triangle order changed');g.dispose();
 m14pAudit.meshes++;m14pAudit.sourceVertices+=q.count;m14pAudit.uniqueVertices+=q.unique;m14pAudit.triangles+=q.count/3;m14pAudit.checkedBits+=q.checked;m14pAudit.beforeBytes+=q.before;m14pAudit.afterBytes+=q.after;m14pAudit.savedBytes+=q.saved;
 m14pAudit.records.push({kind:m.material.userData.m14nPanel,rangeCount:ranges.length,sourceVertices:q.count,uniqueVertices:q.unique,triangles:q.count/3,beforeBytes:q.before,afterBytes:q.after,savedBytes:q.saved,checkedBits:q.checked});
 }
 m14pAudit.groups++;
}
window.__winterRepairIndexAudit=m14pAudit;
