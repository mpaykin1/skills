// The R2 mirrored pass already temporarily hides real lamp/emitters and changes donor glass radiance.
// The K4 visible glass clones and finite-wick LUT must receive the same temporary physical source state,
// then revert exactly. Preserve original R2 module and all fixed source masks/render logic.
export function bindKioskR2Reflection(reflectionSources,kioskStudy){
 if(!kioskStudy)return {active:false};
 if(typeof kioskStudy.syncCurrentPhase!=='function'||typeof reflectionSources?.apply!=='function')throw Error('live K4 reflection source sync required');
 const apply=reflectionSources.apply;
 reflectionSources.apply=function(...args){const restore=apply.apply(this,args);try{kioskStudy.syncCurrentPhase();}catch(e){try{restore();}finally{kioskStudy.syncCurrentPhase();}throw e;}
  return ()=>{try{restore();}finally{kioskStudy.syncCurrentPhase();}};};
 return {active:true,scope:'actual reflected source visibility and inherited donor-pane temporary intensity; no extra physical light or screen mask'};
}

// Both visibility textures are independently ray-traced from actual frozen source triangles, not hand edits.
// Read exact original bytes before enabling a changed geometry. Guard failure leaves real R2 original untouched.
export function bindKioskR2Visibility(T,water,kioskStudy,N,tables){
 const hold=reason=>({ok:false,reason,set:()=>false,probe:()=>({ok:false,reason,enabled:false})});
 if(!kioskStudy)return hold('no guarded actual kiosk source');
 const table=tables[N],uniform=water?.material?.uniforms?.incidentLight,oldTex=uniform?.value,state=water?.userData?.waterState;
 if(!table||!oldTex?.isDataTexture||!state?.visibility)return hold('R2 source table/texture unavailable');
 if(kioskStudy.probe()?.actualSourceState?.fingerprint!==table.geometryFingerprint)return hold('actual kiosk geometry fingerprint mismatch');
 const a=oldTex.image?.data;if(!a||oldTex.image.width!==table.width||oldTex.image.height!==table.height||oldTex.format!==T.RGBAFormat||oldTex.type!==T.UnsignedByteType)return hold('actual R2 source image format mismatch');
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),expected=decode(table.old),candidate=decode(table.candidate);
 if(a.length!==expected.length||candidate.length!==expected.length||a.some((v,i)=>v!==expected[i]))return hold('actual original incident source bytes mismatch');
 const lamp=state.transmittedLamp;if(!lamp||['name','point','normal','material'].some(k=>JSON.stringify(lamp[k])!==JSON.stringify(table.lamp[k])))return hold('actual transmitted source differs from measured physical lamp');
 const oldReceipt=state.visibility,tex=new T.DataTexture(candidate,table.width,table.height,oldTex.format,oldTex.type,oldTex.mapping,oldTex.wrapS,oldTex.wrapT,oldTex.magFilter,oldTex.minFilter,oldTex.anisotropy,oldTex.colorSpace);
 tex.flipY=oldTex.flipY;tex.generateMipmaps=oldTex.generateMipmaps;tex.unpackAlignment=oldTex.unpackAlignment;tex.premultiplyAlpha=oldTex.premultiplyAlpha;tex.offset.copy(oldTex.offset);tex.repeat.copy(oldTex.repeat);tex.center.copy(oldTex.center);tex.rotation=oldTex.rotation;tex.matrixAutoUpdate=oldTex.matrixAutoUpdate;tex.matrix.copy(oldTex.matrix);tex.needsUpdate=true;
 let enabled=false;function set(v){enabled=!!v;uniform.value=enabled?tex:oldTex;state.visibility=enabled?table.candidateReceipt:oldReceipt;return enabled;}
 function probe(){return{ok:true,enabled,baselineSha256:table.oldSHA256,candidateSha256:table.candidateSHA256,independentSourceBytes:expected.length,geometryFingerprint:table.geometryFingerprint,scope:'strict original byte guard; independently raytraced full visible source texture; old original pointer and receipt restored on OFF'};}
 return{ok:true,set,probe};
}
