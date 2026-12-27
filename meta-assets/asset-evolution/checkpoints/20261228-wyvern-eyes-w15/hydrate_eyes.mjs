export function hydrateEyesJSON(j,bin,gen){
 const m=j.extras?.METAEyeRecipe;if(!m)throw Error('missing eye recipe');
 const keys={POSITION:'positions',NORMAL:'normals',TEXCOORD_0:'texcoords',COLOR_0:'colors',JOINTS_0:'joints',WEIGHTS_0:'weights'},parts=[];let off=bin.byteLength;
 for(const mesh of ['Iris','Cornea'])for(const [k,x] of Object.entries(m.views[mesh])){
  const a=gen[mesh]?.[keys[k]],v=j.bufferViews[x.view];if(!a||a.byteLength!==v.byteLength)throw Error('eye original attr byte extent '+mesh+'/'+k);
  const pad=(-off)&3;if(pad){parts.push(new Uint8Array(pad));off+=pad}
  j.bufferViews[x.view]={buffer:0,byteOffset:off,byteLength:a.byteLength};parts.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));off+=a.byteLength;
 }
 const out=new Uint8Array(off);out.set(bin);let at=bin.byteLength;for(const a of parts){out.set(a,at);at+=a.length}if(at!==off)throw Error('eye hydrate extent');
 // Original W14 accessor metadata remains literal byte-identical. No bounds recomputation.
 j.buffers[0].byteLength=out.length;delete j.extras.METAEyeRecipe;return{j,bin:out};
}
