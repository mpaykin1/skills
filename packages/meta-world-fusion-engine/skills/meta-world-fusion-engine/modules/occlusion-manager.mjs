// Render-only conservative culling. Host supplies current conservative visibility evidence.
export class OcclusionManager {
 constructor(host,{hideAfter=3}={}){this.host=host;this.hideAfter=Math.max(1,Math.floor(hideAfter));this.hidden=new Map();this.counts=new Map();}
 reset(){for(const id of this.hidden.keys())this.host.setRenderCulled(id,false);this.hidden.clear();this.counts.clear();}
 update({transition=false}={}){
 if(transition){this.reset();return;}
 const seen=new Set();
 try{for(const o of this.host.candidates()){
 const id=o.id;if(id==null||seen.has(id))throw Error('Invalid culling identity');seen.add(id);
 // Dynamic, shadow-casting, reflective and protected objects stay visible.
 const eligible=o.static===true&&o.protected!==true&&o.castsShadow===false&&o.secondaryPass===false;
 const evidence=eligible?this.host.visibility(o):null;
 const occluded=evidence?.current===true&&evidence?.conservative===true&&(evidence.outsideFrustum===true||evidence.fullyOccluded===true);
 const n=occluded?(this.counts.get(id)||0)+1:0;this.counts.set(id,n);
 const hide=n>=this.hideAfter;
 if(hide&&!this.hidden.has(id)){this.host.setRenderCulled(id,true);this.hidden.set(id,true);}
 else if(!hide&&this.hidden.has(id)){this.host.setRenderCulled(id,false);this.hidden.delete(id);}
 }
 for(const id of this.counts.keys())if(!seen.has(id)){if(this.hidden.has(id))this.host.setRenderCulled(id,false);this.hidden.delete(id);this.counts.delete(id);}
 }catch(e){this.reset();throw e;}
 }
}
