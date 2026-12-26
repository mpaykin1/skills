const m14mAudit={panels:0,triangles:0,addedTextures:0,changedPositions:0,roofs:[],compiled:0},m14mMats=new Map();
function m14mRoofMat(kind){
 if(!m14mMats.has(kind)){let old=kind==='paint'?coPaint:coRust,m=m14mAttach(old.clone(),kind,m14mAudit);if(m.map!==old.map||m.bumpMap!==old.bumpMap)throw Error('M14m shared original maps lost');m14mMats.set(kind,m);}
 return m14mMats.get(kind);
}
function m14mRecord(o,i,k,side){let p=o.geometry.attributes.position,tri=(o.geometry.index?.count??p.count)/3;if(tri!==12)throw Error('M14m nonbox source roof');m14mAudit.panels++;m14mAudit.triangles+=tri;m14mAudit.roofs.push({i,k,side,position:o.position.toArray(),scale:o.scale.toArray(),family:o.material.userData.m14mRoof,tri});}
window.__winterIndustrialRoofAudit=m14mAudit;
