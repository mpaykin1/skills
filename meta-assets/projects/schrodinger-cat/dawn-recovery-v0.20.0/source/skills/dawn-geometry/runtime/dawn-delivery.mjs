// Verify exact GLB bytes before parsing. No second loader or timeline.
const loaded = new WeakMap();
export async function loadDawnDelivery(loader, bytes, manifest) {
 const d=manifest?.delivery;
 if(!['dawn-glb-delivery-v1','dawn-glb-delivery-v2'].includes(d?.schema)||!(/^[0-9a-f]{64}$/.test(d.glbSha256))||!(bytes instanceof ArrayBuffer)||bytes.byteLength!==d.deliveredBytes)throw Error('invalid Dawn delivery');
 if(d.schema==='dawn-glb-delivery-v2'){
  const valid=(v,hash)=>v?.schema==='dawn-khronos-v1'&&v.validatorVersion==='2.0.0-dev.3.10'&&v.errors===0&&v.sha256===hash&&Number.isInteger(v.warningCount)&&v.warningCount>=0;
  if(!valid(d.khronosSource,d.sourceGLBSha256)||!valid(d.khronosFinal,d.glbSha256)||!valid(manifest.gltfValidation,d.glbSha256)||manifest.gltfValidation.warningCount!==d.khronosFinal.warningCount)throw Error('Dawn Khronos provenance mismatch');
 }
 if(!globalThis.crypto?.subtle)throw Error('SHA-256 unavailable; use original verified source');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==d.glbSha256)throw Error('Dawn GLB delivery hash mismatch');
 const gltf=await loader.parseAsync(bytes,'');loaded.set(gltf,hash);return gltf;
}
export function assertDawnDelivery(gltf,manifest){if(manifest.delivery&&loaded.get(gltf)!==manifest.delivery.glbSha256)throw Error('load verified GLB delivery first');}
